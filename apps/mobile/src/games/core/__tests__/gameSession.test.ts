import {
  abandonGameSession,
  beginSessionCompletion,
  createGameSession,
  dismissSessionTutorial,
  finalizeSessionCompletion,
  formatElapsedClock,
  getActiveElapsedMs,
  pauseGameSession,
  restartGameSession,
  resumeGameSession,
} from '../gameSession';
import { assertEqual, runSuite } from './testRunner';

runSuite('GameSession', [
  {
    name: 'session lifecycle transitions, tutorial dismissal, and single-fire completion',
    run: () => {
      const s0 = createGameSession({
        sessionId: 'sess-1',
        stageNumber: 1,
        gameType: 'circuit',
        puzzleId: 'circuit_001',
        puzzleVersion: 1,
        showTutorial: true,
        nowMs: 1000,
      });
      assertEqual(s0.lifecycle, 'tutorial');
      assertEqual(getActiveElapsedMs(s0, 3500), 2500);

      const s1 = dismissSessionTutorial(s0);
      assertEqual(s1.lifecycle, 'playing');

      const c1 = beginSessionCompletion(s1, 6000);
      assertEqual(c1.accepted, true);
      assertEqual(c1.elapsedMs, 5000);
      assertEqual(c1.session.lifecycle, 'completing');
      assertEqual(c1.session.completionCommitted, true);

      // Duplicate completion attempt must be rejected
      const c2 = beginSessionCompletion(c1.session, 8000);
      assertEqual(c2.accepted, false);
      assertEqual(c2.elapsedMs, 5000);

      const done = finalizeSessionCompletion(c1.session);
      assertEqual(done.lifecycle, 'completed');
      assertEqual(getActiveElapsedMs(done, 99999), 5000);
    },
  },
  {
    name: 'pause and resume exclude backgrounded time from active elapsed duration',
    run: () => {
      const s0 = createGameSession({
        sessionId: 'sess-2',
        stageNumber: 1,
        gameType: 'circuit',
        puzzleId: 'circuit_001',
        puzzleVersion: 1,
        showTutorial: false,
        nowMs: 1000,
      });

      const paused = pauseGameSession(s0, 5000);
      assertEqual(paused.isPaused, true);
      assertEqual(getActiveElapsedMs(paused, 65000), 4000);

      const resumed = resumeGameSession(paused, 65000);
      assertEqual(resumed.isPaused, false);
      assertEqual(getActiveElapsedMs(resumed, 68000), 7000);
    },
  },
  {
    name: 'restart mints a fresh session ID and resets timer and completion guard',
    run: () => {
      const s0 = createGameSession({
        sessionId: 'sess-old',
        stageNumber: 1,
        gameType: 'circuit',
        puzzleId: 'circuit_001',
        puzzleVersion: 1,
        showTutorial: false,
        nowMs: 1000,
      });
      const abandoned = abandonGameSession(s0, 4000);
      assertEqual(abandoned.lifecycle, 'abandoned');
      assertEqual(getActiveElapsedMs(abandoned, 9000), 3000);

      const fresh = restartGameSession(abandoned, 'sess-new', 10000, false);
      assertEqual(fresh.sessionId, 'sess-new');
      assertEqual(fresh.lifecycle, 'playing');
      assertEqual(fresh.completionCommitted, false);
      assertEqual(getActiveElapsedMs(fresh, 12500), 2500);
      assertEqual(formatElapsedClock(65000), '1:05');
    },
  },
]);
