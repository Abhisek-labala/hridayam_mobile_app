import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BrandColors } from '@/src/theme/colors';

interface DatePickerFieldProps {
  label?: string;
  value: string;
  placeholder?: string;
  onChange: (dateStr: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseIsoDate(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function toIsoDate(year: number, monthIdx: number, day: number): string {
  const mm = String(monthIdx + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function DatePickerField({
  label,
  value,
  placeholder = 'Select date',
  onChange,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const initial = parseIsoDate(value);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const todayStr = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const handleOpen = () => {
    const d = parseIsoDate(value);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setOpen(true);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable style={styles.trigger} onPress={handleOpen}>
        <Ionicons name="calendar-outline" size={15} color={BrandColors.navy} />
        <Text
          style={[styles.triggerText, !value && styles.placeholderText]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        {value ? (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onChange('');
            }}
          >
            <Ionicons name="close-circle" size={15} color={BrandColors.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {/* Month Header */}
            <View style={styles.calHeader}>
              <Pressable style={styles.navBtn} onPress={prevMonth}>
                <Ionicons name="chevron-back" size={18} color={BrandColors.navy} />
              </Pressable>
              <Text style={styles.monthTitle}>
                {MONTHS[viewMonth]} {viewYear}
              </Text>
              <Pressable style={styles.navBtn} onPress={nextMonth}>
                <Ionicons name="chevron-forward" size={18} color={BrandColors.navy} />
              </Pressable>
            </View>

            {/* Weekday Row */}
            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={styles.weekText}>
                  {w}
                </Text>
              ))}
            </View>

            {/* Day Grid */}
            <View style={styles.grid}>
              {cells.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const iso = toIsoDate(viewYear, viewMonth, day);
                const isSelected = value === iso;
                const isToday = todayStr === iso;
                return (
                  <Pressable
                    key={iso}
                    style={[
                      styles.dayCell,
                      isToday && !isSelected && styles.todayCell,
                      isSelected && styles.selectedCell,
                    ]}
                    onPress={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isToday && !isSelected && styles.todayText,
                        isSelected && styles.selectedText,
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Pressable
                style={styles.footerBtn}
                onPress={() => {
                  onChange(todayStr);
                  setOpen(false);
                }}
              >
                <Text style={styles.todayBtnText}>Today</Text>
              </Pressable>
              <Pressable
                style={styles.footerBtn}
                onPress={() => {
                  onChange('');
                  setOpen(false);
                }}
              >
                <Text style={styles.clearBtnText}>Clear</Text>
              </Pressable>
              <Pressable style={styles.closeBtn} onPress={() => setOpen(false)}>
                <Text style={styles.closeBtnText}>Cancel</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  label: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  triggerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.textPrimary,
  },
  placeholderText: { color: BrandColors.textMuted, fontWeight: '500' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(29, 53, 87, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 18,
    padding: 16,
    gap: 12,
    elevation: 6,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: BrandColors.pageBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  weekRow: { flexDirection: 'row' },
  weekText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: BrandColors.textMuted,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  todayCell: {
    backgroundColor: BrandColors.iceBg,
    borderWidth: 1,
    borderColor: BrandColors.crimson,
  },
  selectedCell: { backgroundColor: BrandColors.navy },
  dayText: { fontSize: 13, fontWeight: '600', color: BrandColors.textPrimary },
  todayText: { color: BrandColors.crimson, fontWeight: '800' },
  selectedText: { color: '#ffffff', fontWeight: '800' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: BrandColors.pageBg,
  },
  footerBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  todayBtnText: { fontSize: 13, fontWeight: '700', color: BrandColors.navy },
  clearBtnText: { fontSize: 13, fontWeight: '700', color: BrandColors.crimson },
  closeBtn: {
    backgroundColor: BrandColors.pageBg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  closeBtnText: { fontSize: 13, fontWeight: '700', color: BrandColors.textMuted },
});
