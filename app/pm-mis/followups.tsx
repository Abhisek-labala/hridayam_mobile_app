import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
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
  FOLLOWUP_DAYS,
  pmMisApi,
  type FollowupDay,
} from '@/src/api/roles';
import { useAuth } from '@/src/auth/AuthContext';
import {
  getFollowupQuestions,
  getFollowupUnlockState,
} from '@/src/constants/followupQuestions';
import { BrandColors } from '@/src/theme/colors';

const CALL_REMARKS = ['Call Connect', 'No Response', 'Drop Out'] as const;

export default function PmMisFollowupsScreen() {
  const { role } = useAuth();
  const prefix = role === 'mis' ? 'mis' : 'pm';
  const params = useLocalSearchParams<{
    patient_id?: string;
    patient_name?: string;
  }>();
  const patientId = Number(params.patient_id || 0);
  const [selectedDay, setSelectedDay] = useState<FollowupDay>(3);

  const { data: maxDayInfo } = useQuery({
    queryKey: [prefix, 'max-day', patientId],
    queryFn: () => pmMisApi.getMaxDay(prefix, patientId),
    enabled: patientId > 0,
  });

  const { unlockedDays } = useMemo(
    () => getFollowupUnlockState(maxDayInfo),
    [maxDayInfo]
  );

  const { data: followup, isLoading } = useQuery({
    queryKey: [prefix, 'followup', selectedDay, patientId],
    queryFn: () => pmMisApi.getFollowup(prefix, selectedDay, patientId),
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
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerCard}
      >
        <View style={styles.headerIcon}>
          <Ionicons name="person-outline" size={20} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {params.patient_name || `Patient #${patientId}`}
          </Text>
          <Text style={styles.meta}>
            Max Completed Day:{' '}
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
                          {isSelected ? (
                            <Ionicons
                              name="checkmark-circle"
                              size={12}
                              color="#ffffff"
                            />
                          ) : null}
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
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={12} color="#ffffff" />
                    ) : null}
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
  content: { padding: 14, gap: 12, paddingBottom: 32 },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    elevation: 4,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '800', color: '#ffffff' },
  meta: { fontSize: 12, color: 'rgba(255,255,255,0.82)', marginTop: 2 },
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
  loader: { marginTop: 32 },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    gap: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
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
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: BrandColors.pageBg,
  },
  questionText: {
    fontSize: 13,
    fontWeight: '600',
    color: BrandColors.textPrimary,
  },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.pageBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  optionChipSelected: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  optionText: { fontSize: 12, color: BrandColors.textMuted, fontWeight: '600' },
  optionTextSelected: { color: '#ffffff' },
  answerValue: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  detailText: { fontSize: 12, color: BrandColors.crimson, fontWeight: '600' },
});
