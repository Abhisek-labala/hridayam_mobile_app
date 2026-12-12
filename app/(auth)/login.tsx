import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/src/auth/AuthContext';
import { BrandColors } from '@/src/theme/colors';
import type { LoginType } from '@/src/types/auth';

const ROLE_CHIPS = ['Educator', 'RM', 'Digital', 'PM / MIS'];

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'id' | 'pw' | null>(null);
  const [loginType, setLoginType] = useState<LoginType>('user');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      Alert.alert(
        'Missing Credentials',
        'Please enter your Email / Username / EMP ID and password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await signIn({
        email: identifier.trim(),
        password,
        login_type: loginType,
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        'Unable to sign in. Check your credentials and server connection.';
      Alert.alert('Login Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* Top Curved Brand Hero */}
        <LinearGradient
          colors={BrandColors.loginGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.decorCircleLarge} />
          <View style={styles.decorCircleSmall} />

          <View style={styles.logoBadge}>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.heroTitle}>Welcome Back</Text>
          <Text style={styles.heroSubtitle}>
            Hridayam Patient Support Program
          </Text>
        </LinearGradient>

        {/* Overlapping Login Card */}
        <View style={styles.cardWrapper}>
          <View style={styles.card}>
            <Text style={styles.formTitle}>Sign In</Text>
            <Text style={styles.formSubtitle}>
              Access your field &amp; management workspace
            </Text>

            {/* Segmented Portal Switch */}
            <View style={styles.segmentTrack}>
              <Pressable
                style={[
                  styles.segmentItem,
                  loginType === 'rm' && styles.segmentItemActive,
                ]}
                onPress={() => setLoginType('rm')}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={15}
                  color={loginType === 'rm' ? '#ffffff' : BrandColors.navy}
                />
                <Text
                  style={[
                    styles.segmentText,
                    loginType === 'rm' && styles.segmentTextActive,
                  ]}
                >
                  RM Login
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.segmentItem,
                  loginType === 'user' && styles.segmentItemActive,
                ]}
                onPress={() => setLoginType('user')}
              >
                <Ionicons
                  name="people-outline"
                  size={15}
                  color={loginType === 'user' ? '#ffffff' : BrandColors.navy}
                />
                <Text
                  style={[
                    styles.segmentText,
                    loginType === 'user' && styles.segmentTextActive,
                  ]}
                >
                  Others Login
                </Text>
              </Pressable>
            </View>

            {/* Identifier Input */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Email / Username / EMP ID</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'id' && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={BrandColors.navy}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your ID or email"
                  placeholderTextColor="#8b9bb4"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  value={identifier}
                  onChangeText={setIdentifier}
                  onFocus={() => setFocusedField('id')}
                  onBlur={() => setFocusedField(null)}
                />
                {identifier.length > 0 && (
                  <Pressable onPress={() => setIdentifier('')} hitSlop={8}>
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color="#94a3b8"
                    />
                  </Pressable>
                )}
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'pw' && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={BrandColors.navy}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor="#8b9bb4"
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('pw')}
                  onBlur={() => setFocusedField(null)}
                  onSubmitEditing={() => void handleLogin()}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={BrandColors.navy}
                  />
                </Pressable>
              </View>
            </View>

            {/* Primary Gradient CTA */}
            <Pressable
              onPress={() => void handleLogin()}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitWrapper,
                pressed && styles.submitPressed,
                submitting && styles.submitDisabled,
              ]}
            >
              <LinearGradient
                colors={BrandColors.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitButton}
              >
                {submitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <View style={styles.submitInner}>
                    <Text style={styles.submitText}>Sign In</Text>
                    <Ionicons name="arrow-forward" size={18} color="#ffffff" />
                  </View>
                )}
              </LinearGradient>
            </Pressable>

            {/* Role Support Badges */}
            <View style={styles.roleStrip}>
              {ROLE_CHIPS.map((role) => (
                <View key={role} style={styles.rolePill}>
                  <Text style={styles.rolePillText}>{role}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BrandColors.iceBg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  hero: {
    paddingTop: Platform.OS === 'ios' ? 68 : 52,
    paddingBottom: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  decorCircleLarge: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    top: -60,
    right: -40,
  },
  decorCircleSmall: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(0, 208, 241, 0.08)',
    bottom: -30,
    left: -30,
  },
  logoBadge: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  logo: {
    width: 132,
    height: 52,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
    fontWeight: '500',
  },
  cardWrapper: {
    paddingHorizontal: 18,
    marginTop: -34,
  },
  card: {
    backgroundColor: BrandColors.cardBg,
    borderRadius: 24,
    padding: 22,
    gap: 16,
    elevation: 6,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  formTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: BrandColors.navy,
    textAlign: 'center',
  },
  formSubtitle: {
    fontSize: 13,
    color: BrandColors.textMuted,
    textAlign: 'center',
    marginTop: -10,
  },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: BrandColors.inputBg,
    borderRadius: 12,
    padding: 4,
    gap: 6,
    borderWidth: 1,
    borderColor: BrandColors.inputBorder,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  segmentItemActive: {
    backgroundColor: BrandColors.navy,
    elevation: 2,
    shadowColor: BrandColors.navy,
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: BrandColors.navy,
  },
  segmentTextActive: {
    color: '#ffffff',
  },
  fieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandColors.navy,
    marginLeft: 2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandColors.inputBg,
    borderWidth: 1.5,
    borderColor: BrandColors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
  },
  inputFocused: {
    borderColor: BrandColors.navy,
    backgroundColor: '#ffffff',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: BrandColors.textPrimary,
    paddingVertical: 8,
  },
  submitWrapper: {
    marginTop: 4,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: BrandColors.crimson,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  submitPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  submitDisabled: {
    opacity: 0.7,
  },
  submitButton: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  submitInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  roleStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 2,
  },
  rolePill: {
    backgroundColor: BrandColors.iceBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d4e8f7',
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: BrandColors.navy,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
  },
  footerText: {
    fontSize: 12,
    color: BrandColors.navy,
    fontWeight: '600',
    opacity: 0.75,
  },
});
