/**
 * 玻璃卡片组件（精致版）
 * Premium Glass Card
 */

import React from 'react';
import { View, ViewStyle, Pressable } from 'react-native';
import { cn } from '../../utils';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  intensity?: 'soft' | 'medium' | 'strong';
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  onPress,
  intensity = 'medium',
}) => {
  const className = cn(
    'rounded-md border overflow-hidden',
    intensity === 'soft' && 'bg-glass-surface border-glass-hairline',
    intensity === 'medium' && 'bg-glass-surface border-glass-border',
    intensity === 'strong' && 'bg-glass-surfaceHover border-glass-border',
  );

  const strongShadowStyle: ViewStyle | undefined =
    intensity === 'strong'
      ? {
          shadowColor: '#FF1744',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }
      : undefined;

  if (onPress) {
    return (
      <Pressable
        className={className}
        style={({ pressed }) => [
          strongShadowStyle,
          style,
          pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
        ]}
        onPress={onPress}
      >
        {children}
      </Pressable>
    );
  }

  return <View className={className} style={[strongShadowStyle, style]}>{children}</View>;
};
