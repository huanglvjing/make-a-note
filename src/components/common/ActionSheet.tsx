/**
 * 操作表组件（赛博朋克风格）
 * Cyberpunk Action Sheet Component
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
import { TouchableButton } from './TouchableButton';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

export interface ActionSheetOption {
  text: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  type?: 'default' | 'danger';
}

interface ActionSheetProps {
  visible: boolean;
  title?: string;
  message?: string;
  options: ActionSheetOption[];
  onCancel: () => void;
}

export const ActionSheet: React.FC<ActionSheetProps> = ({
  visible,
  title,
  message,
  options,
  onCancel,
}) => {
  const translateY = useRef(new Animated.Value(500)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          damping: 25,
          stiffness: 150,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 500,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleOptionPress = (option: ActionSheetOption) => {
    onCancel();
    setTimeout(() => option.onPress(), 100);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <AView className="absolute inset-0" style={{ opacity }}>
        <Pressable className="flex-1" onPress={onCancel}>
          <View className="flex-1 bg-black/75" />
        </Pressable>
      </AView>

      <View className="flex-1 justify-end" pointerEvents="box-none">
        <AView className="w-full" style={{ transform: [{ translateY }] }}>
          <TWLinearGradient
            colors={['#0D0D0D', '#000000']}
            className="rounded-t-xl pt-sm px-lg pb-[56]"
            style={SHADOWS.lg}
          >
            {/* 顶部拖拽条 */}
            <View className="w-10 h-1 rounded-sm self-center mb-md opacity-50 bg-text-tertiary" />

            {/* 标题和描述 */}
            {(title || message) && (
              <View className="mb-md px-xs">
                {title && <Text className="text-lg font-semibold text-text-primary mb-xs">{title}</Text>}
                {message && <Text className="text-sm text-text-secondary">{message}</Text>}
              </View>
            )}

            {/* 选项列表 */}
            <View className="gap-sm mb-md">
              {options.map((option, index) => {
                const isDanger = option.type === 'danger';
                const colors = isDanger
                  ? [COLORS.error, '#C62828']
                  : [COLORS.neon.red, COLORS.neon.redLight];

                return (
                  <TouchableButton
                    key={index}
                    hapticType={isDanger ? 'heavy' : 'medium'}
                    onPress={() => handleOptionPress(option)}
                    className="w-full"
                  >
                    <TWLinearGradient
                      colors={colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className="flex-row items-center justify-center py-md px-lg rounded-md"
                      style={SHADOWS.md}
                    >
                      {option.icon && (
                        <Ionicons
                          name={option.icon}
                          size={22}
                          color={COLORS.text.primary}
                          style={{ marginRight: 8 }}
                        />
                      )}
                      <Text className="text-md font-semibold text-text-primary">{option.text}</Text>
                    </TWLinearGradient>
                  </TouchableButton>
                );
              })}
            </View>

            {/* 取消按钮 */}
            <TouchableButton hapticType="light" onPress={onCancel} className="w-full">
              <View className="py-md px-lg bg-glass-surface rounded-md border border-glass-border items-center">
                <Text className="text-md font-medium text-text-secondary">取消</Text>
              </View>
            </TouchableButton>

            {/* 霓虹边框 */}
            <View
              className="absolute inset-0 rounded-t-xl border border-neon-red border-b-0 opacity-30"
              pointerEvents="none"
            />
          </TWLinearGradient>
        </AView>
      </View>
    </Modal>
  );
};
