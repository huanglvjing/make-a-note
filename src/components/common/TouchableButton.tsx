/**
 * 统一的可触摸按钮组件
 * Unified Touchable Button with Haptic Feedback
 */

import React, { useCallback, useRef } from 'react';
import {
  Pressable,
  PressableProps,
  Animated,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { haptic, HapticType, HAPTIC_PRESETS } from '../../utils/haptics';
import { getTouchableSize } from '../../utils/responsive';

interface TouchableButtonProps extends Omit<PressableProps, 'style'> {
  /**
   * 触觉反馈类型
   */
  hapticType?: HapticType;
  
  /**
   * 是否启用缩放动画
   */
  scaleOnPress?: boolean;
  
  /**
   * 缩放比例（默认 0.97）
   */
  scaleValue?: number;
  
  /**
   * 是否禁用触觉反馈
   */
  disableHaptic?: boolean;
  
  /**
   * 样式
   */
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
  
  /**
   * 子元素
   */
  children: React.ReactNode;
  
  /**
   * 最小触摸区域（确保可点击，默认 44）
   */
  minTouchSize?: number;
}

export const TouchableButton: React.FC<TouchableButtonProps> = ({
  hapticType = 'light',
  scaleOnPress = true,
  scaleValue = 0.97,
  disableHaptic = false,
  onPress,
  onLongPress,
  style,
  children,
  minTouchSize = 44,
  disabled,
  ...props
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    if (scaleOnPress && !disabled) {
      Animated.spring(scaleAnim, {
        toValue: scaleValue,
        useNativeDriver: true,
        speed: 50,
        bounciness: 4,
      }).start();
    }
  }, [scaleOnPress, scaleValue, disabled]);

  const handlePressOut = useCallback(() => {
    if (scaleOnPress) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 50,
        bounciness: 4,
      }).start();
    }
  }, [scaleOnPress]);

  const handlePress = useCallback(
    (event: any) => {
      if (!disableHaptic && !disabled) {
        haptic(hapticType);
      }
      onPress?.(event);
    },
    [hapticType, disableHaptic, disabled, onPress]
  );

  const handleLongPress = useCallback(
    (event: any) => {
      if (!disableHaptic && !disabled) {
        haptic(HAPTIC_PRESETS.longPress);
      }
      onLongPress?.(event);
    },
    [disableHaptic, disabled, onLongPress]
  );

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        onLongPress={onLongPress ? handleLongPress : undefined}
        disabled={disabled}
        hitSlop={{
          top: Math.max(0, (minTouchSize - 20) / 2),
          bottom: Math.max(0, (minTouchSize - 20) / 2),
          left: Math.max(0, (minTouchSize - 20) / 2),
          right: Math.max(0, (minTouchSize - 20) / 2),
        }}
        style={typeof style === 'function' ? style : [
          style,
          disabled && { opacity: 0.5 },
        ]}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};

/**
 * 便捷的图标按钮（确保足够的触摸区域）
 */
export const IconButton: React.FC<TouchableButtonProps & { size?: number }> = ({
  size = 24,
  style,
  ...props
}) => {
  const touchSize = getTouchableSize(size + 16);
  
  return (
    <TouchableButton
      style={[
        {
          width: touchSize,
          height: touchSize,
          alignItems: 'center',
          justifyContent: 'center',
        },
        typeof style === 'function' ? undefined : style,
      ]}
      minTouchSize={touchSize}
      {...props}
    />
  );
};
