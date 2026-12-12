import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system/legacy';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  educatorApi,
  getEducatorPatientExportUrl,
  PERIOD_OPTIONS,
  type PeriodFilter,
} from '@/src/api/roles';
import { tokenStorage } from '@/src/auth/storage';
import {
  getOfflinePatientQueue,
  loadPatientDraft,
  syncOfflinePatients,
} from '@/src/offline/patientQueue';
import { BrandColors } from '@/src/theme/colors';
import { isFollowupEligible } from '@/src/constants/followupQuestions';

const STATUS_OPTIONS = ['', 'Pending', 'Approved', 'Rejected'] as const;
const GENDER_OPTIONS = ['', 'Male', 'Female'] as const;
const BRAND_OPTIONS = ['', 'Yes', 'No'] as const;

function statusBadgeStyle(status?: string | null) {
  if (status === 'Approved') return { bg: '#dcfce7', text: '#166534' };
  if (status === 'Rejected') return { bg: '#fee2e2', text: '#991b1b' };
  return { bg: '#fef3c7', text: '#92400e' };
}

export default function EducatorPatientsScreen() {
  const router = useRouter();

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [hasDraft, setHasDraft] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExportReport = async () => {
    setExporting(true);
    try {
      const token = await tokenStorage.getToken();
      const url = getEducatorPatientExportUrl(period);

      if (Platform.OS === 'web') {
        Alert.alert('Export URL', url);
        return;
      }

      const fileUri = `${FileSystem.cacheDirectory}educator_patients_${period}.csv`;
      const result = await FileSystem.downloadAsync(url, fileUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (result.status !== 200) {
        Alert.alert('Export Failed', `Server returned status ${result.status}.`);
        return;
      }

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Patient Report',
        });
      } else {
        Alert.alert('Downloaded', `Saved to ${result.uri}`);
      }
    } catch {
      Alert.alert('Export Failed', 'Unable to download patient report.');
    } finally {
      setExporting(false);
    }
  };

  const refreshQueueCount = useCallback(async () => {
    const [q, draft] = await Promise.all([
      getOfflinePatientQueue(),
      loadPatientDraft('educator'),
    ]);
    setPendingSyncCount(q.filter((item) => item.mode === 'educator').length);
    setHasDraft(Boolean(draft));
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshQueueCount();
    }, [refreshQueueCount])
  );

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const res = await syncOfflinePatients();
      await refreshQueueCount();
      if (res.synced > 0) {
        void refetch();
        Alert.alert('Synced', `${res.synced} offline patient(s) uploaded.`);
      } else {
        Alert.alert('Offline Sync', 'Still offline or pending items remain.');
      }
    } finally {
      setSyncing(false);
    }
  };

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: [
      'educator',
      'patients',
      page,
      appliedSearch,
      statusFilter,
      genderFilter,
      brandFilter,
      period,
    ],
    queryFn: () =>
      educatorApi.getPatientsPaginated({
        page,
        per_page: 10,
        search: appliedSearch,
        approved_status: statusFilter,
        gender: genderFilter,
        cipla_brand_prescribed: brandFilter,
        period,
      }),
  });

  const patients = data?.data ?? [];
  const meta = data?.meta ?? {
    current_page: page,
    last_page: 1,
    per_page: 10,
    total: patients.length,
  };

  const applySearch = () => {
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setGenderFilter('');
    setBrandFilter('');
    setPeriod('all');
    setPage(1);
  };

  const activeFilterCount =
    (statusFilter ? 1 : 0) + (genderFilter ? 1 : 0) + (brandFilter ? 1 : 0);

  return (
    <View style={styles.container}>
      {/* Search + Filter Toggle Bar */}
      <View style={styles.topControls}>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color={BrandColors.navy} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search name, mobile, doctor..."
              value={searchInput}
              onChangeText={setSearchInput}
              returnKeyType="search"
              onSubmitEditing={applySearch}
            />
            {searchInput.length > 0 && (
              <Pressable
                onPress={() => {
                  setSearchInput('');
                  setAppliedSearch('');
                  setPage(1);
                }}
              >
                <Ionicons name="close-circle" size={18} color="#94a3b8" />
              </Pressable>
            )}
          </View>

          <Pressable style={styles.searchBtn} onPress={applySearch}>
            <Text style={styles.searchBtnText}>Go</Text>
          </Pressable>

          <Pressable
            style={[
              styles.filterBtn,
              (showFilters || activeFilterCount > 0) && styles.filterBtnActive,
            ]}
            onPress={() => setShowFilters((p) => !p)}
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={
                showFilters || activeFilterCount > 0 ? '#ffffff' : BrandColors.navy
              }
            />
            {activeFilterCount > 0 && (
              <Text style={styles.filterCount}>{activeFilterCount}</Text>
            )}
          </Pressable>
        </View>

        {showFilters && (
          <View style={styles.filterPanel}>
            <FilterRow
              label="RM Status"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            />
            <FilterRow
              label="Gender"
              options={GENDER_OPTIONS}
              value={genderFilter}
              onChange={(v) => {
                setGenderFilter(v);
                setPage(1);
              }}
            />
            <FilterRow
              label="Cipla Brand"
              options={BRAND_OPTIONS}
              value={brandFilter}
              onChange={(v) => {
                setBrandFilter(v);
                setPage(1);
              }}
            />
            <Pressable style={styles.resetBtn} onPress={resetFilters}>
              <Text style={styles.resetText}>Reset All Filters</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.periodTrack}>
          {PERIOD_OPTIONS.map((p) => {
            const active = period === p.key;
            return (
              <Pressable
                key={p.key}
                style={[styles.periodBtn, active && styles.periodBtnActive]}
                onPress={() => {
                  setPeriod(p.key);
                  setPage(1);
                }}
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

        <View style={styles.summaryBar}>
          <Text style={styles.summaryText}>
            Total: {meta.total} {meta.total === 1 ? 'patient' : 'patients'}
          </Text>
          <View style={styles.pagePill}>
            <Text style={styles.pagePillText}>
              Page {meta.current_page} / {meta.last_page}
            </Text>
          </View>
        </View>

        <View style={styles.actionBarRow}>
          <Pressable
            style={[styles.exportBtn, exporting && styles.btnDisabled]}
            onPress={() => void handleExportReport()}
            disabled={exporting}
          >
            <Ionicons name="download-outline" size={16} color="#ffffff" />
            <Text style={styles.addBtnText}>
              {exporting ? 'Exporting...' : 'Patient Report'}
            </Text>
          </Pressable>
          <Pressable
            style={styles.addBtn}
            onPress={() => router.push('/educator/inquiry' as any)}
          >
            <Ionicons name="add-circle-outline" size={16} color="#ffffff" />
            <Text style={styles.addBtnText}>
              {hasDraft ? 'Resume Draft' : 'New Patient'}
            </Text>
          </Pressable>
        </View>

        {pendingSyncCount > 0 && (
          <View style={styles.syncBanner}>
            <Text style={styles.syncText}>
              {pendingSyncCount} offline patient(s) waiting to sync
            </Text>
            <Pressable
              style={styles.syncBtn}
              onPress={() => void handleManualSync()}
              disabled={syncing}
            >
              <Text style={styles.syncBtnText}>
                {syncing ? 'Syncing...' : 'Sync Now'}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <FlatList
          data={patients}
          keyExtractor={(item) => String(item.id)}
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>No patients match your filters.</Text>
          }
          renderItem={({ item }) => {
            const badge = statusBadgeStyle(item.approved_status);
            return (
              <Pressable
                style={styles.card}
                onPress={() =>
                  router.push({
                    pathname: '/educator/patient-detail' as any,
                    params: { id: String(item.id) },
                  })
                }
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>
                      {item.patient_name || 'Unnamed'}
                    </Text>
                    <Text style={styles.subMeta}>
                      {item.mobile_number || 'N/A'} • {item.gender || '-'} • Age{' '}
                      {item.age || '-'}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.badgeText, { color: badge.text }]}>
                      {item.approved_status || 'Pending'}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailGrid}>
                  <Text style={styles.detailItem}>
                    Doctor: <Text style={styles.detailVal}>{item.doctor_name || 'N/A'}</Text>
                  </Text>
                  <Text style={styles.detailItem}>
                    Camp: <Text style={styles.detailVal}>{item.camp_id || 'N/A'}</Text>
                  </Text>
                  <Text style={styles.detailItem}>
                    Wt/Ht:{' '}
                    <Text style={styles.detailVal}>
                      {item.weight || '-'}kg / {item.height || '-'}cm
                    </Text>
                  </Text>
                  <Text style={styles.detailItem}>
                    BP: <Text style={styles.detailVal}>{item.blood_pressure || '-'}</Text>
                  </Text>
                  <Text style={styles.detailItem}>
                    Cipla:{' '}
                    <Text style={styles.detailVal}>
                      {item.cipla_brand_prescribed || 'No'}
                    </Text>
                  </Text>
                  <Text style={styles.detailItem}>
                    Date: <Text style={styles.detailVal}>{item.date || '-'}</Text>
                  </Text>
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.detailBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/educator/patient-detail' as any,
                        params: { id: String(item.id) },
                      })
                    }
                  >
                    <Ionicons name="eye-outline" size={14} color="#ffffff" />
                    <Text style={styles.btnText}>Details</Text>
                  </Pressable>
                  {item.approved_status === 'Rejected' && (
                    <Pressable
                      style={styles.uploadBtn}
                      onPress={() =>
                        router.push({
                          pathname: '/educator/upload-documents' as any,
                          params: {
                            patient_id: String(item.id),
                            patient_name: item.patient_name || '',
                          },
                        })
                      }
                    >
                      <Ionicons name="cloud-upload-outline" size={14} color="#ffffff" />
                      <Text style={styles.btnText}>Upload</Text>
                    </Pressable>
                  )}
                  {isFollowupEligible(item) && (
                    <Pressable
                      style={styles.followupBtn}
                      onPress={() =>
                        router.push({
                          pathname: '/educator/followups' as any,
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
                  )}
                </View>
              </Pressable>
            );
          }}
          ListFooterComponent={
            meta.last_page > 1 ? (
              <View style={styles.pagination}>
                <Pressable
                  style={[
                    styles.pageBtn,
                    meta.current_page <= 1 && styles.pageBtnDisabled,
                  ]}
                  disabled={meta.current_page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <Ionicons name="chevron-back" size={16} color="#ffffff" />
                  <Text style={styles.pageBtnText}>Prev</Text>
                </Pressable>

                <Text style={styles.pageInfo}>
                  {meta.current_page} / {meta.last_page}
                </Text>

                <Pressable
                  style={[
                    styles.pageBtn,
                    meta.current_page >= meta.last_page && styles.pageBtnDisabled,
                  ]}
                  disabled={meta.current_page >= meta.last_page}
                  onPress={() =>
                    setPage((p) => Math.min(meta.last_page, p + 1))
                  }
                >
                  <Text style={styles.pageBtnText}>Next</Text>
                  <Ionicons name="chevron-forward" size={16} color="#ffffff" />
                </Pressable>
              </View>
            ) : undefined
          }
        />
      )}
    </View>
  );
}

function FilterRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.chipRow}>
          {options.map((opt) => {
            const active = value === opt;
            return (
              <Pressable
                key={opt || 'all'}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => onChange(opt)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {opt || 'All'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg, padding: 12 },
  topControls: { gap: 10, marginBottom: 10 },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 13, color: BrandColors.textPrimary },
  searchBtn: {
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    height: 42,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  searchBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  periodTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 10,
    padding: 3,
    gap: 4,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  periodBtnActive: { backgroundColor: BrandColors.navy },
  periodText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  periodTextActive: { color: '#ffffff' },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.navy,
    borderRadius: 10,
    height: 42,
    paddingHorizontal: 12,
  },
  filterBtnActive: { backgroundColor: BrandColors.navy },
  filterCount: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  filterPanel: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 10,
  },
  filterGroup: { gap: 4 },
  filterLabel: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  chipRow: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.pageBg,
  },
  chipActive: { backgroundColor: BrandColors.navy, borderColor: BrandColors.navy },
  chipText: { fontSize: 12, color: BrandColors.textPrimary, fontWeight: '600' },
  chipTextActive: { color: '#ffffff' },
  resetBtn: { alignSelf: 'flex-end' },
  resetText: { fontSize: 12, fontWeight: '700', color: BrandColors.crimson },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  pagePill: {
    backgroundColor: BrandColors.iceBg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pagePillText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  actionBarRow: {
    flexDirection: 'row',
    gap: 10,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.success,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.crimson,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnDisabled: { opacity: 0.7 },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#f59e0b',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  syncText: { fontSize: 12, fontWeight: '700', color: '#92400e', flex: 1 },
  syncBtn: {
    backgroundColor: BrandColors.navy,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  syncBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  loader: { marginTop: 32 },
  list: { gap: 10, paddingBottom: 24 },
  empty: { textAlign: 'center', color: BrandColors.textMuted, marginTop: 32 },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  name: { fontSize: 16, fontWeight: '700', color: BrandColors.navy },
  subMeta: { fontSize: 12, color: BrandColors.textMuted, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: BrandColors.pageBg,
    borderRadius: 8,
    padding: 8,
  },
  detailItem: { width: '48%', fontSize: 12, color: BrandColors.textMuted },
  detailVal: { color: BrandColors.textPrimary, fontWeight: '600' },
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
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: BrandColors.navy,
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
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
    paddingVertical: 8,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.navy,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  pageInfo: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
});
