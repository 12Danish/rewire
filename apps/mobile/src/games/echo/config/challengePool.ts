import { EchoChallengeSet } from '../engine/types';
import { ECHO_CONFIG_VERSION, ECHO_LAYOUT_ID } from './echoConfig';

/**
 * Curated, versioned pool of 6 three-round Echo challenges (lengths 3, 5, 7).
 * Every consecutive segment maintains generous geometric clearance from all
 * unrelated nodes so continuous finger traces never cause accidental collisions.
 *
 * Mirrored identically in apps/api/app/services/echo_validator.py for
 * deterministic, zero-round-trip authoritative backend validation.
 */
export const ECHO_CHALLENGE_POOL: readonly EchoChallengeSet[] = [
  {
    challengeId: 'echo_set_01',
    configVersion: ECHO_CONFIG_VERSION,
    layoutId: ECHO_LAYOUT_ID,
    rounds: [
      ['n0', 'n4', 'n2'],
      ['n3', 'n1', 'n5', 'n7', 'n6'],
      ['n6', 'n3', 'n0', 'n1', 'n4', 'n5', 'n8'],
    ],
  },
  {
    challengeId: 'echo_set_02',
    configVersion: ECHO_CONFIG_VERSION,
    layoutId: ECHO_LAYOUT_ID,
    rounds: [
      ['n6', 'n4', 'n5'],
      ['n2', 'n1', 'n3', 'n7', 'n8'],
      ['n0', 'n3', 'n6', 'n7', 'n4', 'n2', 'n5'],
    ],
  },
  {
    challengeId: 'echo_set_03',
    configVersion: ECHO_CONFIG_VERSION,
    layoutId: ECHO_LAYOUT_ID,
    rounds: [
      ['n1', 'n5', 'n7'],
      ['n0', 'n4', 'n3', 'n6', 'n7'],
      ['n8', 'n5', 'n2', 'n1', 'n0', 'n4', 'n6'],
    ],
  },
  {
    challengeId: 'echo_set_04',
    configVersion: ECHO_CONFIG_VERSION,
    layoutId: ECHO_LAYOUT_ID,
    rounds: [
      ['n3', 'n1', 'n4'],
      ['n8', 'n7', 'n4', 'n1', 'n2'],
      ['n2', 'n5', 'n8', 'n7', 'n6', 'n3', 'n1'],
    ],
  },
  {
    challengeId: 'echo_set_05',
    configVersion: ECHO_CONFIG_VERSION,
    layoutId: ECHO_LAYOUT_ID,
    rounds: [
      ['n2', 'n4', 'n7'],
      ['n6', 'n3', 'n1', 'n2', 'n5'],
      ['n7', 'n6', 'n3', 'n0', 'n4', 'n5', 'n2'],
    ],
  },
  {
    challengeId: 'echo_set_06',
    configVersion: ECHO_CONFIG_VERSION,
    layoutId: ECHO_LAYOUT_ID,
    rounds: [
      ['n7', 'n4', 'n0'],
      ['n1', 'n0', 'n3', 'n4', 'n8'],
      ['n5', 'n2', 'n1', 'n4', 'n3', 'n6', 'n7'],
    ],
  },
] as const;

export const ECHO_CHALLENGES_BY_ID: Readonly<Record<string, EchoChallengeSet>> =
  ECHO_CHALLENGE_POOL.reduce<Record<string, EchoChallengeSet>>((acc, set) => {
    acc[set.challengeId] = set;
    return acc;
  }, {});

export function selectEchoChallenge(playIndex = 0): EchoChallengeSet {
  const safeIndex = Math.abs(Math.floor(playIndex)) % ECHO_CHALLENGE_POOL.length;
  return ECHO_CHALLENGE_POOL[safeIndex];
}
