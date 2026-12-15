from dataclasses import dataclass

SCORING_VERSION = 1
# Version of the skill score formula. Saved snapshots from an older formula are
# ignored and rebuilt, so scores are only ever compared like for like.
PROFILE_VERSION = 2

COGNITIVE_DIMENSIONS: tuple[str, ...] = (
    "logical_reasoning",
    "problem_solving",
    "focus_attention",
    "working_memory",
    "critical_thinking",
    "creative_thinking",
)


@dataclass(frozen=True)
class DimensionMeta:
    key: str
    name: str
    short_label: str
    description: str


DIMENSION_META: dict[str, DimensionMeta] = {
    "logical_reasoning": DimensionMeta(
        key="logical_reasoning",
        name="Logical Reasoning",
        short_label="Reasoning",
        description="Deduction, induction, pattern recognition, and multi-step inference.",
    ),
    "problem_solving": DimensionMeta(
        key="problem_solving",
        name="Problem Solving",
        short_label="Problem Solving",
        description="Constraint decomposition, strategy selection, and structured decision-making.",
    ),
    "focus_attention": DimensionMeta(
        key="focus_attention",
        name="Focus & Attention",
        short_label="Focus",
        description="Selective attention, impulse suppression, and filtering distractions.",
    ),
    "working_memory": DimensionMeta(
        key="working_memory",
        name="Working Memory",
        short_label="Memory",
        description="Holding and updating active rules, clues, and sequences in mind.",
    ),
    "critical_thinking": DimensionMeta(
        key="critical_thinking",
        name="Critical Thinking",
        short_label="Critical Thinking",
        description="Spotting hidden assumptions, weighing evidence, and testing opposing arguments.",
    ),
    "creative_thinking": DimensionMeta(
        key="creative_thinking",
        name="Creative Thinking",
        short_label="Creativity",
        description="Lateral reframing, generating alternatives, and connecting ideas independently.",
    ),
}

DIFFICULTY_MULTIPLIERS: dict[str, float] = {
    "beginner": 1.00,
    "easy": 1.25,
    "medium": 1.50,
    "hard": 1.75,
    "expert": 2.00,
}


@dataclass(frozen=True)
class CoverageConfig:
    min_exercises: int = 1
    min_exposure: float = 0.10
    min_weight: float = 0.10
    prior_exposure: float = 0.45  # how much evidence the starting point counts as


DEFAULT_COVERAGE_CONFIG = CoverageConfig()

# Used when someone hasn't answered the starting questions yet
DEFAULT_STARTING_SCORE = 42
# Skills covered by the area a person says feels rustiest start this much lower
RUSTY_SKILL_PENALTY = 8
RUSTY_SKILLS: dict[str, tuple[str, ...]] = {
    "focus": ("focus_attention", "critical_thinking"),
    "logic": ("logical_reasoning", "problem_solving"),
    "synthesis": ("creative_thinking",),
}


@dataclass(frozen=True)
class ExerciseMetaSpec:
    exercise_id: str
    chapter_id: str
    stage_number: int
    title: str
    difficulty: str
    max_stars: int
    base_cognitive_points: int
    cognitive_weights: dict[str, float]
    metadata_version: int = 1
    scoring_version: int = SCORING_VERSION


def validate_exercise_metadata(spec: ExerciseMetaSpec) -> None:
    if not spec.exercise_id or not spec.exercise_id.strip():
        raise ValueError("exercise_id must be a non-empty string")
    if spec.difficulty not in DIFFICULTY_MULTIPLIERS:
        raise ValueError(f"Unsupported difficulty '{spec.difficulty}' on {spec.exercise_id}")
    if spec.max_stars <= 0:
        raise ValueError(f"max_stars must be > 0 on {spec.exercise_id}")
    if spec.base_cognitive_points < 0:
        raise ValueError(f"base_cognitive_points must be >= 0 on {spec.exercise_id}")

    weight_keys = set(spec.cognitive_weights.keys())
    expected_keys = set(COGNITIVE_DIMENSIONS)
    if weight_keys != expected_keys:
        raise ValueError(
            f"cognitive_weights for {spec.exercise_id} must contain exact keys {expected_keys}"
        )

    for dim, val in spec.cognitive_weights.items():
        if val < 0.0:
            raise ValueError(f"Negative cognitive weight on {spec.exercise_id}.{dim}: {val}")

    total = sum(spec.cognitive_weights.values())
    if abs(total - 1.0) > 1e-6:
        raise ValueError(
            f"cognitive_weights for {spec.exercise_id} must sum to 1.0 (got {total:.6f})"
        )


