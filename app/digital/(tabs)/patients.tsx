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

import { digitalApi } from '@/src/api/roles';
import { BrandColors } from '@/src/theme/colors';

const PER_PAGE = 10;

export default function DigitalPatientsScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data: patients = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['digital', 'patients'],
    queryFn: digitalApi.getPatients,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p: any) =>
        (p.patient_name || '').toLowerCase().includes(q) ||
        (p.mobile_number || '').toLowerCase().includes(q) ||
        (p.doctor_name || '').toLowerCase().includes(q) ||
        (p.educator_name || '').toLowerCase().includes(q)
    );
  }, [patients, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paged = useMemo(() => {
    const start = (page - 1) * PER_PAGE;
    return filtered.slice(start, start + PER_PAGE);
  }, [filtered, page]);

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
          <Text style={styles.bannerTitle}>Digital Patient List</Text>
          <Text style={styles.bannerSub}>
            {filtered.length} patient{filtered.length === 1 ? '' : 's'}
          </Text>
        </View>
        <Pressable
          style={styles.addBtn}
          onPress={() => router.push('/digital/(tabs)/inquiry' as any)}
        >
          <Ionicons name="add" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>New</Text>
        </Pressable>
      </LinearGradient>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={16} color={BrandColors.textMuted} />
        <TextInput
          style={styles.search}
          placeholder="Search patients, mobile, doctor, educator..."
          placeholderTextColor={BrandColors.textMuted}
          value={search}
          onChangeText={(v) => {
            setSearch(v);
            setPage(1);
          }}
        />
        {search.length > 0 ? (
          <Pressable
            onPress={() => {
              setSearch('');
              setPage(1);
            }}
          >
            <Ionicons name="close-circle" size={16} color={BrandColors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <FlatList
          data={paged}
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
          renderItem={({ item }: { item: any }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.patient_name || 'Unnamed'}</Text>
                  <Text style={styles.subMeta}>
                    {item.mobile_number || 'N/A'} • {item.gender || '-'} • Age{' '}
                    {item.age || '-'}
                  </Text>
                </View>
                <View style={styles.datePill}>
                  <Text style={styles.datePillText}>{item.date || '-'}</Text>
                </View>
              </View>

              <View style={styles.detailGrid}>
                <DetailCell label="Doctor" value={item.doctor_name} />
                <DetailCell label="Educator" value={item.educator_name} />
                <DetailCell
                  label="Wt / Ht"
                  value={`${item.weight || '-'} kg / ${item.height || '-'} cm`}
                />
                <DetailCell label="Cipla Brand" value={item.cipla_brand_prescribed} />
                <DetailCell label="Camp" value={item.camp_id} />
              </View>

              <View style={styles.cardActions}>
                <Pressable
                  style={styles.detailBtn}
                  onPress={() =>
                    router.push({
                      pathname: '/digital/patient-detail' as any,
                      params: { id: String(item.id) },
                    })
                  }
                >
                  <Ionicons name="eye-outline" size={14} color="#ffffff" />
                  <Text style={styles.btnText}>Details</Text>
                </Pressable>
                <Pressable
                  style={styles.followupBtn}
                  onPress={() =>
                    router.push({
                      pathname: '/digital/followup' as any,
                      params: {
                        patient_id: String(item.id),
                        patient_name: item.patient_name || '',
                      },
                    })
                  }
                >
                  <Ionicons name="clipboard-outline" size={14} color="#ffffff" />
                  <Text style={styles.btnText}>Follow-ups</Text>
                </Pressable>
              </View>
            </View>
          )}
          ListFooterComponent={
            filtered.length > 0 ? (
              <View style={styles.paginationCard}>
                <Pressable
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <Text
                    style={[
                      styles.pageBtnText,
                      page <= 1 && styles.pageBtnTextDisabled,
                    ]}
                  >
                    Prev
                  </Text>
                </Pressable>
                <Text style={styles.pageInfo}>
                  Page {page} of {totalPages} ({filtered.length})
                </Text>
                <Pressable
                  style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                  disabled={page >= totalPages}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <Text
                    style={[
                      styles.pageBtnText,
                      page >= totalPages && styles.pageBtnTextDisabled,
                    ]}
                  >
                    Next
                  </Text>
                </Pressable>
              </View>
            ) : undefined
          }
        />
      )}
    </View>
  );
}

function DetailCell({ label, value }: { label: string; value?: any }) {
  return (
    <View style={styles.detailItem}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={1}>
        {value ? String(value) : '-'}
      </Text>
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
  },
  bannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: { fontSize: 16, fontWeight: '800', color: '#ffffff' },
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.82)' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.crimson,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addBtnText: { fontSize: 12, fontWeight: '800', color: '#ffffff' },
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
    paddingVertical: 9,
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
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 10,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  name: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  subMeta: { fontSize: 12, color: BrandColors.textMuted, marginTop: 1 },
  datePill: {
    backgroundColor: BrandColors.iceBg,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  datePillText: { fontSize: 10, fontWeight: '700', color: BrandColors.navy },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: BrandColors.pageBg,
    borderRadius: 10,
    padding: 10,
  },
  detailItem: { width: '48%', gap: 1 },
  detailLabel: { fontSize: 10, fontWeight: '700', color: BrandColors.textMuted },
  detailValue: { fontSize: 12, fontWeight: '600', color: BrandColors.textPrimary },
  cardActions: { flexDirection: 'row', gap: 8 },
  detailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: BrandColors.indigoButton,
    borderRadius: 8,
    paddingVertical: 9,
  },
  followupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: BrandColors.maroon,
    borderRadius: 8,
    paddingVertical: 9,
  },
  btnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  paginationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  pageBtn: {
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pageBtnDisabled: {
    backgroundColor: BrandColors.pageBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  pageBtnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
  pageBtnTextDisabled: { color: BrandColors.textMuted },
  pageInfo: { fontSize: 12, fontWeight: '800', color: BrandColors.navy },
});
