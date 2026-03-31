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
import { Card, ProgressBar, GradeBadge, Badge, Button } from '../components';
import { Colors, Spacing, FontSizes } from '../theme';

const getRiskIcon = (riskLevel?: string) => {
  switch (riskLevel) {
    case 'high':
      return '🔴';
    case 'medium':
      return '⚠️';
    case 'low':
      return '🟡';
    default:
      return '❓';
  }
};

export const ResultScreen: React.FC = () => {
  const navigation = useNavigation();
  const { currentScanResult, dailyIntake, updateDailyIntake } = useAppStore();

  const riskIngredients = currentScanResult?.additives.filter(
    (a) => a.risk_level === 'high' || a.risk_level === 'medium'
  ) || [];

  const calculateGrade = (): 'A' | 'B' | 'C' | 'D' => {
    if (!currentScanResult?.additives.length) return 'B';
    
    const highRiskCount = currentScanResult.additives.filter(
      (a) => a.risk_level === 'high'
    ).length;
    const mediumRiskCount = currentScanResult.additives.filter(
      (a) => a.risk_level === 'medium'
    ).length;

    if (highRiskCount > 0) return 'D';
    if (mediumRiskCount > 1) return 'C';
    if (mediumRiskCount > 0) return 'B';
    return 'A';
  };

  const grade = calculateGrade();

  const getGradeInfo = () => {
    const gradeConfig: Record<string, { label: string; desc: string }> = {
      A: { label: '健康推荐', desc: '成分安全，可以放心食用' },
      B: { label: '可以食用', desc: '成分较为安全' },
      C: { label: '谨慎食用', desc: '建议控制摄入频率' },
      D: { label: '不建议食用', desc: '含有高风险成分' },
    };
    return gradeConfig[grade];
  };

  const handleAddToIntake = () => {
    updateDailyIntake({
      sugar: {
        ...dailyIntake.sugar,
        current: dailyIntake.sugar.current + 10,
      },
      sodium: {
        ...dailyIntake.sodium,
        current: dailyIntake.sodium.current + 200,
      },
    });
    alert('已添加到今日摄入');
    navigation.navigate('Main' as never);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate('Main' as never)}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>分析结果</Text>
        <TouchableOpacity style={styles.shareBtn}>
          <Text style={styles.shareIcon}>↗</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <View style={styles.foodTitle}>
          <Text style={styles.foodEmoji}>🍪</Text>
          <View>
            <Text style={styles.foodName}>食品扫描结果</Text>
            <Text style={styles.foodMeta}>净含量：200g · 食用份量：1包</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Card style={styles.gradeCard}>
          <GradeBadge grade={grade} size="large" />
          <View style={styles.gradeInfo}>
            <Text style={styles.gradeLabel}>{getGradeInfo().label}</Text>
            <Text style={styles.gradeDesc}>{getGradeInfo().desc}</Text>
          </View>
        </Card>
      </View>

      {riskIngredients.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️ 风险成分</Text>
          {riskIngredients.map((ingredient, index) => (
            <Card key={index} style={styles.riskItem}>
              <View style={styles.riskHeader}>
                <Text style={styles.riskIcon}>
                  {getRiskIcon(ingredient.risk_level)}
                </Text>
                <View style={styles.riskInfo}>
                  <Text style={styles.riskName}>{ingredient.name}</Text>
                  <Text style={styles.riskDesc}>
                    {ingredient.category || '添加剂'} · 
                    {ingredient.risk_level === 'high' ? '高风险' : 
                     ingredient.risk_level === 'medium' ? '中风险' : '低风险'}
                  </Text>
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🍽️ 本次摄入</Text>
        <Card>
          <ProgressBar label="糖" value={28} max={50} variant="warning" />
          <ProgressBar label="钠" value={680} max={2000} variant="safe" />
          <ProgressBar label="防腐剂" value={18} max={50} variant="safe" />
        </Card>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📋 识别到的成分</Text>
        <Card>
          <View style={styles.ingredientList}>
            {currentScanResult?.ingredients.map((ingredient, index) => (
              <Badge
                key={index}
                text={ingredient}
                variant="primary"
                size="small"
              />
            ))}
          </View>
        </Card>
      </View>

      <View style={styles.actions}>
        <Button
          title="添加到今日摄入"
          onPress={handleAddToIntake}
          variant="primary"
        />
        <Button
          title="查看完整报告"
          onPress={() => {}}
          variant="secondary"
        />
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
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: Colors.textPrimary,
  },
  title: {
    fontSize: FontSizes.heading,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  shareBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareIcon: {
    fontSize: 18,
    color: Colors.textPrimary,
  },
  header: {
    padding: Spacing.lg,
    backgroundColor: Colors.white,
  },
  foodTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  foodEmoji: {
    fontSize: 36,
    marginRight: Spacing.md,
  },
  foodName: {
    fontSize: FontSizes.title,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  foodMeta: {
    fontSize: FontSizes.body,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  section: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSizes.heading,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  gradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  gradeInfo: {
    flex: 1,
  },
  gradeLabel: {
    fontSize: FontSizes.subheading,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  gradeDesc: {
    fontSize: FontSizes.caption,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  riskItem: {
    marginBottom: Spacing.sm,
  },
  riskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  riskIcon: {
    fontSize: 20,
    marginRight: Spacing.md,
  },
  riskInfo: {
    flex: 1,
  },
  riskName: {
    fontSize: FontSizes.body,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  riskDesc: {
    fontSize: FontSizes.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  ingredientList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actions: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: 40,
  },
});
