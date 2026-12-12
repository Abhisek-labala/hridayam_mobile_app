import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { BrandColors } from '@/src/theme/colors';

export interface DropdownOption {
  label: string;
  value: string;
}

interface SingleDropdownProps {
  mode?: 'single';
  label: string;
  required?: boolean;
  placeholder?: string;
  searchable?: boolean;
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
}

interface MultiDropdownProps {
  mode: 'multi';
  label: string;
  required?: boolean;
  placeholder?: string;
  searchable?: boolean;
  options: DropdownOption[];
  values: string[];
  onChange: (values: string[]) => void;
}

type DropdownFieldProps = SingleDropdownProps | MultiDropdownProps;

export function DropdownField(props: DropdownFieldProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const isMulti = props.mode === 'multi';
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return props.options;
    return props.options.filter((o) => o.label.toLowerCase().includes(q));
  }, [props.options, search]);

  const displayText = useMemo(() => {
    if (isMulti) {
      if (props.values.length === 0) return props.placeholder || 'Select...';
      const labels = props.values.map(
        (v) => props.options.find((o) => o.value === v)?.label || v
      );
      return labels.join(', ');
    }
    const found = props.options.find((o) => o.value === props.value);
    return found ? found.label : props.placeholder || 'Select...';
  }, [isMulti, props]);

  const hasSelection = isMulti ? props.values.length > 0 : Boolean(props.value);

  const handleSelect = (val: string) => {
    if (isMulti) {
      const exists = props.values.includes(val);
      const next = exists
        ? props.values.filter((v) => v !== val)
        : [...props.values, val];
      props.onChange(next);
      return;
    }
    props.onChange(val);
    setOpen(false);
    setSearch('');
  };

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>
        {props.label} {props.required ? <Text style={styles.req}>*</Text> : null}
      </Text>

      <Pressable
        style={styles.trigger}
        onPress={() => {
          setSearch('');
          setOpen(true);
        }}
      >
        <Text
          style={[styles.triggerText, !hasSelection && styles.placeholderText]}
          numberOfLines={2}
        >
          {displayText}
        </Text>
        <Ionicons name="chevron-down" size={18} color={BrandColors.navy} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{props.label}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={BrandColors.navy} />
              </Pressable>
            </View>

            {props.searchable && (
              <View style={styles.searchBox}>
                <Ionicons
                  name="search-outline"
                  size={17}
                  color={BrandColors.navy}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder={`Search ${props.label.toLowerCase()}...`}
                  value={search}
                  onChangeText={setSearch}
                  autoFocus={false}
                />
                {search.length > 0 && (
                  <Pressable onPress={() => setSearch('')}>
                    <Ionicons name="close-circle" size={17} color="#94a3b8" />
                  </Pressable>
                )}
              </View>
            )}

            <FlatList
              data={filtered}
              keyExtractor={(item, idx) => `${item.value}-${idx}`}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={styles.empty}>No matching options.</Text>
              }
              renderItem={({ item }) => {
                const selected = isMulti
                  ? props.values.includes(item.value)
                  : props.value === item.value;
                return (
                  <Pressable
                    style={[styles.optionRow, selected && styles.optionRowActive]}
                    onPress={() => handleSelect(item.value)}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        selected && styles.optionTextActive,
                      ]}
                    >
                      {String(item.label ?? '')}
                    </Text>
                    <Ionicons
                      name={
                        isMulti
                          ? selected
                            ? 'checkbox'
                            : 'square-outline'
                          : selected
                            ? 'checkmark-circle'
                            : 'ellipse-outline'
                      }
                      size={20}
                      color={selected ? BrandColors.navy : '#94a3b8'}
                    />
                  </Pressable>
                );
              }}
            />

            {isMulti && (
              <Pressable
                style={styles.doneBtn}
                onPress={() => {
                  setOpen(false);
                  setSearch('');
                }}
              >
                <Text style={styles.doneText}>
                  Done ({props.values.length} selected)
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  req: { color: BrandColors.danger },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 8,
  },
  triggerText: {
    flex: 1,
    fontSize: 13,
    color: BrandColors.textPrimary,
    fontWeight: '500',
  },
  placeholderText: {
    color: '#64748b',
    fontWeight: '400',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: BrandColors.cardBg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '75%',
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: BrandColors.navy },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 14, color: BrandColors.textPrimary },
  list: { maxHeight: 340 },
  empty: {
    textAlign: 'center',
    color: BrandColors.textMuted,
    paddingVertical: 20,
    fontSize: 13,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  optionRowActive: {
    backgroundColor: BrandColors.iceBg,
    borderRadius: 8,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    color: BrandColors.textPrimary,
    marginRight: 8,
  },
  optionTextActive: {
    fontWeight: '700',
    color: BrandColors.navy,
  },
  doneBtn: {
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  doneText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
});