EXERCISE_METADATA_SEED: tuple[ExerciseMetaSpec, ...] = (
    # Stage 1: circuit. (4x4 spatial mental rotation & goal-directed path planning)
    ExerciseMetaSpec(
        exercise_id="circuit_001",
        chapter_id="chapter_01",
        stage_number=1,
        title="circuit.",
        difficulty="beginner",
        max_stars=3,
        base_cognitive_points=100,
        cognitive_weights={
            "logical_reasoning": 0.25,
            "problem_solving": 0.35,
            "focus_attention": 0.10,
            "working_memory": 0.20,
            "critical_thinking": 0.00,
            "creative_thinking": 0.10,
        },
        metadata_version=1,
        scoring_version=SCORING_VERSION,
    ),
    # Stage 2: echo. (spatial sequence memory & multisensory constellation tracing)
    ExerciseMetaSpec(
        exercise_id="echo_001",
        chapter_id="chapter_01",
        stage_number=2,
        title="echo.",
        difficulty="easy",
        max_stars=3,
        base_cognitive_points=100,
        cognitive_weights={
            "logical_reasoning": 0.15,
            "problem_solving": 0.10,
            "focus_attention": 0.30,
            "working_memory": 0.45,
            "critical_thinking": 0.00,
            "creative_thinking": 0.00,
        },
        metadata_version=1,
        scoring_version=SCORING_VERSION,
    ),
    # Stage 3: First-Principles Reframe (system bottlenecks & novel strategic reframing)
    ExerciseMetaSpec(
        exercise_id="first_principles_001",
        chapter_id="chapter_01",
        stage_number=3,
        title="First-Principles Reframe",
        difficulty="medium",
        max_stars=3,
        base_cognitive_points=100,
        cognitive_weights={
            "logical_reasoning": 0.10,
            "problem_solving": 0.35,
            "focus_attention": 0.00,
            "working_memory": 0.00,
            "critical_thinking": 0.20,
            "creative_thinking": 0.35,
        },
        metadata_version=1,
        scoring_version=SCORING_VERSION,
    ),
    # Stage 4: Adversarial Steelmanning (evaluating strongest counter-arguments cleanly)
    ExerciseMetaSpec(
        exercise_id="steelman_001",
        chapter_id="chapter_01",
        stage_number=4,
        title="Adversarial Steelmanning",
        difficulty="hard",
        max_stars=3,
        base_cognitive_points=100,
        cognitive_weights={
            "logical_reasoning": 0.20,
            "problem_solving": 0.00,
            "focus_attention": 0.15,
            "working_memory": 0.00,
            "critical_thinking": 0.50,
            "creative_thinking": 0.15,
        },
        metadata_version=1,
        scoring_version=SCORING_VERSION,
    ),
    # Stage 5: Second-Order Consequence Map (tracing downstream system effects & incentive loops)
    ExerciseMetaSpec(
        exercise_id="consequences_001",
        chapter_id="chapter_01",
        stage_number=5,
        title="Second-Order Consequence Map",
        difficulty="hard",
        max_stars=3,
        base_cognitive_points=100,
        cognitive_weights={
            "logical_reasoning": 0.25,
            "problem_solving": 0.35,
            "focus_attention": 0.00,
            "working_memory": 0.00,
            "critical_thinking": 0.25,
            "creative_thinking": 0.15,
        },
        metadata_version=1,
        scoring_version=SCORING_VERSION,
    ),
)

for _spec in EXERCISE_METADATA_SEED:
    validate_exercise_metadata(_spec)

EXERCISE_BY_STAGE: dict[int, ExerciseMetaSpec] = {
    s.stage_number: s for s in EXERCISE_METADATA_SEED
}
LEGACY_EXERCISE_ID_ALIASES: dict[str, str] = {
    "signal_001": "circuit_001",
    "deduction_001": "echo_001",
}
EXERCISE_BY_ID: dict[str, ExerciseMetaSpec] = {
    s.exercise_id: s for s in EXERCISE_METADATA_SEED
}
for _legacy_id, _canonical_id in LEGACY_EXERCISE_ID_ALIASES.items():
    if _canonical_id in EXERCISE_BY_ID:
        EXERCISE_BY_ID[_legacy_id] = EXERCISE_BY_ID[_canonical_id]


@dataclass(frozen=True)
class AchievementSeedSpec:
    id: str
    name: str
    description: str
    condition_type: str
    threshold: int
    icon_key: str
    display_order: int
    version: int = 1


ACHIEVEMENT_SEED: tuple[AchievementSeedSpec, ...] = (
    AchievementSeedSpec(
        id="first_steps",
        name="First Steps",
        description="Complete your first cognitive workout.",
        condition_type="workouts_completed",
        threshold=1,
        icon_key="sparkles",
        display_order=1,
    ),
    AchievementSeedSpec(
        id="awakened",
        name="Awakened",
        description="Complete all stages in Chapter 1, The Awakening.",
        condition_type="chapter_completed",
        threshold=1,
        icon_key="compass",
        display_order=2,
    ),
    AchievementSeedSpec(
        id="sharp_mind",
        name="Sharp Mind",
        description="Earn maximum stars on 10 unique exercises.",
        condition_type="max_star_unique_exercises",
        threshold=10,
        icon_key="star",
        display_order=3,
    ),
    AchievementSeedSpec(
        id="on_fire",
        name="On Fire",
        description="Maintain a 7-day active training streak.",
        condition_type="streak_days",
        threshold=7,
        icon_key="flame",
        display_order=4,
    ),
    AchievementSeedSpec(
        id="mind_architect",
        name="Mind Architect",
        description="Complete 50 unique cognitive exercises.",
        condition_type="unique_exercises_completed",
        threshold=50,
        icon_key="layers",
        display_order=5,
    ),
    AchievementSeedSpec(
        id="balanced_mind",
        name="Balanced Mind",
        description="Reach 70+ proficiency across all six cognitive dimensions.",
        condition_type="all_dimensions_min_proficiency",
        threshold=70,
        icon_key="radar",
        display_order=6,
    ),
    AchievementSeedSpec(
        id="power_surge",
        name="Power Surge",
        description="Earn 1,000 total XP across your training.",
        condition_type="total_xp",
        threshold=1000,
        icon_key="zap",
        display_order=7,
    ),
    AchievementSeedSpec(
        id="unbreakable",
        name="Unbreakable",
        description="Maintain a 30-day active training streak.",
        condition_type="streak_days",
        threshold=30,
        icon_key="shield",
        display_order=8,
    ),
    AchievementSeedSpec(
        id="mastermind",
        name="Mastermind",
        description="Earn maximum stars on 100 unique exercises.",
        condition_type="max_star_unique_exercises",
        threshold=100,
        icon_key="crown",
        display_order=9,
    ),
)
