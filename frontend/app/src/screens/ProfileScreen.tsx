import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes } from '../theme';

interface SettingsItemProps {
  icon: string;
  iconBg: string;
  label: string;
  onPress?: () => void;
}

const SettingsItem: React.FC<SettingsItemProps> = ({ icon, iconBg, label, onPress }) => (
  <TouchableOpacity style={styles.settingsItem} onPress={onPress}>
    <View style={[styles.settingsIcon, { backgroundColor: iconBg }]}>
      <Text style={styles.iconText}>{icon}</Text>
    </View>
    <Text style={styles.settingsLabel}>{label}</Text>
    <Text style={styles.settingsArrow}>›</Text>
  </TouchableOpacity>
);

export const ProfileScreen: React.FC = () => {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.userHeader}>
        <View style={styles.userAvatar}>
          <Text style={styles.avatarText}>张</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>张三</Text>
          <Text style={styles.userDesc}>健康饮食爱好者</Text>
        </View>
      </View>

      <View style={styles.settingsList}>
        <View style={styles.settingsGroup}>
          <SettingsItem icon="👥" iconBg={Colors.primaryLight} label="家庭成员" />
          <SettingsItem icon="📊" iconBg={Colors.safeLight} label="摄入历史" />
        </View>

        <View style={styles.settingsGroup}>
          <SettingsItem icon="🔔" iconBg={Colors.warningLight} label="通知设置" />
          <SettingsItem icon="🔒" iconBg="#F3E8FF" label="隐私设置" />
        </View>

        <View style={styles.settingsGroup}>
          <SettingsItem icon="⭐" iconBg={Colors.primaryLight} label="会员功能" />
          <SettingsItem icon="❓" iconBg={Colors.safeLight} label="帮助与反馈" />
          <SettingsItem icon="ℹ️" iconBg="#F3E8FF" label="关于我们" />
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.version}>FoodScan v1.0.0</Text>
        <Text style={styles.disclaimer}>
          本应用分析结果仅供参考，不构成医疗建议
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.white,
  },
  userAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '600',
    color: Colors.white,
  },
  userInfo: {
    marginLeft: Spacing.lg,
  },
  userName: {
    fontSize: FontSizes.title,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  userDesc: {
    fontSize: FontSizes.body,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  settingsList: {
    padding: Spacing.lg,
  },
  settingsGroup: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  settingsIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 16,
  },
  settingsLabel: {
    flex: 1,
    fontSize: FontSizes.body,
    color: Colors.textPrimary,
    marginLeft: Spacing.md,
  },
  settingsArrow: {
    fontSize: 18,
    color: Colors.textCaption,
  },
  footer: {
    alignItems: 'center',
    padding: Spacing.xl,
    paddingBottom: 40,
  },
  version: {
    fontSize: FontSizes.caption,
    color: Colors.textCaption,
    marginBottom: Spacing.xs,
  },
  disclaimer: {
    fontSize: FontSizes.caption,
    color: Colors.textCaption,
    textAlign: 'center',
  },
});
