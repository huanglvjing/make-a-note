/**
 * 霓虹按钮组件
 * Neon Button Component
 */

import React from 'react';
import {
  Pressable,
  Text,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from 'react-native';
import { COLORS } from '../../constants/theme';
import { cn } from '../../utils';

interface NeonButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const NeonButton: React.FC<NeonButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
}) => {
  const buttonClassName = cn(
    'flex-row items-center justify-center rounded-md',
    'gap-sm',
    variant === 'primary' && 'bg-neon-red',
    variant === 'secondary' && 'bg-bg-tertiary border border-neon-red',
    variant === 'outline' && 'bg-transparent border border-neon-red',
    size === 'sm' && 'py-sm px-md',
    size === 'md' && 'py-md px-lg',
    size === 'lg' && 'py-lg px-xl',
    disabled && 'opacity-50',
  );

  const textClassName = cn(
    'font-semibold',
    variant === 'primary' && 'text-text-primary',
    (variant === 'secondary' || variant === 'outline') && 'text-neon-red',
    size === 'sm' && 'text-sm',
    size === 'md' && 'text-md',
    size === 'lg' && 'text-lg',
    disabled && 'text-text-disabled',
  );

  const primaryShadowStyle: ViewStyle | undefined =
    variant === 'primary'
      ? {
          shadowColor: COLORS.neon.red,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.6,
          shadowRadius: 12,
          elevation: 5,
        }
      : undefined;

  return (
    <Pressable
      className={buttonClassName}
      style={({ pressed }) => [
        primaryShadowStyle,
        style,
        pressed && !disabled && { opacity: 0.8, transform: [{ scale: 0.98 }] },
      ]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={COLORS.text.primary} />
      ) : (
        <>
          {icon}
          <Text className={textClassName} style={textStyle}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};
