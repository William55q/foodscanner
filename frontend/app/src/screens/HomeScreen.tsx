import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppStore } from '../store';
import { Card, ProgressBar, GradeBadge } from '../components';
import { Colors, Spacing, BorderRadius, FontSizes } from '../theme';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const { currentModel, dailyIntake, recentScans } = useAppStore();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.topBar}>
        <Text style={styles.logo}>FoodScan</Text>
        <TouchableOpacity style={styles.notificationBtn}>
          <Text style={styles.bellIcon}>🔔</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.scanCard}
        onPress={() => navigation.navigate('Scan' as never)}
        activeOpacity={0.9}
      >
        <View style={styles.scanCardIcon}>
          <Text style={styles.cameraIcon}>📷</Text>
        </View>
        <Text style={styles.scanCardTitle}>扫描食品配料表</Text>
        <Text style={styles.scanCardSubtitle}>拍照即可分析健康风险</Text>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>今日摄入概览</Text>
        <Card>
          <View style={styles.modelBadge}>
            <Text style={styles.modelIcon}>👤</Text>
            <Text style={styles.modelText}>{currentModel?.name || '成人模型'}</Text>
          </View>
          <ProgressBar
            label="糖"
            value={dailyIntake.sugar.current}
            max={dailyIntake.sugar.max}
          />
          <ProgressBar
            label="钠"
            value={dailyIntake.sodium.current}
            max={dailyIntake.sodium.max}
          />
          <ProgressBar
            label="脂肪"
            value={dailyIntake.fat.current}
            max={dailyIntake.fat.max}
          />
          <ProgressBar
            label="添加剂"
            value={dailyIntake.additives.current}
            max={dailyIntake.additives.max}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>最近扫描</Text>
          <TouchableOpacity>
            <Text style={styles.sectionLink}>查看全部</Text>
          </TouchableOpacity>
        </View>
        {recentScans.length > 0 ? (
          recentScans.slice(0, 3).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.foodItem}
              onPress={() => navigation.navigate('Result' as never)}
            >
              <Text style={styles.foodEmoji}>{item.emoji}</Text>
              <Text style={styles.foodName}>{item.name}</Text>
              <GradeBadge grade={item.grade} />
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>暂无扫描记录</Text>
            <Text style={styles.emptyHint}>点击上方卡片开始扫描</Text>
          </View>
        )}
      </View>

      {dailyIntake.sodium.current > dailyIntake.sodium.max && (
        <View style={styles.section}>
          <View style={styles.tipCard}>
            <Text style={styles.tipIcon}>⚠️</Text>
            <Text style={styles.tipText}>今日钠摄入已超标，建议减少加工食品</Text>
          </View>
        </View>
      )}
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
  logo: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
  notificationBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellIcon: {
    fontSize: 18,
  },
  scanCard: {
    margin: Spacing.lg,
    padding: Spacing.xxl,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
  },
  scanCardIcon: {
    width: 48,
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  cameraIcon: {
    fontSize: 24,
  },
  scanCardTitle: {
    fontSize: FontSizes.subheading,
    fontWeight: '600',
    color: Colors.white,
    marginBottom: Spacing.xs,
  },
  scanCardSubtitle: {
    fontSize: FontSizes.body,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  section: {
    padding: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.heading,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  sectionLink: {
    fontSize: FontSizes.body,
    color: Colors.primary,
  },
  modelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    marginBottom: Spacing.md,
  },
  modelIcon: {
    fontSize: 12,
    marginRight: Spacing.xs,
  },
  modelText: {
    fontSize: FontSizes.caption,
    fontWeight: '500',
    color: Colors.primary,
  },
  foodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  foodEmoji: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  foodName: {
    flex: 1,
    fontSize: FontSizes.body,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  emptyState: {
    alignItems: 'center',
    padding: Spacing.xxl,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
  },
  emptyText: {
    fontSize: FontSizes.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  emptyHint: {
    fontSize: FontSizes.caption,
    color: Colors.textCaption,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warningLight,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning,
  },
  tipIcon: {
    fontSize: 18,
    marginRight: Spacing.md,
  },
  tipText: {
    flex: 1,
    fontSize: FontSizes.body,
    color: '#92400E',
  },
});
