import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system/legacy';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  digitalApi,
  getPeriodDateRange,
  PERIOD_OPTIONS,
  type PeriodFilter,
} from '@/src/api/roles';
import { useAuth } from '@/src/auth/AuthContext';
import { tokenStorage } from '@/src/auth/storage';
import { DatePickerField } from '@/src/components/DatePickerField';
import { DropdownField } from '@/src/components/DropdownField';
import { isFollowupEligible } from '@/src/constants/followupQuestions';
import { BrandColors } from '@/src/theme/colors';

const PER_PAGE = 15;

function todayIso(): string {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function getInitials(name?: string | null): string {
  const parts = String(name || 'D').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export default function DigitalEducatorDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [fromDate, setFromDate] = useState(todayIso);
  const [toDate, setToDate] = useState(todayIso);
  const [zoneId, setZoneId] = useState('');
  const [rmId, setRmId] = useState('');
  const [educatorId, setEducatorId] = useState('');
  const [campId, setCampId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [page, setPage] = useState(1);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [appliedFilters, setAppliedFilters] = useState({
    from_date: todayIso(),
    to_date: todayIso(),
    zone: '',
    rm: '',
    educator: '',
    campId: '',
    doctor: '',
  });

  const { data: zones = [] } = useQuery({
    queryKey: ['digital', 'zones'],
    queryFn: digitalApi.getZones,
  });

  const { data: rms = [] } = useQuery({
    queryKey: ['digital', 'rms-by-zone', zoneId],
    queryFn: () => digitalApi.getRmsByZone(zoneId),
    enabled: Boolean(zoneId),
  });

  const { data: educators = [] } = useQuery({
    queryKey: ['digital', 'educators-by-rm', zoneId, rmId],
    queryFn: () => digitalApi.getEducatorsByRm(zoneId, rmId),
    enabled: Boolean(rmId),
  });

  const { data: camps = [] } = useQuery({
    queryKey: ['digital', 'camps-by-educator', educatorId],
    queryFn: () => digitalApi.getCampsByEducator(educatorId),
    enabled: Boolean(educatorId),
  });

  const { data: doctors = [] } = useQuery({
    queryKey: ['digital', 'doctors-by-camp', campId],
    queryFn: () => digitalApi.getDoctorsByCamp(campId),
    enabled: Boolean(campId),
  });

  const {
    data: tableResult,
    isLoading: tableLoading,
    refetch: refetchTable,
    isRefetching,
  } = useQuery({
    queryKey: ['digital', 'patient-table', appliedFilters, page],
    queryFn: () =>
      digitalApi.getPatientTable({
        ...appliedFilters,
        page,
        per_page: PER_PAGE,
      }),
  });

  const tableRows = tableResult?.rows ?? [];
  const totalRecords = tableResult?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / PER_PAGE));

  const zoneOptions = useMemo(
    () =>
      zones.map((z: any) => ({
        label: String(z.zone_name || z.name || `Zone ${z.id}`),
        value: String(z.id),
      })),
    [zones]
  );

  const rmOptions = useMemo(
    () =>
      rms.map((r: any) => ({
        label: String(r.full_name || r.name || `RM ${r.id}`),
        value: String(r.id),
      })),
    [rms]
  );

  const educatorOptions = useMemo(
    () =>
      educators.map((e: any) => ({
        label: String(e.full_name || e.name || `Educator ${e.id}`),
        value: String(e.id),
      })),
    [educators]
  );

  const campOptions = useMemo(
    () =>
      camps.map((c: any) => ({
        label: String(c.camp_name || `Camp ${c.camp_id || c.id}`),
        value: String(c.id),
      })),
    [camps]
  );

  const doctorOptions = useMemo(
    () =>
      doctors.map((d: any) => ({
        label: String(d.name || d.full_name || `Doctor ${d.id}`),
        value: String(d.id),
      })),
    [doctors]
  );

  const activeFilterCount = [
    appliedFilters.zone,
    appliedFilters.rm,
    appliedFilters.educator,
    appliedFilters.campId,
    appliedFilters.doctor,
  ].filter(Boolean).length;

  const handlePeriodChange = (p: PeriodFilter) => {
    setPeriod(p);
    setPage(1);
    const range = getPeriodDateRange(p);
    const nextFrom = range.fromDate || '';
    const nextTo = range.toDate || '';
    setFromDate(nextFrom);
    setToDate(nextTo);
    setAppliedFilters((prev) => ({
      ...prev,
      from_date: nextFrom,
      to_date: nextTo,
    }));
  };

  const handleSubmitFilters = () => {
    setPage(1);
    setAppliedFilters({
      from_date: fromDate.trim(),
      to_date: toDate.trim(),
      zone: zoneId,
      rm: rmId,
      educator: educatorId,
      campId,
      doctor: doctorId,
    });
    setFiltersExpanded(false);
  };

  const handleResetFilters = () => {
    const today = todayIso();
    setPage(1);
    setPeriod('today');
    setFromDate(today);
    setToDate(today);
    setZoneId('');
    setRmId('');
    setEducatorId('');
    setCampId('');
    setDoctorId('');
    setAppliedFilters({
      from_date: today,
      to_date: today,
      zone: '',
      rm: '',
      educator: '',
      campId: '',
      doctor: '',
    });
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const token = await tokenStorage.getToken();
      const url = digitalApi.getExportUrl('patients', {
        fromDate: fromDate.trim(),
        toDate: toDate.trim(),
        zone: zoneId,
        rm: rmId,
        educator: educatorId,
        campId,
        hcp: doctorId,
      });

      if (Platform.OS === 'web') {
        Alert.alert('Export URL', url);
        return;
      }

      const fileUri = `${FileSystem.cacheDirectory}digital_patients_${period}.csv`;
      const result = await FileSystem.downloadAsync(url, fileUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (result.status !== 200) {
        Alert.alert('Export Failed', `Server returned status ${result.status}.`);
        return;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(result.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Digital Patient Report',
        });
      } else {
        Alert.alert('Downloaded', `Saved to ${result.uri}`);
      }
    } catch {
      Alert.alert('Export Failed', 'Unable to download report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={() => void refetchTable()} />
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
          <View style={styles.heroLeft}>
            <View style={styles.rolePill}>
              <Ionicons name="laptop-outline" size={12} color={BrandColors.cyan} />
              <Text style={styles.rolePillText}>DIGITAL EDUCATOR</Text>
            </View>
            <Text style={styles.heroName} numberOfLines={1}>
              {user?.full_name || user?.user_name || 'Digital Educator'}
            </Text>
            <Text style={styles.heroSub}>
              {appliedFilters.from_date && appliedFilters.to_date
                ? `${appliedFilters.from_date} → ${appliedFilters.to_date}`
                : 'All-time patient records'}
            </Text>
          </View>
          <View style={styles.heroAvatar}>
            <Text style={styles.heroAvatarText}>
              {getInitials(user?.full_name || user?.user_name || 'DE')}
            </Text>
          </View>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{totalRecords}</Text>
            <Text style={styles.kpiLbl}>Patients</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{zones.length}</Text>
            <Text style={styles.kpiLbl}>Zones</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{activeFilterCount}</Text>
            <Text style={styles.kpiLbl}>Filters</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Quick Action Strip */}
      <View style={styles.quickGrid}>
        <Pressable
          style={styles.quickTile}
          onPress={() => void handleExport()}
          disabled={exporting}
        >
          <View style={[styles.quickIcon, { backgroundColor: '#e8f8ec' }]}>
            <Ionicons name="download-outline" size={18} color={BrandColors.success} />
          </View>
          <Text style={styles.quickLabel}>
            {exporting ? 'Exporting...' : 'Patient CSV'}
          </Text>
        </Pressable>

        <Pressable
          style={styles.quickTile}
          onPress={() => router.push('/digital/(tabs)/inquiry' as any)}
        >
          <View style={[styles.quickIcon, { backgroundColor: BrandColors.iceBg }]}>
            <Ionicons name="person-add-outline" size={18} color={BrandColors.indigoButton} />
          </View>
          <Text style={styles.quickLabel}>Patient Info</Text>
        </Pressable>

        <Pressable
          style={styles.quickTile}
          onPress={() => router.push('/digital/(tabs)/patients' as any)}
        >
          <View style={[styles.quickIcon, { backgroundColor: '#fdecee' }]}>
            <Ionicons name="people-outline" size={18} color={BrandColors.crimson} />
          </View>
          <Text style={styles.quickLabel}>Follow-ups</Text>
        </Pressable>

        <Pressable
          style={styles.quickTile}
          onPress={() => router.push('/digital/(tabs)/feedback-report' as any)}
        >
          <View style={[styles.quickIcon, { backgroundColor: '#e0faff' }]}>
            <Ionicons name="document-text-outline" size={18} color={BrandColors.navy} />
          </View>
          <Text style={styles.quickLabel}>Feedback</Text>
        </Pressable>
      </View>

      {/* Period Filter Pill Bar */}
      <View style={styles.periodTrack}>
        {PERIOD_OPTIONS.map((p) => {
          const active = period === p.key;
          return (
            <Pressable
              key={p.key}
              style={[styles.periodBtn, active && styles.periodBtnActive]}
              onPress={() => handlePeriodChange(p.key)}
            >
              <Text style={[styles.periodText, active && styles.periodTextActive]}>
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Collapsible Cascading Filters Card */}
      <View style={styles.card}>
        <Pressable
          style={styles.filterHeader}
          onPress={() => setFiltersExpanded((prev) => !prev)}
        >
          <View style={styles.filterHeaderLeft}>
            <View style={styles.filterIconWrap}>
              <Ionicons name="options-outline" size={16} color={BrandColors.navy} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Cascading Filters</Text>
              <Text style={styles.filterSub}>
                {activeFilterCount > 0
                  ? `${activeFilterCount} hierarchy filter${activeFilterCount > 1 ? 's' : ''} active`
                  : 'Zone • RM • Educator • Camp • HCP'}
              </Text>
            </View>
          </View>
          <View style={styles.filterHeaderRight}>
            {activeFilterCount > 0 ? (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
            <Ionicons
              name={filtersExpanded ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={BrandColors.navy}
            />
          </View>
        </Pressable>

        {filtersExpanded ? (
          <View style={styles.filterBody}>
            <View style={styles.row}>
              <View style={styles.half}>
                <DatePickerField
                  label="From Date"
                  value={fromDate}
                  placeholder="From date"
                  onChange={setFromDate}
                />
              </View>
              <View style={styles.half}>
                <DatePickerField
                  label="To Date"
                  value={toDate}
                  placeholder="To date"
                  onChange={setToDate}
                />
              </View>
            </View>

            <DropdownField
              label="Zone"
              searchable
              placeholder="-- Select Zone --"
              options={zoneOptions}
              value={zoneId}
              onChange={(v) => {
                setZoneId(v);
                setRmId('');
                setEducatorId('');
                setCampId('');
                setDoctorId('');
              }}
            />

            <DropdownField
              label="RM"
              searchable
              placeholder="-- Select RM --"
              options={rmOptions}
              value={rmId}
              onChange={(v) => {
                setRmId(v);
                setEducatorId('');
                setCampId('');
                setDoctorId('');
              }}
            />

            <DropdownField
              label="Educator"
              searchable
              placeholder="-- Select Educator --"
              options={educatorOptions}
              value={educatorId}
              onChange={(v) => {
                setEducatorId(v);
                setCampId('');
                setDoctorId('');
              }}
            />

            <DropdownField
              label="Camp"
              searchable
              placeholder="-- Select Camp --"
              options={campOptions}
              value={campId}
              onChange={(v) => {
                setCampId(v);
                setDoctorId('');
              }}
            />

            <DropdownField
              label="HCP Name"
              searchable
              placeholder="-- Select HCP --"
              options={doctorOptions}
              value={doctorId}
              onChange={setDoctorId}
            />

            <View style={styles.btnRow}>
              <Pressable style={styles.submitBtn} onPress={handleSubmitFilters}>
                <Ionicons name="checkmark-circle-outline" size={16} color="#ffffff" />
                <Text style={styles.btnText}>Submit</Text>
              </Pressable>
              <Pressable style={styles.resetBtn} onPress={handleResetFilters}>
                <Text style={styles.resetText}>Reset</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      {/* Patient Records */}
      <View style={styles.tableHeader}>
        <View style={styles.tableTitleRow}>
          <Text style={styles.sectionTitle}>Patient Records</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{totalRecords}</Text>
          </View>
        </View>
        <Pressable style={styles.refreshBtn} onPress={() => void refetchTable()}>
          <Ionicons name="refresh-outline" size={14} color={BrandColors.crimson} />
          <Text style={styles.refreshLink}>Refresh</Text>
        </Pressable>
      </View>

      {tableLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : tableRows.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="folder-open-outline" size={32} color={BrandColors.textMuted} />
          <Text style={styles.emptyTitle}>No patient records</Text>
          <Text style={styles.empty}>
            Try switching the period pill or adjusting your cascading filters.
          </Text>
        </View>
      ) : (
        <>
          {tableRows.map((row: any, idx: number) => {
            const isNew = String(row.patient_type || '').toLowerCase().includes('new');
            const status = String(row.approved_status || 'Pending');
            const statusStyle =
              status === 'Approved'
                ? { bg: '#e8f8ec', text: '#166534' }
                : status === 'Rejected'
                ? { bg: '#fdecee', text: BrandColors.danger }
                : { bg: '#fef3c7', text: '#92400e' };
            return (
              <Pressable
                key={`${row.id ?? idx}`}
                style={styles.rowCard}
                onPress={() => {
                  if (row.id) {
                    router.push({
                      pathname: '/digital/patient-detail' as any,
                      params: { id: String(row.id) },
                    });
                  }
                }}
              >
                <View style={styles.rowTop}>
                  <View style={styles.rowAvatar}>
                    <Text style={styles.rowAvatarText}>
                      {getInitials(row.patient_name)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName} numberOfLines={1}>
                      {row.patient_name || 'Unnamed'}
                    </Text>
                    <Text style={styles.rowPhone}>
                      {row.mobile_number || 'No mobile'} • {row.gender || '-'} • Age{' '}
                      {row.age || '-'}
                    </Text>
                  </View>
                  <View style={styles.rowRightMeta}>
                    <View
                      style={[styles.typeBadge, { backgroundColor: statusStyle.bg }]}
                    >
                      <Text
                        style={[styles.typeBadgeText, { color: statusStyle.text }]}
                      >
                        {status}
                      </Text>
                    </View>
                    <Text style={styles.rowDate}>
                      {isNew ? 'New' : row.patient_type || 'Follow-up'} •{' '}
                      {row.date || '-'}
                    </Text>
                  </View>
                </View>

                <View style={styles.metricsGrid}>
                  <View style={styles.metricTile}>
                    <Text style={styles.metricLabel}>BP / BMI</Text>
                    <Text style={styles.metricValue} numberOfLines={1}>
                      {row.blood_pressure || '-'} / {row.bmi || '-'}
                    </Text>
                  </View>
                  <View style={styles.metricTile}>
                    <Text style={styles.metricLabel}>Doctor</Text>
                    <Text style={styles.metricValue} numberOfLines={1}>
                      {row.doctor_name || 'N/A'}
                    </Text>
                  </View>
                  <View style={styles.metricTile}>
                    <Text style={styles.metricLabel}>City</Text>
                    <Text style={styles.metricValue} numberOfLines={1}>
                      {row.city || '-'}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowFooter}>
                  <View style={styles.footerItem}>
                    <Ionicons name="person-outline" size={12} color={BrandColors.textMuted} />
                    <Text style={styles.footerText} numberOfLines={1}>
                      Edu: {row.educator_name || 'N/A'}
                    </Text>
                  </View>
                  <View style={styles.footerItem}>
                    <Ionicons name="briefcase-outline" size={12} color={BrandColors.textMuted} />
                    <Text style={styles.footerText} numberOfLines={1}>
                      RM: {row.rm_name || 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.detailActionBtn}
                    onPress={() => {
                      if (row.id) {
                        router.push({
                          pathname: '/digital/patient-detail' as any,
                          params: { id: String(row.id) },
                        });
                      }
                    }}
                  >
                    <Ionicons name="eye-outline" size={14} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Details</Text>
                  </Pressable>
                  {isFollowupEligible(row) && (
                    <Pressable
                      style={styles.followupActionBtn}
                      onPress={() => {
                        if (row.id) {
                          router.push({
                            pathname: '/digital/followup' as any,
                            params: {
                              patient_id: String(row.id),
                              patient_name: row.patient_name || '',
                            },
                          });
                        }
                      }}
                    >
                      <Ionicons name="clipboard-outline" size={14} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Follow-ups</Text>
                    </Pressable>
                  )}
                </View>
              </Pressable>
            );
          })}

          <View style={styles.paginationCard}>
            <Pressable
              style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
              disabled={page <= 1}
              onPress={() => setPage((p) => Math.max(1, p - 1))}
            >
              <Ionicons
                name="chevron-back"
                size={15}
                color={page <= 1 ? BrandColors.textMuted : '#ffffff'}
              />
              <Text
                style={[styles.pageBtnText, page <= 1 && styles.pageBtnTextDisabled]}
              >
                Prev
              </Text>
            </Pressable>

            <View style={styles.pageInfo}>
              <Text style={styles.pageTitle}>
                Page {page} of {totalPages}
              </Text>
              <Text style={styles.pageSub}>
                Showing {(page - 1) * PER_PAGE + 1}–
                {Math.min(page * PER_PAGE, totalRecords)} of {totalRecords}
              </Text>
            </View>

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
              <Ionicons
                name="chevron-forward"
                size={15}
                color={page >= totalPages ? BrandColors.textMuted : '#ffffff'}
              />
            </Pressable>
          </View>
        </>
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
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroLeft: { flex: 1, gap: 3 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
    marginBottom: 2,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: BrandColors.cyan,
    letterSpacing: 0.6,
  },
  heroName: { fontSize: 20, fontWeight: '800', color: '#ffffff' },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.78)' },
  heroAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: { fontSize: 16, fontWeight: '800', color: '#ffffff' },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  kpiVal: { fontSize: 18, fontWeight: '800', color: '#ffffff' },
  kpiLbl: { fontSize: 11, color: 'rgba(255,255,255,0.82)' },
  quickGrid: { flexDirection: 'row', gap: 8 },
  quickTile: {
    flex: 1,
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    elevation: 2,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.navy,
    textAlign: 'center',
  },
  periodTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  periodBtnActive: { backgroundColor: BrandColors.navy },
  periodText: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  periodTextActive: { color: '#ffffff' },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    elevation: 2,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  filterIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: BrandColors.navy },
  filterSub: { fontSize: 11, color: BrandColors.textMuted },
  filterHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  activeBadge: {
    backgroundColor: BrandColors.crimson,
    borderRadius: 99,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  activeBadgeText: { fontSize: 11, fontWeight: '800', color: '#ffffff' },
  filterBody: { marginTop: 12, gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 11,
  },
  resetBtn: {
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    justifyContent: 'center',
  },
  resetText: { fontSize: 13, fontWeight: '700', color: BrandColors.crimson },
  btnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: BrandColors.navy },
  countPill: {
    backgroundColor: BrandColors.iceBg,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  countPillText: { fontSize: 12, fontWeight: '800', color: BrandColors.navy },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  refreshLink: { fontSize: 13, fontWeight: '700', color: BrandColors.crimson },
  loader: { marginTop: 24 },
  emptyCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: BrandColors.navy },
  empty: { textAlign: 'center', fontSize: 12, color: BrandColors.textMuted },
  rowCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 10,
    elevation: 2,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowAvatarText: { fontSize: 14, fontWeight: '800', color: BrandColors.navy },
  rowName: { fontSize: 15, fontWeight: '700', color: BrandColors.navy },
  rowPhone: { fontSize: 12, color: BrandColors.textMuted },
  rowRightMeta: { alignItems: 'flex-end', gap: 3 },
  typeBadge: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  typeBadgeText: { fontSize: 10, fontWeight: '700' },
  rowDate: { fontSize: 11, fontWeight: '600', color: BrandColors.textMuted },
  metricsGrid: { flexDirection: 'row', gap: 8 },
  metricTile: {
    flex: 1,
    backgroundColor: BrandColors.pageBg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  metricLabel: { fontSize: 10, fontWeight: '700', color: BrandColors.textMuted },
  metricValue: { fontSize: 13, fontWeight: '700', color: BrandColors.navy, marginTop: 1 },
  rowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: BrandColors.pageBg,
  },
  footerItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  footerText: { fontSize: 11, color: BrandColors.textMuted, fontWeight: '600' },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  detailActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: BrandColors.indigoButton,
    borderRadius: 8,
    paddingVertical: 9,
  },
  followupActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: BrandColors.maroon,
    borderRadius: 8,
    paddingVertical: 9,
  },
  actionBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pageBtnDisabled: {
    backgroundColor: BrandColors.pageBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  pageBtnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
  pageBtnTextDisabled: { color: BrandColors.textMuted },
  pageInfo: { alignItems: 'center', gap: 1 },
  pageTitle: { fontSize: 13, fontWeight: '800', color: BrandColors.navy },
  pageSub: { fontSize: 10, color: BrandColors.textMuted },
});
