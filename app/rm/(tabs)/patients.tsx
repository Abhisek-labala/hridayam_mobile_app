import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { rmApi } from '@/src/api/roles';
import { BrandColors } from '@/src/theme/colors';

const PER_PAGE = 10;
type StatusFilter = 'All' | 'Pending' | 'Approved' | 'Rejected';

export default function RmPatientsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [page, setPage] = useState(1);
  const [acting, setActing] = useState<{
    id: number;
    type: 'approve' | 'reject';
  } | null>(null);

  const { data: patients = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['rm', 'patients'],
    queryFn: rmApi.getPatients,
  });

  const approveMutation = useMutation({
    mutationFn: rmApi.approvePatient,
    onSuccess: (res) => {
      Alert.alert('Approved', res.message || 'Patient approved successfully');
      void queryClient.invalidateQueries({ queryKey: ['rm', 'patients'] });
    },
    onError: () => Alert.alert('Error', 'Failed to approve patient.'),
    onSettled: () => setActing(null),
  });

  const rejectMutation = useMutation({
    mutationFn: rmApi.rejectPatient,
    onSuccess: (res) => {
      Alert.alert('Rejected', res.message || 'Patient rejected successfully');
      void queryClient.invalidateQueries({ queryKey: ['rm', 'patients'] });
    },
    onError: () => Alert.alert('Error', 'Failed to reject patient.'),
    onSettled: () => setActing(null),
  });

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    patients.forEach((p: any) => {
      const s = p.approved_status || 'Pending';
      if (s === 'Approved') approved++;
      else if (s === 'Rejected') rejected++;
      else pending++;
    });
    return { pending, approved, rejected };
  }, [patients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p: any) => {
      const s = p.approved_status || 'Pending';
      if (statusFilter !== 'All' && s !== statusFilter) return false;
      if (!q) return true;
      return (
        (p.patient_name || '').toLowerCase().includes(q) ||
        (p.mobile_number || '').toLowerCase().includes(q) ||
        (p.doctor_name || '').toLowerCase().includes(q) ||
        s.toLowerCase().includes(q)
      );
    });
  }, [patients, search, statusFilter]);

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
        <Text style={styles.bannerTitle}>Patient Approval List</Text>
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{counts.pending}</Text>
            <Text style={styles.kpiLbl}>Pending</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{counts.approved}</Text>
            <Text style={styles.kpiLbl}>Approved</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{counts.rejected}</Text>
            <Text style={styles.kpiLbl}>Rejected</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Status Filter Pills */}
      <View style={styles.statusTrack}>
        {(['All', 'Pending', 'Approved', 'Rejected'] as StatusFilter[]).map((s) => {
          const active = statusFilter === s;
          return (
            <Pressable
              key={s}
              style={[styles.statusBtn, active && styles.statusBtnActive]}
              onPress={() => {
                setStatusFilter(s);
                setPage(1);
              }}
            >
              <Text style={[styles.statusBtnText, active && styles.statusBtnTextActive]}>
                {s}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={16} color={BrandColors.textMuted} />
        <TextInput
          style={styles.search}
          placeholder="Search patient, mobile, doctor..."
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
              <Ionicons name="checkmark-done-outline" size={30} color={BrandColors.textMuted} />
              <Text style={styles.empty}>No patient records for review.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const st = item.approved_status || 'Pending';
            const badgeStyle =
              st === 'Approved'
                ? { bg: '#e8f8ec', text: '#166534' }
                : st === 'Rejected'
                ? { bg: '#fdecee', text: BrandColors.danger }
                : { bg: '#fef3c7', text: '#92400e' };
            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{item.patient_name || 'Unnamed'}</Text>
                    <Text style={styles.subMeta}>
                      {item.mobile_number || 'N/A'} • {item.gender || '-'} • Age{' '}
                      {item.age || '-'}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: badgeStyle.bg }]}>
                    <Text style={[styles.badgeText, { color: badgeStyle.text }]}>
                      {st}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailGrid}>
                  <DetailCell label="Doctor" value={item.doctor_name} />
                  <DetailCell label="Camp" value={item.camp_id} />
                  <DetailCell
                    label="Wt / Ht"
                    value={`${item.weight || '-'} kg / ${item.height || '-'} cm`}
                  />
                  <DetailCell label="Cipla Brand" value={item.cipla_brand_prescribed} />
                  <DetailCell label="Date" value={item.date} />
                  <DetailCell
                    label="Docs"
                    value={[
                      item.consent_form_file ? 'Consent' : null,
                      (item as any).prescription_file || item.prescription_files?.length
                        ? 'Rx'
                        : null,
                      item.purchase_bill ? 'Bill' : null,
                    ]
                      .filter(Boolean)
                      .join(', ') || 'None'}
                  />
                </View>

                <View style={styles.actions}>
                  <Pressable
                    style={styles.detailBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/rm/patient-detail' as any,
                        params: { id: String(item.id) },
                      })
                    }
                  >
                    <Ionicons name="eye-outline" size={14} color="#ffffff" />
                    <Text style={styles.btnText}>Details</Text>
                  </Pressable>
                  {st === 'Pending' && (
                    <>
                      <Pressable
                        style={[
                          styles.approveBtn,
                          acting?.id === item.id && { opacity: 0.75 },
                        ]}
                        disabled={acting?.id === item.id}
                        onPress={() => {
                          setActing({ id: item.id, type: 'approve' });
                          approveMutation.mutate(item.id);
                        }}
                      >
                        {acting?.id === item.id && acting.type === 'approve' ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Ionicons name="checkmark-outline" size={14} color="#ffffff" />
                            <Text style={styles.btnText}>Approve</Text>
                          </>
                        )}
                      </Pressable>
                      <Pressable
                        style={[
                          styles.rejectBtn,
                          acting?.id === item.id && { opacity: 0.75 },
                        ]}
                        disabled={acting?.id === item.id}
                        onPress={() => {
                          setActing({ id: item.id, type: 'reject' });
                          rejectMutation.mutate(item.id);
                        }}
                      >
                        {acting?.id === item.id && acting.type === 'reject' ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Ionicons name="close-outline" size={14} color="#ffffff" />
                            <Text style={styles.btnText}>Reject</Text>
                          </>
                        )}
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
            );
          }}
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
    borderRadius: 16,
    padding: 14,
    gap: 10,
    elevation: 3,
  },
  bannerTitle: { fontSize: 16, fontWeight: '800', color: '#ffffff' },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  kpiVal: { fontSize: 17, fontWeight: '800', color: '#ffffff' },
  kpiLbl: { fontSize: 10, color: 'rgba(255,255,255,0.82)' },
  statusTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  statusBtnActive: { backgroundColor: BrandColors.navy },
  statusBtnText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  statusBtnTextActive: { color: '#ffffff' },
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
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  name: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  subMeta: { fontSize: 12, color: BrandColors.textMuted, marginTop: 1 },
  badge: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '700' },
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
  actions: { flexDirection: 'row', gap: 8 },
  detailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: BrandColors.indigoButton,
    borderRadius: 8,
    paddingVertical: 9,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: BrandColors.success,
    borderRadius: 8,
    paddingVertical: 9,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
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
