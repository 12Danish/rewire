from dataclasses import dataclass

from app.services.cognitive_catalog import (
    COGNITIVE_DIMENSIONS,
    CoverageConfig,
    DEFAULT_COVERAGE_CONFIG,
    DEFAULT_STARTING_SCORE,
    DIFFICULTY_MULTIPLIERS,
    DIMENSION_META,
    ExerciseMetaSpec,
    RUSTY_SKILL_PENALTY,
    RUSTY_SKILLS,
)


@dataclass(frozen=True)
class BestPerfInput:
    exercise_id: str
    best_stars: int
    max_stars: int | None = None
    difficulty: str | None = None


@dataclass(frozen=True)
class DimensionProficiency:
    dimension: str
    name: str
    short_label: str
    description: str
    score: float
    assessed: bool
    exercise_count: int
    min_exercises: int
    exposure: float
    min_exposure: float


@dataclass(frozen=True)
class ProficiencyProfile:
    dimensions: dict[str, DimensionProficiency]
    scores_map: dict[str, float]
    coverage_map: dict[str, dict]
    assessed_count: int

    @property
    def assessed_scores(self) -> list[int]:
        """Scores backed by at least one completed exercise."""
        return [round(d.score) for d in self.dimensions.values() if d.assessed]


def score_to_stars(score: int, max_stars: int = 3) -> int:
    if max_stars <= 0:
        raise ValueError("max_stars must be > 0")
    if score <= 0:
        return 0
    if score >= 75:
        return max_stars
    if score > 30:
        return max(1, round(max_stars * 2 / 3))
    return 1


def compute_training_points(
    base_points: int,
    earned_stars: int,
    max_stars: int,
    difficulty: str,
    weights: dict[str, float],
) -> tuple[float, dict[str, float]]:
    if max_stars <= 0:
        raise ValueError("max_stars must be > 0")
    if earned_stars < 0 or earned_stars > max_stars:
        raise ValueError(f"earned_stars ({earned_stars}) must be between 0 and {max_stars}")
    if base_points < 0:
        raise ValueError("base_cognitive_points must be >= 0")
    if difficulty not in DIFFICULTY_MULTIPLIERS:
        raise ValueError(f"Unsupported difficulty '{difficulty}'")

    for dim in COGNITIVE_DIMENSIONS:
        w = weights.get(dim, 0.0)
        if w < 0.0:
            raise ValueError(f"Negative weight for dimension '{dim}'")
    if abs(sum(weights.get(d, 0.0) for d in COGNITIVE_DIMENSIONS) - 1.0) > 1e-6:
        raise ValueError("Exercise cognitive weights must sum to 1.0")

    performance_ratio = earned_stars / max_stars
    difficulty_multiplier = DIFFICULTY_MULTIPLIERS[difficulty]
    total_points = base_points * performance_ratio * difficulty_multiplier

    by_dimension = {
        dim: total_points * weights[dim]
        for dim in COGNITIVE_DIMENSIONS
    }
    return total_points, by_dimension


def compute_incremental_delta(
    previous_best_total: float,
    candidate_total: float,
    weights: dict[str, float],
) -> tuple[float, dict[str, float]]:
    delta_total = max(0.0, candidate_total - max(0.0, previous_best_total))
    if delta_total <= 1e-9:
        return 0.0, {dim: 0.0 for dim in COGNITIVE_DIMENSIONS}

    delta_by_dimension = {
        dim: delta_total * weights[dim]
        for dim in COGNITIVE_DIMENSIONS
    }
    return delta_total, delta_by_dimension


def compute_starting_scores(
    baseline_score: int | None, weakest_pillar: str | None
) -> dict[str, float]:
    """Starting score per skill, from the answers to the starting questions."""
    base = DEFAULT_STARTING_SCORE if baseline_score is None else baseline_score
    rusty = RUSTY_SKILLS.get(weakest_pillar or "", ())
    return {
        dim: float(max(0, min(100, base - (RUSTY_SKILL_PENALTY if dim in rusty else 0))))
        for dim in COGNITIVE_DIMENSIONS
    }


