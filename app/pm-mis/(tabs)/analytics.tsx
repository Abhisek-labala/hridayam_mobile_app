import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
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
  PERIOD_OPTIONS,
  pmMisApi,
  type PeriodFilter,
} from '@/src/api/roles';
import { useAuth } from '@/src/auth/AuthContext';
import {
  AnalyticsSectionCard,
  unwrapAnalyticsList,
} from '@/src/components/AnalyticsSectionCard';
import { BrandColors } from '@/src/theme/colors';

export default function PmMisAnalyticsScreen() {
  const { role } = useAuth();
  const prefix = role === 'mis' ? 'mis' : 'pm';
  const [period, setPeriod] = useState<PeriodFilter>('today');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: [prefix, 'analytics', period],
    queryFn: () => pmMisApi.getFullAnalytics(prefix, period),
  });

  const monthlyCount = unwrapAnalyticsList(data?.monthly).reduce(
    (sum, r) => sum + Number(r.count ?? 0),
    0
  );
  const topEducatorRows = unwrapAnalyticsList(data?.topEducators);
  const campCount = unwrapAnalyticsList(data?.camp).reduce(
    (sum, r) => sum + Number(r.count ?? 0),
    0
  );
  const brandRows = unwrapAnalyticsList(data?.gender);
  const brandTotal = brandRows.reduce((s, r) => s + Number(r.count ?? 0), 0);
  const brandCount = Number(
    brandRows.find((r) => String(r.type || '').toLowerCase() === 'brand')?.count ?? 0
  );
  const brandShare = brandTotal > 0 ? Math.round((brandCount / brandTotal) * 100) : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
      }
    >
      {/* Power BI Executive Header */}
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroHeader}>
          <View>
            <View style={styles.badge}>
              <Ionicons name="pulse-outline" size={12} color={BrandColors.cyan} />
              <Text style={styles.badgeText}>{prefix.toUpperCase()} INTELLIGENCE</Text>
            </View>
            <Text style={styles.heroTitle}>Executive Analytics</Text>
          </View>
          <View style={styles.periodTag}>
            <Text style={styles.periodTagText}>
              {PERIOD_OPTIONS.find((p) => p.key === period)?.label || 'Today'}
            </Text>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{monthlyCount}</Text>
            <Text style={styles.kpiLbl}>Counselings</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{topEducatorRows.length}</Text>
            <Text style={styles.kpiLbl}>Active Educators</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{brandShare}%</Text>
            <Text style={styles.kpiLbl}>Brand Share</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{campCount}</Text>
            <Text style={styles.kpiLbl}>Camps</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Power BI Slicer Pill Bar */}
      <View style={styles.slicerTrack}>
        {PERIOD_OPTIONS.map((p) => {
          const active = period === p.key;
          return (
            <Pressable
              key={p.key}
              style={[styles.slicerBtn, active && styles.slicerBtnActive]}
              onPress={() => setPeriod(p.key)}
            >
              <Text style={[styles.slicerText, active && styles.slicerTextActive]}>
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <View style={styles.cards}>
          <AnalyticsSectionCard
            title="Monthly Counseling"
            subtitle="Patient counselings over time"
            icon="bar-chart-outline"
            variant="verticalBar"
            payload={data?.monthly}
            accentColor={BrandColors.navy}
          />
          <AnalyticsSectionCard
            title="Top Educators"
            subtitle="Ranked by prescribed sessions"
            icon="trophy-outline"
            variant="ranked"
            payload={data?.topEducators}
            accentColor={BrandColors.success}
          />
          <AnalyticsSectionCard
            title="Inactive Educators"
            subtitle="Non-prescribed / low-activity educators"
            icon="alert-circle-outline"
            variant="ranked"
            payload={data?.notEducators}
            accentColor={BrandColors.warning}
          />
          <AnalyticsSectionCard
            title="Brand vs Non-Brand"
            subtitle="Prescription share breakdown"
            icon="pie-chart-outline"
            variant="proportion"
            payload={data?.gender}
            accentColor={BrandColors.cyan}
          />
          <AnalyticsSectionCard
            title="Camp Distribution"
            subtitle="Camps conducted by date"
            icon="people-outline"
            variant="verticalBar"
            payload={data?.camp}
            accentColor={BrandColors.crimson}
          />
          <AnalyticsSectionCard
            title="Blood Pressure Metrics"
            subtitle="Daily average Systolic vs Diastolic"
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
          <AnalyticsSectionCard
            title="Doctor Metrics (Doctors Prescribed)"
            subtitle="HCPs with prescribed medicines"
            icon="medkit-outline"
            variant="ranked"
            payload={data?.obesity}
            accentColor={BrandColors.indigoButton}
          />
          <AnalyticsSectionCard
            title="Doctor Metrics (Not Prescribed)"
            subtitle="HCPs without medicine recorded"
            icon="close-circle-outline"
            variant="ranked"
            payload={data?.doctorNot}
            accentColor={BrandColors.crimson}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 14, gap: 14, paddingBottom: 32 },
  hero: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    elevation: 5,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
    marginBottom: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: BrandColors.cyan,
    letterSpacing: 0.6,
  },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#ffffff' },
  periodTag: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  periodTagText: { fontSize: 11, fontWeight: '800', color: '#ffffff' },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kpiBox: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  kpiVal: { fontSize: 20, fontWeight: '800', color: '#ffffff' },
  kpiLbl: { fontSize: 11, color: 'rgba(255,255,255,0.82)', marginTop: 1 },
  slicerTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  slicerBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  slicerBtnActive: { backgroundColor: BrandColors.navy },
  slicerText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  slicerTextActive: { color: '#ffffff' },
  loader: { marginTop: 32 },
  cards: { gap: 14 },
});
