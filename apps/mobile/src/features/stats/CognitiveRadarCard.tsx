import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Line,
  Polygon,
  Text as SvgText,
  TSpan,
} from 'react-native-svg';
import { ChevronDown, ChevronUp, Info } from 'lucide-react-native';

import {
  CognitiveDimensionKey,
  CognitiveDimensionStat,
  CognitiveProfilePayload,
} from '@/api/client';
import { AppText, ProgressBar, Surface } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

type ComparisonMode = 'weekly' | 'baseline';

interface CognitiveRadarCardProps {
  profile: CognitiveProfilePayload;
}

const GRID_LEVELS = [25, 50, 75, 100];

const AXIS_LABEL_LINES: Record<CognitiveDimensionKey, string[]> = {
  logical_reasoning: ['Reasoning'],
  problem_solving: ['Problem', 'Solving'],
  focus_attention: ['Focus'],
  working_memory: ['Memory'],
  critical_thinking: ['Critical', 'Thinking'],
  creative_thinking: ['Creativity'],
};

function polarPoint(
  cx: number,
  cy: number,
  radiusPx: number,
  index: number
): { x: number; y: number } {
  const angle = -Math.PI / 2 + index * (Math.PI / 3);
  return {
    x: cx + radiusPx * Math.cos(angle),
    y: cy + radiusPx * Math.sin(angle),
  };
}

