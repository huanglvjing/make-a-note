/**
 * 图片块组件
 * Image Block Component with Picker and Preview
 */

import React, { useState } from 'react';
import { View, Text, Pressable, Image, TextInput, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ImageService } from '../../../services/media';
import { ActionSheet, Toast } from '../../../components/common';
import { useActionSheet, useToast } from '../../../hooks';
import { COLORS } from '../../../constants/theme';
import { ImageData } from '../types';

interface ImageBlockProps {
  imageData?: ImageData;
  onSave: (imageData: ImageData) => void;
  onDelete?: () => void;
}

export const ImageBlock: React.FC<ImageBlockProps> = ({
  imageData,
  onSave,
  onDelete,
}) => {
  // 所有 hooks 必须在条件判断之前
  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
  const [caption, setCaption] = useState(imageData?.caption || '');
  const [isEditingCaption, setIsEditingCaption] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const { actionSheet, showActionSheet, hideActionSheet } = useActionSheet();
  const { toast, error, hide: hideToast } = useToast();

  // 拍照
  const handleTakePhoto = async () => {
    try {
      const result = await ImageService.takePhoto();
      if (result) {
        const newImageData: ImageData = {
          uri: result.uri,
          width: result.width,
          height: result.height,
          size: result.size,
        };
        onSave(newImageData);
      }
    } catch (err) {
      error('无法打开相机');
    }
  };

  // 从相册选择
  const handlePickFromLibrary = async () => {
    try {
      const result = await ImageService.pickImageFromLibrary();
      if (result) {
        const newImageData: ImageData = {
          uri: result.uri,
          width: result.width,
          height: result.height,
          size: result.size,
        };
        onSave(newImageData);
      }
    } catch (err) {
      error('无法打开相册');
    }
  };

  // 显示图片选择菜单
  const handleShowPicker = () => {
    showActionSheet({
      title: '选择图片',
      message: '请选择获取图片的方式',
      options: [
        {
          text: '拍照',
          icon: 'camera',
          onPress: handleTakePhoto,
        },
        {
          text: '从相册选择',
          icon: 'images',
          onPress: handlePickFromLibrary,
        },
      ],
    });
  };

  // 保存标题
  const handleSaveCaption = () => {
    if (imageData) {
      onSave({
        ...imageData,
        caption: caption.trim() || undefined,
      });
    }
    setIsEditingCaption(false);
  };

  // 渲染空状态
  if (!imageData) {
    return (
      <View className="my-xs">
        <View className="relative">
          <Pressable onPress={handleShowPicker} className="flex-row items-center p-md bg-glass-surface rounded-md border border-glass-border border-dashed">
            <View className="mr-sm">
              <Ionicons name="image" size={32} color={COLORS.neon.red} />
            </View>
            <Text className="text-sm text-text-secondary">点击添加图片</Text>
          </Pressable>
          {onDelete && (
            <Pressable onPress={onDelete} className="absolute top-sm right-sm p-xs">
              <Ionicons name="close-circle" size={20} color={COLORS.text.tertiary} />
            </Pressable>
          )}
        </View>

        {/* ActionSheet */}
        <ActionSheet
          visible={actionSheet.visible}
          title={actionSheet.title}
          message={actionSheet.message}
          options={actionSheet.options}
          onCancel={hideActionSheet}
        />

        {/* Toast */}
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />
      </View>
    );
  }

  // 渲染图片
  return (
    <View className="my-xs">
      <Pressable onPress={() => setIsImageViewerVisible(true)} className="relative rounded-md overflow-hidden bg-bg-tertiary">
        {!imageLoaded && (
          <View className="absolute inset-0 items-center justify-center bg-bg-tertiary">
            <Ionicons name="image-outline" size={48} color={COLORS.text.tertiary} />
            <Text className="text-sm text-text-tertiary mt-sm">加载中...</Text>
          </View>
        )}
        <Image
          source={{ uri: imageData.uri }}
          className="w-full h-[240]"
          resizeMode="cover"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageLoaded(true)}
        />
        
        {/* 图片信息叠加层 */}
        <View className="absolute bottom-0 left-0 right-0 p-sm bg-black/60">
          <View className="flex-row items-center gap-xs">
            <Ionicons name="image" size={14} color={COLORS.text.primary} />
            <Text className="text-xs text-text-primary">
              {imageData.width} × {imageData.height}
            </Text>
            {imageData.size && (
              <Text className="text-xs text-text-primary">
                · {(imageData.size / 1024 / 1024).toFixed(2)} MB
              </Text>
            )}
          </View>
        </View>

        {/* 操作按钮 */}
        <View className="absolute top-sm right-sm flex-row gap-xs">
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              handleShowPicker();
            }}
            className="w-9 h-9 rounded-sm bg-black/60 items-center justify-center"
          >
            <Ionicons name="sync" size={18} color={COLORS.text.primary} />
          </Pressable>

          {onDelete && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="w-9 h-9 rounded-sm bg-black/60 items-center justify-center"
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.text.primary} />
            </Pressable>
          )}
        </View>
      </Pressable>

      {/* 图片标题 */}
      {isEditingCaption ? (
        <View className="px-sm py-xs">
          <TextInput
            className="text-sm text-text-primary p-0"
            style={{ fontStyle: 'italic' }}
            value={caption}
            onChangeText={setCaption}
            placeholder="添加图片描述..."
            placeholderTextColor={COLORS.text.tertiary}
            onBlur={handleSaveCaption}
            autoFocus
          />
        </View>
      ) : (
        <Pressable
          onPress={() => setIsEditingCaption(true)}
          className="px-sm py-xs"
        >
          {caption ? (
            <Text className="text-sm text-text-secondary" style={{ fontStyle: 'italic' }}>{caption}</Text>
          ) : (
            <Text className="text-sm text-text-tertiary" style={{ fontStyle: 'italic' }}>点击添加描述</Text>
          )}
        </Pressable>
      )}

      {/* 图片查看器 */}
      <Modal
        visible={isImageViewerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsImageViewerVisible(false)}
      >
        <View className="flex-1 bg-black/95">
          <Pressable
            className="flex-1 items-center justify-center"
            onPress={() => setIsImageViewerVisible(false)}
          >
            <Image
              source={{ uri: imageData.uri }}
              className="w-full h-full"
              resizeMode="contain"
            />
          </Pressable>

          <Pressable
            onPress={() => setIsImageViewerVisible(false)}
            className="absolute top-[48] right-lg w-12 h-12 rounded-full bg-black/60 items-center justify-center"
          >
            <Ionicons name="close" size={32} color={COLORS.text.primary} />
          </Pressable>
        </View>
      </Modal>

      {/* ActionSheet */}
      <ActionSheet
        visible={actionSheet.visible}
        title={actionSheet.title}
        message={actionSheet.message}
        options={actionSheet.options}
        onCancel={hideActionSheet}
      />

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
