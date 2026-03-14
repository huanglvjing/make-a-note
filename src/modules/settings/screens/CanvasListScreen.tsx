/**
 * 画布列表页面
 * Canvas List Screen
 */

import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { useSettingsStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog, ActionSheet } from '../../../components/common';
import { useToast, useConfirmDialog, useActionSheet } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { CanvasDrawing } from '../types';

const TWLinearGradient = styled(LinearGradient);
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - SPACING.lg * 2 - SPACING.md) / 2;

interface CanvasListScreenProps {
  navigation: any;
}

/**
 * 画布卡片
 */
const CanvasCard: React.FC<{
  drawing: CanvasDrawing;
  isSelectionMode: boolean;
  isSelected: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onDelete: () => void;
  onToggleSelect: () => void;
}> = ({ drawing, isSelectionMode, isSelected, onPress, onLongPress, onDelete, onToggleSelect }) => {
  return (
    <Pressable
      onPress={() => {
        haptic('light');
        if (isSelectionMode) {
          onToggleSelect();
        } else {
          onPress();
        }
      }}
      onLongPress={() => {
        haptic('medium');
        onLongPress();
      }}
      delayLongPress={500}
      style={({ pressed }) => [
        { width: CARD_WIDTH, marginBottom: SPACING.md },
        pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
      ]}
    >
      <GlassCard intensity="medium">
        {/* 预览区域 */}
        <View
          className="items-center justify-center"
          style={{
            height: CARD_WIDTH * 0.75,
            backgroundColor: drawing.backgroundColor || COLORS.background.tertiary,
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            position: 'relative',
          }}
        >
          {drawing.thumbnail ? (
            <Image
              source={{ uri: drawing.thumbnail }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
            />
          ) : drawing.paths.length > 0 ? (
            <Ionicons name="image" size={32} color={COLORS.text.tertiary} />
          ) : (
            <View className="items-center">
              <Ionicons name="brush-outline" size={28} color={COLORS.text.disabled} />
              <Text className="text-xs text-text-disabled mt-xs">空画布</Text>
            </View>
          )}

          {/* 删除按钮 - 非选择模式时显示 */}
          {!isSelectionMode && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                haptic('medium');
                onDelete();
              }}
              style={{
                position: 'absolute',
                top: 4,
                right: 4,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: 'rgba(0, 0, 0, 0.75)',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: 'rgba(255, 80, 100, 0.4)',
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={16} color="rgba(255, 100, 120, 0.9)" />
            </Pressable>
          )}

          {/* 选择指示器 - 选择模式时显示 */}
          {isSelectionMode && (
            <View
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: isSelected ? COLORS.neon.red : COLORS.background.tertiary,
                borderWidth: 2,
                borderColor: isSelected ? COLORS.neon.red : COLORS.glass.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isSelected && <Ionicons name="checkmark" size={16} color={COLORS.text.primary} />}
            </View>
          )}
        </View>

        {/* 信息区域 */}
        <View className="p-sm">
          <Text className="text-sm font-medium text-text-primary" numberOfLines={1}>
            {drawing.title}
          </Text>
          <Text className="text-xs text-text-tertiary mt-xs">
            {format(drawing.updatedAt, 'MM/dd HH:mm')}
          </Text>
        </View>
      </GlassCard>
    </Pressable>
  );
};

/**
 * 画布列表主页面
 */
