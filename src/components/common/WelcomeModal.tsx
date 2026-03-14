/**
 * 欢迎须知模态框
 * Welcome Notice Modal
 */

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styled } from 'nativewind';
import { COLORS, SHADOWS, SPACING } from '../../constants/theme';
import { haptic } from '../../utils/haptics';
import { wp, fp, getResponsiveLayout } from '../../utils/responsive';
import { TouchableButton } from './TouchableButton';

const TWLinearGradient = styled(LinearGradient);
const AView = styled(Animated.View);

interface WelcomeModalProps {
  visible: boolean;
  onConfirm: () => void;
  onDismissForever: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  visible,
  onConfirm,
  onDismissForever,
}) => {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.8);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  const layout = getResponsiveLayout();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      <AView
        className="flex-1 justify-center items-center px-lg"
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          opacity: opacityAnim,
        }}
      >
        <AView
          style={{
            transform: [{ scale: scaleAnim }],
            width: '100%',
            maxWidth: Math.min(layout.modalWidth, 400),
          }}
        >
          <TWLinearGradient
            colors={['#1A1A1F', '#0D0D0D']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="rounded-2xl overflow-hidden"
            style={SHADOWS.lg}
          >
            {/* 顶部装饰 */}
            <TWLinearGradient
              colors={[COLORS.neon.red, COLORS.neon.redLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="h-1"
            />

            <View className="p-xl">
              {/* 图标和标题 */}
              <View className="items-center mb-lg">
                <View
                  className="w-16 h-16 rounded-2xl items-center justify-center mb-md"
                  style={{
                    backgroundColor: `${COLORS.neon.red}20`,
                    borderWidth: 1,
                    borderColor: `${COLORS.neon.red}40`,
                  }}
                >
                  <Ionicons name="sparkles" size={32} color={COLORS.neon.red} />
                </View>
                <Text className="text-xl font-bold text-text-primary">
                  欢迎使用 Make a Note
                </Text>
                <Text className="text-sm text-text-tertiary mt-xs">
                  感谢您的选择
                </Text>
              </View>

              {/* 内容 */}
              <View className="mb-lg">
                {/* 承诺项 */}
                <View className="flex-row items-start mb-md">
                  <View
                    className="w-8 h-8 rounded-lg items-center justify-center mr-md mt-xs"
                    style={{ backgroundColor: `${COLORS.success}20` }}
                  >
                    <Ionicons name="shield-checkmark" size={16} color={COLORS.success} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-md font-semibold text-text-primary">
                      数据安全保障
                    </Text>
                    <Text className="text-sm text-text-secondary mt-xs leading-5">
                      您的所有数据都保存在本地设备上，我们不会收集或上传任何个人信息。
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-start mb-md">
                  <View
                    className="w-8 h-8 rounded-lg items-center justify-center mr-md mt-xs"
                    style={{ backgroundColor: `${COLORS.neon.orange}20` }}
                  >
                    <Ionicons name="close-circle" size={16} color={COLORS.neon.orange} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-md font-semibold text-text-primary">
                      永无广告打扰
                    </Text>
                    <Text className="text-sm text-text-secondary mt-xs leading-5">
                      本应用承诺永远不会植入任何形式的广告，为您提供纯净的使用体验。
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-start">
                  <View
                    className="w-8 h-8 rounded-lg items-center justify-center mr-md mt-xs"
                    style={{ backgroundColor: `${COLORS.neon.red}20` }}
                  >
                    <Ionicons name="heart" size={16} color={COLORS.neon.red} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-md font-semibold text-text-primary">
                      用心打造
                    </Text>
                    <Text className="text-sm text-text-secondary mt-xs leading-5">
                      希望这款应用能帮助您更好地记录生活，期待您的宝贵建议！
                    </Text>
                  </View>
                </View>
              </View>

              {/* 按钮 */}
              <TouchableButton
                hapticType="medium"
                onPress={onConfirm}
              >
                <TWLinearGradient
                  colors={[COLORS.neon.red, COLORS.neon.redLight]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  className="py-md rounded-xl items-center"
                  style={SHADOWS.glow}
                >
                  <Text className="text-md font-semibold text-text-primary">
                    我知道了
                  </Text>
                </TWLinearGradient>
              </TouchableButton>

              <TouchableButton
                hapticType="light"
                onPress={onDismissForever}
                className="mt-md py-sm items-center"
              >
                <Text className="text-sm text-text-tertiary">
                  不再显示此提示
                </Text>
              </TouchableButton>
            </View>

            {/* 底部装饰线 */}
            <View
              className="absolute bottom-0 left-0 right-0 h-[1] opacity-20"
              style={{ backgroundColor: COLORS.neon.red }}
            />
          </TWLinearGradient>
        </AView>
      </AView>
    </Modal>
  );
};
