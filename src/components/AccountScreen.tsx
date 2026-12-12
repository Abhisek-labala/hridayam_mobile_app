import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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

export function AccountScreen() {
  const { user, role, signOut } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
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
      setShowCurrent(false);
      setShowNew(false);
      setModalVisible(false);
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
      {/* Profile Hero */}
      <LinearGradient
        colors={BrandColors.loginGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.profileHero}
      >
        <View style={styles.avatarRing}>
          <Image
            source={require('@/assets/images/user_icon.jpg')}
            style={styles.avatar}
          />
        </View>
        <Text style={styles.name}>
          {user?.full_name || user?.user_name || 'User'}
        </Text>
        <View style={styles.badgeRow}>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{(role || '').toUpperCase()}</Text>
          </View>
          {user?.emp_id ? (
            <View style={styles.empBadge}>
              <Text style={styles.empBadgeText}>ID: {user.emp_id}</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      {/* Account Details */}
      <View style={styles.infoCard}>
        <Text style={styles.cardSectionTitle}>Account Details</Text>
        <InfoRow icon="id-card-outline" label="Emp ID" value={user?.emp_id || 'N/A'} />
        <InfoRow icon="person-outline" label="Username" value={user?.user_name || 'N/A'} />
        <InfoRow icon="mail-outline" label="Email" value={user?.email || 'N/A'} />
        <InfoRow
          icon="call-outline"
          label="Mobile"
          value={user?.mobile || 'N/A'}
          isLast
        />
      </View>

      {/* Security & Session */}
      <View style={styles.actionsCard}>
        <Text style={styles.cardSectionTitle}>Security</Text>
        <Pressable
          style={styles.menuButton}
          onPress={() => setModalVisible(true)}
        >
          <View style={styles.menuIconBox}>
            <Ionicons name="key-outline" size={20} color={BrandColors.navy} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuButtonText}>Change Password</Text>
            <Text style={styles.menuSubText}>Update your login credentials</Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={BrandColors.textMuted}
          />
        </Pressable>
      </View>

      <Pressable onPress={() => void signOut()} style={styles.logoutWrapper}>
        <LinearGradient
          colors={BrandColors.buttonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.logoutButton}
        >
          <Ionicons name="log-out-outline" size={20} color="#ffffff" />
          <Text style={styles.logoutText}>Logout</Text>
        </LinearGradient>
      </Pressable>

      {/* Change Password Modal with Eye Toggles */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <Pressable onPress={() => setModalVisible(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={BrandColors.navy} />
              </Pressable>
            </View>

            <View style={styles.passwordBox}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={BrandColors.navy}
              />
              <TextInput
                style={styles.passwordInput}
                placeholder="Current Password"
                placeholderTextColor="#64748b"
                secureTextEntry={!showCurrent}
                value={currentPassword}
                onChangeText={setCurrentPassword}
              />
              <Pressable
                onPress={() => setShowCurrent((p) => !p)}
                hitSlop={8}
              >
                <Ionicons
                  name={showCurrent ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={BrandColors.navy}
                />
              </Pressable>
            </View>

            <View style={styles.passwordBox}>
              <Ionicons
                name="key-outline"
                size={18}
                color={BrandColors.navy}
              />
              <TextInput
                style={styles.passwordInput}
                placeholder="New Password"
                placeholderTextColor="#64748b"
                secureTextEntry={!showNew}
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <Pressable onPress={() => setShowNew((p) => !p)} hitSlop={8}>
                <Ionicons
                  name={showNew ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={BrandColors.navy}
                />
              </Pressable>
            </View>

            <Text style={styles.passwordHint}>
              Minimum 8 characters with at least 1 letter, 1 number, and 1 special character.
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveBtn}
                onPress={() => void handleChangePassword()}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.saveText}>Update</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function InfoRow({
  icon,
  label,
  value,
  isLast = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !isLast && styles.infoDivider]}>
      <View style={styles.infoLeft}>
        <View style={styles.infoIconBox}>
          <Ionicons name={icon} size={16} color={BrandColors.navy} />
        </View>
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.pageBg },
  content: { padding: 14, gap: 14, paddingBottom: 32 },
  profileHero: {
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    elevation: 4,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  avatarRing: {
    padding: 3,
    borderRadius: 42,
    backgroundColor: 'rgba(255,255,255,0.35)',
    marginBottom: 10,
  },
  avatar: { width: 76, height: 76, borderRadius: 38 },
  name: { fontSize: 20, fontWeight: '800', color: '#ffffff' },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  roleBadge: {
    backgroundColor: 'rgba(0, 208, 241, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleBadgeText: { fontSize: 11, fontWeight: '700', color: BrandColors.cyan },
  empBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  empBadgeText: { fontSize: 11, fontWeight: '700', color: '#ffffff' },
  infoCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  cardSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: BrandColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  infoDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: { fontSize: 13, color: BrandColors.textMuted, fontWeight: '600' },
  infoValue: {
    fontSize: 13,
    color: BrandColors.textPrimary,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  actionsCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  menuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: BrandColors.iceBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.navy,
  },
  menuSubText: { fontSize: 12, color: BrandColors.textMuted, marginTop: 1 },
  logoutWrapper: { borderRadius: 12, overflow: 'hidden' },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  logoutText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: BrandColors.navy },
  passwordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    color: BrandColors.textPrimary,
  },
  passwordHint: { fontSize: 11, color: BrandColors.textMuted },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelBtn: { paddingVertical: 10, paddingHorizontal: 16 },
  cancelText: { color: BrandColors.textMuted, fontWeight: '600' },
  saveBtn: {
    backgroundColor: BrandColors.navy,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    minWidth: 90,
    alignItems: 'center',
  },
  saveText: { color: '#ffffff', fontWeight: '700' },
});
