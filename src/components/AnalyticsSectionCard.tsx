import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BrandColors } from '@/src/theme/colors';

export type ChartVariant = 'verticalBar' | 'proportion' | 'ranked' | 'dual';

interface AnalyticsSectionCardProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: ChartVariant;
  payload: any;
  accentColor?: string;
  dualMetrics?: {
    primaryKey: string;
    primaryLabel: string;
    primaryColor: string;
    secondaryKey: string;
    secondaryLabel: string;
    secondaryColor: string;
    unit?: string;
  };
}

const SEGMENT_COLORS = [
  BrandColors.navy,
  BrandColors.crimson,
  BrandColors.cyan,
  BrandColors.indigoButton,
  BrandColors.success,
];

function formatChartLabel(raw: string): string {
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    const mIdx = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    if (mIdx >= 0 && mIdx < 12) {
      return `${day} ${months[mIdx]}`;
    }
  }

  if (/^[A-Za-z]+$/.test(trimmed) && trimmed.length > 3) {
    return trimmed.slice(0, 3);
  }

  return trimmed.length > 9 ? trimmed.slice(0, 9) : trimmed;
}

export function unwrapAnalyticsList(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  return [];
}

function normalizeItems(payload: any): { label: string; value: number }[] {
  if (!payload) return [];

  if (Array.isArray(payload.labels) && Array.isArray(payload.data)) {
    return payload.labels.map((label: any, i: number) => ({
      label: String(label ?? `Item ${i + 1}`),
      value: Number(payload.data[i] ?? 0),
    }));
  }

  const list = unwrapAnalyticsList(payload);
  if (list.length > 0) {
    return list.slice(0, 10).map((row: any, i: number) => {
      const label =
        row.educator_name ||
        row.label ||
        row.month ||
        row.name ||
        row.full_name ||
        row.type ||
        row.gender ||
        row.brand ||
        row.doctor_name ||
        row.date ||
        `Item ${i + 1}`;
      const value = Number(
        row.session_count ??
          row.count ??
          row.total ??
          row.value ??
          row.patients ??
          0
      );
      return { label: String(label).trim(), value };
    });
  }

  if (typeof payload === 'object' && !Array.isArray(payload)) {
    return Object.entries(payload)
      .filter(([, v]) => typeof v === 'number' || !Number.isNaN(Number(v)))
      .slice(0, 8)
      .map(([k, v]) => ({ label: k, value: Number(v) }));
  }

  return [];
}

