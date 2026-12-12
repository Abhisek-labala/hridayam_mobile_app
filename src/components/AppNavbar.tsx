import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/src/auth/AuthContext';
import { BrandColors } from '@/src/theme/colors';

interface AppNavbarProps {
  title?: string;
  showBack?: boolean;
}

export function AppNavbar({ showBack = false }: AppNavbarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, role } = useAuth();

  return (
    <LinearGradient
      colors={BrandColors.loginGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}
    >
      <View style={styles.row}>
        <View style={styles.left}>
          {showBack ? (
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              hitSlop={10}
            >
              <Ionicons name="arrow-back" size={22} color="#ffffff" />
            </Pressable>
          ) : null}

          <View style={styles.logoPill}>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
        </View>

        <View style={styles.right}>
          <View style={styles.userPill}>
            <Image
              source={require('@/assets/images/user_icon.jpg')}
              style={styles.avatar}
            />
            <View style={styles.userTextWrap}>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.emp_id || user?.user_name || 'User'}
              </Text>
              {role ? (
                <Text style={styles.roleText} numberOfLines={1}>
                  {role.toUpperCase()}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 2,
    borderBottomColor: BrandColors.crimson,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backButton: {
    padding: 4,
  },
  logoPill: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  logo: {
    width: 96,
    height: 30,
  },
  roleText: {
    fontSize: 9,
    fontWeight: '700',
    color: BrandColors.cyan,
    letterSpacing: 0.5,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20,
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 4,
    gap: 8,
    maxWidth: 145,
  },
  userTextWrap: {
    flexShrink: 1,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  userName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
});
