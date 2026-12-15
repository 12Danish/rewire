"""Small in-memory abuse guards.

State is per process: it is a cheap first line of defence. Limits that must
hold across instances (codes per email, code lockout) are enforced in the DB.
"""

import time
from collections import OrderedDict, deque
from collections.abc import Hashable


class SlidingWindowCounter:
    """Counts events per key inside a time window, with bounded memory."""

    def __init__(self, window_seconds: float, max_keys: int = 10_000) -> None:
        self._window = window_seconds
        self._max_keys = max_keys
        self._events: OrderedDict[Hashable, deque[float]] = OrderedDict()

    def hit(self, key: Hashable) -> int:
        """Record one event and return how many are inside the window."""
        now = time.monotonic()
        events = self._events.setdefault(key, deque())
        self._events.move_to_end(key)
        while events and events[0] <= now - self._window:
            events.popleft()
        events.append(now)
        while len(self._events) > self._max_keys:
            self._events.popitem(last=False)
        return len(events)

    def clear(self, key: Hashable) -> None:
        self._events.pop(key, None)