def compute_proficiency_profile(
    best_records: list[BestPerfInput],
    metadata_by_id: dict[str, ExerciseMetaSpec],
    starting_scores: dict[str, float],
    coverage_config: CoverageConfig = DEFAULT_COVERAGE_CONFIG,
) -> ProficiencyProfile:
    """
    Each skill is a weighted average of its starting point and the best result on
    every completed exercise that trains it:

        (prior * start + sum(weight * difficulty * 100 * stars / max_stars))
        / (prior + sum(weight * difficulty))

    With no relevant exercise the score is the starting point and `assessed` is False.
    """
    # Deduplicate by unique exercise_id keeping best normalized performance
    deduped: dict[str, tuple[BestPerfInput, float, float, ExerciseMetaSpec]] = {}
    for rec in best_records:
        meta = metadata_by_id.get(rec.exercise_id)
        if meta is None:
            raise ValueError(f"Missing cognitive metadata for '{rec.exercise_id}'")

        eff_max = rec.max_stars if rec.max_stars is not None else meta.max_stars
        eff_diff = rec.difficulty if rec.difficulty is not None else meta.difficulty
        if eff_max <= 0:
            raise ValueError(f"Invalid max_stars ({eff_max}) for '{rec.exercise_id}'")
        if rec.best_stars < 0 or rec.best_stars > eff_max:
            raise ValueError(
                f"Invalid earned_stars ({rec.best_stars}/{eff_max}) for '{rec.exercise_id}'"
            )
        if eff_diff not in DIFFICULTY_MULTIPLIERS:
            raise ValueError(f"Unsupported difficulty '{eff_diff}' for '{rec.exercise_id}'")

        # Zero-star records are non-passing and excluded from cognitive mastery
        if rec.best_stars == 0:
            continue

        perf_ratio = rec.best_stars / eff_max
        diff_mult = DIFFICULTY_MULTIPLIERS[eff_diff]

        prev = deduped.get(rec.exercise_id)
        if prev is None or perf_ratio > prev[1]:
            deduped[rec.exercise_id] = (rec, perf_ratio, diff_mult, meta)

    dimensions: dict[str, DimensionProficiency] = {}
    scores_map: dict[str, float] = {}
    coverage_map: dict[str, dict] = {}
    assessed_count = 0

    for dim in COGNITIVE_DIMENSIONS:
        meta_info = DIMENSION_META[dim]
        numerator = 0.0
        denominator = 0.0
        exercise_count = 0

        for _, perf_ratio, diff_mult, ex_meta in deduped.values():
            w = ex_meta.cognitive_weights.get(dim, 0.0)
            if w <= 0.0:
                continue
            numerator += w * diff_mult * perf_ratio
            denominator += w * diff_mult
            if w >= coverage_config.min_weight:
                exercise_count += 1

        exposure = round(denominator, 4)
        start = starting_scores[dim]
        prior = max(0.0, coverage_config.prior_exposure)
        total = denominator + prior
        blended = (100.0 * numerator + prior * start) / total if total > 0.0 else start
        score = round(max(0.0, min(100.0, blended)), 1)

        assessed = (
            denominator > 0.0
            and exercise_count >= coverage_config.min_exercises
            and exposure + 1e-9 >= coverage_config.min_exposure
        )
        if assessed:
            assessed_count += 1

        dimensions[dim] = DimensionProficiency(
            dimension=dim,
            name=meta_info.name,
            short_label=meta_info.short_label,
            description=meta_info.description,
            score=score,
            assessed=assessed,
            exercise_count=exercise_count,
            min_exercises=coverage_config.min_exercises,
            exposure=exposure,
            min_exposure=coverage_config.min_exposure,
        )
        scores_map[dim] = score
        coverage_map[dim] = {
            "assessed": assessed,
            "exercise_count": exercise_count,
            "min_exercises": coverage_config.min_exercises,
            "exposure": exposure,
            "min_exposure": coverage_config.min_exposure,
            "starting_score": start,
        }

    return ProficiencyProfile(
        dimensions=dimensions,
        scores_map=scores_map,
        coverage_map=coverage_map,
        assessed_count=assessed_count,
    )


def generate_cognitive_insight(
    current_scores: dict[str, float | None],
    previous_scores: dict[str, float | None] | None,
    coverage_map: dict[str, dict],
) -> str | None:
    assessed_dims = [
        (d, current_scores[d])
        for d in COGNITIVE_DIMENSIONS
        if coverage_map[d]["assessed"]
    ]
    if not assessed_dims:
        return None

    # Prefer highlighting the biggest positive weekly improvement if available
    if previous_scores:
        best_gain_dim = None
        best_gain = 0.0
        for dim, cur in assessed_dims:
            prev = previous_scores.get(dim)
            if cur is not None and prev is not None:
                diff = cur - prev
                if diff > best_gain + 1e-6:
                    best_gain = diff
                    best_gain_dim = dim
        if best_gain_dim is not None and best_gain >= 1.0:
            label = DIMENSION_META[best_gain_dim].short_label
            return f"Your {label} score improved by +{round(best_gain)} points compared to your earlier snapshot."

    # Next point out a skill no completed exercise has trained yet
    unassessed = [d for d in COGNITIVE_DIMENSIONS if not coverage_map[d]["assessed"]]
    if unassessed:
        target = DIMENSION_META[unassessed[0]].name
        return f"{target} stays at your starting point until you complete a game that trains it."

    # Otherwise check balance vs strongest skill
    vals = [v for _, v in assessed_dims if v is not None]
    strongest_dim, strongest_val = max(assessed_dims, key=lambda x: x[1] or 0.0)
    weakest_val = min(vals) if vals else 0.0
    if strongest_val is not None and (strongest_val - weakest_val) <= 10.0:
        return "You are building a balanced cognitive profile across all six dimensions."

    strongest_label = DIMENSION_META[strongest_dim].short_label
    return f"{strongest_label} is currently your strongest assessed skill."
