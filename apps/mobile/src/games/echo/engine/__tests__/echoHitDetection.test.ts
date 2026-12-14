import {
  assertDeepEqual,
  assertEqual,
  runSuite,
} from '../../../core/__tests__/testRunner';
import { projectAllNodes } from '../../config/constellationLayouts';
import { getEchoGeometryRadii } from '../../config/echoConfig';
import {
  computeMagneticTrailTip,
  findCrossedNodesOnSegment,
  findNodeAtPoint,
} from '../hitDetection';
import { EchoNodeId } from '../types';

const BOARD_SIZE = 330;
const NODES = projectAllNodes(BOARD_SIZE);
const RADII = getEchoGeometryRadii(BOARD_SIZE);

runSuite('EchoHitDetection', [
  {
    name: 'findNodeAtPoint detects direct & boundary hits and ignores excluded nodes',
    run: () => {
      const n4 = NODES[4];
      assertEqual(findNodeAtPoint({ x: n4.x, y: n4.y }, NODES, RADII.hitRadius), 'n4');
      assertEqual(
        findNodeAtPoint(
          { x: n4.x + RADII.hitRadius - 1, y: n4.y },
          NODES,
          RADII.hitRadius
        ),
        'n4'
      );
      assertEqual(
        findNodeAtPoint(
          { x: n4.x + RADII.hitRadius + 3, y: n4.y },
          NODES,
          RADII.hitRadius
        ),
        null
      );

      const excluded = new Set<EchoNodeId>(['n4']);
      assertEqual(
        findNodeAtPoint({ x: n4.x, y: n4.y }, NODES, RADII.hitRadius, excluded),
        null
      );
    },
  },
  {
    name: 'fast swipe segment-to-circle intersection catches nodes jumped between pointer samples',
    run: () => {
      const n4 = NODES[4];
      // Fast swipe starts well left of n4 and ends well right of n4
      const hits = findCrossedNodesOnSegment(
        { x: n4.x - 80, y: n4.y - 4 },
        { x: n4.x + 80, y: n4.y + 4 },
        NODES,
        RADII.hitRadius
      );
      assertEqual(hits.length >= 1, true, 'detected crossed center node');
      assertEqual(hits[0].nodeId, 'n4');
    },
  },
  {
    name: 'multiple crossed nodes are returned in strict chronological movement order',
    run: () => {
      const n0 = NODES[0];
      const n8 = NODES[8];
      // Swipe from n0 through n4 to n8
      const forward = findCrossedNodesOnSegment(
        { x: n0.x, y: n0.y },
        { x: n8.x, y: n8.y },
        NODES,
        RADII.hitRadius
      );
      assertDeepEqual(
        forward.map((h) => h.nodeId),
        ['n0', 'n4', 'n8']
      );

      // Reverse swipe from n8 through n4 to n0
      const reverse = findCrossedNodesOnSegment(
        { x: n8.x, y: n8.y },
        { x: n0.x, y: n0.y },
        NODES,
        RADII.hitRadius
      );
      assertDeepEqual(
        reverse.map((h) => h.nodeId),
        ['n8', 'n4', 'n0']
      );
    },
  },
  {
    name: 'magnetic attraction is symmetrical across all unselected nodes and never leaks the answer',
    run: () => {
      const n1 = NODES[1];
      const n5 = NODES[5];
      const offset = RADII.magneticRadius * 0.5;

      const sampleNearN1 = computeMagneticTrailTip(
        { x: n1.x + offset, y: n1.y },
        NODES,
        RADII.magneticRadius
      );
      const sampleNearN5 = computeMagneticTrailTip(
        { x: n5.x + offset, y: n5.y },
        NODES,
        RADII.magneticRadius
      );

      assertEqual(sampleNearN1.hoverNodeId, 'n1');
      assertEqual(sampleNearN5.hoverNodeId, 'n5');
      // Identical offset -> identical pull strength regardless of which node is the "correct" target
      assertEqual(
        Math.abs(sampleNearN1.pullStrength - sampleNearN5.pullStrength) < 1e-6,
        true,
        'symmetrical pull strength'
      );
      assertEqual(sampleNearN1.tipX < n1.x + offset, true, 'bends toward node center');

      // Excluded (already accepted) node does not pull the trail back
      const excluded = new Set<EchoNodeId>(['n1']);
      const sampleExcluded = computeMagneticTrailTip(
        { x: n1.x + offset, y: n1.y },
        NODES,
        RADII.magneticRadius,
        excluded
      );
      assertEqual(sampleExcluded.hoverNodeId, null);
      assertEqual(sampleExcluded.tipX, n1.x + offset);
    },
  },
]);
