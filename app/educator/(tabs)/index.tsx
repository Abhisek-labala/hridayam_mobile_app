import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { educatorApi } from '@/src/api/roles';
import { useAuth } from '@/src/auth/AuthContext';
import {
  getOfflinePatientQueue,
  loadPatientDraft,
} from '@/src/offline/patientQueue';
import { BrandColors } from '@/src/theme/colors';

export default function EducatorDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [hasDraft, setHasDraft] = useState(false);
  const [offlineCount, setOfflineCount] = useState(0);

  const {
    data: ongoingCamp,
    refetch: refetchCamp,
    isRefetching: campRefetching,
  } = useQuery({
    queryKey: ['educator', 'ongoing-camp'],
    queryFn: educatorApi.getOngoingCamp,
  });

  const {
    data: todayRes,
    refetch: refetchToday,
    isRefetching: todayRefetching,
  } = useQuery({
    queryKey: ['educator', 'dashboard-today'],
    queryFn: () => educatorApi.getPatientsPaginated({ period: 'today', per_page: 3, page: 1 }),
  });

  const { data: allRes, refetch: refetchAll } = useQuery({
    queryKey: ['educator', 'dashboard-all'],
    queryFn: () => educatorApi.getPatientsPaginated({ period: 'all', per_page: 1, page: 1 }),
  });

  useFocusEffect(
    useCallback(() => {
      void Promise.all([
        loadPatientDraft('educator'),
        getOfflinePatientQueue(),
      ]).then(([draft, q]) => {
        setHasDraft(Boolean(draft));
        setOfflineCount(q.filter((item) => item.mode === 'educator').length);
      });
    }, [])
  );

  const todayPatients = todayRes?.data ?? [];
  const todayTotal = todayRes?.meta?.total ?? 0;
  const allTotal = allRes?.meta?.total ?? 0;

  const onRefresh = () => {
    void refetchCamp();
    void refetchToday();
    void refetchAll();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={campRefetching || todayRefetching}
          onRefresh={onRefresh}
        />
      }
    >
      {/* Hero Banner */}
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroGreeting}>Welcome back,</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {user?.full_name || user?.user_name || 'Educator'}
            </Text>
          </View>
          <View
            style={[
              styles.campBadge,
              {
                backgroundColor: ongoingCamp
                  ? 'rgba(85, 206, 99, 0.22)'
                  : 'rgba(255,255,255,0.16)',
              },
            ]}
          >
            <View
              style={[
                styles.campDot,
                {
                  backgroundColor: ongoingCamp
                    ? BrandColors.success
                    : 'rgba(255,255,255,0.7)',
                },
              ]}
            />
            <Text style={styles.campBadgeText}>
              {ongoingCamp ? `Camp #${ongoingCamp.camp_id}` : 'No Camp'}
            </Text>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <HeroKpi label="Today's Patients" value={String(todayTotal)} />
          <HeroKpi label="Total Patients" value={String(allTotal)} />
          <HeroKpi
            label="Camp Status"
            value={ongoingCamp ? 'Active' : 'Idle'}
          />
          <HeroKpi label="Offline Queue" value={String(offlineCount)} />
        </View>
      </LinearGradient>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        <ActionTile
          icon="medkit-outline"
          title="Camp"
          subtitle="Start, stop & history"
          color={BrandColors.navy}
          onPress={() => router.push('/educator/camp' as any)}
        />
        <ActionTile
          icon="person-add-outline"
          title={hasDraft ? 'Resume Draft' : 'Patient Info'}
          subtitle={hasDraft ? 'Continue saved form' : 'New patient inquiry'}
          color={BrandColors.crimson}
          onPress={() => router.push('/educator/inquiry' as any)}
        />
        <ActionTile
          icon="people-outline"
          title="Patient List"
          subtitle="Filter & export report"
          color={BrandColors.maroon}
          onPress={() => router.push('/educator/patients' as any)}
        />
        <ActionTile
          icon="bar-chart-outline"
          title="Analytics"
          subtitle="Live charts & vitals"
          color={BrandColors.indigoButton}
          onPress={() => router.push('/educator/analytics' as any)}
        />
      </View>

      {/* Today's Recent Patients */}
      <View style={styles.recentHeader}>
        <Text style={styles.sectionTitle}>Today&apos;s Patients</Text>
        <Pressable onPress={() => router.push('/educator/patients' as any)}>
          <Text style={styles.viewAll}>View All</Text>
        </Pressable>
      </View>

      <View style={styles.recentCard}>
        {todayPatients.length === 0 ? (
          <Text style={styles.emptyRecent}>
            No patients registered today yet.
          </Text>
        ) : (
          todayPatients.map((p, idx) => (
            <Pressable
              key={p.id}
              style={[
                styles.recentRow,
                idx < todayPatients.length - 1 && styles.recentDivider,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/educator/patient-detail' as any,
                  params: { id: String(p.id) },
                })
              }
            >
              <View style={styles.recentAvatar}>
                <Text style={styles.recentInitial}>
                  {(p.patient_name || 'P').charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.recentName}>
                  {p.patient_name || 'Unnamed'}
                </Text>
                <Text style={styles.recentMeta}>
                  {p.mobile_number || 'N/A'} • {p.doctor_name || 'N/A'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={BrandColors.textMuted}
              />
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function HeroKpi({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kpiBox}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

function ActionTile({
  icon,
  title,
  subtitle,
  color,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.tile} onPress={onPress}>
      <View style={[styles.tileIcon, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSubtitle}>{subtitle}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 14, gap: 16, paddingBottom: 32 },
  hero: {
    borderRadius: 18,
    padding: 16,
    gap: 14,
    elevation: 4,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroGreeting: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  heroName: { fontSize: 20, fontWeight: '800', color: '#ffffff', marginTop: 2 },
  campBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  campDot: { width: 8, height: 8, borderRadius: 4 },
  campBadgeText: { fontSize: 11, fontWeight: '700', color: '#ffffff' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiBox: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  kpiValue: { fontSize: 20, fontWeight: '800', color: '#ffffff' },
  kpiLabel: { fontSize: 11, color: 'rgba(255,255,255,0.82)', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: BrandColors.navy },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48%',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 5,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tileTitle: { fontSize: 14, fontWeight: '700', color: BrandColors.navy },
  tileSubtitle: { fontSize: 12, color: BrandColors.textMuted },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewAll: { fontSize: 13, fontWeight: '700', color: BrandColors.crimson },
  recentCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  emptyRecent: {
    fontSize: 13,
    color: BrandColors.textMuted,
    textAlign: 'center',
    paddingVertical: 18,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  recentDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  recentAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentInitial: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  recentName: { fontSize: 14, fontWeight: '700', color: BrandColors.navy },
  recentMeta: { fontSize: 12, color: BrandColors.textMuted, marginTop: 2 },
});