export function AnalyticsSectionCard({
  title,
  subtitle,
  icon = 'bar-chart-outline',
  variant = 'ranked',
  payload,
  accentColor = BrandColors.navy,
  dualMetrics,
}: AnalyticsSectionCardProps) {
  if (variant === 'dual' && dualMetrics) {
    const rows = unwrapAnalyticsList(payload).slice(0, 6);
    const maxVal = Math.max(
      1,
      ...rows.flatMap((r) => [
        Number(r?.[dualMetrics.primaryKey] ?? 0),
        Number(r?.[dualMetrics.secondaryKey] ?? 0),
      ])
    );

    return (
      <View style={styles.card}>
        <View style={[styles.topAccent, { backgroundColor: accentColor }]} />
        <View style={styles.cardInner}>
          <CardHeader title={title} subtitle={subtitle} icon={icon} color={accentColor} />
          {rows.length === 0 ? (
            <EmptyState />
          ) : (
            <View style={styles.bodyGap}>
              <View style={styles.legendRow}>
                <LegendDot color={dualMetrics.primaryColor} label={dualMetrics.primaryLabel} />
                <LegendDot color={dualMetrics.secondaryColor} label={dualMetrics.secondaryLabel} />
              </View>
              {rows.map((r, idx) => {
                const rawLabel = String(r.date || r.label || `Day ${idx + 1}`);
                const label = formatChartLabel(rawLabel);
                const v1 = Number(r?.[dualMetrics.primaryKey] ?? 0);
                const v2 = Number(r?.[dualMetrics.secondaryKey] ?? 0);
                const pct1 = Math.max(8, Math.round((v1 / maxVal) * 100));
                const pct2 = Math.max(8, Math.round((v2 / maxVal) * 100));
                return (
                  <View key={`${rawLabel}-${idx}`} style={styles.dualRowCard}>
                    <View style={styles.dualTop}>
                      <Text style={styles.dualDate}>{label}</Text>
                      <View style={styles.dualPills}>
                        <View
                          style={[
                            styles.metricPill,
                            { backgroundColor: `${dualMetrics.primaryColor}18` },
                          ]}
                        >
                          <Text
                            style={[
                              styles.metricPillText,
                              { color: dualMetrics.primaryColor },
                            ]}
                          >
                            {v1.toFixed(0)}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.metricPill,
                            { backgroundColor: `${dualMetrics.secondaryColor}18` },
                          ]}
                        >
                          <Text
                            style={[
                              styles.metricPillText,
                              { color: dualMetrics.secondaryColor },
                            ]}
                          >
                            {v2.toFixed(0)}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          { width: `${pct1}%`, backgroundColor: dualMetrics.primaryColor },
                        ]}
                      />
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          { width: `${pct2}%`, backgroundColor: dualMetrics.secondaryColor },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>
    );
  }

  const items = normalizeItems(payload);
  const total = items.reduce((sum, i) => sum + i.value, 0);
  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <View style={styles.card}>
      <View style={[styles.topAccent, { backgroundColor: accentColor }]} />
      <View style={styles.cardInner}>
        <CardHeader
          title={title}
          subtitle={subtitle}
          icon={icon}
          color={accentColor}
          badgeText={total > 0 ? `${total}` : undefined}
        />

        {items.length === 0 ? (
          <EmptyState />
        ) : variant === 'verticalBar' ? (
          <View style={styles.vChartWrap}>
            {/* Power BI style dashed gridlines */}
            <View style={styles.gridOverlay} pointerEvents="none">
              <View style={styles.gridLine} />
              <View style={styles.gridLine} />
              <View style={styles.gridLine} />
            </View>
            <View style={styles.vBarsRow}>
              {items.slice(0, 7).map((item, idx) => {
                const isPeak = item.value === maxVal && item.value > 0;
                const barH = Math.max(10, Math.round((item.value / maxVal) * 116));
                const shortLabel = formatChartLabel(item.label);
                return (
                  <View key={`${item.label}-${idx}`} style={styles.vCol}>
                    <View
                      style={[
                        styles.vValPill,
                        isPeak && { backgroundColor: `${accentColor}18` },
                      ]}
                    >
                      <Text
                        style={[
                          styles.vVal,
                          isPeak && { color: accentColor, fontWeight: '800' },
                        ]}
                      >
                        {item.value}
                      </Text>
                    </View>
                    <View style={styles.vTrack}>
                      <View
                        style={[
                          styles.vFill,
                          {
                            height: barH,
                            backgroundColor: isPeak
                              ? accentColor
                              : idx % 2 === 0
                              ? BrandColors.navy
                              : BrandColors.crimson,
                            opacity: isPeak ? 1 : 0.85,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.vLabel} numberOfLines={1}>
                      {shortLabel}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : variant === 'proportion' ? (
          <View style={styles.bodyGap}>
            <View style={styles.segmentedBar}>
              {items.map((item, idx) => {
                const flexVal = Math.max(1, item.value);
                return (
                  <View
                    key={`${item.label}-${idx}`}
                    style={{
                      flex: flexVal,
                      backgroundColor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                    }}
                  />
                );
              })}
            </View>
            <View style={styles.propGrid}>
              {items.map((item, idx) => {
                const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
                const col = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
                return (
                  <View
                    key={`${item.label}-${idx}`}
                    style={[styles.propTile, { borderLeftColor: col }]}
                  >
                    <Text style={styles.propLabel} numberOfLines={1}>
                      {item.label}
                    </Text>
                    <View style={styles.propValRow}>
                      <Text style={styles.propValue}>{item.value}</Text>
                      <Text style={[styles.propPct, { color: col }]}>{pct}%</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.bodyGap}>
            {items.map((item, idx) => {
              const pct = Math.max(6, Math.round((item.value / maxVal) * 100));
              const share = total > 0 ? Math.round((item.value / total) * 100) : 0;
              const isTop = idx === 0;
              return (
                <View key={`${item.label}-${idx}`} style={styles.rankRow}>
                  <View
                    style={[
                      styles.rankBadge,
                      isTop && { backgroundColor: accentColor },
                    ]}
                  >
                    <Text
                      style={[
                        styles.rankNum,
                        isTop && { color: '#ffffff' },
                      ]}
                    >
                      {idx + 1}
                    </Text>
                  </View>
                  <View style={styles.rankContent}>
                    <View style={styles.rowHeader}>
                      <Text style={styles.label} numberOfLines={1}>
                        {item.label}
                      </Text>
                      <View style={styles.rankValGroup}>
                        <Text style={styles.value}>{item.value}</Text>
                        <Text style={styles.shareText}>{share}%</Text>
                      </View>
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${pct}%`,
                            backgroundColor: isTop ? accentColor : `${accentColor}CC`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

function CardHeader({
  title,
  subtitle,
  icon,
  color,
  badgeText,
}: {
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  badgeText?: string;
}) {
  return (
    <View style={styles.header}>
      <View style={[styles.iconPill, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={17} color={color} />
      </View>
      <View style={styles.headerText}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {badgeText ? (
        <View style={[styles.totalBadge, { backgroundColor: `${color}14` }]}>
          <Text style={[styles.totalBadgeText, { color }]}>Total {badgeText}</Text>
        </View>
      ) : null}
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyBox}>
      <Ionicons name="analytics-outline" size={24} color={BrandColors.textMuted} />
      <Text style={styles.empty}>No analytics data for this period.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  topAccent: { height: 3, width: '100%' },
  cardInner: { padding: 15, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconPill: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  subtitle: { fontSize: 11, color: BrandColors.textMuted, marginTop: 1 },
  totalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  totalBadgeText: { fontSize: 11, fontWeight: '800' },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 6,
  },
  empty: { fontSize: 12, color: BrandColors.textMuted },
  bodyGap: { gap: 10 },
  vChartWrap: {
    backgroundColor: BrandColors.pageBg,
    borderRadius: 12,
    padding: 12,
    position: 'relative',
  },
  gridOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 34,
    bottom: 30,
    justifyContent: 'space-between',
  },
  gridLine: {
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.border,
    borderStyle: 'dashed',
  },
  vBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 168,
    gap: 6,
  },
  vCol: { flex: 1, alignItems: 'center', gap: 5 },
  vValPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  vVal: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  vTrack: {
    width: '100%',
    maxWidth: 26,
    height: 116,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(29, 53, 87, 0.06)',
    borderRadius: 8,
    overflow: 'hidden',
  },
  vFill: { width: '100%', borderTopLeftRadius: 7, borderTopRightRadius: 7 },
  vLabel: { fontSize: 10, fontWeight: '700', color: BrandColors.textMuted },
  segmentedBar: {
    flexDirection: 'row',
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
    gap: 2,
  },
  propGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  propTile: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: BrandColors.pageBg,
    borderRadius: 10,
    padding: 10,
    borderLeftWidth: 3,
    gap: 4,
  },
  propLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandColors.textMuted,
    textTransform: 'capitalize',
  },
  propValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  propValue: { fontSize: 16, fontWeight: '800', color: BrandColors.navy },
  propPct: { fontSize: 12, fontWeight: '800' },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNum: { fontSize: 11, fontWeight: '800', color: BrandColors.navy },
  rankContent: { flex: 1, gap: 5 },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  rankValGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  value: { fontSize: 13, fontWeight: '800', color: BrandColors.navy },
  shareText: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandColors.textMuted,
    backgroundColor: BrandColors.pageBg,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: BrandColors.inputBg,
    overflow: 'hidden',
  },
  fill: { height: 8, borderRadius: 4 },
  legendRow: { flexDirection: 'row', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, fontWeight: '600', color: BrandColors.textMuted },
  dualRowCard: {
    backgroundColor: BrandColors.pageBg,
    borderRadius: 10,
    padding: 10,
    gap: 5,
  },
  dualTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dualDate: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  dualPills: { flexDirection: 'row', gap: 6 },
  metricPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  metricPillText: { fontSize: 11, fontWeight: '800' },
});
