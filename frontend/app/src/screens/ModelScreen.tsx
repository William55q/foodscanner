import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useAppStore, HealthModel } from '../store';
import { Card, ProgressBar } from '../components';
import { Colors, Spacing, BorderRadius, FontSizes } from '../theme';

export const ModelScreen: React.FC = () => {
  const { currentModel, models, setCurrentModel, dailyIntake } = useAppStore();

  const handleModelSelect = (model: HealthModel) => {
    setCurrentModel(model);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>健康模型</Text>
        <TouchableOpacity style={styles.menuBtn}>
          <Text style={styles.menuIcon}>⋯</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.modelList}>
        {models.map((model) => (
          <TouchableOpacity
            key={model.id}
            style={[styles.modelCard, model.isActive && styles.modelCardActive]}
            onPress={() => handleModelSelect(model)}
          >
            <Text style={styles.modelAvatar}>{model.avatar}</Text>
            <View style={styles.modelInfo}>
              <Text style={styles.modelName}>{model.name}</Text>
              <Text style={styles.modelDesc}>
                每日推荐摄入量 {model.dailyCalories} kcal
              </Text>
            </View>
            <View style={[styles.modelStatus, model.isActive && styles.modelStatusActive]}>
              {model.isActive && <Text style={styles.checkIcon}>✓</Text>}
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={styles.addModelCard}>
          <Text style={styles.addIcon}>+</Text>
          <Text style={styles.addText}>新建模型</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>今日状态</Text>
        <Card>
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
        </Card>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>健康状态</Text>
        <View style={styles.bodyVisual}>
          <View style={styles.bodyOutline}>
            <View style={styles.bodySvg}>
              <View style={[styles.bodyPart, styles.bodyHead]} />
              <View style={[styles.bodyPart, styles.bodyTorso]} />
              <View style={[styles.bodyPart, styles.bodyArmLeft]} />
              <View style={[styles.bodyPart, styles.bodyArmRight]} />
              <View style={[styles.bodyPart, styles.bodyLegLeft]} />
              <View style={[styles.bodyPart, styles.bodyLegRight]} />
            </View>
            {dailyIntake.sodium.current > dailyIntake.sodium.max && (
              <View style={[styles.bodyWarning, styles.stomachWarning]}>
                <Text style={styles.warningText}>⚠️ 钠摄入超标</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>今日食品</Text>
        <View style={styles.foodList}>
          <View style={styles.foodItem}>
            <Text style={styles.foodEmoji}>🍪</Text>
            <Text style={styles.foodName}>饼干</Text>
          </View>
          <View style={styles.foodItem}>
            <Text style={styles.foodEmoji}>🥤</Text>
            <Text style={styles.foodName}>饮料</Text>
          </View>
          <View style={styles.foodItem}>
            <Text style={styles.foodEmoji}>🍜</Text>
            <Text style={styles.foodName}>方便面</Text>
          </View>
        </View>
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
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: {
    fontSize: 20,
    color: Colors.textPrimary,
  },
  modelList: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  modelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  modelCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  modelAvatar: {
    fontSize: 28,
    marginRight: Spacing.md,
  },
  modelInfo: {
    flex: 1,
  },
  modelName: {
    fontSize: FontSizes.subheading,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  modelDesc: {
    fontSize: FontSizes.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  modelStatus: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modelStatusActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  checkIcon: {
    fontSize: 12,
    color: Colors.white,
    fontWeight: '700',
  },
  addModelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    gap: Spacing.sm,
  },
  addIcon: {
    fontSize: 20,
    color: Colors.textSecondary,
  },
  addText: {
    fontSize: FontSizes.body,
    color: Colors.textSecondary,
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
  bodyVisual: {
    alignItems: 'center',
  },
  bodyOutline: {
    width: 120,
    height: 200,
    position: 'relative',
  },
  bodySvg: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  bodyPart: {
    position: 'absolute',
    backgroundColor: Colors.border,
  },
  bodyHead: {
    width: 36,
    height: 40,
    borderRadius: 18,
    top: 0,
    left: '50%',
    marginLeft: -18,
  },
  bodyTorso: {
    width: 60,
    height: 80,
    borderRadius: 10,
    top: 45,
    left: '50%',
    marginLeft: -30,
  },
  bodyArmLeft: {
    width: 20,
    height: 60,
    borderRadius: 6,
    top: 50,
    left: 5,
  },
  bodyArmRight: {
    width: 20,
    height: 60,
    borderRadius: 6,
    top: 50,
    right: 5,
  },
  bodyLegLeft: {
    width: 22,
    height: 50,
    borderRadius: 5,
    bottom: 0,
    left: 25,
  },
  bodyLegRight: {
    width: 22,
    height: 50,
    borderRadius: 5,
    bottom: 0,
    right: 25,
  },
  bodyWarning: {
    position: 'absolute',
    backgroundColor: Colors.danger,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  stomachWarning: {
    top: 100,
    right: -80,
  },
  warningText: {
    fontSize: 11,
    color: Colors.white,
  },
  foodList: {
    gap: Spacing.sm,
  },
  foodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  foodEmoji: {
    fontSize: 24,
    marginRight: Spacing.md,
  },
  foodName: {
    fontSize: FontSizes.body,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
});
