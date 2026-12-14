import {
  assertDeepEqual,
  assertEqual,
  runSuite,
} from '../../../core/__tests__/testRunner';
import { ECHO_CHALLENGE_POOL, selectEchoChallenge } from '../../config/challengePool';
import {
  CONSTELLATION_V1_NODES,
  buildCurvedSegment,
  evalQuadraticPoint,
} from '../../config/constellationLayouts';
import { ECHO_CONFIG, ECHO_ROUNDS_CONFIG } from '../../config/echoConfig';
import { scoreEchoStage } from '../scoring';
import { EchoNodeId, EchoRoundResult } from '../types';
import {
  validateEchoChallengeSet,
  validateEchoSequence,
} from '../validateSequence';

runSuite('EchoEngine', [
  {
    name: 'constellation layout has 9 distinct nodes with >= 0.28 normalized separation and valid pitch bounds',
    run: () => {
      assertEqual(CONSTELLATION_V1_NODES.length, 9, 'node count');
      for (let i = 0; i < CONSTELLATION_V1_NODES.length; i += 1) {
        const a = CONSTELLATION_V1_NODES[i];
        assertEqual(a.nx >= 0.12 && a.nx <= 0.88, true, `${a.id} nx in bounds`);
        assertEqual(a.ny >= 0.12 && a.ny <= 0.88, true, `${a.id} ny in bounds`);
        assertEqual(
          a.playbackRate >= 0.5 && a.playbackRate <= 2.0,
          true,
          `${a.id} rate within expo-audio mobile bounds`
        );
        for (let j = i + 1; j < CONSTELLATION_V1_NODES.length; j += 1) {
          const b = CONSTELLATION_V1_NODES[j];
          const dist = Math.hypot(a.nx - b.nx, a.ny - b.ny);
          assertEqual(
            dist >= 0.28,
            true,
            `pair ${a.id}-${b.id} distance ${dist.toFixed(3)} >= 0.28`
          );
        }
      }
    },
  },
  {
    name: 'all 6 curated challenge sets pass length, uniqueness, and non-intersection geometry validation',
    run: () => {
      assertEqual(ECHO_CHALLENGE_POOL.length, 6, 'pool size');
      for (const challenge of ECHO_CHALLENGE_POOL) {
        const res = validateEchoChallengeSet(challenge);
        assertEqual(
          res.valid,
          true,
          `${challenge.challengeId} issues: ${res.issues.map((i) => i.message).join(' | ')}`
        );
        assertEqual(challenge.rounds[0].length, ECHO_ROUNDS_CONFIG[0].sequenceLength);
        assertEqual(challenge.rounds[1].length, ECHO_ROUNDS_CONFIG[1].sequenceLength);
        assertEqual(challenge.rounds[2].length, ECHO_ROUNDS_CONFIG[2].sequenceLength);
      }
      assertEqual(selectEchoChallenge(0).challengeId, 'echo_set_01');
      assertEqual(selectEchoChallenge(6).challengeId, 'echo_set_01');
      assertEqual(selectEchoChallenge(7).challengeId, 'echo_set_02');
    },
  },
  {
    name: 'sequence validator rejects wrong lengths, repeated nodes, and collinear chord collisions',
    run: () => {
      const badLen = validateEchoSequence(['n0', 'n1'], 3);
      assertEqual(badLen.valid, false, 'short sequence rejected');
      assertEqual(badLen.issues[0].code, 'invalid_length');

      const badDup = validateEchoSequence(['n0', 'n4', 'n0'], 3);
      assertEqual(badDup.valid, false, 'duplicate node rejected');
      assertEqual(
        badDup.issues.some((i) => i.code === 'duplicate_node'),
        true
      );

      // n0 -> n8 cuts directly through center node n4
      const badCollision = validateEchoSequence(['n0', 'n8', 'n5'], 3);
      assertEqual(badCollision.valid, false, 'chord collision rejected');
      assertEqual(
        badCollision.issues.some((i) => i.code === 'chord_collision'),
        true
      );
    },
  },
  {
    name: 'curved segment geometry starts and ends at exact node centers',
    run: () => {
      const seg = buildCurvedSegment({ x: 50, y: 80 }, { x: 250, y: 180 }, 1);
      const start = evalQuadraticPoint(seg.from, seg.control, seg.to, 0);
      const end = evalQuadraticPoint(seg.from, seg.control, seg.to, 1);
      assertDeepEqual(start, { x: 50, y: 80 });
      assertDeepEqual(end, { x: 250, y: 180 });
      assertEqual(seg.lengthEstimate > 200, true, 'positive arc length');
    },
  },
  {
    name: 'scoring maps 3/2/1/0 restored rounds to exact Rewire star thresholds and accurate recall pct',
    run: () => {
      const makeRound = (
        idx: number,
        expected: readonly EchoNodeId[],
        status: 'restored' | 'missed',
        correctCount: number
      ): EchoRoundResult => ({
        roundIndex: idx,
        expectedNodes: expected,
        recalledNodes: expected.slice(0, correctCount),
        status,
        correctNodeCount: correctCount,
        expectedNodeCount: expected.length,
      });

      const r1Exp: readonly EchoNodeId[] = ['n0', 'n4', 'n2'];
      const r2Exp: readonly EchoNodeId[] = ['n3', 'n1', 'n5', 'n7', 'n6'];
      const r3Exp: readonly EchoNodeId[] = ['n6', 'n3', 'n0', 'n1', 'n4', 'n5', 'n8'];

      // 3/3 restored -> 3 stars, 100 score, 100% accuracy, longest = 7
      const s3 = scoreEchoStage([
        makeRound(0, r1Exp, 'restored', 3),
        makeRound(1, r2Exp, 'restored', 5),
        makeRound(2, r3Exp, 'restored', 7),
      ]);
      assertEqual(s3.earnedStars, 3);
      assertEqual(s3.normalizedScore, 100);
      assertEqual(s3.recallAccuracyPct, 100);
      assertEqual(s3.longestSequence, 7);
      assertEqual(s3.passed, true);

      // 2/3 restored (failed R3 after 3 correct nodes) -> 2 stars, 67 score, 11/15 = 73%, longest = 5
      const s2 = scoreEchoStage([
        makeRound(0, r1Exp, 'restored', 3),
        makeRound(1, r2Exp, 'restored', 5),
        makeRound(2, r3Exp, 'missed', 3),
      ]);
      assertEqual(s2.earnedStars, 2);
      assertEqual(s2.normalizedScore, 67);
      assertEqual(s2.recallAccuracyPct, 73);
      assertEqual(s2.longestSequence, 5);
      assertEqual(s2.passed, true);

      // 1/3 restored -> 1 star, 30 score, longest = 3
      const s1 = scoreEchoStage([
        makeRound(0, r1Exp, 'restored', 3),
        makeRound(1, r2Exp, 'missed', 1),
        makeRound(2, r3Exp, 'missed', 0),
      ]);
      assertEqual(s1.earnedStars, 1);
      assertEqual(s1.normalizedScore, 30);
      assertEqual(s1.recallAccuracyPct, 27);
      assertEqual(s1.longestSequence, 3);
      assertEqual(s1.passed, true);

      // 0/3 restored -> 0 stars, 0 score, not passed, longest = 0
      const s0 = scoreEchoStage([
        makeRound(0, r1Exp, 'missed', 1),
        makeRound(1, r2Exp, 'missed', 0),
        makeRound(2, r3Exp, 'missed', 2),
      ]);
      assertEqual(s0.earnedStars, 0);
      assertEqual(s0.normalizedScore, 0);
      assertEqual(s0.recallAccuracyPct, 20);
      assertEqual(s0.longestSequence, 0);
      assertEqual(s0.passed, false);

      // Config integrity check
      assertEqual(ECHO_CONFIG.totalRounds, 3);
    },
  },
]);
