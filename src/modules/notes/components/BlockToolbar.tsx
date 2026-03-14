/**
 * 块类型选择器工具栏
 * Block Type Selector Toolbar
 */

import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { BlockType } from '../types';

const TWLinearGradient = styled(LinearGradient);

interface BlockToolbarProps {
  onSelectType: (type: BlockType) => void;
  onClose: () => void;
}

interface BlockTypeOption {
  type: BlockType;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
}

const blockTypes: BlockTypeOption[] = [
  {
    type: 'text',
    icon: 'text',
    label: '文本',
    description: '普通文本块',
  },
  {
    type: 'richtext',
    icon: 'create',
    label: '富文本',
    description: '支持格式化文本',
  },
  {
    type: 'image',
    icon: 'image',
    label: '图片',
    description: '插入图片或拍照',
  },
  {
    type: 'audio',
    icon: 'mic',
    label: '录音',
    description: '录制音频笔记',
  },
  {
    type: 'file',
    icon: 'document-attach',
    label: '附件',
    description: '上传文件附件',
  },
  {
    type: 'page',
    icon: 'document-text',
    label: '子页面',
    description: '创建嵌套页面',
  },
];

export const BlockToolbar: React.FC<BlockToolbarProps> = ({
  onSelectType,
  onClose,
}) => {
  return (
    <View className="flex-1 bg-bg-primary">
      {/* 标题栏 */}
      <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
        <Text className="text-lg font-bold text-text-primary">选择块类型</Text>
        <Pressable onPress={onClose} className="p-sm">
          <Ionicons name="close" size={24} color={COLORS.text.primary} />
        </Pressable>
      </View>

      {/* 块类型列表 */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: SPACING.lg }}
        showsVerticalScrollIndicator={false}
      >
        {blockTypes.map((blockType) => (
          <Pressable
            key={blockType.type}
            onPress={() => {
              onSelectType(blockType.type);
              onClose();
            }}
            className="flex-row items-center p-md mb-md bg-glass-surface rounded-md border border-glass-border"
            style={({ pressed }) => (pressed ? { backgroundColor: COLORS.glass.surfaceHover } : undefined)}
          >
            <View className="mr-md">
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.orange]}
                className="w-12 h-12 rounded-md items-center justify-center"
                style={SHADOWS.md}
              >
                <Ionicons name={blockType.icon} size={24} color={COLORS.text.primary} />
              </TWLinearGradient>
            </View>

            <View className="flex-1">
              <Text className="text-md font-semibold text-text-primary mb-[2]">{blockType.label}</Text>
              <Text className="text-sm text-text-secondary">{blockType.description}</Text>
            </View>

            <Ionicons name="chevron-forward" size={20} color={COLORS.text.tertiary} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};
