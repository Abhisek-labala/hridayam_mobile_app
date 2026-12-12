import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { authApi } from '@/src/api/auth';
import { useAuth } from '@/src/auth/AuthContext';
import { BrandColors } from '@/src/theme/colors';

export interface RoleActionItem {
  title: string;
  subtitle: string;
  onPress?: () => void;
}

interface RoleHomeScreenProps {
  roleLabel: string;
  accentColor?: string;
  actions: RoleActionItem[];
  children?: React.ReactNode;
}

export function RoleHomeScreen({
  roleLabel,
  accentColor = BrandColors.navy,
  actions,
  children,
}: RoleHomeScreenProps) {
  const { user, role, signOut } = useAuth();
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Validation', 'Please enter both current and new passwords.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      Alert.alert('Success', res.message || 'Password updated.');
      setCurrentPassword('');
      setNewPassword('');
      setPasswordModalVisible(false);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.newPassword?.[0] ||
        'Failed to update password.';
      Alert.alert('Error', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.topLogo}
          resizeMode="contain"
        />
        <Image
          source={require('@/assets/images/user_icon.jpg')}
          style={styles.avatar}
        />
      </View>

      <View style={[styles.headerCard, { borderLeftColor: accentColor }]}>
        <Text style={[styles.badge, { color: accentColor }]}>{roleLabel}</Text>
        <Text style={styles.name}>
          {user?.full_name || user?.user_name || 'User'}
        </Text>
        <Text style={styles.meta}>
          Emp ID: {user?.emp_id || 'N/A'}  •  Role: {role}
        </Text>
      </View>

      {children}

      <Text style={styles.sectionTitle}>Modules</Text>
      <View style={styles.grid}>
        {actions.map((item) => (
          <Pressable
            key={item.title}
            style={styles.actionCard}
            onPress={
              item.onPress ??
              (() =>
                Alert.alert(
                  item.title,
                  'Module screen ready for Phase 3 API wiring.'
                ))
            }
          >
            <View style={[styles.actionDot, { backgroundColor: BrandColors.cyan }]} />
            <View style={styles.actionBody}>
              <Text style={styles.actionTitle}>{item.title}</Text>
              <Text style={styles.actionSubtitle}>{item.subtitle}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={styles.footerActions}>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => setPasswordModalVisible(true)}
        >
          <Text style={styles.secondaryButtonText}>Change Password</Text>
        </Pressable>

        <Pressable style={styles.logoutButton} onPress={() => void signOut()}>
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </Pressable>
      </View>

      <Modal
        visible={passwordModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Current Password"
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <TextInput
              style={styles.input}
              placeholder="New Password (8+ chars, letter, number, symbol)"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancel}
                onPress={() => setPasswordModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalSave, { backgroundColor: accentColor }]}
                onPress={() => void handleChangePassword()}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalSaveText}>Update</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 16, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  topLogo: { width: 110, height: 34 },
  avatar: { width: 34, height: 34, borderRadius: 17 },
  headerCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 5,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  name: { fontSize: 20, fontWeight: '700', color: BrandColors.navy },
  meta: { fontSize: 13, color: BrandColors.textMuted, marginTop: 4 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: BrandColors.navy,
    marginBottom: 12,
  },
  grid: { gap: 10 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.cardBg,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    gap: 12,
  },
  actionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  actionBody: { flex: 1 },
  actionTitle: { fontSize: 15, fontWeight: '600', color: BrandColors.textPrimary },
  actionSubtitle: { fontSize: 13, color: BrandColors.textMuted, marginTop: 3 },
  footerActions: { marginTop: 24, gap: 10 },
  secondaryButton: {
    backgroundColor: BrandColors.cardBg,
    borderWidth: 1,
    borderColor: BrandColors.navy,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryButtonText: { color: BrandColors.navy, fontWeight: '600', fontSize: 15 },
  logoutButton: {
    backgroundColor: BrandColors.crimson,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  logoutButtonText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 18,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: BrandColors.navy },
  input: {
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalCancel: { paddingVertical: 10, paddingHorizontal: 16 },
  modalCancelText: { color: BrandColors.textMuted, fontWeight: '600' },
  modalSave: {
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    minWidth: 90,
    alignItems: 'center',
  },
  modalSaveText: { color: '#ffffff', fontWeight: '700' },
});
