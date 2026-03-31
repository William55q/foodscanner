import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppStore } from '../store';
import { GradeBadge } from '../components';
import { Colors, Spacing, BorderRadius, FontSizes } from '../theme';

export const ReportScreen: React.FC = () => {
  const navigation = useNavigation();
  const { recentScans } = useAppStore();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  };

  const demoReports = [
    { id: '1', name: '巧克力饼干', emoji: '🍪', grade: 'C' as const, date: '2024-01-15' },
    { id: '2', name: '碳酸饮料', emoji: '🥤', grade: 'D' as const, date: '2024-01-14' },
    { id: '3', name: '方便面', emoji: '🍜', grade: 'C' as const, date: '2024-01-13' },
    { id: '4', name: '牛奶', emoji: '🥛', grade: 'A' as const, date: '2024-01-12' },
    { id: '5', name: '沙拉', emoji: '🥗', grade: 'A' as const, date: '2024-01-11' },
  ];

  const reports = recentScans.length > 0 ? recentScans : demoReports;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>报告</Text>
        <TouchableOpacity style={styles.searchBtn}>
          <Text style={styles.searchIcon}>🔍</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.reportList}>
        {reports.map((report) => (
          <TouchableOpacity
            key={report.id}
            style={styles.reportItem}
            onPress={() => navigation.navigate('Result' as never)}
          >
            <Text style={styles.reportEmoji}>{report.emoji}</Text>
            <View style={styles.reportInfo}>
              <Text style={styles.reportName}>{report.name}报告</Text>
              <Text style={styles.reportDate}>{formatDate(report.date || report.scanDate)}</Text>
            </View>
            <GradeBadge grade={report.grade} />
          </TouchableOpacity>
        ))}

        {reports.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>暂无报告</Text>
            <Text style={styles.emptyHint}>扫描食品后将自动生成报告</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIcon: {
    fontSize: 18,
  },
  reportList: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  reportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  reportEmoji: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  reportInfo: {
    flex: 1,
  },
  reportName: {
    fontSize: FontSizes.body,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  reportDate: {
    fontSize: FontSizes.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    padding: Spacing.xxl * 2,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyText: {
    fontSize: FontSizes.subheading,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  emptyHint: {
    fontSize: FontSizes.body,
    color: Colors.textSecondary,
  },
});
