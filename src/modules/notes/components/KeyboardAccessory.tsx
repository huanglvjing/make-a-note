/**
 * 键盘附件工具栏
 * Keyboard Accessory Toolbar for Quick Actions
 */

import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../../../constants/theme';
import { BlockType } from '../types';

interface KeyboardAccessoryProps {
  onSelectAction: (type: BlockType) => void;
}

interface ActionButton {
  type: BlockType;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
}

const actionButtons: ActionButton[] = [
  {
    type: 'image',
    icon: 'image',
    label: '图片',
    color: COLORS.neon.red,
  },
  {
    type: 'audio',
    icon: 'mic',
    label: '录音',
    color: COLORS.neon.orange,
  },
  {
    type: 'file',
    icon: 'document-attach',
    label: '文件',
    color: COLORS.neon.red,
  },
  {
    type: 'richtext',
    icon: 'create',
    label: '富文本',
    color: COLORS.text.secondary,
  },
  {
    type: 'page',
    icon: 'document-text',
    label: '子页面',
    color: COLORS.text.secondary,
  },
];

export const KeyboardAccessory: React.FC<KeyboardAccessoryProps> = ({
  onSelectAction,
}) => {
  return (
    <View className="bg-bg-secondary border-t border-glass-hairline py-sm">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: SPACING.md, gap: SPACING.md }}
      >
        {actionButtons.map((action) => (
          <Pressable
            key={action.type}
            onPress={() => onSelectAction(action.type)}
            className="items-center min-w-[60]"
            style={({ pressed }) => (pressed ? { opacity: 0.6 } : undefined)}
          >
            <View
              className="w-12 h-12 rounded-md items-center justify-center mb-xs"
              style={{ backgroundColor: `${action.color}20` }}
            >
              <Ionicons name={action.icon} size={24} color={action.color} />
            </View>
            <Text className="text-xs text-text-secondary text-center">{action.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};