export const CanvasListScreen: React.FC<CanvasListScreenProps> = ({ navigation }) => {
  const { drawings, loadDrawings, createDrawing, deleteDrawing } = useSettingsStore();
  const { toast, success, error, hide: hideToast } = useToast();
  const { dialog, showConfirm, hideDialog } = useConfirmDialog();
  const { actionSheet, showActionSheet, hideActionSheet } = useActionSheet();

  // 批量选择状态
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadDrawings();
  }, []);

  const sortedDrawings = [...drawings].sort((a, b) => b.updatedAt - a.updatedAt);

  const handleCreateDrawing = useCallback(async () => {
    haptic('medium');
    const newDrawing = await createDrawing();
    navigation.navigate('CanvasEditor', { drawingId: newDrawing.id });
  }, [createDrawing, navigation]);

  const handleOpenDrawing = useCallback(
    (drawingId: string) => {
      navigation.navigate('CanvasEditor', { drawingId });
    },
    [navigation]
  );

  const handleDeleteDrawing = useCallback(
    (drawing: CanvasDrawing) => {
      showConfirm({
        title: '删除画布',
        message: `确定要删除「${drawing.title}」吗？此操作无法撤销。`,
        type: 'danger',
        confirmText: '删除',
        onConfirm: async () => {
          await deleteDrawing(drawing.id);
          success('已删除');
        },
      });
    },
    [deleteDrawing, showConfirm, success]
  );

  // 进入选择模式
  const handleDrawingLongPress = useCallback(
    (drawing: CanvasDrawing) => {
      if (!isSelectionMode) {
        setIsSelectionMode(true);
        setSelectedIds(new Set([drawing.id]));
      }
    },
    [isSelectionMode]
  );

  // 切换选中状态
  const handleToggleSelect = useCallback((drawingId: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(drawingId)) {
        newSet.delete(drawingId);
      } else {
        newSet.add(drawingId);
      }
      return newSet;
    });
  }, []);

  // 取消选择模式
  const handleCancelSelection = useCallback(() => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  }, []);

  // 全选/取消全选
  const handleToggleSelectAll = useCallback(() => {
    if (selectedIds.size === sortedDrawings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedDrawings.map(d => d.id)));
    }
  }, [selectedIds.size, sortedDrawings]);

  // 批量删除
  const handleBatchDelete = useCallback(() => {
    if (selectedIds.size === 0) return;
    
    showConfirm({
      title: '批量删除',
      message: `确定要删除 ${selectedIds.size} 个画布吗？此操作无法撤销。`,
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        const promises = Array.from(selectedIds).map(id => deleteDrawing(id));
        await Promise.all(promises);
        success(`已删除 ${selectedIds.size} 个画布`);
        handleCancelSelection();
      },
    });
  }, [selectedIds, deleteDrawing, showConfirm, success, handleCancelSelection]);

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 头部 */}
        <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
          {isSelectionMode ? (
            <>
              <Pressable onPress={handleCancelSelection} className="p-sm">
                <Text className="text-md text-text-secondary">取消</Text>
              </Pressable>
              <View className="flex-row items-center">
                <Text className="text-lg font-semibold text-text-primary">
                  已选 {selectedIds.size}
                </Text>
              </View>
              <View className="flex-row">
                <Pressable onPress={handleToggleSelectAll} className="p-sm mr-xs">
                  <Text className="text-md text-neon-red">
                    {selectedIds.size === sortedDrawings.length ? '取消全选' : '全选'}
                  </Text>
                </Pressable>
                <Pressable 
                  onPress={handleBatchDelete} 
                  className="p-sm"
                  disabled={selectedIds.size === 0}
                >
                  <Ionicons 
                    name="trash-outline" 
                    size={22} 
                    color={selectedIds.size > 0 ? COLORS.error : COLORS.text.disabled} 
                  />
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Pressable onPress={() => navigation.goBack()} className="p-sm">
                <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
              </Pressable>
              <Text className="text-lg font-semibold text-text-primary">我的画布</Text>
              <Pressable onPress={handleCreateDrawing} className="p-sm">
                <Ionicons name="add" size={24} color={COLORS.neon.red} />
              </Pressable>
            </>
          )}
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {drawings.length === 0 ? (
            <View className="items-center py-xxl">
              <TWLinearGradient
                colors={['rgba(255, 0, 60, 0.15)', 'rgba(17, 17, 24, 0.8)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-24 h-24 rounded-3xl items-center justify-center mb-lg"
                style={SHADOWS.sm}
              >
                <Ionicons name="brush" size={40} color={COLORS.neon.red} />
              </TWLinearGradient>
              <Text className="text-lg font-semibold text-text-primary mb-sm">
                开始创作
              </Text>
              <Text className="text-sm text-text-tertiary text-center mb-lg px-xl">
                用画笔记录灵感，自由绘制你的想象
              </Text>
              <Pressable
                onPress={handleCreateDrawing}
                style={({ pressed }) => pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }}
              >
                <TWLinearGradient
                  colors={[COLORS.neon.red, COLORS.neon.redLight]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  className="px-xl py-md rounded-xl flex-row items-center"
                  style={SHADOWS.glow}
                >
                  <Ionicons name="add-circle" size={20} color={COLORS.neon.white} />
                  <Text className="text-md font-semibold text-text-primary ml-sm">
                    新建画布
                  </Text>
                </TWLinearGradient>
              </Pressable>
            </View>
          ) : (
            <>
              <Text className="text-xs text-text-tertiary mb-md">
                {isSelectionMode ? '选择要删除的画布' : '长按进入选择模式'} · 共 {drawings.length} 幅作品
              </Text>
              <View className="flex-row flex-wrap justify-between">
                {/* 新建按钮 - 非选择模式时显示 */}
                {!isSelectionMode && (
                  <Pressable
                    onPress={handleCreateDrawing}
                    style={({ pressed }) => [
                      { width: CARD_WIDTH, marginBottom: SPACING.md },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <View
                      className="border-2 border-dashed rounded-lg items-center justify-center"
                      style={{
                        height: CARD_WIDTH * 0.75 + 56,
                        borderColor: COLORS.glass.border,
                      }}
                    >
                      <Ionicons name="add" size={32} color={COLORS.neon.red} />
                      <Text className="text-sm text-neon-red mt-sm">新建画布</Text>
                    </View>
                  </Pressable>
                )}

                {/* 画布列表 */}
                {sortedDrawings.map((drawing) => (
                  <CanvasCard
                    key={drawing.id}
                    drawing={drawing}
                    isSelectionMode={isSelectionMode}
                    isSelected={selectedIds.has(drawing.id)}
                    onPress={() => handleOpenDrawing(drawing.id)}
                    onLongPress={() => handleDrawingLongPress(drawing)}
                    onDelete={() => handleDeleteDrawing(drawing)}
                    onToggleSelect={() => handleToggleSelect(drawing.id)}
                  />
                ))}
              </View>
            </>
          )}
        </ScrollView>

        {/* Toast */}
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />

        {/* 确认对话框 */}
        <ConfirmDialog
          visible={dialog.visible}
          title={dialog.title}
          message={dialog.message}
          confirmText={dialog.confirmText}
          cancelText={dialog.cancelText}
          type={dialog.type}
          onConfirm={dialog.onConfirm}
          onCancel={dialog.onCancel}
        />

        {/* 操作菜单 */}
        <ActionSheet
          visible={actionSheet.visible}
          title={actionSheet.title}
          message={actionSheet.message}
          options={actionSheet.options}
          onCancel={hideActionSheet}
        />
      </CyberBackground>
    </SafeAreaView>
  );
};
