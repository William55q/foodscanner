import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '../store';
import { ocrService } from '../services/api';
import { LoadingOverlay, OCRModal } from '../components';
import { Colors, Spacing, BorderRadius, FontSizes } from '../theme';

export const ScanScreen: React.FC = () => {
  const navigation = useNavigation();
  const { setCurrentScanResult, addRecentScan } = useAppStore();
  const [isLoading, setLoadingState] = useState(false);
  const [loadingText, setLoadingText] = useState('AI 正在分析...');
  const [showOCRModal, setShowOCRModal] = useState(false);
  const [ocrText, setOcrText] = useState('');

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      processImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      processImage(result.assets[0].uri);
    }
  };

  const processImage = async (imageUri: string) => {
    setLoadingState(true);
    setLoadingText('正在识别配料表...');

    try {
      const response = await ocrService.extractIngredients(imageUri);
      
      if (response.success) {
        setOcrText(response.ingredients.join('、'));
        setLoadingState(false);
        setShowOCRModal(true);
      } else {
        setLoadingState(false);
        alert('识别失败，请重试');
      }
    } catch (error) {
      setLoadingState(false);
      console.error('OCR Error:', error);
      alert('识别服务出错，请检查网络连接');
    }
  };

  const handleOCRConfirm = async (text: string) => {
    setShowOCRModal(false);
    setLoadingState(true);
    setLoadingText('正在分析成分...');

    try {
      const ingredients = text.split(/[、,，\n]/).filter(s => s.trim());
      
      const mockResult = {
        image_id: Date.now().toString(),
        ocr_text: text,
        ingredients: ingredients,
        additives: ingredients.map(name => ({
          name: name.trim(),
          ingredient_type: 'unknown',
          in_database: false,
        })),
        unrecognized: [],
      };

      setCurrentScanResult(mockResult);
      
      addRecentScan({
        id: mockResult.image_id,
        name: '食品扫描',
        emoji: '🍪',
        grade: 'C',
        scanDate: new Date().toISOString(),
        scanResult: mockResult,
      });

      setLoadingState(false);
      navigation.navigate('Result' as never);
    } catch (error) {
      setLoadingState(false);
      alert('分析失败，请重试');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>扫描</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.cameraContainer}>
        <View style={styles.placeholderBox}>
          <Text style={styles.placeholderIcon}>📷</Text>
          <Text style={styles.placeholderText}>对准配料表</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.galleryBtn} onPress={pickImage}>
            <Text style={styles.galleryIcon}>🖼️</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.captureBtn} onPress={takePhoto}>
            <View style={styles.captureInner} />
          </TouchableOpacity>
          <View style={styles.placeholderBtn} />
        </View>
      </View>

      <LoadingOverlay visible={isLoading} text={loadingText} />
      
      <OCRModal
        visible={showOCRModal}
        ocrText={ocrText}
        onConfirm={handleOCRConfirm}
        onCancel={() => setShowOCRModal(false)}
      />
    </View>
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
  placeholder: {
    width: 40,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderBox: {
    width: 280,
    height: 380,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderStyle: 'dashed',
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  placeholderText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: FontSizes.body,
  },
  actions: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 48,
  },
  galleryBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryIcon: {
    fontSize: 20,
  },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: Colors.textPrimary,
  },
  placeholderBtn: {
    width: 48,
  },
});
