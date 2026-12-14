import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';
import { JourneyLayout } from '../journeyLayout';

const JOURNEY_BG_SOURCE = require('../../../../assets/images/journey-map-background.png');

interface JourneyBackgroundProps {
  layout: JourneyLayout;
}

/**
 * Layers 1-3: Base warm cream sky matching the illustration's top pixels,
 * subtle vector extension clouds above bgTop (when canvas is taller than artwork),
 * and the seamless full-aspect illustrated world with a top feather edge.
 */
export function JourneyBackground({ layout }: JourneyBackgroundProps) {
  const { contentWidth, canvasHeight, bgHeight, bgTop } = layout;

  return (
    <View
      pointerEvents="none"
      style={[styles.root, { width: contentWidth, height: canvasHeight }]}
    >
      {/* Layer 1: Seamless upper-sky warm cream fill */}
      <View
        style={[
          styles.skyBase,
          { width: contentWidth, height: canvasHeight, backgroundColor: colors.map.sky },
        ]}
      />

      {/* Layer 2: Upper sky editorial extension clouds (only visible when bgTop > 20) */}
      {bgTop > 20 ? (
        <Svg
          width={contentWidth}
          height={bgTop + 48}
          style={styles.extensionClouds}
        >
          <Path
            d={`M -10 ${(bgTop * 0.52).toFixed(1)} Q ${(contentWidth * 0.14).toFixed(
              1
            )} ${(bgTop * 0.34).toFixed(1)} ${(contentWidth * 0.28).toFixed(
              1
            )} ${(bgTop * 0.56).toFixed(1)} Z`}
            fill="#FBF5EC"
            opacity={0.78}
          />
          <Path
            d={`M ${(contentWidth * 0.66).toFixed(1)} ${(bgTop * 0.42).toFixed(
              1
            )} Q ${(contentWidth * 0.84).toFixed(1)} ${(bgTop * 0.24).toFixed(
              1
            )} ${(contentWidth + 14).toFixed(1)} ${(bgTop * 0.48).toFixed(1)} Z`}
            fill="#FBF5EC"
            opacity={0.72}
          />
        </Svg>
      ) : null}

      {/* Layer 3: Illustrated world artwork pinned at exact aspect ratio */}
      <Image
        source={JOURNEY_BG_SOURCE}
        resizeMode="cover"
        style={[
          styles.illustration,
          {
            top: bgTop,
            width: contentWidth,
            height: bgHeight,
          },
        ]}
      />

      {/* Soft top edge feather blend so artwork merges imperceptibly into upper sky */}
      {bgTop > 4 ? (
        <Svg
          width={contentWidth}
          height={44}
          style={[styles.featherBand, { top: bgTop - 2 }]}
        >
          <Defs>
            <LinearGradient id="skyFeather" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={colors.map.sky} stopOpacity={1} />
              <Stop offset="100%" stopColor={colors.map.sky} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={contentWidth} height={44} fill="url(#skyFeather)" />
        </Svg>
      ) : null}

      {/* Soft bottom feather blend so bottom hills merge cleanly into canvas base */}
      <Svg
        width={contentWidth}
        height={32}
        style={[styles.featherBand, { top: canvasHeight - 32 }]}
      >
        <Defs>
          <LinearGradient id="bottomFeather" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.map.sky} stopOpacity={0} />
            <Stop offset="100%" stopColor={colors.map.sky} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={contentWidth} height={32} fill="url(#bottomFeather)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    zIndex: 1,
  },
  skyBase: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  extensionClouds: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  illustration: {
    position: 'absolute',
    left: 0,
  },
  featherBand: {
    position: 'absolute',
    left: 0,
  },
});
