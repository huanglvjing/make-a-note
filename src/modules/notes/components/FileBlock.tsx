/**
 * 文件块组件
 * File Block Component with Picker and Preview
 */

import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FileService } from '../../../services/media';
import { Toast } from '../../../components/common';
import { useToast } from '../../../hooks';
import { COLORS } from '../../../constants/theme';
import { FileData } from '../types';

interface FileBlockProps {
  fileData?: FileData;
  onSave: (fileData: FileData) => void;
  onDelete?: () => void;
}

export const FileBlock: React.FC<FileBlockProps> = ({
  fileData,
  onSave,
  onDelete,
}) => {
  const { toast, error, hide: hideToast } = useToast();

  // 选择文件
  const handlePickFile = async () => {
    try {
      const result = await FileService.pickFile();
      if (result) {
        const newFileData: FileData = {
          uri: result.uri,
          name: result.name,
          mimeType: result.mimeType,
          size: result.size,
        };
        onSave(newFileData);
      }
    } catch (err) {
      error('无法打开文件选择器');
    }
  };

  // 打开文件
  const handleOpenFile = async () => {
    if (!fileData?.uri) return;
    
    try {
      await FileService.openFile(fileData.uri, fileData.mimeType);
    } catch (err) {
      error('无法打开此文件');
    }
  };

  // 获取文件图标
  const getFileIcon = (mimeType: string): keyof typeof Ionicons.glyphMap => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'videocam';
    if (mimeType.startsWith('audio/')) return 'musical-notes';
    if (mimeType.includes('pdf')) return 'document-text';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'document';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'grid';
    if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return 'easel';
    if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('archive')) return 'archive';
    return 'document-attach';
  };

  // 获取文件颜色
  const getFileColor = (mimeType: string): string => {
    if (mimeType.startsWith('image/')) return COLORS.neon.red;
    if (mimeType.startsWith('video/')) return COLORS.neon.orange;
    if (mimeType.startsWith('audio/')) return COLORS.neon.red;
    if (mimeType.includes('pdf')) return COLORS.error;
    if (mimeType.includes('word') || mimeType.includes('document')) return COLORS.info;
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return COLORS.success;
    return COLORS.text.secondary;
  };

  // 渲染空状态
  if (!fileData) {
    return (
      <View className="my-xs">
        <View className="relative">
          <Pressable onPress={handlePickFile} className="flex-row items-center p-md bg-glass-surface rounded-md border border-glass-border border-dashed">
            <View className="mr-sm">
              <Ionicons name="document-attach" size={32} color={COLORS.neon.red} />
            </View>
            <Text className="text-sm text-text-secondary">点击添加附件</Text>
          </Pressable>
          {onDelete && (
            <Pressable onPress={onDelete} className="absolute top-sm right-sm p-xs">
              <Ionicons name="close-circle" size={20} color={COLORS.text.tertiary} />
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  // 渲染文件
  return (
    <View className="my-xs">
      <Pressable onPress={handleOpenFile} className="flex-row items-center p-md bg-glass-surface rounded-md border border-glass-border gap-sm">
        <View
          className="w-14 h-14 rounded-md items-center justify-center"
          style={{ backgroundColor: `${getFileColor(fileData.mimeType)}20` }}
        >
          <Ionicons
            name={getFileIcon(fileData.mimeType)}
            size={32}
            color={getFileColor(fileData.mimeType)}
          />
        </View>

        <View className="flex-1">
          <Text className="text-md text-text-primary mb-[2]" numberOfLines={1}>
            {fileData.name}
          </Text>
          <View className="flex-row items-center">
            <Text className="text-xs text-text-tertiary">
              {FileService.formatFileSize(fileData.size)}
            </Text>
            <Text className="text-xs text-neon-red"> · 点击打开</Text>
          </View>
        </View>

        <View className="flex-row gap-xs">
          <Pressable 
            onPress={(e) => {
              e.stopPropagation();
              handlePickFile();
            }} 
            className="p-sm"
          >
            <Ionicons name="sync" size={20} color={COLORS.text.tertiary} />
          </Pressable>

          {onDelete && (
            <Pressable 
              onPress={(e) => {
                e.stopPropagation();
                onDelete();
              }} 
              className="p-sm"
            >
              <Ionicons name="trash-outline" size={20} color={COLORS.text.tertiary} />
            </Pressable>
          )}
        </View>
      </Pressable>

      {/* Toast */}
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />
    </View>
  );
};
