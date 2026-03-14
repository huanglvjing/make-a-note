/**
 * Toast 提示组件（赛博朋克风格）
 * Cyberpunk Toast Component
 */

import React, { useEffect } from 'react';
import { View, Text, Animated, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { COLORS, SHADOWS } from '../../constants/theme';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  visible: boolean;
  message: string;
  type?: ToastType;
  duration?: number;
  onHide: () => void;
}

export const Toast: React.FC<ToastProps> = ({
  visible,
  message,
  type = 'info',
  duration = 3000,
  onHide,
}) => {
  const translateY = React.useRef(new Animated.Value(-100)).current;
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // 显示动画
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          damping: 15,
          stiffness: 150,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // 自动隐藏
      const timer = setTimeout(() => {
        hideToast();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onHide();
    });
  };

  if (!visible) return null;

  const getIcon = (): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'close-circle';
      case 'warning': return 'warning';
      case 'info': return 'information-circle';
      default: return 'information-circle';
    }
  };

  const getColor = (): string => {
    switch (type) {
      case 'success': return COLORS.success;
      case 'error': return COLORS.error;
      case 'warning': return COLORS.warning;
      case 'info': return COLORS.neon.red;
      default: return COLORS.neon.red;
    }
  };

  return (
    <AView
      className="absolute top-[50] left-md right-md z-[9999]"
      style={{ transform: [{ translateY }], opacity }}
    >
      <Pressable onPress={hideToast}>
        <TWLinearGradient
          colors={['rgba(0, 0, 0, 0.98)', 'rgba(13, 13, 13, 0.98)']}
          className="relative flex-row items-center py-sm px-md gap-sm rounded-md overflow-hidden"
          style={SHADOWS.md}
        >
          <View
            className="w-8 h-8 rounded-sm items-center justify-center"
            style={{ backgroundColor: `${getColor()}15` }}
          >
            <Ionicons name={getIcon()} size={18} color={getColor()} />
          </View>

          <Text className="flex-1 text-sm text-text-primary" numberOfLines={1}>
            {message}
          </Text>

          <Pressable onPress={hideToast} className="p-xs">
            <Ionicons name="close" size={16} color={COLORS.text.tertiary} />
          </Pressable>

          {/* 霓虹边框 */}
          <View
            className="absolute inset-0 rounded-md border"
            style={{ borderColor: getColor() }}
            pointerEvents="none"
          />
        </TWLinearGradient>
      </Pressable>
    </AView>
  );
};
