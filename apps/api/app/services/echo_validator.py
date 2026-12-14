from dataclasses import dataclass

VALID_NODE_IDS: frozenset[str] = frozenset(f"n{i}" for i in range(9))
SUPPORTED_CONFIG_VERSION = 1


@dataclass(frozen=True)
class EchoChallengeSpec:
    challenge_id: str
    config_version: int
    rounds: tuple[tuple[str, ...], tuple[str, ...], tuple[str, ...]]


@dataclass(frozen=True)
class EchoRoundOutcome:
    round_index: int
    status: str  # "restored" | "missed"
    correct_nodes: int
    expected_nodes: int


@dataclass(frozen=True)
class EchoValidationOutcome:
    challenge_id: str
    config_version: int
    elapsed_ms: int
    successful_rounds: int
    total_rounds: int
    total_correct_nodes: int
    total_expected_nodes: int
    recall_accuracy_pct: int
    longest_sequence: int
    earned_stars: int
    normalized_score: int
    rounds: tuple[EchoRoundOutcome, ...]


class EchoValidationError(ValueError):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


# Canonical mirror of apps/mobile/src/games/echo/config/challengePool.ts (v1)
ECHO_CHALLENGE_SPECS: dict[tuple[str, int], EchoChallengeSpec] = {
    (spec.challenge_id, spec.config_version): spec
    for spec in (
        EchoChallengeSpec(
            challenge_id="echo_set_01",
            config_version=SUPPORTED_CONFIG_VERSION,
            rounds=(
                ("n0", "n4", "n2"),
                ("n3", "n1", "n5", "n7", "n6"),
                ("n6", "n3", "n0", "n1", "n4", "n5", "n8"),
            ),
        ),
        EchoChallengeSpec(
            challenge_id="echo_set_02",
            config_version=SUPPORTED_CONFIG_VERSION,
            rounds=(
                ("n6", "n4", "n5"),
                ("n2", "n1", "n3", "n7", "n8"),
                ("n0", "n3", "n6", "n7", "n4", "n2", "n5"),
            ),
        ),
        EchoChallengeSpec(
            challenge_id="echo_set_03",
            config_version=SUPPORTED_CONFIG_VERSION,
            rounds=(
                ("n1", "n5", "n7"),
                ("n0", "n4", "n3", "n6", "n7"),
                ("n8", "n5", "n2", "n1", "n0", "n4", "n6"),
            ),
        ),
        EchoChallengeSpec(
            challenge_id="echo_set_04",
            config_version=SUPPORTED_CONFIG_VERSION,
            rounds=(
                ("n3", "n1", "n4"),
                ("n8", "n7", "n4", "n1", "n2"),
                ("n2", "n5", "n8", "n7", "n6", "n3", "n1"),
            ),
        ),
        EchoChallengeSpec(
            challenge_id="echo_set_05",
            config_version=SUPPORTED_CONFIG_VERSION,
            rounds=(
                ("n2", "n4", "n7"),
                ("n6", "n3", "n1", "n2", "n5"),
                ("n7", "n6", "n3", "n0", "n4", "n5", "n2"),
            ),
        ),
        EchoChallengeSpec(
            challenge_id="echo_set_06",
            config_version=SUPPORTED_CONFIG_VERSION,
            rounds=(
                ("n7", "n4", "n0"),
                ("n1", "n0", "n3", "n4", "n8"),
                ("n5", "n2", "n1", "n4", "n3", "n6", "n7"),
            ),
        ),
    )
}


def score_echo_rounds(successful_rounds: int) -> tuple[int, int]:
    """
    Maps restored Echo rounds (0..3) to (earned_stars, normalized_score) aligned
    with Rewire's canonical star thresholds (3* >= 75, 2* in 31..74, 1* in 1..30, 0* = 0).
    """
    stars = max(0, min(3, successful_rounds))
    if stars == 3:
        return 3, 100
    if stars == 2:
        return 2, 67
    if stars == 1:
        return 1, 30
    return 0, 0


