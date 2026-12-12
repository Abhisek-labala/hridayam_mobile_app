import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  analyticsApi,
  PERIOD_OPTIONS,
  type PeriodFilter,
} from '@/src/api/roles';
import {
  AnalyticsSectionCard,
  unwrapAnalyticsList,
} from '@/src/components/AnalyticsSectionCard';
import { BrandColors } from '@/src/theme/colors';

type CategoryFilter = 'all' | 'counseling' | 'doctors' | 'vitals';

const FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'All Insights' },
  { key: 'counseling', label: 'Counseling & Camp' },
  { key: 'doctors', label: 'Doctors' },
  { key: 'vitals', label: 'BP & Obesity' },
];

export default function EducatorAnalyticsScreen() {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [period, setPeriod] = useState<PeriodFilter>('today');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['educator', 'analytics', period],
    queryFn: () => analyticsApi.getEducatorAnalytics(period),
  });

  const kpis = useMemo(() => {
    const monthlyRows = unwrapAnalyticsList(data?.monthly);
    const campRows = unwrapAnalyticsList(data?.camp);
    const doctorRows = unwrapAnalyticsList(data?.doctor);
    const bpRows = unwrapAnalyticsList(data?.bloodPressure);

    const totalCounselings = monthlyRows.reduce(
      (sum, r) => sum + Number(r.count ?? 0),
      0
    );
    const totalCamps = campRows.reduce((sum, r) => sum + Number(r.count ?? 0), 0);
    const latestBp = bpRows[0]
      ? `${Math.round(Number(bpRows[0].systolic ?? 0))}/${Math.round(
          Number(bpRows[0].diastolic ?? 0)
        )}`
      : '--';

    return {
      totalCounselings,
      activeDoctors: doctorRows.length,
      totalCamps,
      latestBp,
    };
  }, [data]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
      }
    >
      {/* Hero KPI Overview */}
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Text style={styles.heroTitle}>Performance Insights</Text>
        <Text style={styles.heroSub}>Pull down anytime to refresh live metrics</Text>

        <View style={styles.kpiGrid}>
          <KpiPill label="Counselings" value={String(kpis.totalCounselings)} />
          <KpiPill label="Doctors" value={String(kpis.activeDoctors)} />
          <KpiPill label="Camp Count" value={String(kpis.totalCamps)} />
          <KpiPill label="Latest Avg BP" value={kpis.latestBp} />
        </View>
      </LinearGradient>

      {/* Live Period Filter: Today | Week | Month | Year | All */}
      <View style={styles.periodTrack}>
        {PERIOD_OPTIONS.map((p) => {
          const active = period === p.key;
          return (
            <Pressable
              key={p.key}
              style={[styles.periodBtn, active && styles.periodBtnActive]}
              onPress={() => setPeriod(p.key)}
            >
              <Text
                style={[styles.periodText, active && styles.periodTextActive]}
              >
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Category Filter Strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.filterRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(f.key)}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <View style={styles.cards}>
          {(filter === 'all' || filter === 'counseling') && (
            <>
              <AnalyticsSectionCard
                title="Monthly Counseling"
                subtitle="Last 4 months patient counseling volume"
                icon="bar-chart-outline"
                variant="verticalBar"
                payload={data?.monthly}
                accentColor={BrandColors.navy}
              />
              <AnalyticsSectionCard
                title="Gender Distribution"
                subtitle="Patient split by gender"
                icon="male-female-outline"
                variant="proportion"
                payload={data?.gender}
                accentColor={BrandColors.cyan}
              />
              <AnalyticsSectionCard
                title="Camp Activity"
                subtitle="Top camp dates"
                icon="people-outline"
                variant="verticalBar"
                payload={data?.camp}
                accentColor={BrandColors.indigoButton}
              />
            </>
          )}

          {(filter === 'all' || filter === 'doctors') && (
            <AnalyticsSectionCard
              title="Doctors Prescribed Cipla Brands"
              subtitle="Top prescribing HCPs"
              icon="medkit-outline"
              variant="ranked"
              payload={data?.doctor}
              accentColor={BrandColors.success}
            />
          )}

          {(filter === 'all' || filter === 'vitals') && (
            <>
              <AnalyticsSectionCard
                title="Obesity Metrics"
                subtitle="Recent daily average BMI & WHR"
                icon="fitness-outline"
                variant="dual"
                payload={data?.obesity}
                accentColor={BrandColors.warning}
                dualMetrics={{
                  primaryKey: 'bmi',
                  primaryLabel: 'Avg BMI',
                  primaryColor: BrandColors.warning,
                  secondaryKey: 'whr',
                  secondaryLabel: 'Avg WHR',
                  secondaryColor: BrandColors.navy,
                }}
              />
              <AnalyticsSectionCard
                title="Blood Pressure"
                subtitle="Recent daily average Systolic / Diastolic"
                icon="heart-outline"
                variant="dual"
                payload={data?.bloodPressure}
                accentColor={BrandColors.danger}
                dualMetrics={{
                  primaryKey: 'systolic',
                  primaryLabel: 'Systolic',
                  primaryColor: BrandColors.crimson,
                  secondaryKey: 'diastolic',
                  secondaryLabel: 'Diastolic',
                  secondaryColor: BrandColors.cyan,
                }}
              />
            </>
          )}
        </View>
      )}
    </ScrollView>
  );
}

function KpiPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kpiPill}>
      <Text style={styles.kpiVal}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 14, gap: 14, paddingBottom: 32 },
  hero: {
    borderRadius: 18,
    padding: 16,
    gap: 12,
    elevation: 4,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  heroTitle: { fontSize: 19, fontWeight: '800', color: '#ffffff' },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: -8 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiPill: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  kpiVal: { fontSize: 18, fontWeight: '800', color: '#ffffff' },
  kpiLabel: { fontSize: 11, color: 'rgba(255,255,255,0.82)', marginTop: 2 },
  periodTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  periodBtnActive: { backgroundColor: BrandColors.crimson },
  periodText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  periodTextActive: { color: '#ffffff' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  filterChipActive: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  filterText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  filterTextActive: { color: '#ffffff' },
  loader: { marginTop: 32 },
  cards: { gap: 14 },
});
