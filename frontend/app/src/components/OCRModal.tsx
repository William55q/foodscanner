import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSizes } from '../theme';
import { Button } from './Button';

interface OCRModalProps {
  visible: boolean;
  ocrText: string;
  onConfirm: (text: string) => void;
  onCancel: () => void;
}

export const OCRModal: React.FC<OCRModalProps> = ({
  visible,
  ocrText,
  onConfirm,
  onCancel,
}) => {
  const [text, setText] = React.useState(ocrText);

  React.useEffect(() => {
    setText(ocrText);
  }, [ocrText]);

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.closeBtn}>
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>识别结果</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content}>
          <Text style={styles.label}>请确认或修改识别的配料表内容：</Text>
          <TextInput
            style={styles.textarea}
            value={text}
            onChangeText={setText}
            multiline
            textAlignVertical="top"
            placeholder="配料表内容..."
          />
        </ScrollView>

        <View style={styles.actions}>
          <Button
            title="取消"
            onPress={onCancel}
            variant="secondary"
            style={styles.actionBtn}
          />
          <Button
            title="确认分析"
            onPress={() => onConfirm(text)}
            variant="primary"
            style={styles.actionBtn}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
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
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  label: {
    fontSize: FontSizes.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  textarea: {
    minHeight: 200,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    fontSize: FontSizes.body,
    color: Colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    padding: Spacing.lg,
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    flex: 1,
  },
});
