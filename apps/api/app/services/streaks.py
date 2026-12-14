from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


@dataclass(frozen=True)
class WeekDayActivity:
    date: str
    day_label: str
    xp: int
    status: str  # "completed" | "today" | "missed" | "future"
    is_today: bool
    is_future: bool


@dataclass(frozen=True)
class StreakSummary:
    current_streak: int
    longest_streak: int
    checkin_dates: list[str]
    week_days: list[WeekDayActivity]
    week_total_xp: int


def resolve_timezone(tz_name: str | None) -> ZoneInfo | timezone:
    if not tz_name:
        return timezone.utc
    try:
        return ZoneInfo(tz_name.strip())
    except (ZoneInfoNotFoundError, ValueError):
        return timezone.utc


def compute_streaks(
    events: list[tuple[datetime, int]],
    tz_name: str | None = "UTC",
    now: datetime | None = None,
) -> StreakSummary:
    tz = resolve_timezone(tz_name)
    ref_now = now if now is not None else datetime.now(timezone.utc)
    if ref_now.tzinfo is None:
        ref_now = ref_now.replace(tzinfo=timezone.utc)
    today_local = ref_now.astimezone(tz).date()

    xp_by_day: dict[date, int] = {}
    unique_days: set[date] = set()

    for completed_at, xp in events:
        ts = completed_at
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        local_day = ts.astimezone(tz).date()
        unique_days.add(local_day)
        xp_by_day[local_day] = xp_by_day.get(local_day, 0) + max(0, xp)

    sorted_days = sorted(unique_days)
    checkin_dates = [d.isoformat() for d in sorted_days]

    # Longest streak across all local check-in days
    longest_streak = 0
    running = 0
    prev_day: date | None = None
    for d in sorted_days:
        if prev_day is not None and (d - prev_day).days == 1:
            running += 1
        else:
            running = 1
        longest_streak = max(longest_streak, running)
        prev_day = d

    # Canonical current streak anchored on today or yesterday in local tz
    current_streak = 0
    cursor = today_local
    if cursor not in unique_days:
        cursor = today_local - timedelta(days=1)
    while cursor in unique_days:
        current_streak += 1
        cursor -= timedelta(days=1)

    longest_streak = max(longest_streak, current_streak)

    # Current Monday-Sunday week days
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    monday = today_local - timedelta(days=today_local.weekday())
    week_days: list[WeekDayActivity] = []
    week_total_xp = 0

    for offset in range(7):
        d = monday + timedelta(days=offset)
        day_xp = xp_by_day.get(d, 0)
        week_total_xp += day_xp
        is_today = d == today_local
        is_future = d > today_local

        if d in unique_days:
            day_status = "completed"
        elif is_future:
            day_status = "future"
        elif is_today:
            day_status = "today"
        else:
            day_status = "missed"

        week_days.append(
            WeekDayActivity(
                date=d.isoformat(),
                day_label=day_names[offset],
                xp=day_xp,
                status=day_status,
                is_today=is_today,
                is_future=is_future,
            )
        )

    return StreakSummary(
        current_streak=current_streak,
        longest_streak=longest_streak,
        checkin_dates=checkin_dates,
        week_days=week_days,
        week_total_xp=week_total_xp,
    )
