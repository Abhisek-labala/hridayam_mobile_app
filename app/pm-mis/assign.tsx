import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { pmMisApi } from '@/src/api/roles';
import { useAuth } from '@/src/auth/AuthContext';
import { DropdownField } from '@/src/components/DropdownField';
import { BrandColors } from '@/src/theme/colors';

type AssignMode =
  | 'edu-rm'
  | 'digi-rm'
  | 'digi-edu'
  | 'hcp-edu'
  | 'digi-patient';

const ASSIGN_MODES: { key: AssignMode; label: string; title: string }[] = [
  { key: 'edu-rm', label: 'Edu → RM', title: 'Assign Educator to RM' },
  { key: 'digi-rm', label: 'Digi → RM', title: 'Assign Digital Educator to RM' },
  { key: 'digi-edu', label: 'Digi → Edu', title: 'Assign Digital Educator to Educator' },
  { key: 'hcp-edu', label: 'HCP → Edu', title: 'Assign HCP to Educator' },
  { key: 'digi-patient', label: 'Digi → Patient', title: 'Assign Digital Educator to Patient' },
];

const PER_PAGE = 10;

export default function PmMisAssignScreen() {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const prefix = role === 'mis' ? 'mis' : 'pm';

  const [mode, setMode] = useState<AssignMode>('edu-rm');
  const [educatorId, setEducatorId] = useState('');
  const [rmId, setRmId] = useState('');
  const [digitalId, setDigitalId] = useState('');
  const [hcpId, setHcpId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Patient assignment state
  const [patientSearch, setPatientSearch] = useState('');
  const [patientPage, setPatientPage] = useState(1);

  const { data: opts, isLoading: optsLoading } = useQuery({
    queryKey: [prefix, 'assign-options'],
    queryFn: () => pmMisApi.getAssignOptions(prefix),
  });

  const { data: patientRes, isLoading: patientsLoading, refetch: refetchPatients } = useQuery({
    queryKey: [prefix, 'assign-patients', patientPage, patientSearch],
    queryFn: () => pmMisApi.getAssignPatients(prefix, patientPage, PER_PAGE, patientSearch),
    enabled: mode === 'digi-patient',
  });

  const educatorOptions = useMemo(
    () =>
      (opts?.educators ?? []).map((e: any) => ({
        label: String(e.full_name || `Educator #${e.id}`),
        value: String(e.id),
      })),
    [opts?.educators]
  );

  const digitalOptions = useMemo(
    () =>
      (opts?.digitalEducators ?? []).map((d: any) => ({
        label: String(d.full_name || `Digital #${d.id}`),
        value: String(d.id),
      })),
    [opts?.digitalEducators]
  );

  const digitalWithUnassign = useMemo(
    () => [{ label: '— Unassign Digital Educator —', value: '0' }, ...digitalOptions],
    [digitalOptions]
  );

  const rmWithUnassign = useMemo(
    () => [
      { label: '— Unassign RM —', value: '0' },
      ...(opts?.rms ?? []).map((r: any) => ({
        label: String(r.full_name || `RM #${r.id}`),
        value: String(r.id),
      })),
    ],
    [opts?.rms]
  );

  const doctorOptions = useMemo(
    () =>
      (opts?.doctors ?? []).map((d: any) => ({
        label: String(d.name || `HCP #${d.id}`),
        value: String(d.id),
      })),
    [opts?.doctors]
  );

  const activeMeta = ASSIGN_MODES.find((m) => m.key === mode) ?? ASSIGN_MODES[0];
  const patients = patientRes?.rows ?? [];
  const totalPatients = patientRes?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalPatients / PER_PAGE));

  const handleAssignSubmit = async () => {
    setSubmitting(true);
    try {
      let res: any;
      if (mode === 'edu-rm') {
        if (!educatorId) {
          Alert.alert('Validation', 'Please select an Educator.');
          return;
        }
        res = await pmMisApi.assignEducatorToRm(
          prefix,
          Number(educatorId),
          Number(rmId || 0)
        );
      } else if (mode === 'digi-rm') {
        if (!digitalId) {
          Alert.alert('Validation', 'Please select a Digital Educator.');
          return;
        }
        res = await pmMisApi.assignDigitalToRm(
          prefix,
          Number(digitalId),
          Number(rmId || 0)
        );
      } else if (mode === 'digi-edu') {
        if (!educatorId) {
          Alert.alert('Validation', 'Please select an Educator.');
          return;
        }
        res = await pmMisApi.assignDigitalToEducator(
          prefix,
          Number(educatorId),
          Number(digitalId || 0)
        );
      } else if (mode === 'hcp-edu') {
        if (!hcpId || !educatorId) {
          Alert.alert('Validation', 'Please select both HCP and Educator.');
          return;
        }
        res = await pmMisApi.assignHcpToEducator(
          prefix,
          Number(hcpId),
          Number(educatorId)
        );
      }

      if (res?.success === false) {
        Alert.alert('Assign Failed', res?.message || 'Unable to complete assignment.');
        return;
      }

      await queryClient.invalidateQueries({ queryKey: [prefix, 'manage'] });
      Alert.alert('Success', res?.message || 'Assignment updated successfully.');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to assign.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignPatient = async (uuid: string, patientName: string) => {
    if (!digitalId || digitalId === '0') {
      Alert.alert('Select Digital Educator', 'Please select a Digital Educator above first.');
      return;
    }
    try {
      await pmMisApi.assignDigitalToPatient(prefix, uuid, Number(digitalId));
      await refetchPatients();
      Alert.alert('Assigned', `Assigned Digital Educator to ${patientName || 'patient'}.`);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Unable to assign patient.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        <View style={styles.bannerIcon}>
          <Ionicons name="git-branch-outline" size={20} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>Assign Hierarchy</Text>
          <Text style={styles.bannerSub}>{activeMeta.title}</Text>
        </View>
      </LinearGradient>

      {/* Mode Selector Grid */}
      <View style={styles.modeGrid}>
        {ASSIGN_MODES.map((m) => {
          const active = mode === m.key;
          return (
            <Pressable
              key={m.key}
              style={[styles.modeBtn, active && styles.modeBtnActive]}
              onPress={() => setMode(m.key)}
            >
              <Text style={[styles.modeText, active && styles.modeTextActive]}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {optsLoading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={BrandColors.navy} />
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{activeMeta.title}</Text>

          {mode === 'edu-rm' && (
            <>
              <DropdownField
                label="Educator *"
                searchable
                placeholder="-- Select Educator --"
                options={educatorOptions}
                value={educatorId}
                onChange={setEducatorId}
              />
              <DropdownField
                label="RM (or Unassign)"
                searchable
                placeholder="-- Select RM --"
                options={rmWithUnassign}
                value={rmId}
                onChange={setRmId}
              />
            </>
          )}

          {mode === 'digi-rm' && (
            <>
              <DropdownField
                label="Digital Educator *"
                searchable
                placeholder="-- Select Digital Educator --"
                options={digitalOptions}
                value={digitalId}
                onChange={setDigitalId}
              />
              <DropdownField
                label="RM (or Unassign)"
                searchable
                placeholder="-- Select RM --"
                options={rmWithUnassign}
                value={rmId}
                onChange={setRmId}
              />
            </>
          )}

          {mode === 'digi-edu' && (
            <>
              <DropdownField
                label="Educator *"
                searchable
                placeholder="-- Select Educator --"
                options={educatorOptions}
                value={educatorId}
                onChange={setEducatorId}
              />
              <DropdownField
                label="Digital Educator (or Unassign)"
                searchable
                placeholder="-- Select Digital Educator --"
                options={digitalWithUnassign}
                value={digitalId}
                onChange={setDigitalId}
              />
            </>
          )}

          {mode === 'hcp-edu' && (
            <>
              <DropdownField
                label="HCP (Doctor) *"
                searchable
                placeholder="-- Select HCP --"
                options={doctorOptions}
                value={hcpId}
                onChange={setHcpId}
              />
              <DropdownField
                label="Educator *"
                searchable
                placeholder="-- Select Educator --"
                options={educatorOptions}
                value={educatorId}
                onChange={setEducatorId}
              />
            </>
          )}

          {mode !== 'digi-patient' ? (
            <Pressable
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={() => void handleAssignSubmit()}
              disabled={submitting}
            >
              <Ionicons name="checkmark-circle-outline" size={17} color="#ffffff" />
              <Text style={styles.submitText}>
                {submitting ? 'Assigning...' : 'Save Assignment'}
              </Text>
            </Pressable>
          ) : (
            <View style={{ gap: 10 }}>
              <DropdownField
                label="Select Digital Educator to Assign *"
                searchable
                placeholder="-- Select Digital Educator --"
                options={digitalOptions}
                value={digitalId}
                onChange={setDigitalId}
              />
              <View style={styles.searchWrap}>
                <Ionicons name="search-outline" size={16} color={BrandColors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by patient, doctor, educator, digital educator..."
                  placeholderTextColor={BrandColors.textMuted}
                  value={patientSearch}
                  onChangeText={(v) => {
                    setPatientSearch(v);
                    setPatientPage(1);
                  }}
                />
              </View>

              {patientsLoading ? (
                <ActivityIndicator style={{ marginVertical: 20 }} color={BrandColors.navy} />
              ) : (
                <>
                  {patients.map((p: any, idx: number) => {
                    const digiName = p.digital_educator || p.digital_educator_name || 'N/A';
                    const isAssigned = digiName !== 'N/A';
                    return (
                      <View key={`${p.uuid ?? idx}`} style={styles.patientCard}>
                        <View style={styles.patientTop}>
                          <View style={styles.srBadge}>
                            <Text style={styles.srText}>#{p.sl_no ?? idx + 1}</Text>
                          </View>
                          <Text style={styles.pName} numberOfLines={1}>
                            {p.patient_name || 'Unnamed'}
                          </Text>
                          <View
                            style={[
                              styles.digiBadge,
                              { backgroundColor: isAssigned ? '#e8f8ec' : '#fef3c7' },
                            ]}
                          >
                            <Text
                              style={[
                                styles.digiBadgeText,
                                { color: isAssigned ? '#166534' : '#92400e' },
                              ]}
                              numberOfLines={1}
                            >
                              {digiName}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.detailGrid}>
                          <View style={styles.detailItem}>
                            <Text style={styles.detailLabel}>Educator</Text>
                            <Text style={styles.detailValue} numberOfLines={1}>
                              {p.educator_name || '-'}
                            </Text>
                          </View>
                          <View style={styles.detailItem}>
                            <Text style={styles.detailLabel}>Doctor</Text>
                            <Text style={styles.detailValue} numberOfLines={1}>
                              {p.doctor_name || '-'}
                            </Text>
                          </View>
                          <View style={styles.detailItem}>
                            <Text style={styles.detailLabel}>Gender / Age</Text>
                            <Text style={styles.detailValue}>
                              {p.gender || '-'} / {p.age || '-'}
                            </Text>
                          </View>
                          <View style={styles.detailItem}>
                            <Text style={styles.detailLabel}>Wt / Ht</Text>
                            <Text style={styles.detailValue}>
                              {p.weight || '-'} kg / {p.height || '-'} cm
                            </Text>
                          </View>
                          <View style={styles.detailItem}>
                            <Text style={styles.detailLabel}>Date</Text>
                            <Text style={styles.detailValue}>{p.date || '-'}</Text>
                          </View>
                          <View style={styles.detailItem}>
                            <Text style={styles.detailLabel}>Digital Educator</Text>
                            <Text style={styles.detailValue} numberOfLines={1}>
                              {digiName}
                            </Text>
                          </View>
                        </View>

                        {!isAssigned ? (
                          <Pressable
                            style={styles.miniAssignBtn}
                            onPress={() => void handleAssignPatient(p.uuid, p.patient_name)}
                          >
                            <Ionicons name="checkmark-circle-outline" size={14} color="#ffffff" />
                            <Text style={styles.miniAssignText}>Assign Digital Educator</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  })}

                  <View style={styles.paginationRow}>
                    <Pressable
                      style={[styles.pageBtn, patientPage <= 1 && styles.pageBtnDisabled]}
                      disabled={patientPage <= 1}
                      onPress={() => setPatientPage((p) => Math.max(1, p - 1))}
                    >
                      <Text style={styles.pageBtnText}>Prev</Text>
                    </Pressable>
                    <Text style={styles.pageInfo}>
                      Page {patientPage} / {totalPages} ({totalPatients})
                    </Text>
                    <Pressable
                      style={[
                        styles.pageBtn,
                        patientPage >= totalPages && styles.pageBtnDisabled,
                      ]}
                      disabled={patientPage >= totalPages}
                      onPress={() => setPatientPage((p) => Math.min(totalPages, p + 1))}
                    >
                      <Text style={styles.pageBtnText}>Next</Text>
                    </Pressable>
                  </View>
                </>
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
  content: { padding: 14, gap: 12, paddingBottom: 32 },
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
  bannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.82)' },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeBtn: {
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modeBtnActive: { backgroundColor: BrandColors.navy, borderColor: BrandColors.navy },
  modeText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  modeTextActive: { color: '#ffffff' },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 12,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 4,
  },
  submitText: { fontSize: 13, fontWeight: '700', color: '#ffffff' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 13, color: BrandColors.textPrimary },
  patientCard: {
    backgroundColor: BrandColors.pageBg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 10,
  },
  patientTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  srBadge: {
    backgroundColor: BrandColors.iceBg,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  srText: { fontSize: 11, fontWeight: '800', color: BrandColors.navy },
  pName: { flex: 1, fontSize: 14, fontWeight: '800', color: BrandColors.navy },
  digiBadge: {
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: 120,
  },
  digiBadgeText: { fontSize: 10, fontWeight: '700' },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: BrandColors.cardBg,
    borderRadius: 10,
    padding: 10,
  },
  detailItem: { width: '48%', gap: 1 },
  detailLabel: { fontSize: 10, fontWeight: '700', color: BrandColors.textMuted },
  detailValue: { fontSize: 12, fontWeight: '600', color: BrandColors.textPrimary },
  miniAssignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.indigoButton,
    borderRadius: 8,
    paddingVertical: 9,
  },
  miniAssignText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  pageBtn: {
    backgroundColor: BrandColors.navy,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
  pageInfo: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
});