def validate_and_score_echo(
    challenge_id: str,
    config_version: int,
    submitted_rounds: list[tuple[int, list[str]]],
    elapsed_ms: int,
) -> EchoValidationOutcome:
    """
    Authoritatively validates a 3-round Stage 2 Echo attempt against the canonical
    challenge pool and derives stars, normalized score, recall accuracy, and longest span.
    """
    spec = ECHO_CHALLENGE_SPECS.get((challenge_id, config_version))
    if spec is None:
        known_ids = {cid for cid, _ in ECHO_CHALLENGE_SPECS}
        if challenge_id not in known_ids:
            raise EchoValidationError(
                "invalid_challenge_id",
                f"Unknown Echo challenge '{challenge_id}'.",
            )
        raise EchoValidationError(
            "invalid_config_version",
            f"Unsupported config_version {config_version} for challenge '{challenge_id}'.",
        )

    if elapsed_ms < 1_000 or elapsed_ms > 3_600_000:
        raise EchoValidationError(
            "invalid_elapsed_time",
            "elapsed_ms must be between 1000ms and 3600000ms.",
        )

    expected_round_count = len(spec.rounds)
    if len(submitted_rounds) != expected_round_count:
        raise EchoValidationError(
            "invalid_round_count",
            f"Echo submission must include exactly {expected_round_count} rounds.",
        )

    seen_indices: set[int] = set()
    by_index: dict[int, list[str]] = {}
    for round_index, recalled_nodes in submitted_rounds:
        if round_index < 0 or round_index >= expected_round_count:
            raise EchoValidationError(
                "invalid_round_index",
                f"Round index {round_index} is out of bounds.",
            )
        if round_index in seen_indices:
            raise EchoValidationError(
                "duplicate_round_index",
                f"Duplicate round_index {round_index} in Echo submission.",
            )
        seen_indices.add(round_index)
        by_index[round_index] = recalled_nodes

    round_outcomes: list[EchoRoundOutcome] = []
    successful_rounds = 0
    total_correct_nodes = 0
    total_expected_nodes = 0
    longest_sequence = 0

    for idx in range(expected_round_count):
        expected_seq = spec.rounds[idx]
        recalled = by_index[idx]
        expected_len = len(expected_seq)
        total_expected_nodes += expected_len

        if len(recalled) == 0 or len(recalled) > expected_len:
            raise EchoValidationError(
                "invalid_recall_sequence",
                f"Round {idx} recalled_nodes length ({len(recalled)}) must be between 1 and {expected_len}.",
            )

        for node_id in recalled:
            if node_id not in VALID_NODE_IDS:
                raise EchoValidationError(
                    "invalid_node_id",
                    f"Round {idx} contains unknown node_id '{node_id}'.",
                )

        # Replay prefix-by-prefix: a round ends immediately on the first mismatch
        mismatch_at: int | None = None
        for pos, node_id in enumerate(recalled):
            if node_id != expected_seq[pos]:
                mismatch_at = pos
                break

        if mismatch_at is None:
            if len(recalled) != expected_len:
                raise EchoValidationError(
                    "invalid_recall_sequence",
                    f"Round {idx} ended early without a mismatch ({len(recalled)}/{expected_len}).",
                )
            successful_rounds += 1
            total_correct_nodes += expected_len
            if expected_len > longest_sequence:
                longest_sequence = expected_len
            round_outcomes.append(
                EchoRoundOutcome(
                    round_index=idx,
                    status="restored",
                    correct_nodes=expected_len,
                    expected_nodes=expected_len,
                )
            )
        else:
            # Must not contain extra committed inputs after the first wrong node
            if mismatch_at != len(recalled) - 1:
                raise EchoValidationError(
                    "invalid_recall_sequence",
                    f"Round {idx} contains extra nodes after mismatch at index {mismatch_at}.",
                )
            total_correct_nodes += mismatch_at
            round_outcomes.append(
                EchoRoundOutcome(
                    round_index=idx,
                    status="missed",
                    correct_nodes=mismatch_at,
                    expected_nodes=expected_len,
                )
            )

    earned_stars, normalized_score = score_echo_rounds(successful_rounds)
    recall_accuracy_pct = (
        round((total_correct_nodes / total_expected_nodes) * 100)
        if total_expected_nodes > 0
        else 0
    )

    return EchoValidationOutcome(
        challenge_id=spec.challenge_id,
        config_version=spec.config_version,
        elapsed_ms=elapsed_ms,
        successful_rounds=successful_rounds,
        total_rounds=expected_round_count,
        total_correct_nodes=total_correct_nodes,
        total_expected_nodes=total_expected_nodes,
        recall_accuracy_pct=recall_accuracy_pct,
        longest_sequence=longest_sequence,
        earned_stars=earned_stars,
        normalized_score=normalized_score,
        rounds=tuple(round_outcomes),
    )
