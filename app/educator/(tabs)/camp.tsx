import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  educatorApi,
  PERIOD_OPTIONS,
  type PeriodFilter,
} from '@/src/api/roles';
import { DropdownField } from '@/src/components/DropdownField';
import { BrandColors } from '@/src/theme/colors';

const CAMP_SLOTS = [1, 2, 3] as const;

const REMARK_OPTIONS = [
  { label: 'Select Remark', value: '' },
  { label: 'Doctor on leave', value: 'Doctor on leave' },
  { label: 'Educator on leave', value: 'Educator on leave' },
];

const CAMP_FILTER_OPTIONS = [
  { label: 'All Camps', value: '' },
  { label: 'Camp 1', value: '1' },
  { label: 'Camp 2', value: '2' },
  { label: 'Camp 3', value: '3' },
];

function getTodayIST(): string {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

export default function EducatorCampScreen() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'today' | 'history'>('today');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');
  const [remarksBySlot, setRemarksBySlot] = useState<Record<number, string>>({
    1: '',
    2: '',
    3: '',
  });

  // Camp History filter & pagination state
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPeriod, setHistoryPeriod] = useState<PeriodFilter>('all');
  const [historyCampFilter, setHistoryCampFilter] = useState('');
  const [fromDateInput, setFromDateInput] = useState('');
  const [toDateInput, setToDateInput] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');

  const {
    data: ongoingCamp,
    isLoading: campLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['educator', 'ongoing-camp'],
    queryFn: educatorApi.getOngoingCamp,
  });

  const {
    data: historyRes,
    isLoading: historyLoading,
    refetch: refetchHistory,
    isRefetching: historyRefetching,
  } = useQuery({
    queryKey: [
      'educator',
      'camp-history',
      historyPage,
      historyPeriod,
      historyCampFilter,
      appliedFromDate,
      appliedToDate,
    ],
    queryFn: () =>
      educatorApi.getCampHistoryPaginated({
        page: historyPage,
        per_page: 10,
        period: historyPeriod,
        camp_id: historyCampFilter,
        from_date: appliedFromDate,
        to_date: appliedToDate,
      }),
  });

  const campHistory = historyRes?.data ?? [];
  const historyMeta = historyRes?.meta ?? {
    current_page: historyPage,
    last_page: 1,
    per_page: 10,
    total: campHistory.length,
  };

  const { data: doctors = [] } = useQuery({
    queryKey: ['educator', 'doctors'],
    queryFn: educatorApi.getDoctors,
  });

  const { data: hclDetails } = useQuery({
    queryKey: ['educator', 'hcl-details', selectedDoctorId],
    queryFn: () => educatorApi.getHclDetails(Number(selectedDoctorId)),
    enabled: Boolean(selectedDoctorId),
  });

  useEffect(() => {
    if (ongoingCamp?.camp_id && ongoingCamp.remarks) {
      const slot = Number(ongoingCamp.camp_id);
      if (slot >= 1 && slot <= 3) {
        setRemarksBySlot((prev) => ({
          ...prev,
          [slot]: ongoingCamp.remarks || '',
        }));
      }
    }
  }, [ongoingCamp]);

  const invalidateCampQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['educator', 'ongoing-camp'] });
    void queryClient.invalidateQueries({ queryKey: ['educator', 'camp-history'] });
  };

  const startMutation = useMutation({
    mutationFn: (slot: number) => {
      const doctor = doctors.find((d) => String(d.id) === selectedDoctorId);
      return educatorApi.startCamp({
        camp_id: slot,
        doctor_id: doctor!.id,
        doctor_name: doctor!.name,
      });
    },
    onSuccess: (res) => {
      Alert.alert('Success', res.message || 'Your Camp is Start');
      invalidateCampQueries();
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.response?.data?.message || 'Unable to start camp.');
    },
  });

  const stopMutation = useMutation({
    mutationFn: ({ campDbId, remark }: { campDbId: number; remark: string }) =>
      educatorApi.stopCamp({
        camp_id: campDbId,
        remarks: remark || undefined,
      }),
    onSuccess: (res) => {
      Alert.alert('Success', res.message || 'Your Camp is End Now');
      invalidateCampQueries();
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.response?.data?.message || 'Unable to stop camp.');
    },
  });

  const executedMutation = useMutation({
    mutationFn: (campDbId: number) =>
      educatorApi.markCampExecuted({
        camp_id: campDbId,
        execution_status: 'EXECUTED',
      }),
    onSuccess: (res) => {
      Alert.alert('Success', res?.message || 'Camp marked as Executed.');
      invalidateCampQueries();
    },
    onError: (err: any) => {
      Alert.alert(
        'Error',
        err?.response?.data?.message || 'Failed to mark executed.'
      );
    },
  });

  const notExecutedMutation = useMutation({
    mutationFn: ({ campDbId, remark }: { campDbId: number; remark: string }) =>
      educatorApi.markCampNotExecuted({
        camp_id: campDbId,
        remarks: remark,
        execution_status: 'NOT EXECUTED',
      }),
    onSuccess: (res) => {
      Alert.alert('Success', res?.message || 'Camp marked as Not Executed.');
      invalidateCampQueries();
    },
    onError: (err: any) => {
      Alert.alert(
        'Error',
        err?.response?.data?.message || 'Failed to mark not executed.'
      );
    },
  });

  const handleStart = (slot: number) => {
    if (!selectedDoctorId) {
      Alert.alert('Select Doctor', 'Please select a doctor first.');
      return;
    }
    startMutation.mutate(slot);
  };

  const handleNotExecuted = (campDbId: number, slot: number) => {
    const remark = remarksBySlot[slot] || '';
    if (!remark) {
      Alert.alert('Remark Required', 'Please select a remark first.');
      return;
    }
    notExecutedMutation.mutate({ campDbId, remark });
  };

  const resetHistoryFilters = () => {
    setHistoryPeriod('all');
    setHistoryCampFilter('');
    setFromDateInput('');
    setToDateInput('');
    setAppliedFromDate('');
    setAppliedToDate('');
    setHistoryPage(1);
  };

  const todayDate = getTodayIST();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={activeTab === 'today' ? isRefetching : historyRefetching}
          onRefresh={() => {
            if (activeTab === 'today') void refetch();
            else void refetchHistory();
          }}
        />
      }
    >
      {/* Segmented Switch: Ongoing Camps vs Camp History */}
      <View style={styles.segmentTrack}>
        <Pressable
          style={[
            styles.segmentBtn,
            activeTab === 'today' && styles.segmentBtnActive,
          ]}
          onPress={() => setActiveTab('today')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'today' && styles.segmentTextActive,
            ]}
          >
            Ongoing Camps
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.segmentBtn,
            activeTab === 'history' && styles.segmentBtnActive,
          ]}
          onPress={() => setActiveTab('history')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'history' && styles.segmentTextActive,
            ]}
          >
            Camp History ({historyMeta.total})
          </Text>
        </Pressable>
      </View>

      {activeTab === 'today' ? (
        <>
          <View style={styles.sectionCard}>
            <LinearGradient
              colors={BrandColors.loginGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.cardHeader}
            >
              <Text style={styles.cardHeaderTitle}>Ongoing Camp Details</Text>
            </LinearGradient>

            <View style={styles.cardBody}>
              <DropdownField
                label="Select Doctor"
                required
                searchable
                placeholder="-- Select Doctor --"
                options={doctors.map((d) => ({
                  label: d.name,
                  value: String(d.id),
                }))}
                value={selectedDoctorId}
                onChange={setSelectedDoctorId}
              />

              {hclDetails?.status === 'success' && (
                <View style={styles.hclBox}>
                  <Text style={styles.hclText}>
                    MSL: {hclDetails.msl_code || '-'} • City:{' '}
                    {hclDetails.city || '-'} • {hclDetails.speciality || '-'}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {campLoading ? (
            <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
          ) : (
            CAMP_SLOTS.map((slot) => {
              const isSlotActive =
                Boolean(ongoingCamp) && Number(ongoingCamp?.camp_id) === slot;
              const campDbId = isSlotActive ? ongoingCamp!.id : 0;
              const displayDate = isSlotActive
                ? ongoingCamp!.date || todayDate
                : todayDate;
              const inTime = isSlotActive ? ongoingCamp!.in_time || '-' : '-';
              const outTime = isSlotActive ? ongoingCamp!.out_time || '-' : '-';

              return (
                <View
                  key={slot}
                  style={[styles.campCard, isSlotActive && styles.campCardActive]}
                >
                  <View style={styles.campTop}>
                    <View style={styles.campTitleRow}>
                      <View style={styles.srBadge}>
                        <Text style={styles.srText}>{slot}</Text>
                      </View>
                      <Text style={styles.campTitle}>Camp {slot}</Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: isSlotActive
                            ? '#dcfce7'
                            : BrandColors.iceBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: isSlotActive ? '#166534' : BrandColors.navy },
                        ]}
                      >
                        {isSlotActive ? 'Active' : 'Idle'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metaGrid}>
                    <Text style={styles.metaItem}>
                      Date: <Text style={styles.metaVal}>{displayDate}</Text>
                    </Text>
                    <Text style={styles.metaItem}>
                      In Time: <Text style={styles.metaVal}>{inTime}</Text>
                    </Text>
                    <Text style={styles.metaItem}>
                      Out Time: <Text style={styles.metaVal}>{outTime}</Text>
                    </Text>
                    {isSlotActive && ongoingCamp?.hcp_name ? (
                      <Text style={styles.metaItem}>
                        Doctor:{' '}
                        <Text style={styles.metaVal}>{ongoingCamp.hcp_name}</Text>
                      </Text>
                    ) : null}
                  </View>

                  <DropdownField
                    label="Remarks"
                    placeholder="Select Remark"
                    options={REMARK_OPTIONS}
                    value={remarksBySlot[slot] || ''}
                    onChange={(val) =>
                      setRemarksBySlot((prev) => ({ ...prev, [slot]: val }))
                    }
                  />

                  {campDbId ? (
                    <Pressable
                      style={styles.stopBtn}
                      onPress={() =>
                        stopMutation.mutate({
                          campDbId,
                          remark: remarksBySlot[slot] || '',
                        })
                      }
                      disabled={stopMutation.isPending}
                    >
                      <Text style={styles.btnText}>
                        {stopMutation.isPending ? 'Stopping...' : 'Stop'}
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => handleStart(slot)}
                      disabled={startMutation.isPending}
                      style={styles.startWrapper}
                    >
                      <LinearGradient
                        colors={BrandColors.buttonGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.startBtn}
                      >
                        <Text style={styles.btnText}>
                          {startMutation.isPending ? 'Starting...' : 'Start'}
                        </Text>
                      </LinearGradient>
                    </Pressable>
                  )}

                  <View style={styles.execRow}>
                    <Pressable
                      style={styles.executedBtn}
                      onPress={() => executedMutation.mutate(campDbId)}
                      disabled={executedMutation.isPending}
                    >
                      <Text style={styles.btnText}>Executed</Text>
                    </Pressable>
                    <Pressable
                      style={styles.notExecutedBtn}
                      onPress={() => handleNotExecuted(campDbId, slot)}
                      disabled={notExecutedMutation.isPending}
                    >
                      <Text style={styles.btnText}>Not Executed</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </>
      ) : (
        <View style={{ gap: 12 }}>
          {/* Camp History Filters */}
          <View style={styles.sectionCard}>
            <LinearGradient
              colors={BrandColors.loginGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.cardHeader}
            >
              <Text style={styles.cardHeaderTitle}>Camp History Filters</Text>
            </LinearGradient>

            <View style={styles.cardBody}>
              {/* Period Quick Chips */}
              <View style={styles.periodTrack}>
                {PERIOD_OPTIONS.map((p) => {
                  const active = historyPeriod === p.key;
                  return (
                    <Pressable
                      key={p.key}
                      style={[styles.periodBtn, active && styles.periodBtnActive]}
                      onPress={() => {
                        setHistoryPeriod(p.key);
                        setHistoryPage(1);
                      }}
                    >
                      <Text
                        style={[
                          styles.periodText,
                          active && styles.periodTextActive,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Camp Slot Filter */}
              <View style={styles.campFilterRow}>
                {CAMP_FILTER_OPTIONS.map((c) => {
                  const active = historyCampFilter === c.value;
                  return (
                    <Pressable
                      key={c.value || 'all'}
                      style={[
                        styles.campChip,
                        active && styles.campChipActive,
                      ]}
                      onPress={() => {
                        setHistoryCampFilter(c.value);
                        setHistoryPage(1);
                      }}
                    >
                      <Text
                        style={[
                          styles.campChipText,
                          active && styles.campChipTextActive,
                        ]}
                      >
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Custom Date Range */}
              <View style={styles.dateRow}>
                <TextInput
                  style={styles.dateInput}
                  placeholder="From (YYYY-MM-DD)"
                  value={fromDateInput}
                  onChangeText={setFromDateInput}
                />
                <TextInput
                  style={styles.dateInput}
                  placeholder="To (YYYY-MM-DD)"
                  value={toDateInput}
                  onChangeText={setToDateInput}
                />
              </View>

              <View style={styles.filterActions}>
                <Pressable
                  style={styles.applyFilterBtn}
                  onPress={() => {
                    setAppliedFromDate(fromDateInput.trim());
                    setAppliedToDate(toDateInput.trim());
                    setHistoryPage(1);
                  }}
                >
                  <Text style={styles.btnText}>Apply Date</Text>
                </Pressable>
                <Pressable
                  style={styles.resetFilterBtn}
                  onPress={resetHistoryFilters}
                >
                  <Text style={styles.resetFilterText}>Reset</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.historySummary}>
            <Text style={styles.historySummaryText}>
              Total: {historyMeta.total} camps
            </Text>
            <Text style={styles.historySummaryText}>
              Page {historyMeta.current_page} / {historyMeta.last_page}
            </Text>
          </View>

          {historyLoading ? (
            <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
          ) : campHistory.length === 0 ? (
            <View style={styles.sectionCard}>
              <Text style={styles.empty}>No camp history matches your filters.</Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {campHistory.map((item) => {
                const exec =
                  item.execution_status || (item.out_time ? 'Ended' : 'Active');
                const isExecuted = exec.toUpperCase() === 'EXECUTED';
                const isNotExecuted = exec.toUpperCase() === 'NOT EXECUTED';
                return (
                  <View key={item.id} style={styles.historyItem}>
                    <View style={styles.campTop}>
                      <Text style={styles.campTitle}>
                        Camp {item.camp_id} • {item.date || '-'}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: isExecuted
                              ? '#dcfce7'
                              : isNotExecuted
                                ? '#fee2e2'
                                : BrandColors.iceBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            {
                              color: isExecuted
                                ? '#166534'
                                : isNotExecuted
                                  ? '#991b1b'
                                  : BrandColors.navy,
                            },
                          ]}
                        >
                          {exec}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.historyMeta}>
                      Doctor: {item.hcp_name || 'N/A'}
                    </Text>
                    <Text style={styles.historyMeta}>
                      In: {item.in_time || '-'} • Out: {item.out_time || '-'}
                    </Text>
                    {item.remarks ? (
                      <Text style={styles.historyRemark}>
                        Remark: {item.remarks}
                      </Text>
                    ) : null}
                  </View>
                );
              })}

              {historyMeta.last_page > 1 && (
                <View style={styles.pagination}>
                  <Pressable
                    style={[
                      styles.pageBtn,
                      historyMeta.current_page <= 1 && styles.pageBtnDisabled,
                    ]}
                    disabled={historyMeta.current_page <= 1}
                    onPress={() => setHistoryPage((p) => Math.max(1, p - 1))}
                  >
                    <Ionicons name="chevron-back" size={16} color="#ffffff" />
                    <Text style={styles.pageBtnText}>Prev</Text>
                  </Pressable>

                  <Text style={styles.pageInfo}>
                    {historyMeta.current_page} / {historyMeta.last_page}
                  </Text>

                  <Pressable
                    style={[
                      styles.pageBtn,
                      historyMeta.current_page >= historyMeta.last_page &&
                        styles.pageBtnDisabled,
                    ]}
                    disabled={historyMeta.current_page >= historyMeta.last_page}
                    onPress={() =>
                      setHistoryPage((p) =>
                        Math.min(historyMeta.last_page, p + 1)
                      )
                    }
                  >
                    <Text style={styles.pageBtnText}>Next</Text>
                    <Ionicons name="chevron-forward" size={16} color="#ffffff" />
                  </Pressable>
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 14, gap: 14, paddingBottom: 32 },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 4,
    gap: 6,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: BrandColors.navy },
  segmentText: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  segmentTextActive: { color: '#ffffff' },
  sectionCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  cardHeader: { paddingHorizontal: 16, paddingVertical: 12 },
  cardHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
  cardBody: { padding: 14, gap: 10 },
  hclBox: { backgroundColor: BrandColors.iceBg, borderRadius: 8, padding: 10 },
  hclText: { fontSize: 12, fontWeight: '600', color: BrandColors.navy },
  loader: { marginTop: 28, marginBottom: 28 },
  campCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 10,
  },
  campCardActive: { borderColor: BrandColors.navy, borderWidth: 1.5 },
  campTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  campTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  srBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: BrandColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  srText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  campTitle: { fontSize: 15, fontWeight: '700', color: BrandColors.navy },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: BrandColors.pageBg,
    borderRadius: 8,
    padding: 10,
  },
  metaItem: { width: '48%', fontSize: 12, color: BrandColors.textMuted },
  metaVal: { color: BrandColors.textPrimary, fontWeight: '600' },
  startWrapper: { borderRadius: 10, overflow: 'hidden' },
  startBtn: { paddingVertical: 11, alignItems: 'center', borderRadius: 10 },
  stopBtn: {
    backgroundColor: BrandColors.danger,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  execRow: { flexDirection: 'row', gap: 10 },
  executedBtn: {
    flex: 1,
    backgroundColor: BrandColors.success,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  notExecutedBtn: {
    flex: 1,
    backgroundColor: BrandColors.crimson,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  btnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  periodTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.pageBg,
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
  campFilterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  campChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.pageBg,
    alignItems: 'center',
  },
  campChipActive: {
    backgroundColor: BrandColors.crimson,
    borderColor: BrandColors.crimson,
  },
  campChipText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  campChipTextActive: { color: '#ffffff' },
  dateRow: { flexDirection: 'row', gap: 8 },
  dateInput: {
    flex: 1,
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
  },
  filterActions: { flexDirection: 'row', gap: 8 },
  applyFilterBtn: {
    flex: 1,
    backgroundColor: BrandColors.navy,
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
  },
  resetFilterBtn: {
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BrandColors.border,
    justifyContent: 'center',
  },
  resetFilterText: { fontSize: 12, fontWeight: '700', color: BrandColors.crimson },
  historySummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  historySummaryText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  empty: { textAlign: 'center', color: BrandColors.textMuted, paddingVertical: 20 },
  historyItem: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 4,
  },
  historyMeta: { fontSize: 12, color: BrandColors.textMuted },
  historyRemark: { fontSize: 12, fontWeight: '600', color: BrandColors.maroon },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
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
