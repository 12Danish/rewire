import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

import {
  NOODLE_SPRITES,
  POSE_NORMALIZATION,
} from '@/features/awakening/constants';
import { NoodlePose } from '@/features/awakening/types';

interface AnimatedNoodleProps {
  size?: number;
  pose?: NoodlePose;
  poseIndex?: SharedValue<number>;
  includeCelebrate?: boolean;
}

const POSE_TO_INDEX: Record<NoodlePose, number> = {
  idle: 0,
  crouch: 1,
  jump: 2,
  celebrate: 3,
};

function PoseLayer({
  targetPose,
  size,
  staticPose,
  poseIndex,
}: {
  targetPose: NoodlePose;
  size: number;
  staticPose: NoodlePose;
  poseIndex?: SharedValue<number>;
}) {
  const targetIdx = POSE_TO_INDEX[targetPose];
  const norm = POSE_NORMALIZATION[targetPose];

  const layerStyle = useAnimatedStyle(() => {
    const activeIdx = poseIndex ? poseIndex.value : POSE_TO_INDEX[staticPose];
    return {
      opacity: activeIdx === targetIdx ? 1 : 0,
      transform: [
        { translateX: norm.offsetX * size },
        { translateY: norm.offsetY * size },
        { scale: norm.scale },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.poseLayer, { width: size, height: size }, layerStyle]}
    >
      <Image
        source={NOODLE_SPRITES[targetPose]}
        style={styles.spriteImage}
        resizeMode="contain"
        fadeDuration={0}
        accessibilityLabel={`Noodle mascot (${targetPose})`}
      />
    </Animated.View>
  );
}

/**
 * Zero-flicker sprite switcher: pre-mounts Noodle pose layers in one shared
 * coordinate box with measured per-pose foot/brain normalization so pose swaps
 * never pop, resize, or flash blank frames.
 */
export function AnimatedNoodle({
  size = 210,
  pose = 'idle',
  poseIndex,
  includeCelebrate = false,
}: AnimatedNoodleProps) {
  const activePoses: NoodlePose[] = includeCelebrate
    ? ['idle', 'crouch', 'jump', 'celebrate']
    : ['idle', 'crouch', 'jump'];

  return (
    <View style={[styles.stage, { width: size, height: size }]}>
      {activePoses.map((p) => (
        <PoseLayer
          key={p}
          targetPose={p}
          size={size}
          staticPose={pose}
          poseIndex={poseIndex}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  poseLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spriteImage: {
    width: '100%',
    height: '100%',
  },
});
