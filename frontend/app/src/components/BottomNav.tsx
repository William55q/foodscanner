import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing } from '../theme';

interface BottomNavProps {
  activeTab: 'home' | 'report' | 'model' | 'profile';
}

interface NavItemProps {
  icon: string;
  label: string;
  isActive: boolean;
  onPress: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, isActive, onPress }) => (
  <TouchableOpacity style={styles.navItem} onPress={onPress}>
    <Text style={[styles.navIcon, isActive && styles.navIconActive]}>{icon}</Text>
    <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>{label}</Text>
  </TouchableOpacity>
);

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab }) => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <NavItem
        icon="🏠"
        label="首页"
        isActive={activeTab === 'home'}
        onPress={() => navigation.navigate('Main' as never)}
      />
      <NavItem
        icon="📄"
        label="报告"
        isActive={activeTab === 'report'}
        onPress={() => navigation.navigate('Main' as never)}
      />
      <TouchableOpacity
        style={styles.scanBtn}
        onPress={() => navigation.navigate('Scan' as never)}
      >
        <Text style={styles.scanIcon}>📷</Text>
      </TouchableOpacity>
      <NavItem
        icon="👤"
        label="模型"
        isActive={activeTab === 'model'}
        onPress={() => navigation.navigate('Main' as never)}
      />
      <NavItem
        icon="⚙️"
        label="我的"
        isActive={activeTab === 'profile'}
        onPress={() => navigation.navigate('Main' as never)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: 20,
    paddingTop: 8,
    paddingHorizontal: Spacing.md,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  navIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  navIconActive: {
    color: Colors.primary,
  },
  navLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  navLabelActive: {
    color: Colors.primary,
    fontWeight: '500',
  },
  scanBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    marginHorizontal: Spacing.md,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  scanIcon: {
    fontSize: 24,
  },
});
