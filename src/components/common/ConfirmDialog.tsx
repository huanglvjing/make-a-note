/**
 * 确认对话框组件（赛博朋克风格）
 * Cyberpunk Confirm Dialog Component
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styled } from 'nativewind';
import { COLORS, SHADOWS } from '../../constants/theme';
import { getResponsiveLayout } from '../../utils/responsive';
import { TouchableButton } from './TouchableButton';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'default' | 'danger' | 'warning';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  type = 'default',
  onConfirm,
  onCancel,
}) => {
  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          damping: 20,
          stiffness: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scale.setValue(0.9);
      opacity.setValue(0);
    }
  }, [visible]);

  const getIcon = (): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'danger':
        return 'trash-outline';
      case 'warning':
        return 'alert-circle-outline';
      default:
        return 'help-circle-outline';
    }
  };

  const getIconColor = (): string => {
    switch (type) {
      case 'danger':
        return COLORS.error;
      case 'warning':
        return COLORS.warning;
      default:
        return COLORS.neon.red;
    }
  };

  const getConfirmColors = (): [string, string] => {
    switch (type) {
      case 'danger':
        return [COLORS.error, '#C62828'];
      case 'warning':
        return [COLORS.warning, '#F57C00'];
      default:
        return [COLORS.neon.red, COLORS.neon.redLight];
    }
  };

  const layout = getResponsiveLayout();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <Pressable className="absolute inset-0" onPress={onCancel}>
        <View className="flex-1 bg-black/85" />
      </Pressable>

      <View className="flex-1 items-center justify-center" pointerEvents="box-none">
        <AView
          style={{
            width: Math.min(layout.modalWidth, 400),
            transform: [{ scale }],
            opacity,
          }}
        >
          {/* 背景 */}
          <TWLinearGradient
            colors={['#0D0D0D', '#000000']}
            className="relative rounded-lg p-lg items-center"
            style={SHADOWS.lg}
          >
            {/* 顶部装饰线 */}
            <View
              className="absolute top-0 left-0 right-0 h-[2] rounded-t-lg"
              style={{ backgroundColor: getIconColor() }}
            />

            {/* 图标 */}
            <View
              className="w-16 h-16 rounded-md items-center justify-center mt-sm mb-md"
              style={{ backgroundColor: `${getIconColor()}10` }}
            >
              <Ionicons name={getIcon()} size={32} color={getIconColor()} />
            </View>

            {/* 标题 */}
            <Text className="text-lg font-semibold text-text-primary mb-xs text-center">{title}</Text>

            {/* 消息 */}
            <Text className="text-sm text-text-secondary text-center mb-lg px-sm">{message}</Text>

            {/* 按钮组 */}
            <View className="flex-row w-full" style={{ gap: 8 }}>
              {/* 取消按钮 */}
              <View style={{ flex: 1 }}>
                <TouchableButton hapticType="light" onPress={onCancel}>
                  <View className="py-[10] px-md bg-glass-surface rounded-md border border-glass-border items-center">
                    <Text className="text-sm font-medium text-text-secondary">{cancelText}</Text>
                  </View>
                </TouchableButton>
              </View>

              {/* 确认按钮 */}
              <View style={{ flex: 1 }}>
                <TouchableButton 
                  hapticType={type === 'danger' ? 'heavy' : 'medium'} 
                  onPress={onConfirm}
                >
                  <TWLinearGradient
                    colors={getConfirmColors()}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="py-[10] px-md rounded-md items-center"
                    style={SHADOWS.md}
                  >
                    <Text className="text-sm font-semibold text-text-primary">{confirmText}</Text>
                  </TWLinearGradient>
                </TouchableButton>
              </View>
            </View>

            {/* 霓虹边框 */}
            <View
              className="absolute inset-0 rounded-lg border"
              style={{ borderColor: getIconColor() }}
              pointerEvents="none"
            />
          </TWLinearGradient>
        </AView>
      </View>
    </Modal>
  );
};
