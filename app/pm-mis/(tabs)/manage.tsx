import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { pmMisApi } from '@/src/api/roles';
import { useAuth } from '@/src/auth/AuthContext';
import { DatePickerField } from '@/src/components/DatePickerField';
import { DropdownField } from '@/src/components/DropdownField';
import { BrandColors } from '@/src/theme/colors';

type ResourceKey =
  | 'educators'
  | 'digital-educators'
  | 'doctors'
  | 'rms'
  | 'medicines'
  | 'competitors';

const PER_PAGE = 10;

const TABS: {
  key: ResourceKey;
  label: string;
  singular: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'educators', label: 'Educators', singular: 'Educator', icon: 'people-outline' },
  { key: 'doctors', label: 'HCP', singular: 'HCP', icon: 'medkit-outline' },
  { key: 'rms', label: 'RM', singular: 'RM', icon: 'briefcase-outline' },
  { key: 'digital-educators', label: 'Digital', singular: 'Digital Educator', icon: 'laptop-outline' },
  { key: 'medicines', label: 'Medicines', singular: 'Medicine', icon: 'flask-outline' },
  { key: 'competitors', label: 'Competitors', singular: 'Competitor', icon: 'layers-outline' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function getCardTitle(resource: ResourceKey, item: any): string {
  if (resource === 'doctors') return String(item.name || 'Unnamed HCP');
  if (resource === 'medicines') return String(item.medicine_name || 'Unnamed Medicine');
  if (resource === 'competitors') return String(item.compitetor_name || 'Unnamed Competitor');
  return String(item.full_name || item.name || item.user_name || 'Unnamed');
}

function getCardDetails(
  resource: ResourceKey,
  item: any
): { label: string; value: string }[] {
  if (resource === 'educators') {
    return [
      { label: 'Emp ID', value: item.emp_id || '-' },
      { label: 'Mobile', value: item.mobile || '-' },
      { label: 'Email', value: item.email || '-' },
      { label: 'Password', value: item.password || '-' },
      { label: 'State', value: item.state || '-' },
      { label: 'City', value: item.city || '-' },
      { label: 'Address', value: item.address || '-' },
      { label: 'RM', value: item.rm || 'N/A' },
    ];
  }
  if (resource === 'doctors') {
    return [
      { label: 'MSL Code', value: item.msl_code || '-' },
      { label: 'Speciality', value: item.speciality || '-' },
      { label: 'Zone', value: item.zone || '-' },
      { label: 'State', value: item.state || '-' },
      { label: 'City', value: item.city || '-' },
      { label: 'First Visit', value: item.first_visit || '-' },
      { label: 'Educator', value: item.full_name || 'N/A' },
    ];
  }
  if (resource === 'rms') {
    return [
      { label: 'Emp ID', value: item.emp_id || '-' },
      { label: 'Username', value: item.user_name || '-' },
      { label: 'Password', value: item.password || '-' },
      { label: 'Zone', value: item.zone_name || '-' },
    ];
  }
  if (resource === 'digital-educators') {
    return [
      { label: 'Emp ID', value: item.emp_id || '-' },
      { label: 'Password', value: item.password || '-' },
      { label: 'RM', value: item.rm || 'N/A' },
    ];
  }
  if (resource === 'medicines') {
    return [
      { label: 'Header', value: item.medicine_header || '-' },
      { label: 'Status', value: item.status === 1 || item.status === '1' ? 'Active' : 'Inactive' },
    ];
  }
  return [];
}

export default function PmMisManageScreen() {
  const { role } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const prefix = role === 'mis' ? 'mis' : 'pm';
  const [active, setActive] = useState<ResourceKey>('educators');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Modal & Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [pickedImage, setPickedImage] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);

  const { data: result, isLoading, refetch, isRefetching } = useQuery({
    queryKey: [prefix, 'manage', active, page, search],
    queryFn: () => pmMisApi.getDirectoryList(prefix, active, page, PER_PAGE, search),
  });

  const items = result?.rows ?? [];
  const totalRecords = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / PER_PAGE));

  const { data: zones = [] } = useQuery({
    queryKey: [prefix, 'zones'],
    queryFn: () => pmMisApi.getZones(prefix),
  });

  const { data: medicineHeaders = [] } = useQuery({
    queryKey: [prefix, 'medicine-headers'],
    queryFn: () => pmMisApi.getMedicineHeaders(prefix),
  });

  const { data: states = [] } = useQuery({
    queryKey: [prefix, 'states'],
    queryFn: () => pmMisApi.getStates(prefix),
  });

  const selectedStateForCities = form.state || '';
  const { data: cities = [] } = useQuery({
    queryKey: [prefix, 'cities', selectedStateForCities],
    queryFn: () => pmMisApi.getCities(prefix, selectedStateForCities),
    enabled: Boolean(selectedStateForCities),
  });

  const zoneOptions = useMemo(
    () =>
      zones.map((z: any) => ({
        label: String(z.zone_name || z.name || `Zone ${z.id}`),
        value: String(z.id),
      })),
    [zones]
  );

  const stateOptions = useMemo(
    () =>
      states.map((s: any) => ({
        label: String(s.state),
        value: String(s.id),
      })),
    [states]
  );

  const cityOptions = useMemo(
    () =>
      cities.map((c: any) => ({
        label: String(c.city_name),
        value: String(c.city_name),
      })),
    [cities]
  );

  const resolvedCityValue = useMemo(() => {
    const raw = (form.city || '').trim();
    if (!raw) return '';
    const match = cityOptions.find(
      (c) => c.value === raw || c.label.toLowerCase() === raw.toLowerCase()
    );
    return match?.value ?? raw;
  }, [form.city, cityOptions]);

  const medicineHeaderOptions = useMemo(
    () => medicineHeaders.map((h) => ({ label: h, value: h })),
    [medicineHeaders]
  );

  const resolvedMedicineHeader = useMemo(() => {
    const raw = (form.medicine_header || '').trim();
    if (!raw) return '';
    const match = medicineHeaderOptions.find(
      (o) => o.value === raw || o.label.toLowerCase() === raw.toLowerCase()
    );
    return match?.value ?? raw;
  }, [form.medicine_header, medicineHeaderOptions]);

  const activeTab = TABS.find((t) => t.key === active) ?? TABS[0];

  const setField = (k: string, v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({});
    setPickedImage(null);
    setModalOpen(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setPickedImage(null);

    const rawZone = String(item.zone_id || item.zone || '').trim();
    const matchedZone = zoneOptions.find(
      (z) => z.value === rawZone || z.label.toLowerCase() === rawZone.toLowerCase()
    );
    const resolvedZone = matchedZone?.value ?? rawZone;

    const rawState = String(item.state || '').trim();
    const matchedState = stateOptions.find(
      (s) => s.value === rawState || s.label.toLowerCase() === rawState.toLowerCase()
    );
    const resolvedState = matchedState?.value ?? rawState;

    setForm({
      emp_id: String(item.emp_id || ''),
      first_name: String(item.full_name || item.first_name || ''),
      name: String(item.name || item.full_name || ''),
      email: String(item.email || ''),
      mobile: String(item.mobile || ''),
      state: resolvedState,
      city: String(item.city || '').trim(),
      address: String(item.address || ''),
      msl_code: String(item.msl_code || ''),
      speciality: String(item.speciality || ''),
      zone: resolvedZone,
      zone_id: resolvedZone,
      first_vist: String(item.first_visit || item.first_vist || ''),
      medicine_name: String(item.medicine_name || ''),
      medicine_header: String(item.medicine_header || ''),
      compitetor_name: String(item.compitetor_name || ''),
      password: '',
    });
    setModalOpen(true);
  };

  const handlePickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Required', 'Please grant camera/gallery access.');
      return;
    }
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.75 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      const ext = asset.uri.split('.').pop() || 'jpg';
      setPickedImage({
        uri: asset.uri,
        name: asset.fileName || `upload_${Date.now()}.${ext}`,
        type: asset.mimeType || 'image/jpeg',
      });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let payload: Record<string, any> = {};
      const isEdit = Boolean(editingItem);

      if (active === 'educators') {
        const stateLabel =
          stateOptions.find((s) => s.value === form.state)?.label || form.state || '';
        payload = {
          ...(isEdit ? { educator_id: editingItem.id } : {}),
          emp_id: form.emp_id?.trim(),
          first_name: form.first_name?.trim(),
          email: form.email?.trim(),
          mobile: form.mobile?.trim(),
          state: stateLabel.trim(),
          city: form.city?.trim(),
          address: form.address?.trim(),
          ...(form.password?.trim() ? { password: form.password.trim() } : {}),
        };
      } else if (active === 'digital-educators') {
        payload = {
          ...(isEdit ? { educator_id: editingItem.id } : {}),
          emp_id: form.emp_id?.trim(),
          first_name: form.first_name?.trim(),
          ...(form.password?.trim() ? { password: form.password.trim() } : {}),
        };
      } else if (active === 'rms') {
        payload = {
          ...(isEdit ? { rm_id: editingItem.id } : {}),
          emp_id: form.emp_id?.trim(),
          name: form.name?.trim(),
          zone_id: form.zone_id ? Number(form.zone_id) : undefined,
          ...(form.password?.trim() ? { password: form.password.trim() } : {}),
        };
      } else if (active === 'doctors') {
        const stateLabel =
          stateOptions.find((s) => s.value === form.state)?.label || form.state || '';
        payload = {
          ...(isEdit ? { doctor_id: editingItem.id } : {}),
          name: form.name?.trim(),
          msl_code: form.msl_code?.trim(),
          speciality: form.speciality?.trim(),
          zone: form.zone ? Number(form.zone) : undefined,
          state: stateLabel.trim(),
          city: form.city?.trim(),
          first_vist: form.first_vist?.trim(),
        };
      } else if (active === 'medicines') {
        payload = {
          ...(isEdit ? { medicine_id: editingItem.id } : {}),
          medicine_name: form.medicine_name?.trim(),
          medicine_header: form.medicine_header?.trim(),
        };
      } else if (active === 'competitors') {
        payload = {
          ...(isEdit ? { compitetor_id: editingItem.id } : {}),
          compitetor_name: form.compitetor_name?.trim(),
        };
      }

      let requestBody: Record<string, any> | FormData = payload;
      if (pickedImage && (active === 'educators' || active === 'doctors')) {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') {
            fd.append(k, String(v));
          }
        });
        const fileKey = active === 'educators' ? 'profile_image' : 'consent_image';
        fd.append(fileKey, pickedImage as any);
        requestBody = fd;
      }

      if (isEdit) {
        await pmMisApi.updateResource(prefix, active, requestBody);
      } else {
        await pmMisApi.createResource(prefix, active, requestBody);
      }

      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: [prefix, 'manage', active] });
      Alert.alert(
        'Success',
        `${activeTab.singular} ${isEdit ? 'updated' : 'created'} successfully.`
      );
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ||
        Object.values(e?.response?.data?.errors || {})
          .flat()
          .join('\n') ||
        'Please fill all required fields.';
      Alert.alert('Save Failed', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: any, title: string) => {
    Alert.alert(
      `Delete ${activeTab.singular}`,
      `Are you sure you want to delete "${title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await pmMisApi.deleteResource(prefix, active, item.id);
              await queryClient.invalidateQueries({
                queryKey: [prefix, 'manage', active],
              });
              Alert.alert('Deleted', `${activeTab.singular} deleted successfully.`);
            } catch (e: any) {
              Alert.alert(
                'Delete Failed',
                e?.response?.data?.message || 'Unable to delete record.'
              );
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Simple Header Banner */}
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        <View style={styles.bannerIcon}>
          <Ionicons name={activeTab.icon} size={20} color="#ffffff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>{activeTab.label}</Text>
          <Text style={styles.bannerSub}>
            {totalRecords} total • Page {page} of {totalPages}
          </Text>
        </View>
        <View style={styles.bannerActions}>
          <Pressable
            style={styles.assignBtn}
            onPress={() => router.push('/pm-mis/assign' as any)}
          >
            <Ionicons name="git-branch-outline" size={14} color="#ffffff" />
            <Text style={styles.addBtnText}>Assign</Text>
          </Pressable>
          <Pressable style={styles.addBtn} onPress={openCreateModal}>
            <Ionicons name="add" size={16} color="#ffffff" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
      </LinearGradient>

      {/* 3x2 Submenu Grid (All 6 tabs always visible, never clipped) */}
      <View style={styles.submenuGrid}>
        {TABS.map((t) => {
          const isActive = active === t.key;
          return (
            <Pressable
              key={t.key}
              style={[styles.submenuBtn, isActive && styles.submenuBtnActive]}
              onPress={() => {
                setActive(t.key);
                setSearch('');
                setPage(1);
              }}
            >
              <Ionicons
                name={t.icon}
                size={15}
                color={isActive ? '#ffffff' : BrandColors.navy}
              />
              <Text
                style={[styles.submenuText, isActive && styles.submenuTextActive]}
                numberOfLines={1}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color={BrandColors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder={`Search ${activeTab.label.toLowerCase()}...`}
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
            <Ionicons name="close-circle" size={17} color={BrandColors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={BrandColors.navy} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, idx) => `${item.id ?? idx}`}
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Ionicons name="folder-open-outline" size={30} color={BrandColors.textMuted} />
              <Text style={styles.empty}>No records found for {activeTab.label}.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const title = getCardTitle(active, item);
            const details = getCardDetails(active, item);
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{getInitials(title)}</Text>
                  </View>
                  <Text style={styles.name} numberOfLines={1}>
                    {title}
                  </Text>
                  <View style={styles.idPill}>
                    <Text style={styles.idPillText}>#{item.id ?? '-'}</Text>
                  </View>
                </View>

                {details.length > 0 ? (
                  <View style={styles.detailGrid}>
                    {details.map((d) => (
                      <View key={d.label} style={styles.detailItem}>
                        <Text style={styles.detailLabel}>{d.label}</Text>
                        <Text style={styles.detailValue} numberOfLines={1}>
                          {d.value}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.editBtn}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons name="create-outline" size={14} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Edit</Text>
                  </Pressable>
                  <Pressable
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(item, title)}
                  >
                    <Ionicons name="trash-outline" size={14} color="#ffffff" />
                    <Text style={styles.actionBtnText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            totalRecords > 0 ? (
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
                    style={[
                      styles.pageBtnText,
                      page <= 1 && styles.pageBtnTextDisabled,
                    ]}
                  >
                    Prev
                  </Text>
                </Pressable>

                <View style={styles.pageInfo}>
                  <Text style={styles.pageTitle}>
                    Page {page} of {totalPages}
                  </Text>
                  <Text style={styles.pageSub}>
                    {(page - 1) * PER_PAGE + 1}–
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
            ) : undefined
          }
        />
      )}

      {/* Create / Edit Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingItem ? `Edit ${activeTab.singular}` : `Add ${activeTab.singular}`}
              </Text>
              <Pressable
                style={styles.modalCloseBtn}
                onPress={() => setModalOpen(false)}
              >
                <Ionicons name="close" size={20} color={BrandColors.navy} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              {(active === 'educators' ||
                active === 'digital-educators' ||
                active === 'rms') && (
                <FormInput
                  label="Employee ID *"
                  value={form.emp_id || ''}
                  onChangeText={(v) => setField('emp_id', v)}
                  placeholder="Enter Employee ID"
                />
              )}

              {(active === 'educators' || active === 'digital-educators') && (
                <FormInput
                  label="Full Name *"
                  value={form.first_name || ''}
                  onChangeText={(v) => setField('first_name', v)}
                  placeholder="Enter Full Name"
                />
              )}

              {(active === 'rms' || active === 'doctors') && (
                <FormInput
                  label={active === 'doctors' ? 'Doctor Name *' : 'RM Name *'}
                  value={form.name || ''}
                  onChangeText={(v) => setField('name', v)}
                  placeholder="Enter Name"
                />
              )}

              {active === 'educators' && (
                <>
                  <FormInput
                    label="Email *"
                    value={form.email || ''}
                    onChangeText={(v) => setField('email', v)}
                    placeholder="Enter Email"
                    keyboardType="email-address"
                  />
                  <FormInput
                    label="Mobile *"
                    value={form.mobile || ''}
                    onChangeText={(v) => setField('mobile', v)}
                    placeholder="Enter Mobile"
                    keyboardType="phone-pad"
                  />
                  <DropdownField
                    label="State *"
                    searchable
                    placeholder="-- Select State --"
                    options={stateOptions}
                    value={form.state || ''}
                    onChange={(v) => {
                      setField('state', v);
                      setField('city', '');
                    }}
                  />
                  <DropdownField
                    label="City *"
                    searchable
                    placeholder="-- Select City --"
                    options={cityOptions}
                    value={resolvedCityValue}
                    onChange={(v) => setField('city', v)}
                  />
                  <FormInput
                    label="Address *"
                    value={form.address || ''}
                    onChangeText={(v) => setField('address', v)}
                    placeholder="Enter Address"
                  />
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Profile Image (optional)</Text>
                    <View style={styles.imagePickerRow}>
                      <Pressable
                        style={styles.pickBtn}
                        onPress={() => void handlePickImage(true)}
                      >
                        <Ionicons name="camera-outline" size={15} color={BrandColors.navy} />
                        <Text style={styles.pickBtnText}>Camera</Text>
                      </Pressable>
                      <Pressable
                        style={styles.pickBtn}
                        onPress={() => void handlePickImage(false)}
                      >
                        <Ionicons name="image-outline" size={15} color={BrandColors.navy} />
                        <Text style={styles.pickBtnText}>Gallery</Text>
                      </Pressable>
                    </View>
                    {pickedImage ? (
                      <View style={styles.previewRow}>
                        <Image source={{ uri: pickedImage.uri }} style={styles.previewThumb} />
                        <Text style={styles.previewName} numberOfLines={1}>
                          {pickedImage.name}
                        </Text>
                        <Pressable onPress={() => setPickedImage(null)}>
                          <Ionicons name="close-circle" size={18} color={BrandColors.crimson} />
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                </>
              )}

              {active === 'rms' && (
                <DropdownField
                  label="Zone *"
                  searchable
                  placeholder="-- Select Zone --"
                  options={zoneOptions}
                  value={form.zone_id || ''}
                  onChange={(v) => setField('zone_id', v)}
                />
              )}

              {active === 'doctors' && (
                <>
                  <FormInput
                    label="MSL Code *"
                    value={form.msl_code || ''}
                    onChangeText={(v) => setField('msl_code', v)}
                    placeholder="Enter MSL Code"
                  />
                  <FormInput
                    label="Speciality *"
                    value={form.speciality || ''}
                    onChangeText={(v) => setField('speciality', v)}
                    placeholder="Enter Speciality"
                  />
                  <DropdownField
                    label="Zone *"
                    searchable
                    placeholder="-- Select Zone --"
                    options={zoneOptions}
                    value={form.zone || ''}
                    onChange={(v) => setField('zone', v)}
                  />
                  <DropdownField
                    label="State *"
                    searchable
                    placeholder="-- Select State --"
                    options={stateOptions}
                    value={form.state || ''}
                    onChange={(v) => {
                      setField('state', v);
                      setField('city', '');
                    }}
                  />
                  <DropdownField
                    label="City *"
                    searchable
                    placeholder="-- Select City --"
                    options={cityOptions}
                    value={resolvedCityValue}
                    onChange={(v) => setField('city', v)}
                  />
                  <DatePickerField
                    label="First Visit Date *"
                    value={form.first_vist || ''}
                    placeholder="Select First Visit Date"
                    onChange={(v) => setField('first_vist', v)}
                  />
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Consent Image (optional)</Text>
                    <View style={styles.imagePickerRow}>
                      <Pressable
                        style={styles.pickBtn}
                        onPress={() => void handlePickImage(true)}
                      >
                        <Ionicons name="camera-outline" size={15} color={BrandColors.navy} />
                        <Text style={styles.pickBtnText}>Camera</Text>
                      </Pressable>
                      <Pressable
                        style={styles.pickBtn}
                        onPress={() => void handlePickImage(false)}
                      >
                        <Ionicons name="image-outline" size={15} color={BrandColors.navy} />
                        <Text style={styles.pickBtnText}>Gallery</Text>
                      </Pressable>
                    </View>
                    {pickedImage ? (
                      <View style={styles.previewRow}>
                        <Image source={{ uri: pickedImage.uri }} style={styles.previewThumb} />
                        <Text style={styles.previewName} numberOfLines={1}>
                          {pickedImage.name}
                        </Text>
                        <Pressable onPress={() => setPickedImage(null)}>
                          <Ionicons name="close-circle" size={18} color={BrandColors.crimson} />
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                </>
              )}

              {active === 'medicines' && (
                <>
                  <FormInput
                    label="Medicine Name *"
                    value={form.medicine_name || ''}
                    onChangeText={(v) => setField('medicine_name', v)}
                    placeholder="Enter Medicine Name"
                  />
                  <DropdownField
                    label="Medicine Header *"
                    searchable
                    placeholder="-- Select Medicine Header --"
                    options={medicineHeaderOptions}
                    value={resolvedMedicineHeader}
                    onChange={(v) => setField('medicine_header', v)}
                  />
                </>
              )}

              {active === 'competitors' && (
                <FormInput
                  label="Competitor Name *"
                  value={form.compitetor_name || ''}
                  onChangeText={(v) => setField('compitetor_name', v)}
                  placeholder="Enter Competitor Name"
                />
              )}

              {(active === 'educators' ||
                active === 'digital-educators' ||
                active === 'rms') && (
                <FormInput
                  label={
                    editingItem
                      ? 'New Password (optional)'
                      : 'Password * (min 6 chars)'
                  }
                  value={form.password || ''}
                  onChangeText={(v) => setField('password', v)}
                  placeholder="Enter Password"
                  secureTextEntry
                />
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setModalOpen(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={() => void handleSave()}
                disabled={saving}
              >
                <Text style={styles.actionBtnText}>
                  {saving ? 'Saving...' : editingItem ? 'Update' : 'Create'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  secureTextEntry?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={BrandColors.textMuted}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg, padding: 14, gap: 10 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    elevation: 3,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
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
  bannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.82)' },
  bannerActions: { flexDirection: 'row', gap: 6 },
  assignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.indigoButton,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BrandColors.crimson,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addBtnText: { fontSize: 12, fontWeight: '800', color: '#ffffff' },
  submenuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  submenuBtn: {
    width: '31.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  submenuBtnActive: {
    backgroundColor: BrandColors.navy,
    borderColor: BrandColors.navy,
  },
  submenuText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  submenuTextActive: { color: '#ffffff' },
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
  searchInput: {
    flex: 1,
    paddingVertical: 10,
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
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '800', color: BrandColors.navy },
  name: { flex: 1, fontSize: 15, fontWeight: '800', color: BrandColors.navy },
  idPill: {
    backgroundColor: BrandColors.pageBg,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  idPillText: { fontSize: 10, fontWeight: '700', color: BrandColors.textMuted },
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
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: BrandColors.indigoButton,
    borderRadius: 8,
    paddingVertical: 9,
  },
  deleteBtn: {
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
    marginTop: 4,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(29, 53, 87, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: BrandColors.cardBg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '86%',
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.pageBg,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: BrandColors.navy },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BrandColors.pageBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: { gap: 10, paddingBottom: 12 },
  inputGroup: { gap: 4 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: BrandColors.navy },
  input: {
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: BrandColors.textPrimary,
  },
  modalFooter: { flexDirection: 'row', gap: 10, paddingTop: 6 },
  cancelBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 13, fontWeight: '700', color: BrandColors.textMuted },
  saveBtn: {
    flex: 1.4,
    backgroundColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  imagePickerRow: { flexDirection: 'row', gap: 8 },
  pickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BrandColors.iceBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingVertical: 9,
  },
  pickBtnText: { fontSize: 12, fontWeight: '700', color: BrandColors.navy },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: BrandColors.pageBg,
    borderRadius: 10,
    padding: 8,
    marginTop: 4,
  },
  previewThumb: { width: 40, height: 40, borderRadius: 8 },
  previewName: { flex: 1, fontSize: 12, color: BrandColors.textPrimary },
});
