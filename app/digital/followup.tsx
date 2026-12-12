import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  digitalApi,
  FOLLOWUP_DAYS,
  type FollowupDay,
} from '@/src/api/roles';
import { DatePickerField } from '@/src/components/DatePickerField';
import { DropdownField } from '@/src/components/DropdownField';
import {
  CALL_CONNECT_SUBREMARKS,
  DROP_OUT_SUBREMARKS,
  getFollowupQuestions,
  getFollowupUnlockState,
  NO_RESPONSE_SUBREMARKS,
} from '@/src/constants/followupQuestions';
import { BrandColors } from '@/src/theme/colors';

const CALL_REMARKS = ['Call Connect', 'No Response', 'Drop Out'] as const;

export default function DigitalFollowupScreen() {
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{
    patient_id?: string;
    patient_name?: string;
  }>();

  const patientId = Number(params.patient_id || 0);
  const [selectedDay, setSelectedDay] = useState<FollowupDay>(3);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [callRemark, setCallRemark] = useState<string>('Call Connect');
  const [subRemark, setSubRemark] = useState('');
  const [remarks, setRemarks] = useState('');

  const questions = useMemo(
    () => getFollowupQuestions(selectedDay),
    [selectedDay]
  );

  const { data: maxDayInfo } = useQuery({
    queryKey: ['digital', 'max-day', patientId],
    queryFn: () => digitalApi.getMaxDay(patientId),
    enabled: patientId > 0,
  });

  const { unlockedDays, stoppedAtDay } = useMemo(
    () => getFollowupUnlockState(maxDayInfo),
    [maxDayInfo]
  );
  const isStoppedHere = stoppedAtDay === selectedDay;

  const { data: existingFollowup, isLoading: loadingFollowup } = useQuery({
    queryKey: ['digital', 'followup', selectedDay, patientId],
    queryFn: () => digitalApi.getFollowup(selectedDay, patientId),
    enabled: patientId > 0,
  });

  useEffect(() => {
    const row = existingFollowup?.data;
    if (!row) {
      setAnswers({});
      setCallRemark('Call Connect');
      setSubRemark('');
      setRemarks('');
      return;
    }

    const nextAnswers: Record<string, string> = {};
    questions.forEach((q) => {
      if (row[q.field] !== null && row[q.field] !== undefined) {
        nextAnswers[q.field] = String(row[q.field]);
      }
      q.detailFields?.forEach((df) => {
        if (row[df.field] !== null && row[df.field] !== undefined) {
          nextAnswers[df.field] = String(row[df.field]);
        }
      });
    });
    setAnswers(nextAnswers);

    const rKey = `callremark_${selectedDay}`;
    const cKey = `callconnect_subremark_${selectedDay}`;
    const nKey = `noresponse_subremark_${selectedDay}`;
    const dKey = `dropout_subremark_${selectedDay}`;
    const remKey = `remarks_${selectedDay}`;

    setCallRemark(row[rKey] || 'Call Connect');
    setSubRemark(row[cKey] || row[nKey] || row[dKey] || '');
    setRemarks(row[remKey] || '');
  }, [existingFollowup, selectedDay, questions]);

  const subRemarkOptions = useMemo(() => {
    const list =
      callRemark === 'Call Connect'
        ? CALL_CONNECT_SUBREMARKS
        : callRemark === 'No Response'
        ? NO_RESPONSE_SUBREMARKS
        : DROP_OUT_SUBREMARKS;
    return list.map((s) => ({ label: s, value: s }));
  }, [callRemark]);

  const setAnswer = (field: string, value: string) =>
    setAnswers((prev) => ({ ...prev, [field]: value }));

  const toggleMultiAnswer = (field: string, option: string) => {
    setAnswers((prev) => {
      const current = (prev[field] || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (option === 'No') {
        return { ...prev, [field]: 'No' };
      }
      const withoutNo = current.filter((c) => c !== 'No');
      const exists = withoutNo.includes(option);
      const next = exists
        ? withoutNo.filter((c) => c !== option)
        : [...withoutNo, option];
      return { ...prev, [field]: next.join(', ') };
    });
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, any> = {
        ...(existingFollowup?.data?.id ? { id: existingFollowup.data.id } : {}),
        patient_id: patientId,
        [`callremark_${selectedDay}`]: callRemark,
        [`remarks_${selectedDay}`]: remarks.trim() || null,
      };

      if (callRemark === 'Call Connect') {
        questions.forEach((q) => {
          if (q.multiSelect) {
            const arr = (answers[q.field] || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            payload[q.field] = arr.length > 0 ? arr : undefined;
          } else {
            payload[q.field] = answers[q.field]?.trim() || null;
          }
          q.detailFields?.forEach((df) => {
            const parentVal = (answers[q.field] || '').trim().toLowerCase();
            const shouldInclude =
              !df.showWhen || parentVal === df.showWhen.toLowerCase();
            payload[df.field] = shouldInclude
              ? answers[df.field]?.trim() || null
              : null;
          });
        });
        payload[`callconnect_subremark_${selectedDay}`] = subRemark.trim() || null;
      } else if (callRemark === 'No Response') {
        payload[`noresponse_subremark_${selectedDay}`] = subRemark.trim() || null;
      } else {
        payload[`dropout_subremark_${selectedDay}`] = subRemark.trim() || null;
      }

      return digitalApi.saveFollowup(selectedDay, payload);
    },
    onSuccess: () => {
      Alert.alert('Saved', `Day ${selectedDay} follow-up saved.`);
      void queryClient.invalidateQueries({
        queryKey: ['digital', 'max-day', patientId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['digital', 'followup', selectedDay, patientId],
      });
    },
    onError: (err: any) => {
      Alert.alert(
        'Error',
        err?.response?.data?.message || `Failed to save Day ${selectedDay} follow-up.`
      );
    },
  });

  if (!patientId) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>
          Select a patient from the Digital Patient List to manage follow-ups.
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={BrandColors.loginGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <View style={styles.headerIcon}>
            <Ionicons name="clipboard-outline" size={20} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.patientName} numberOfLines={1}>
              {params.patient_name || `Patient #${patientId}`}
            </Text>
            <Text style={styles.maxDay}>
              Completed Max Day:{' '}
              {maxDayInfo?.max_day ? `Day ${maxDayInfo.max_day}` : 'None yet'}
            </Text>
          </View>
          <View style={styles.dayBadge}>
            <Text style={styles.dayBadgeText}>Day {selectedDay}</Text>
          </View>
        </LinearGradient>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.dayRow}>
            {FOLLOWUP_DAYS.map((day) => {
              const active = selectedDay === day;
              const unlocked = unlockedDays.has(day);
              return (
                <Pressable
                  key={day}
                  disabled={!unlocked}
                  style={[
                    styles.dayChip,
                    active && styles.dayChipActive,
                    !unlocked && styles.dayChipLocked,
                  ]}
                  onPress={() => setSelectedDay(day)}
                >
                  {!unlocked ? (
                    <Ionicons
                      name="lock-closed-outline"
                      size={11}
                      color={BrandColors.textMuted}
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.dayChipText,
                      active && styles.dayChipTextActive,
                      !unlocked && styles.dayChipTextLocked,
                    ]}
                  >
                    Day {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {loadingFollowup ? (
          <ActivityIndicator color={BrandColors.navy} style={styles.loader} />
        ) : (
          <View style={styles.formCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Day {selectedDay} Follow-up</Text>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: existingFollowup?.data ? '#dcfce7' : '#fef3c7',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: existingFollowup?.data ? '#166534' : '#92400e' },
                  ]}
                >
                  {existingFollowup?.data ? 'Submitted' : 'Pending'}
                </Text>
              </View>
            </View>

            {/* Call Status First (controls conditional display of questions) */}
            <View style={styles.questionBlock}>
              <Text style={styles.questionText}>Call Status *</Text>
              <View style={styles.optionRow}>
                {CALL_REMARKS.map((status) => {
                  const active = callRemark === status;
                  return (
                    <Pressable
                      key={status}
                      style={[
                        styles.optionChip,
                        active && styles.optionChipActive,
                      ]}
                      onPress={() => {
                        setCallRemark(status);
                        setSubRemark('');
                      }}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          active && styles.optionTextActive,
                        ]}
                      >
                        {status}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <DropdownField
                label={`${callRemark} Sub-Remark`}
                searchable
                placeholder="-- Select remark --"
                options={subRemarkOptions}
                value={subRemark}
                onChange={setSubRemark}
              />
            </View>

            {/* Conditional Questionnaire when Call Connect */}
            {callRemark === 'Call Connect' ? (
              questions.map((q) => {
                const val = answers[q.field] || '';
                const selectedTokens = val
                  .split(',')
                  .map((s) => s.trim().toLowerCase())
                  .filter(Boolean);

                return (
                  <View key={q.id} style={styles.questionBlock}>
                    <Text style={styles.questionText}>{q.question}</Text>

                    {q.options ? (
                      <View style={styles.optionRow}>
                        {q.options.map((opt) => {
                          const isSelected = q.multiSelect
                            ? selectedTokens.includes(opt.toLowerCase())
                            : val.toLowerCase() === opt.toLowerCase();
                          return (
                            <Pressable
                              key={opt}
                              style={[
                                styles.optionChip,
                                isSelected && styles.optionChipActive,
                              ]}
                              onPress={() =>
                                q.multiSelect
                                  ? toggleMultiAnswer(q.field, opt)
                                  : setAnswer(q.field, opt)
                              }
                            >
                              {isSelected ? (
                                <Ionicons
                                  name="checkmark-circle"
                                  size={13}
                                  color="#ffffff"
                                />
                              ) : null}
                              <Text
                                style={[
                                  styles.optionText,
                                  isSelected && styles.optionTextActive,
                                ]}
                              >
                                {opt}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : (
                      <TextInput
                        style={styles.input}
                        value={val}
                        onChangeText={(t) => setAnswer(q.field, t)}
                        placeholder="Enter answer..."
                        placeholderTextColor={BrandColors.textMuted}
                      />
                    )}

                    {/* Conditional detail fields */}
                    {q.detailFields?.map((df) => {
                      const visible =
                        !df.showWhen ||
                        val.trim().toLowerCase() === df.showWhen.toLowerCase();
                      if (!visible) return null;
                      if (df.inputType === 'date') {
                        return (
                          <View key={df.field} style={styles.detailWrap}>
                            <DatePickerField
                              label={df.label}
                              value={answers[df.field] || ''}
                              placeholder="Select YYYY-MM-DD"
                              onChange={(t) => setAnswer(df.field, t)}
                            />
                          </View>
                        );
                      }
                      if (df.inputType === 'options' && df.options) {
                        const dVal = answers[df.field] || '';
                        return (
                          <View key={df.field} style={styles.detailWrap}>
                            <Text style={styles.detailLabel}>{df.label}</Text>
                            <View style={styles.optionRow}>
                              {df.options.map((opt) => {
                                const isSel =
                                  dVal.toLowerCase() === opt.toLowerCase();
                                return (
                                  <Pressable
                                    key={opt}
                                    style={[
                                      styles.optionChip,
                                      isSel && styles.optionChipActive,
                                    ]}
                                    onPress={() => setAnswer(df.field, opt)}
                                  >
                                    <Text
                                      style={[
                                        styles.optionText,
                                        isSel && styles.optionTextActive,
                                      ]}
                                    >
                                      {opt}
                                    </Text>
                                  </Pressable>
                                );
                              })}
                            </View>
                          </View>
                        );
                      }
                      return (
                        <View key={df.field} style={styles.detailWrap}>
                          <Text style={styles.detailLabel}>{df.label}</Text>
                          <TextInput
                            style={styles.input}
                            value={answers[df.field] || ''}
                            onChangeText={(t) => setAnswer(df.field, t)}
                            placeholder={`Enter ${df.label.toLowerCase()}...`}
                            placeholderTextColor={BrandColors.textMuted}
                          />
                        </View>
                      );
                    })}
                  </View>
                );
              })
            ) : (
              <View style={styles.noticeBox}>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={BrandColors.navy}
                />
                <Text style={styles.noticeText}>
                  Questions are hidden for "{callRemark}". Select sub-remark and save.
                </Text>
              </View>
            )}

            <View style={styles.questionBlock}>
              <Text style={styles.questionText}>Remarks</Text>
              <TextInput
                style={[styles.input, styles.multiline]}
                value={remarks}
                onChangeText={setRemarks}
                placeholder="Additional call notes..."
                placeholderTextColor={BrandColors.textMuted}
                multiline
              />
            </View>

            <Pressable
              style={[
                styles.saveBtn,
                (saveMutation.isPending || isStoppedHere) && { opacity: 0.6 },
              ]}
              onPress={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || isStoppedHere}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Ionicons
                    name={isStoppedHere ? 'ban-outline' : 'save-outline'}
                    size={16}
                    color="#ffffff"
                  />
                  <Text style={styles.saveBtnText}>
                    {isStoppedHere
                      ? 'Follow-up Stopped'
                      : existingFollowup?.data
                      ? `Update Day ${selectedDay} Follow-up`
                      : `Save Day ${selectedDay} Follow-up`}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 14, gap: 12, paddingBottom: 36 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { fontSize: 14, color: BrandColors.textMuted, textAlign: 'center' },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    elevation: 4,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientName: { fontSize: 16, fontWeight: '800', color: '#ffffff' },
  maxDay: { fontSize: 12, color: 'rgba(255,255,255,0.82)', marginTop: 2 },
  dayBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dayBadgeText: { fontSize: 12, fontWeight: '800', color: '#ffffff' },
  dayRow: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  dayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 99,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  dayChipActive: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  dayChipLocked: {
    backgroundColor: BrandColors.pageBg,
    opacity: 0.55,
  },
  dayChipText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  dayChipTextActive: { color: '#ffffff' },
  dayChipTextLocked: { color: BrandColors.textMuted },
  loader: { marginTop: 24 },
  formCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.pageBg,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  statusPill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  questionBlock: {
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: BrandColors.pageBg,
  },
  questionText: {
    fontSize: 13,
    fontWeight: '700',
    color: BrandColors.textPrimary,
  },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: BrandColors.pageBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  optionChipActive: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  optionText: { fontSize: 12, fontWeight: '600', color: BrandColors.textPrimary },
  optionTextActive: { color: '#ffffff' },
  detailWrap: { gap: 4, marginTop: 2 },
  detailLabel: { fontSize: 11, fontWeight: '700', color: BrandColors.crimson },
  input: {
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: BrandColors.textPrimary,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BrandColors.iceBg,
    borderRadius: 10,
    padding: 12,
  },
  noticeText: { flex: 1, fontSize: 12, fontWeight: '600', color: BrandColors.navy },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.maroon,
    borderRadius: 10,
    paddingVertical: 13,
    marginTop: 4,
  },
  saveBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});
