from collections import deque
from dataclasses import dataclass

# Cardinal directions: 0=North, 1=East, 2=South, 3=West
OPPOSITE_DIR: dict[int, int] = {0: 2, 1: 3, 2: 0, 3: 1}
DIR_DELTA: dict[int, tuple[int, int]] = {
    0: (-1, 0),
    1: (0, 1),
    2: (1, 0),
    3: (0, -1),
}

BASE_PORTS: dict[str, tuple[int, ...]] = {
    "source": (1,),
    "bulb": (0,),
    "straight": (0, 2),
    "elbow": (0, 1),
    "tee": (0, 1, 2),
}


@dataclass(frozen=True)
class CircuitPuzzleSpec:
    puzzle_id: str
    puzzle_version: int
    stage_number: int
    rows: int
    cols: int
    source_pos: tuple[int, int]
    bulb_pos: tuple[int, int]
    # Tuple of (kind, initial_orientation, fixed) in row-major order
    tiles: tuple[tuple[str, int, bool], ...]
    optimal_moves: int
    three_star_max_moves: int
    two_star_max_moves: int


@dataclass(frozen=True)
class CircuitValidationOutcome:
    puzzle_id: str
    puzzle_version: int
    move_count: int
    elapsed_ms: int
    earned_stars: int
    normalized_score: int
    is_optimal: bool


class CircuitValidationError(ValueError):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


STAGE_ONE_CIRCUIT_SPEC = CircuitPuzzleSpec(
    puzzle_id="circuit_001",
    puzzle_version=1,
    stage_number=1,
    rows=4,
    cols=4,
    source_pos=(0, 0),
    bulb_pos=(3, 3),
    tiles=(
        # Row 0
        ("source", 0, True),
        ("straight", 1, False),
        ("tee", 0, False),
        ("elbow", 2, False),
        # Row 1
        ("elbow", 1, False),
        ("elbow", 0, False),
        ("elbow", 1, False),
        ("straight", 0, False),
        # Row 2
        ("tee", 1, False),
        ("tee", 2, False),
        ("straight", 0, False),
        ("elbow", 0, False),
        # Row 3
        ("elbow", 0, False),
        ("straight", 1, False),
        ("elbow", 3, False),
        ("bulb", 0, True),
    ),
    optimal_moves=8,
    three_star_max_moves=11,
    two_star_max_moves=18,
)

CIRCUIT_SPECS: dict[tuple[str, int], CircuitPuzzleSpec] = {
    (STAGE_ONE_CIRCUIT_SPEC.puzzle_id, STAGE_ONE_CIRCUIT_SPEC.puzzle_version): STAGE_ONE_CIRCUIT_SPEC,
}


def _rotated_ports(kind: str, orientation: int) -> tuple[int, ...]:
    return tuple((p + orientation) % 4 for p in BASE_PORTS[kind])


def _is_bulb_connected(spec: CircuitPuzzleSpec, orientations: list[int]) -> bool:
    src_r, src_c = spec.source_pos
    bulb_r, bulb_c = spec.bulb_pos
    visited: set[tuple[int, int]] = {(src_r, src_c)}
    queue: deque[tuple[int, int]] = deque([(src_r, src_c)])

    while queue:
        r, c = queue.popleft()
        if (r, c) == (bulb_r, bulb_c):
            return True

        idx = r * spec.cols + c
        kind = spec.tiles[idx][0]
        for direction in _rotated_ports(kind, orientations[idx]):
            dr, dc = DIR_DELTA[direction]
            nr, nc = r + dr, c + dc
            if 0 <= nr < spec.rows and 0 <= nc < spec.cols and (nr, nc) not in visited:
                n_idx = nr * spec.cols + nc
                n_kind = spec.tiles[n_idx][0]
                if OPPOSITE_DIR[direction] in _rotated_ports(n_kind, orientations[n_idx]):
                    visited.add((nr, nc))
                    queue.append((nr, nc))

    return False


def score_circuit_moves(
    move_count: int, spec: CircuitPuzzleSpec
) -> tuple[int, int, bool]:
    """
    Returns (earned_stars, normalized_score, is_optimal).
    Aligned with Rewire's star thresholds (3* >= 75, 2* in 31..74, 1* in 1..30).
    """
    if move_count <= spec.three_star_max_moves:
        extra = max(0, move_count - spec.optimal_moves)
        normalized = max(90, 100 - extra * 2)
        return 3, normalized, move_count <= spec.optimal_moves

    if move_count <= spec.two_star_max_moves:
        return 2, 65, False

    return 1, 30, False


def validate_and_score_circuit(
    puzzle_id: str,
    puzzle_version: int,
    moves: list[tuple[int, int]],
    elapsed_ms: int,
) -> CircuitValidationOutcome:
    """
    Reconstructs the Circuit board from the canonical initial puzzle definition,
    replays every submitted clockwise rotation, verifies the bulb is electrically
    connected from the power source, and computes authoritative rewards.
    """
    spec = CIRCUIT_SPECS.get((puzzle_id, puzzle_version))
    if spec is None:
        known_ids = {pid for pid, _ in CIRCUIT_SPECS}
        if puzzle_id not in known_ids:
            raise CircuitValidationError(
                "invalid_puzzle_id", f"Unknown circuit puzzle '{puzzle_id}'."
            )
        raise CircuitValidationError(
            "invalid_puzzle_version",
            f"Unsupported version {puzzle_version} for puzzle '{puzzle_id}'.",
        )

    if elapsed_ms < 500 or elapsed_ms > 3_600_000:
        raise CircuitValidationError(
            "invalid_elapsed_time",
            "elapsed_ms must be between 500ms and 3600000ms.",
        )

    if len(moves) < 1 or len(moves) > 500:
        raise CircuitValidationError(
            "invalid_move_count",
            "Submitted move sequence must contain between 1 and 500 rotations.",
        )

    orientations = [tile[1] for tile in spec.tiles]

    for move_idx, (row, col) in enumerate(moves):
        if row < 0 or row >= spec.rows or col < 0 or col >= spec.cols:
            raise CircuitValidationError(
                "out_of_bounds_move",
                f"Move {move_idx} targets out-of-bounds tile ({row}, {col}).",
            )
        idx = row * spec.cols + col
        _, _, is_fixed = spec.tiles[idx]
        if is_fixed:
            raise CircuitValidationError(
                "fixed_tile_rotation",
                f"Move {move_idx} attempted to rotate fixed terminal tile ({row}, {col}).",
            )
        orientations[idx] = (orientations[idx] + 1) % 4

    if not _is_bulb_connected(spec, orientations):
        raise CircuitValidationError(
            "circuit_unsolved",
            "Submitted rotations do not connect the power source to the destination bulb.",
        )

    move_count = len(moves)
    stars, normalized_score, is_optimal = score_circuit_moves(move_count, spec)

    return CircuitValidationOutcome(
        puzzle_id=spec.puzzle_id,
        puzzle_version=spec.puzzle_version,
        move_count=move_count,
        elapsed_ms=elapsed_ms,
        earned_stars=stars,
        normalized_score=normalized_score,
        is_optimal=is_optimal,
    )
