import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { pmMisApi } from '@/src/api/roles';
import { useAuth } from '@/src/auth/AuthContext';
import { BrandColors } from '@/src/theme/colors';

function getInitials(name?: string | null): string {
  const parts = String(name || 'P').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export default function PmMisPatientsScreen() {
  const { role } = useAuth();
  const router = useRouter();
  const prefix = role === 'mis' ? 'mis' : 'pm';
  const [search, setSearch] = useState('');

  const { data: patients = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: [prefix, 'patients'],
    queryFn: () => pmMisApi.getPatients(prefix),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        (p.patient_name || '').toLowerCase().includes(q) ||
        (p.mobile_number || '').toLowerCase().includes(q) ||
        (p.doctor_name || '').toLowerCase().includes(q)
    );
  }, [patients, search]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        <View style={styles.bannerIcon}>
          <Ionicons name="people-outline" size={20} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>Patient Follow-up Directory</Text>
          <Text style={styles.bannerSub}>
            Select a patient to inspect Day 3–180 follow-ups
          </Text>
        </View>
        <View style={styles.bannerCount}>
          <Text style={styles.bannerCountText}>{filtered.length}</Text>
        </View>
      </LinearGradient>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color={BrandColors.textMuted} />
        <TextInput
          style={styles.search}
          placeholder={`Search ${prefix.toUpperCase()} patients, mobile, HCP...`}
          placeholderTextColor={BrandColors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 ? (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={17} color={BrandColors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => `${item.id ?? idx}`}
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Ionicons name="people-outline" size={30} color={BrandColors.textMuted} />
              <Text style={styles.empty}>No patient records found.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {getInitials(item.patient_name)}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.patient_name || 'Unnamed'}
                  </Text>
                  <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                      <Ionicons name="call-outline" size={11} color={BrandColors.navy} />
                      <Text style={styles.metaText}>
                        {item.mobile_number || 'N/A'}
                      </Text>
                    </View>
                    <View style={styles.metaChip}>
                      <Ionicons name="medkit-outline" size={11} color={BrandColors.crimson} />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {item.doctor_name || 'N/A'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <Pressable
                style={styles.followupBtn}
                onPress={() =>
                  router.push({
                    pathname: '/pm-mis/followups' as any,
                    params: {
                      patient_id: String(item.id),
                      patient_name: item.patient_name || '',
                    },
                  })
                }
              >
                <Ionicons name="clipboard-outline" size={15} color="#ffffff" />
                <Text style={styles.btnText}>View Day 3–180 Follow-ups</Text>
                <Ionicons name="arrow-forward" size={14} color="#ffffff" />
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg, padding: 14, gap: 10 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    elevation: 3,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  bannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: { fontSize: 16, fontWeight: '800', color: '#ffffff' },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  bannerCount: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bannerCountText: { fontSize: 15, fontWeight: '800', color: '#ffffff' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  search: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13,
    color: BrandColors.textPrimary,
  },
  loader: { marginTop: 32 },
  list: { gap: 10, paddingBottom: 24 },
  emptyCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    marginTop: 12,
  },
  empty: { textAlign: 'center', color: BrandColors.textMuted, fontSize: 13 },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: BrandColors.navy },
  name: { fontSize: 15, fontWeight: '700', color: BrandColors.navy },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.pageBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  metaText: { fontSize: 11, fontWeight: '600', color: BrandColors.textMuted },
  followupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 10,
  },
  btnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
});
