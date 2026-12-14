import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { Star } from 'lucide-react-native';

import { colors } from '@/theme';

interface StageStarsProps {
  stars: number;
  animateReveal?: boolean;
}

function StarItem({
  filled,
  delayMs,
  animateReveal,
  reducedMotion,
}: {
  filled: boolean;
  delayMs: number;
  animateReveal: boolean;
  reducedMotion: boolean;
}) {
  const scale = useSharedValue(animateReveal && !reducedMotion && filled ? 0.2 : 1);

  useEffect(() => {
    if (animateReveal && !reducedMotion && filled) {
      scale.value = 0.2;
      scale.value = withDelay(
        delayMs,
        withSpring(1, { damping: 10, stiffness: 240, mass: 0.7 })
      );
    } else {
      scale.value = 1;
    }
  }, [animateReveal, reducedMotion, filled, delayMs, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Star
        size={15}
        color={filled ? '#B88414' : '#C9C0B1'}
        fill={filled ? colors.brand.mustard : colors.background.surface}
        strokeWidth={2}
      />
    </Animated.View>
  );
}

export function StageStars({ stars, animateReveal = false }: StageStarsProps) {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <View style={styles.row} accessibilityLabel={`${stars} out of 3 stars`}>
      {[1, 2, 3].map((idx) => (
        <View key={idx} style={idx === 2 ? styles.middleStarLift : undefined}>
          <StarItem
            filled={idx <= stars}
            delayMs={(idx - 1) * 140}
            animateReveal={animateReveal}
            reducedMotion={reducedMotion}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginBottom: 4,
  },
  middleStarLift: {
    marginTop: -3,
  },
});