export function CognitiveRadarCard({ profile }: CognitiveRadarCardProps) {
  const { isSmallWidth, isTablet } = useResponsiveLayout();
  const [mode, setMode] = useState<ComparisonMode>('weekly');
  const [selectedDim, setSelectedDim] = useState<CognitiveDimensionKey | null>(
    null
  );
  const [showTooltip, setShowTooltip] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [cardInnerWidth, setCardInnerWidth] = useState(300);

  const dims = profile.dimensions;
  const isNewUser = profile.chapter1_completed === 0 && profile.assessed_count === 0;
  const anyAssessed = profile.assessed_count > 0;

  const hasComparisonData =
    mode === 'weekly' ? profile.has_weekly_comparison : profile.has_baseline;

  const selectedStat: CognitiveDimensionStat | null = useMemo(() => {
    if (!selectedDim) return null;
    return dims.find((d) => d.dimension === selectedDim) ?? null;
  }, [selectedDim, dims]);

  const onContainerLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 200) {
      setCardInnerWidth(w);
    }
  };

  const maxChartW = isTablet ? 440 : 340;
  const chartW = Math.max(240, Math.min(cardInnerWidth, maxChartW));
  const chartH = Math.round(chartW * 0.86);
  const cx = chartW / 2;
  const cy = chartH / 2;
  const sideLabelReserve = isSmallWidth ? 64 : isTablet ? 74 : 58;
  const outerR = Math.max(54, Math.min(cx - sideLabelReserve, cy - 36));

  const currentPoints = dims.map((d, idx) => {
    if (d.current_score === null) return null;
    return polarPoint(cx, cy, (d.current_score / 100) * outerR, idx);
  });

  const comparisonPoints = dims.map((d, idx) => {
    const val = mode === 'weekly' ? d.previous_week_score : d.baseline_score;
    if (val === null || val === undefined) return null;
    return polarPoint(cx, cy, (val / 100) * outerR, idx);
  });

  const validCurrentList = currentPoints.filter(
    (p): p is { x: number; y: number } => p !== null
  );
  const validCompList = comparisonPoints.filter(
    (p): p is { x: number; y: number } => p !== null
  );

  const accessibilitySummary = dims
    .map(
      (d) =>
        `${d.name}: ${
          d.current_score !== null
            ? `${Math.round(d.current_score)} out of 100${d.assessed ? '' : ', starting point'}`
            : `Assessing (${d.exercise_count} of ${d.min_exercises})`
        }`
    )
    .join(', ');

  return (
    <Surface tone="surface" style={styles.card}>
      {/* Title + Info Tooltip Trigger */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <AppText variant="cardHeading">Cognitive profile</AppText>
          <Pressable
            onPress={() => setShowTooltip((prev) => !prev)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="About your cognitive profile"
            style={styles.infoIconBtn}
          >
            <Info size={16} color={colors.text.muted} strokeWidth={2.2} />
          </Pressable>
        </View>

        {/* Segmented Comparison Mode Switch */}
        <View style={styles.segmentedWrap}>
          <Pressable
            onPress={() => setMode('weekly')}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === 'weekly' }}
            style={[
              styles.segmentBtn,
              mode === 'weekly' && styles.segmentBtnActive,
            ]}
          >
            <AppText
              variant="label"
              tone={mode === 'weekly' ? 'inverse' : 'secondary'}
              style={styles.segmentText}
            >
              This week
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setMode('baseline')}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === 'baseline' }}
            style={[
              styles.segmentBtn,
              mode === 'baseline' && styles.segmentBtnActive,
            ]}
          >
            <AppText
              variant="label"
              tone={mode === 'baseline' ? 'inverse' : 'secondary'}
              style={styles.segmentText}
            >
              Since start
            </AppText>
          </Pressable>
        </View>
      </View>

      {showTooltip ? (
        <View style={styles.tooltipBox}>
          <AppText variant="caption" tone="secondary">
            {profile.tooltip}
          </AppText>
        </View>
      ) : null}

      {isNewUser ? (
        <View style={styles.emptyHero}>
          <NoodleBadge size={74} />
          <AppText variant="cardHeading" style={styles.centerText}>
            Discover your mind.
          </AppText>
          <AppText variant="supporting" tone="secondary" style={styles.centerText}>
            Complete The Awakening to unlock your starting cognitive profile.
          </AppText>
          <View style={styles.baselineProgressPill}>
            <AppText variant="caption" tone="cobalt">
              {profile.chapter1_completed} of {profile.chapter1_total} stages
              completed
            </AppText>
          </View>
        </View>
      ) : (
        <View style={styles.chartHost} onLayout={onContainerLayout}>
          {/* Interactive SVG Radar */}
          <View
            style={[styles.svgBox, { width: chartW, height: chartH }]}
            accessibilityLabel={`Cognitive radar chart. ${accessibilitySummary}`}
          >
            <Svg width={chartW} height={chartH}>
              {/* Concentric Hex Grid */}
              {GRID_LEVELS.map((lvl) => {
                const r = (lvl / 100) * outerR;
                const polyPts = dims
                  .map((_, i) => {
                    const p = polarPoint(cx, cy, r, i);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <Polygon
                    key={lvl}
                    points={polyPts}
                    fill="none"
                    stroke={colors.border.default}
                    strokeWidth={lvl === 100 ? 1.3 : 1}
                    opacity={0.75}
                  />
                );
              })}

              {/* 6 Radial Axis Spokes */}
              {dims.map((d, i) => {
                const outerPt = polarPoint(cx, cy, outerR, i);
                return (
                  <Line
                    key={`spoke-${d.dimension}`}
                    x1={cx}
                    y1={cy}
                    x2={outerPt.x}
                    y2={outerPt.y}
                    stroke={colors.border.default}
                    strokeWidth={1}
                    opacity={0.75}
                  />
                );
              })}

              {/* Historical Comparison Polygon (Pink Dashed) */}
              {validCompList.length >= 3 ? (
                <Polygon
                  points={validCompList
                    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                    .join(' ')}
                  fill="rgba(250, 99, 148, 0.10)"
                  stroke={colors.neural.active}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                />
              ) : null}

              {/* Current Profile Polygon (Cobalt Blue) */}
              {validCurrentList.length >= 3 ? (
                <Polygon
                  points={validCurrentList
                    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                    .join(' ')}
                  fill="rgba(36, 59, 197, 0.18)"
                  stroke={colors.brand.cobalt}
                  strokeWidth={2.4}
                />
              ) : null}

              {/* Individual Segment Connectors when only 2 dimensions are assessed */}
              {validCurrentList.length === 2 ? (
                <Line
                  x1={validCurrentList[0].x}
                  y1={validCurrentList[0].y}
                  x2={validCurrentList[1].x}
                  y2={validCurrentList[1].y}
                  stroke={colors.brand.cobalt}
                  strokeWidth={2.4}
                />
              ) : null}

              {/* Comparison Dots */}
              {comparisonPoints.map((pt, idx) =>
                pt ? (
                  <Circle
                    key={`comp-dot-${dims[idx].dimension}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.5}
                    fill={colors.neural.active}
                  />
                ) : null
              )}

              {/* Current Vertex Dots (hollow while still at the starting point) */}
              {dims.map((d, idx) => {
                const pt = currentPoints[idx];
                const isSelected = selectedDim === d.dimension;
                if (!pt) {
                  const placeholderPt = polarPoint(cx, cy, outerR * 0.28, idx);
                  return (
                    <Circle
                      key={`unassessed-${d.dimension}`}
                      cx={placeholderPt.x}
                      cy={placeholderPt.y}
                      r={4}
                      fill={colors.background.surface}
                      stroke={colors.text.muted}
                      strokeWidth={1.5}
                      strokeDasharray="2 2"
                    />
                  );
                }
                return (
                  <Circle
                    key={`curr-dot-${d.dimension}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 6.5 : 4.8}
                    fill={d.assessed ? colors.brand.cobalt : colors.background.surface}
                    stroke={d.assessed ? colors.background.surface : colors.brand.cobalt}
                    strokeWidth={1.8}
                  />
                );
              })}

              {/* Non-clipped Axis Labels */}
              {dims.map((d, idx) => {
                const labelPt = polarPoint(cx, cy, outerR + 14, idx);
                const lines = AXIS_LABEL_LINES[d.dimension] ?? [d.short_label];
                const isSelected = selectedDim === d.dimension;
                let anchor: 'start' | 'middle' | 'end' = 'middle';
                let yOffset = 0;

                if (idx === 0) {
                  anchor = 'middle';
                  yOffset = -4;
                } else if (idx === 3) {
                  anchor = 'middle';
                  yOffset = 10;
                } else if (idx === 1 || idx === 2) {
                  anchor = 'start';
                  yOffset = idx === 1 ? -4 : 4;
                } else {
                  anchor = 'end';
                  yOffset = idx === 5 ? -4 : 4;
                }

                return (
                  <SvgText
                    key={`lbl-${d.dimension}`}
                    x={labelPt.x}
                    y={labelPt.y + yOffset}
                    fontSize={11}
                    fontWeight={isSelected ? '700' : '600'}
                    fill={
                      isSelected
                        ? colors.brand.cobalt
                        : d.assessed
                          ? colors.brand.ink
                          : colors.text.muted
                    }
                    textAnchor={anchor}
                  >
                    {lines.map((line, lineIdx) => (
                      <TSpan
                        key={line}
                        x={labelPt.x}
                        dy={lineIdx === 0 ? 0 : 12}
                      >
                        {line}
                      </TSpan>
                    ))}
                  </SvgText>
                );
              })}
            </Svg>

            {/* Transparent Tap Targets around Each Axis for Dimension Inspection */}
            {dims.map((d, idx) => {
              const hitPt = polarPoint(cx, cy, outerR + 14, idx);
              return (
                <Pressable
                  key={`hit-${d.dimension}`}
                  onPress={() =>
                    setSelectedDim((prev) =>
                      prev === d.dimension ? null : d.dimension
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Inspect ${d.name}`}
                  style={[
                    styles.axisHitTarget,
                    {
                      left: Math.max(0, Math.min(chartW - 56, hitPt.x - 28)),
                      top: Math.max(0, Math.min(chartH - 34, hitPt.y - 17)),
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Series Legend */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={styles.legendDotCobalt} />
              <AppText variant="caption" tone="secondary">
                Current
              </AppText>
            </View>
            <View style={styles.legendItem}>
              <View style={styles.legendDotPink} />
              <AppText variant="caption" tone="secondary">
                {mode === 'weekly' ? 'Previous week' : 'Baseline'}
              </AppText>
            </View>
            {profile.assessed_count < profile.total_dimensions ? (
              <View style={styles.legendItem}>
                <View style={styles.legendDotAssessing} />
                <AppText variant="caption" tone="muted">
                  Starting point
                </AppText>
              </View>
            ) : null}
          </View>

          {/* Honest Comparison Empty States */}
          {!anyAssessed ? (
            <View style={styles.noticeBanner}>
              <AppText variant="caption" tone="secondary">
                Collecting initial evidence across Stage{' '}
                {profile.chapter1_completed} of {profile.chapter1_total}. Tap any
                axis to inspect coverage.
              </AppText>
            </View>
          ) : !hasComparisonData ? (
            <View style={styles.noticeBanner}>
              <AppText variant="caption" tone="secondary">
                {mode === 'weekly'
                  ? 'Your weekly comparison will appear once enough training history is available.'
                  : 'Your starting profile is not available yet.'}
              </AppText>
            </View>
          ) : null}

          {/* Selected Dimension Detail Drawer */}
          {selectedStat ? (
            <View style={styles.inspectorCard}>
              <View style={styles.inspectorTop}>
                <AppText variant="button" tone="cobalt">
                  {selectedStat.name}
                </AppText>
                {selectedStat.current_score !== null ? (
                  <AppText variant="button" tone="primary" style={styles.tabular}>
                    {Math.round(selectedStat.current_score)} / 100
                  </AppText>
                ) : (
                  <AppText variant="caption" tone="muted">
                    Assessing ({selectedStat.exercise_count}/
                    {selectedStat.min_exercises})
                  </AppText>
                )}
              </View>
              <AppText variant="caption" tone="secondary">
                {selectedStat.description}
              </AppText>
              {!selectedStat.assessed && selectedStat.current_score !== null ? (
                <AppText variant="caption" tone="muted">
                  Your starting point. It moves once you complete a game that
                  trains this skill.
                </AppText>
              ) : null}
              {selectedStat.assessed && selectedStat.current_score !== null ? (
                (() => {
                  const compVal =
                    mode === 'weekly'
                      ? selectedStat.previous_week_score
                      : selectedStat.baseline_score;
                  if (compVal === null || compVal === undefined) {
                    return (
                      <AppText variant="caption" tone="muted">
                        No {mode === 'weekly' ? 'previous-week' : 'baseline'}{' '}
                        snapshot for this skill yet.
                      </AppText>
                    );
                  }
                  const delta = Math.round(selectedStat.current_score - compVal);
                  const sign = delta > 0 ? '+' : '';
                  return (
                    <AppText
                      variant="caption"
                      tone={
                        delta > 0 ? 'success' : delta < 0 ? 'error' : 'secondary'
                      }
                    >
                      {mode === 'weekly' ? 'Previous week' : 'Baseline'}:{' '}
                      {Math.round(compVal)} ({sign}
                      {delta} points)
                    </AppText>
                  );
                })()
              ) : null}
            </View>
          ) : null}

          {/* Deterministic Cognitive Insight */}
          {profile.insight ? (
            <AppText variant="supporting" tone="secondary" style={styles.insight}>
              {profile.insight}
            </AppText>
          ) : null}

          {/* Collapsible Skill Breakdown (Collapsed by Default) */}
          <Pressable
            onPress={() => setShowBreakdown((prev) => !prev)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showBreakdown }}
            style={styles.breakdownToggle}
          >
            <AppText variant="button" tone="cobalt">
              Skill breakdown
            </AppText>
            {showBreakdown ? (
              <ChevronUp size={18} color={colors.brand.cobalt} strokeWidth={2.3} />
            ) : (
              <ChevronDown size={18} color={colors.brand.cobalt} strokeWidth={2.3} />
            )}
          </Pressable>

          {showBreakdown ? (
            <View style={styles.breakdownList}>
              {dims.map((d) => {
                const compVal =
                  mode === 'weekly' ? d.previous_week_score : d.baseline_score;
                const delta =
                  d.assessed &&
                  d.current_score !== null &&
                  compVal !== null &&
                  compVal !== undefined
                    ? Math.round(d.current_score - compVal)
                    : null;

                return (
                  <View key={d.dimension} style={styles.breakdownRow}>
                    <View style={styles.breakdownLabelRow}>
                      <AppText variant="supporting" tone="primary">
                        {d.name}
                      </AppText>
                      <View style={styles.breakdownValues}>
                        {delta !== null ? (
                          <AppText
                            variant="caption"
                            tone={
                              delta > 0
                                ? 'success'
                                : delta < 0
                                  ? 'error'
                                  : 'muted'
                            }
                            style={styles.tabular}
                          >
                            {delta > 0 ? `+${delta} pts` : `${delta} pts`}
                          </AppText>
                        ) : !d.assessed && d.current_score !== null ? (
                          <AppText variant="caption" tone="muted">
                            Starting point
                          </AppText>
                        ) : null}
                        <AppText
                          variant="caption"
                          tone={d.assessed ? 'cobalt' : 'muted'}
                          style={styles.tabular}
                        >
                          {d.current_score !== null
                            ? `${Math.round(d.current_score)}/100`
                            : `Assessing ${d.exercise_count}/${d.min_exercises}`}
                        </AppText>
                      </View>
                    </View>
                    <ProgressBar
                      progress={
                        d.current_score !== null
                          ? d.current_score / 100
                          : d.exercise_count / Math.max(1, d.min_exercises)
                      }
                      height={6}
                    />
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoIconBtn: {
    padding: 2,
  },
  segmentedWrap: {
    flexDirection: 'row',
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    padding: 2,
  },
  segmentBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  segmentBtnActive: {
    backgroundColor: colors.brand.cobalt,
  },
  segmentText: {
    fontSize: 11,
    lineHeight: 15,
  },
  tooltipBox: {
    backgroundColor: colors.background.primary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  emptyHero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.base,
  },
  centerText: {
    textAlign: 'center',
  },
  baselineProgressPill: {
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    marginTop: spacing.xs,
  },
  chartHost: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.sm,
  },
  svgBox: {
    position: 'relative',
  },
  axisHitTarget: {
    position: 'absolute',
    width: 56,
    height: 34,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.base,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDotCobalt: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cobalt,
  },
  legendDotPink: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.neural.active,
  },
  legendDotAssessing: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.text.muted,
    backgroundColor: colors.background.surface,
  },
  noticeBanner: {
    width: '100%',
    backgroundColor: colors.background.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  inspectorCard: {
    width: '100%',
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  inspectorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  insight: {
    width: '100%',
    textAlign: 'center',
    paddingHorizontal: spacing.xs,
  },
  breakdownToggle: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.default,
  },
  breakdownList: {
    width: '100%',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  breakdownRow: {
    gap: 5,
  },
  breakdownLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  breakdownValues: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
