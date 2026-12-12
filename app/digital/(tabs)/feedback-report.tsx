import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { digitalApi, FOLLOWUP_DAYS } from '@/src/api/roles';
import { tokenStorage } from '@/src/auth/storage';
import { DatePickerField } from '@/src/components/DatePickerField';
import { DropdownField } from '@/src/components/DropdownField';
import { BrandColors } from '@/src/theme/colors';

const PER_PAGE = 10;

function getAeField(day: number): string {
  return day === 3 ? 'ae_report' : `day${day}_ae_report`;
}

export default function DigitalFeedbackReportScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [educatorId, setEducatorId] = useState('');
  const [appliedFb, setAppliedFb] = useState({
    fromDate: '',
    toDate: '',
    educatorId: '',
  });

  const [selectedFeedback, setSelectedFeedback] = useState<any | null>(null);

  const { data: educators = [] } = useQuery({
    queryKey: ['digital', 'educators-names'],
    queryFn: digitalApi.getEducatorsNames,
  });

  const educatorOptions = useMemo(
    () =>
      educators.map((e: any) => ({
        label: String(e.full_name || `Educator #${e.id}`),
        value: String(e.id),
      })),
    [educators]
  );

  const { data: result, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['digital', 'feedback-report', page, search, appliedFb],
    queryFn: () =>
      digitalApi.getFeedbackDetails({
        page,
        perPage: PER_PAGE,
        search,
        ...appliedFb,
      }),
  });

  const rows = result?.rows ?? [];
  const totalRecords = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / PER_PAGE));

  const activeFilterCount = [
    appliedFb.fromDate,
    appliedFb.toDate,
    appliedFb.educatorId,
  ].filter(Boolean).length;

  const handleApplyFilters = () => {
    setPage(1);
    setAppliedFb({
      fromDate: fromDate.trim(),
      toDate: toDate.trim(),
      educatorId,
    });
    setFiltersOpen(false);
  };

  const handleResetFilters = () => {
    setPage(1);
    setFromDate('');
    setToDate('');
    setEducatorId('');
    setAppliedFb({ fromDate: '', toDate: '', educatorId: '' });
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const token = await tokenStorage.getToken();
      const url = digitalApi.getExportUrl('feedback', appliedFb);

      if (Platform.OS === 'web') {
        Alert.alert('Export URL', url);
        return;
      }

      const fileUri = `${FileSystem.cacheDirectory}digital_feedback_report.csv`;
      const res = await FileSystem.downloadAsync(url, fileUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (res.status !== 200) {
        Alert.alert('Export Failed', `Server returned status ${res.status}.`);
        return;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(res.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Digital Feedback Report',
        });
      } else {
        Alert.alert('Downloaded', `Saved to ${res.uri}`);
      }
    } catch {
      Alert.alert('Export Failed', 'Unable to download report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbarRow}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={16} color={BrandColors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search feedback report..."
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

        <Pressable
          style={styles.exportBtn}
          onPress={() => void handleExport()}
          disabled={exporting}
        >
          <Ionicons name="download-outline" size={16} color="#ffffff" />
          <Text style={styles.exportBtnText}>{exporting ? '...' : 'Export'}</Text>
        </Pressable>
      </View>

      <View style={styles.filterCard}>
        <Pressable
          style={styles.filterHeader}
          onPress={() => setFiltersOpen((p) => !p)}
        >
          <View style={styles.filterHeaderLeft}>
            <Ionicons name="options-outline" size={16} color={BrandColors.navy} />
            <Text style={styles.filterTitle}>Feedback Filters</Text>
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </View>
          <Ionicons
            name={filtersOpen ? 'chevron-up' : 'chevron-down'}
            size={17}
            color={BrandColors.navy}
          />
        </Pressable>

        {filtersOpen && (
          <View style={styles.filterBody}>
            <View style={styles.dateRow}>
              <View style={{ flex: 1 }}>
                <DatePickerField
                  label="From Date"
                  value={fromDate}
                  placeholder="From date"
                  onChange={setFromDate}
                />
              </View>
              <View style={{ flex: 1 }}>
                <DatePickerField
                  label="To Date"
                  value={toDate}
                  placeholder="To date"
                  onChange={setToDate}
                />
              </View>
            </View>

            <DropdownField
              label="Educator"
              searchable
              placeholder="-- Select Educator --"
              options={educatorOptions}
              value={educatorId}
              onChange={setEducatorId}
            />

            <View style={styles.filterBtnRow}>
              <Pressable style={styles.applyBtn} onPress={handleApplyFilters}>
                <Text style={styles.applyBtnText}>Apply Filters</Text>
              </Pressable>
              <Pressable style={styles.resetBtn} onPress={handleResetFilters}>
                <Text style={styles.resetBtnText}>Reset</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item, idx) => `${item.patient_id ?? item.id ?? idx}`}
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Ionicons name="document-text-outline" size={30} color={BrandColors.textMuted} />
              <Text style={styles.empty}>No feedback report rows found.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.stripe} />
              <View style={styles.cardBody}>
                <View style={styles.cardTop}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.patient_name || 'Unnamed Patient'}
                  </Text>
                  <View style={styles.srPill}>
                    <Text style={styles.srPillText}>ID #{item.patient_id ?? '-'}</Text>
                  </View>
                </View>

                <View style={styles.detailGrid}>
                  <DetailCell label="Mobile" value={item.mobile_number} />
                  <DetailCell label="Doctor" value={item.doctor_name} />
                  <DetailCell label="Educator" value={item.educator_name} />
                  <DetailCell label="Digital Edu" value={item.digital_educator_name} />
                  <DetailCell label="Created Date" value={item.created_at} />
                  <DetailCell label="Day 3 Remark" value={item.day_3_remark} />
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.scheduleBtn}
                    onPress={() => setSelectedFeedback(item)}
                  >
                    <Ionicons name="calendar-outline" size={14} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Day 3–180 Report</Text>
                  </Pressable>
                  <Pressable
                    style={styles.followupBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/digital/followup' as any,
                        params: {
                          patient_id: String(item.patient_id),
                          patient_name: item.patient_name || '',
                        },
                      })
                    }
                  >
                    <Ionicons name="clipboard-outline" size={14} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Answers</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
          ListFooterComponent={
            totalRecords > 0 ? (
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
                  Page {page} of {totalPages} ({totalRecords})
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

      <Modal
        visible={Boolean(selectedFeedback)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedFeedback(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {selectedFeedback?.patient_name || 'Feedback Report'}
                </Text>
                <Text style={styles.modalSub}>
                  {selectedFeedback?.mobile_number || '-'} • Dr.{' '}
                  {selectedFeedback?.doctor_name || 'N/A'}
                </Text>
              </View>
              <Pressable
                style={styles.modalCloseBtn}
                onPress={() => setSelectedFeedback(null)}
              >
                <Ionicons name="close" size={20} color={BrandColors.navy} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              {FOLLOWUP_DAYS.map((day) => {
                const planned = selectedFeedback?.[`day${day}_planned_date`];
                const actual = selectedFeedback?.[`day${day}_actual_date`];
                const remark = selectedFeedback?.[`day_${day}_remark`];
                const detail = selectedFeedback?.[`day_${day}_details_remark`];
                const note = selectedFeedback?.[`remark_${day}`];
                const ae = selectedFeedback?.[getAeField(day)];
                return (
                  <View key={day} style={styles.dayBox}>
                    <View style={styles.dayHeader}>
                      <Text style={styles.dayTitle}>Day {day}</Text>
                      <Text style={styles.dayStatus}>{remark || 'Pending'}</Text>
                    </View>
                    <Text style={styles.dayMeta}>
                      Planned: {planned || '-'} • Actual: {actual || '-'}
                    </Text>
                    {detail ? <Text style={styles.dayDetail}>Details: {detail}</Text> : null}
                    {note ? <Text style={styles.dayDetail}>Remark: {note}</Text> : null}
                    {ae ? <Text style={styles.dayDetail}>AE Report: {ae}</Text> : null}
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  toolbarRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 13,
    color: BrandColors.textPrimary,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: BrandColors.success,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  exportBtnText: { fontSize: 12, fontWeight: '800', color: '#ffffff' },
  filterCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 10,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  filterTitle: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  filterBadge: {
    backgroundColor: BrandColors.crimson,
    borderRadius: 99,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  filterBadgeText: { fontSize: 10, fontWeight: '800', color: '#ffffff' },
  filterBody: { gap: 10 },
  dateRow: { flexDirection: 'row', gap: 8 },
  filterBtnRow: { flexDirection: 'row', gap: 8 },
  applyBtn: {
    flex: 1,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  applyBtnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
  resetBtn: {
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    justifyContent: 'center',
  },
  resetBtnText: { fontSize: 12, fontWeight: '700', color: BrandColors.crimson },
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
    flexDirection: 'row',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    overflow: 'hidden',
    elevation: 2,
  },
  stripe: { width: 4, backgroundColor: BrandColors.crimson },
  cardBody: { flex: 1, padding: 12, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  srPill: {
    backgroundColor: BrandColors.iceBg,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  srPillText: { fontSize: 10, fontWeight: '800', color: BrandColors.navy },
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
  scheduleBtn: {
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
  actionBtnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(29, 53, 87, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: BrandColors.cardBg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '84%',
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.pageBg,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: BrandColors.navy },
  modalSub: { fontSize: 12, color: BrandColors.textMuted },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BrandColors.pageBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: { gap: 10, paddingBottom: 18 },
  dayBox: {
    backgroundColor: BrandColors.pageBg,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  dayTitle: { fontSize: 14, fontWeight: '800', color: BrandColors.navy },
  dayStatus: { fontSize: 12, fontWeight: '700', color: BrandColors.crimson },
  dayMeta: { fontSize: 11, color: BrandColors.textMuted },
  dayDetail: { fontSize: 12, color: BrandColors.textPrimary, fontWeight: '600' },
});
