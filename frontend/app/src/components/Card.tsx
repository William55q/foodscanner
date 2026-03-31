import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors, BorderRadius, Spacing } from '../theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
}

export const Card: React.FC<CardProps> = ({ children, style, padding = Spacing.lg }) => {
  return (
    <View style={[styles.card, { padding }, style]}>
      {children}
    </View>
  );
};

interface ProgressBarProps {
  label: string;
  value: number;
  max: number;
  showPercentage?: boolean;
  variant?: 'safe' | 'warning' | 'danger';
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  value,
  max,
  showPercentage = true,
  variant = 'safe',
}) => {
  const percentage = Math.min((value / max) * 100, 100);
  const actualVariant = percentage >= 100 ? 'danger' : percentage >= 80 ? 'warning' : variant;

  return (
    <View style={styles.progressItem}>
      <View style={styles.progressHeader}>
        <Text style={styles.progressLabel}>{label}</Text>
        {showPercentage && (
          <Text style={[styles.progressValue, actualVariant === 'danger' && styles.dangerText]}>
            {Math.round(percentage)}%
            {actualVariant === 'danger' && ' 🔴'}
            {actualVariant === 'warning' && ' ⚠️'}
          </Text>
        )}
      </View>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${percentage}%` },
            styles[`${actualVariant}Fill`],
          ]}
        />
      </View>
    </View>
  );
};

interface BadgeProps {
  text: string;
  variant?: 'primary' | 'safe' | 'warning' | 'danger' | 'info';
  size?: 'small' | 'medium';
}

export const Badge: React.FC<BadgeProps> = ({ text, variant = 'primary', size = 'medium' }) => {
  const variantStyles: Record<string, { bg: string; color: string }> = {
    primary: { bg: Colors.primaryLight, color: Colors.primary },
    safe: { bg: Colors.safeLight, color: Colors.safe },
    warning: { bg: Colors.warningLight, color: '#B8860B' },
    danger: { bg: Colors.dangerLight, color: Colors.danger },
    info: { bg: Colors.infoLight, color: Colors.info },
  };

  const { bg, color } = variantStyles[variant];

  return (
    <View style={[styles.badge, { backgroundColor: bg }, size === 'small' && styles.badgeSmall]}>
      <Text style={[styles.badgeText, { color }, size === 'small' && styles.badgeTextSmall]}>
        {text}
      </Text>
    </View>
  );
};

interface GradeBadgeProps {
  grade: 'A' | 'B' | 'C' | 'D';
  size?: 'small' | 'large';
}

export const GradeBadge: React.FC<GradeBadgeProps> = ({ grade, size = 'small' }) => {
  const gradeConfig: Record<string, { bg: string; color: string; border: string }> = {
    A: { bg: Colors.safeLight, color: Colors.safe, border: Colors.safe },
    B: { bg: Colors.infoLight, color: Colors.info, border: Colors.info },
    C: { bg: Colors.warningLight, color: '#B8860B', border: Colors.warning },
    D: { bg: Colors.dangerLight, color: Colors.danger, border: Colors.danger },
  };

  const config = gradeConfig[grade];

  return (
    <View
      style={[
        styles.gradeBadge,
        size === 'large' && styles.gradeBadgeLarge,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
        },
      ]}
    >
      <Text style={[styles.gradeText, size === 'large' && styles.gradeTextLarge, { color: config.color }]}>
        {grade}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  progressItem: {
    marginBottom: Spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  progressLabel: {
    fontSize: 14,
    color: Colors.textPrimary,
  },
  progressValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  dangerText: {
    color: Colors.danger,
  },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  safeFill: {
    backgroundColor: Colors.safe,
  },
  warningFill: {
    backgroundColor: Colors.warning,
  },
  dangerFill: {
    backgroundColor: Colors.danger,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '500',
  },
  badgeTextSmall: {
    fontSize: 11,
  },
  gradeBadge: {
    width: 40,
    height: 24,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeBadgeLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
  },
  gradeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  gradeTextLarge: {
    fontSize: 28,
  },
});
