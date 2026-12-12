import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  educatorApi,
  FOLLOWUP_DAYS,
  type FollowupDay,
} from '@/src/api/roles';
import {
  getFollowupQuestions,
  getFollowupUnlockState,
} from '@/src/constants/followupQuestions';
import { BrandColors } from '@/src/theme/colors';

const CALL_REMARKS = ['Call Connect', 'No Response', 'Drop Out'] as const;

export default function EducatorFollowupsScreen() {
  const params = useLocalSearchParams<{
    patient_id?: string;
    patient_name?: string;
  }>();
  const patientId = Number(params.patient_id || 0);
  const [selectedDay, setSelectedDay] = useState<FollowupDay>(3);

  const { data: maxDayInfo } = useQuery({
    queryKey: ['educator', 'max-day', patientId],
    queryFn: () => educatorApi.getMaxDay(patientId),
    enabled: patientId > 0,
  });

  const { unlockedDays } = useMemo(
    () => getFollowupUnlockState(maxDayInfo),
    [maxDayInfo]
  );

  const { data: followup, isLoading } = useQuery({
    queryKey: ['educator', 'followup', selectedDay, patientId],
    queryFn: () => educatorApi.getFollowup(selectedDay, patientId),
    enabled: patientId > 0,
  });

  const row = followup?.data ?? null;
  const questions = getFollowupQuestions(selectedDay);

  const callRemarkVal = row ? row[`callremark_${selectedDay}`] : null;
  const subRemarkVal = row
    ? row[`callconnect_subremark_${selectedDay}`] ||
      row[`noresponse_subremark_${selectedDay}`] ||
      row[`dropout_subremark_${selectedDay}`]
    : null;
  const generalRemarksVal = row ? row[`remarks_${selectedDay}`] : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <Text style={styles.name}>
          {params.patient_name || `Patient #${patientId}`}
        </Text>
        <Text style={styles.meta}>
          Max Completed Day:{' '}
          {maxDayInfo?.max_day ? `Day ${maxDayInfo.max_day}` : 'None yet'}
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.dayRow}>
          {FOLLOWUP_DAYS.map((day) => {
            const unlocked = unlockedDays.has(day);
            return (
              <Pressable
                key={day}
                disabled={!unlocked}
                style={[
                  styles.dayChip,
                  selectedDay === day && styles.dayChipActive,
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
                    selectedDay === day && styles.dayChipTextActive,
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

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Day {selectedDay} Follow-up</Text>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: row ? '#dcfce7' : '#fef3c7' },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: row ? '#166534' : '#92400e' },
                ]}
              >
                {row ? 'Submitted' : 'Pending'}
              </Text>
            </View>
          </View>

          {questions.map((q) => {
            const rawVal = row ? row[q.field] : null;
            const valStr =
              rawVal !== null && rawVal !== undefined ? String(rawVal) : '';
            const selectedTokens = valStr
              .split(',')
              .map((s) => s.trim().toLowerCase())
              .filter(Boolean);

            return (
              <View key={q.id} style={styles.questionBlock}>
                <Text style={styles.questionText}>{q.question}</Text>

                {q.options ? (
                  <View style={styles.optionRow}>
                    {q.options.map((opt) => {
                      const isSelected = selectedTokens.includes(opt.toLowerCase());
                      return (
                        <View
                          key={opt}
                          style={[
                            styles.optionChip,
                            isSelected && styles.optionChipSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.optionText,
                              isSelected && styles.optionTextSelected,
                            ]}
                          >
                            {opt}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={styles.answerValue}>
                    {valStr || 'Not recorded'}
                  </Text>
                )}

                {q.detailFields?.map((df) => {
                  const dVal = row ? row[df.field] : null;
                  if (!dVal) return null;
                  return (
                    <Text key={df.field} style={styles.detailText}>
                      {df.label}: {String(dVal)}
                    </Text>
                  );
                })}
              </View>
            );
          })}

          {/* Call Remark Section */}
          <View style={styles.questionBlock}>
            <Text style={styles.questionText}>Call Remark</Text>
            <View style={styles.optionRow}>
              {CALL_REMARKS.map((cr) => {
                const isSelected =
                  String(callRemarkVal || '').toLowerCase() === cr.toLowerCase();
                return (
                  <View
                    key={cr}
                    style={[
                      styles.optionChip,
                      isSelected && styles.optionChipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                      ]}
                    >
                      {cr}
                    </Text>
                  </View>
                );
              })}
            </View>
            {subRemarkVal ? (
              <Text style={styles.detailText}>
                Sub-remark: {String(subRemarkVal)}
              </Text>
            ) : null}
            {generalRemarksVal ? (
              <Text style={styles.detailText}>
                Remarks: {String(generalRemarksVal)}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  headerCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 5,
    borderLeftColor: BrandColors.navy,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  name: { fontSize: 17, fontWeight: '700', color: BrandColors.navy },
  meta: { fontSize: 13, color: BrandColors.textMuted, marginTop: 4 },
  dayRow: { flexDirection: 'row', gap: 8 },
  dayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.cardBg,
  },
  dayChipActive: { backgroundColor: BrandColors.navy, borderColor: BrandColors.navy },
  dayChipLocked: { backgroundColor: BrandColors.pageBg, opacity: 0.55 },
  dayChipText: { fontSize: 13, fontWeight: '600', color: BrandColors.textPrimary },
  dayChipTextActive: { color: '#ffffff' },
  dayChipTextLocked: { color: BrandColors.textMuted },
  loader: { marginTop: 24 },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: BrandColors.navy },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: '700' },
  questionBlock: {
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 12,
  },
  questionText: { fontSize: 13, fontWeight: '700', color: BrandColors.textPrimary },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.pageBg,
  },
  optionChipSelected: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  optionText: { fontSize: 12, color: BrandColors.textMuted, fontWeight: '600' },
  optionTextSelected: { color: '#ffffff' },
  answerValue: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.navy,
    backgroundColor: BrandColors.inputBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  detailText: { fontSize: 12, color: BrandColors.maroon, fontWeight: '600' },
});
