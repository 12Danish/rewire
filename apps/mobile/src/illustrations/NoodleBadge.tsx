import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

interface NoodleBadgeProps {
  size?: number;
}

const noodleSource = require('../../assets/images/noodle.jpg');

export function NoodleBadge({ size = 84 }: NoodleBadgeProps) {
  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: radius.lg,
        },
      ]}
    >
      <Image
        source={noodleSource}
        style={styles.image}
        resizeMode="contain"
        accessibilityLabel="Noodle, the rewire brain mascot"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.brand.cream,
    borderWidth: 1,
    borderColor: colors.border.default,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '92%',
    height: '92%',
  },
});
