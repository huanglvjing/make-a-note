/**
 * 画布编辑器页面
 * Canvas Editor Screen
 */

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  Dimensions,
  TextInput,
  Modal,
  ScrollView,
  PanResponder,
  Animated,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import Svg, { Path, G } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import { useSettingsStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { DrawingPath, BrushType, BRUSH_COLORS, BRUSH_SIZES } from '../types';
import { v4 as uuidv4 } from 'uuid';

const TWLinearGradient = styled(LinearGradient);
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CanvasEditorScreenProps {
  route: any;
  navigation: any;
}

/**
 * 颜色选择器
 */
const ColorPicker: React.FC<{
  selectedColor: string;
  onSelect: (color: string) => void;
}> = ({ selectedColor, onSelect }) => (
  <View className="flex-row flex-wrap justify-center gap-sm">
    {BRUSH_COLORS.map((color) => {
      const isSelected = selectedColor === color;
      return (
        <Pressable
          key={color}
          onPress={() => {
            haptic('light');
            onSelect(color);
          }}
          className="w-9 h-9 rounded-full items-center justify-center"
          style={{
            backgroundColor: color,
            borderWidth: isSelected ? 3 : 1,
            borderColor: isSelected ? COLORS.neon.white : 'rgba(255,255,255,0.2)',
            shadowColor: isSelected ? color : 'transparent',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.8,
            shadowRadius: 8,
          }}
        >
          {isSelected && (
            <Ionicons name="checkmark" size={18} color={color === '#FFFFFF' ? '#000' : '#FFF'} />
          )}
        </Pressable>
      );
    })}
  </View>
);

/**
 * 画笔大小选择器
 */
const SizePicker: React.FC<{
  selectedSize: number;
  color: string;
  onSelect: (size: number) => void;
}> = ({ selectedSize, color, onSelect }) => (
  <View className="flex-row justify-center gap-md items-end">
    {BRUSH_SIZES.map((size) => {
      const isSelected = selectedSize === size;
      return (
        <Pressable
          key={size}
          onPress={() => {
            haptic('light');
            onSelect(size);
          }}
          className="items-center"
        >
          <View
            style={{
              width: size + 8,
              height: size + 8,
              borderRadius: (size + 8) / 2,
              backgroundColor: isSelected ? color : COLORS.glass.surface,
              borderWidth: isSelected ? 2 : 1,
              borderColor: isSelected ? COLORS.neon.white : COLORS.glass.border,
            }}
          />
          <Text
            className={`text-xs mt-xs ${isSelected ? 'text-text-primary' : 'text-text-tertiary'}`}
          >
            {size}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

/**
 * 工具栏按钮
 */
const ToolButton: React.FC<{
  icon: string;
  isActive?: boolean;
  onPress: () => void;
  color?: string;
}> = ({ icon, isActive, onPress, color }) => (
  <Pressable
    onPress={() => {
      haptic('light');
      onPress();
    }}
    className="w-11 h-11 rounded-xl items-center justify-center"
    style={{
      backgroundColor: isActive ? `${COLORS.neon.red}30` : COLORS.glass.surface,
      borderWidth: 1,
      borderColor: isActive ? COLORS.neon.red : COLORS.glass.hairline,
    }}
  >
    <Ionicons
      name={icon as any}
      size={22}
      color={color || (isActive ? COLORS.neon.red : COLORS.text.secondary)}
    />
  </Pressable>
);

/**
 * 画布编辑器主页面
 */
export const CanvasEditorScreen: React.FC<CanvasEditorScreenProps> = ({
  route,
  navigation,
}) => {
  const { drawingId } = route.params;
  const { getDrawingById, updateDrawing } = useSettingsStore();
  const { toast, success, error, hide: hideToast } = useToast();
  const { dialog, showConfirm, hideDialog } = useConfirmDialog();

  const drawing = getDrawingById(drawingId);
  const canvasRef = useRef<View>(null);

  // 绘画状态
  const [paths, setPaths] = useState<DrawingPath[]>([]);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [title, setTitle] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  // 初始状态（用于判断是否有更改）
  const [initialTitle, setInitialTitle] = useState('');
  const [initialPaths, setInitialPaths] = useState<DrawingPath[]>([]);

  // 工具状态
  const [brushType, setBrushType] = useState<BrushType>('pen');
  const [brushColor, setBrushColor] = useState(COLORS.neon.red);
  const [brushSize, setBrushSize] = useState(4);
  const [showToolPanel, setShowToolPanel] = useState(false);

  // 画布尺寸
  const canvasWidth = SCREEN_WIDTH;
  const canvasHeight = SCREEN_HEIGHT - 200;

  // 检查是否有未保存的更改
  // 加载画布数据
  useEffect(() => {
    if (drawing) {
      const loadedPaths = drawing.paths || [];
      const loadedTitle = drawing.title;
      setPaths(loadedPaths);
      setTitle(loadedTitle);
      // 保存初始状态
      setInitialPaths(JSON.parse(JSON.stringify(loadedPaths)));
      setInitialTitle(loadedTitle);
    }
  }, [drawing]);

  // 获取当前画笔样式
  const getCurrentStrokeStyle = useCallback(() => {
    if (brushType === 'eraser') {
      return {
        color: drawing?.backgroundColor || COLORS.background.primary,
        strokeWidth: brushSize * 3,
        opacity: 1,
      };
    }
    if (brushType === 'highlighter') {
      return {
        color: brushColor,
        strokeWidth: brushSize * 2,
        opacity: 0.4,
      };
    }
    return {
      color: brushColor,
      strokeWidth: brushSize,
      opacity: 1,
    };
  }, [brushType, brushColor, brushSize, drawing]);

  // 创建路径字符串
  const createPathString = (points: { x: number; y: number }[]): string => {
    if (points.length === 0) return '';
    if (points.length === 1) {
      return `M ${points[0].x} ${points[0].y} L ${points[0].x} ${points[0].y}`;
    }
    
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      path += ` Q ${p0.x} ${p0.y} ${midX} ${midY}`;
    }
    const lastPoint = points[points.length - 1];
    path += ` L ${lastPoint.x} ${lastPoint.y}`;
    return path;
  };

  // 手势响应器
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          setCurrentPath([{ x: locationX, y: locationY }]);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          setCurrentPath((prev) => [...prev, { x: locationX, y: locationY }]);
        },
        onPanResponderRelease: () => {
          if (currentPath.length > 0) {
            const style = getCurrentStrokeStyle();
            const newPath: DrawingPath = {
              id: uuidv4(),
              points: currentPath,
              color: style.color,
              strokeWidth: style.strokeWidth,
              opacity: style.opacity,
            };
            setPaths((prev) => [...prev, newPath]);
          }
          setCurrentPath([]);
        },
      }),
    [currentPath, getCurrentStrokeStyle]
  );

  // 撤销
  const handleUndo = useCallback(() => {
    haptic('light');
    setPaths((prev) => prev.slice(0, -1));
  }, []);

  // 清空
  const handleClear = useCallback(() => {
    haptic('medium');
    setPaths([]);
    success('画布已清空');
  }, [success]);

  // 检查是否有未保存的更改
  const hasUnsavedChanges = useCallback(() => {
    // 检查标题是否改变
    if (title !== initialTitle) return true;
    // 检查路径数量是否改变
    if (paths.length !== initialPaths.length) return true;
    // 简单检查（避免深度比较影响性能）
    return false;
  }, [title, initialTitle, paths.length, initialPaths.length]);

  // 保存
  const handleSave = useCallback(async () => {
    try {
      // 生成缩略图
      let thumbnail: string | undefined;
      if (canvasRef.current && paths.length > 0) {
        try {
          thumbnail = await captureRef(canvasRef.current, {
            format: 'png',
            quality: 0.5,
            result: 'base64',
          });
          thumbnail = `data:image/png;base64,${thumbnail}`;
        } catch (e) {
          console.log('Failed to capture thumbnail:', e);
        }
      }

      await updateDrawing(drawingId, {
        title: title || '未命名画布',
        paths,
        thumbnail,
        width: canvasWidth,
        height: canvasHeight,
      });
      
      // 更新初始状态
      setInitialTitle(title);
      setInitialPaths(JSON.parse(JSON.stringify(paths)));
      
      haptic('success');
      success('已保存');
    } catch (err) {
      console.error('Canvas save error:', err);
      haptic('error');
      error('保存失败');
    }
  }, [drawingId, title, paths, canvasWidth, canvasHeight, updateDrawing, success, error]);

  // 返回处理
  const handleGoBack = useCallback(() => {
    if (hasUnsavedChanges()) {
      showConfirm({
        title: '未保存的更改',
        message: '是否保存当前画布？',
        type: 'warning',
        confirmText: '保存',
        cancelText: '不保存',
        onConfirm: async () => {
          await handleSave();
          setTimeout(() => navigation.goBack(), 300);
        },
        onCancel: () => {
          navigation.goBack();
        },
      });
    } else {
      navigation.goBack();
    }
  }, [hasUnsavedChanges, handleSave, navigation, showConfirm]);

  // Android 返回键监听
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleGoBack();
      return true; // 阻止默认返回行为
    });
    return () => backHandler.remove();
  }, [handleGoBack]);

  if (!drawing) {
    return (
      <SafeAreaView className="flex-1" edges={['top']}>
        <CyberBackground>
          <View className="flex-1 items-center justify-center">
            <Text className="text-md text-text-tertiary">画布不存在</Text>
          </View>
        </CyberBackground>
      </SafeAreaView>
    );
  }

  const currentStyle = getCurrentStrokeStyle();

  return (
    <SafeAreaView className="flex-1 bg-bg-primary" edges={['top']}>
      <CyberBackground>
        {/* 头部工具栏 */}
        <View className="flex-row justify-between items-center px-md py-sm border-b border-glass-hairline">
          <Pressable onPress={handleGoBack} className="p-sm">
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>

          {/* 标题 */}
          <Pressable
            onPress={() => setIsEditingTitle(true)}
            className="flex-1 mx-md"
          >
            <Text
              className="text-md font-medium text-text-primary text-center"
              numberOfLines={1}
            >
              {title || '未命名画布'}
            </Text>
          </Pressable>

          {/* 保存按钮 */}
          <Pressable
            onPress={handleSave}
            className="p-sm"
            style={({ pressed }) => pressed && { opacity: 0.7 }}
          >
            <Ionicons name="checkmark" size={24} color={COLORS.neon.red} />
          </Pressable>
        </View>

        {/* 画布区域 */}
        <View
          ref={canvasRef}
          style={{
            flex: 1,
            backgroundColor: drawing.backgroundColor || COLORS.background.primary,
          }}
          {...panResponder.panHandlers}
        >
          <Svg width={canvasWidth} height={canvasHeight}>
            {/* 已完成的路径 */}
            {paths.map((path) => (
              <Path
                key={path.id}
                d={createPathString(path.points)}
                stroke={path.color}
                strokeWidth={path.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity={path.opacity}
              />
            ))}
            {/* 当前绘制的路径 */}
            {currentPath.length > 0 && (
              <Path
                d={createPathString(currentPath)}
                stroke={currentStyle.color}
                strokeWidth={currentStyle.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity={currentStyle.opacity}
              />
            )}
          </Svg>
        </View>

        {/* 底部工具栏 */}
        <View className="bg-bg-secondary border-t border-glass-hairline">
          <View className="flex-row justify-between items-center px-lg py-sm">
            {/* 左侧工具 */}
            <View className="flex-row gap-sm">
              <ToolButton
                icon="brush"
                isActive={brushType === 'pen'}
                onPress={() => setBrushType('pen')}
              />
              <ToolButton
                icon="color-fill"
                isActive={brushType === 'highlighter'}
                onPress={() => setBrushType('highlighter')}
              />
              <ToolButton
                icon="close-circle"
                isActive={brushType === 'eraser'}
                onPress={() => setBrushType('eraser')}
              />
            </View>

            {/* 当前颜色预览 */}
            <Pressable
              onPress={() => setShowToolPanel(true)}
              className="w-11 h-11 rounded-xl items-center justify-center border-2"
              style={{
                borderColor: brushColor,
                backgroundColor: COLORS.glass.surface,
              }}
            >
              <View
                style={{
                  width: brushSize + 10,
                  height: brushSize + 10,
                  borderRadius: (brushSize + 10) / 2,
                  backgroundColor: brushColor,
                }}
              />
            </Pressable>

            {/* 右侧工具 */}
            <View className="flex-row gap-sm">
              <ToolButton
                icon="arrow-undo"
                onPress={handleUndo}
                color={paths.length > 0 ? COLORS.text.primary : COLORS.text.disabled}
              />
              <ToolButton
                icon="trash-outline"
                onPress={handleClear}
                color={paths.length > 0 ? COLORS.error : COLORS.text.disabled}
              />
            </View>
          </View>
        </View>

        {/* 工具面板 */}
        <Modal
          visible={showToolPanel}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowToolPanel(false)}
        >
          <SafeAreaView className="flex-1 bg-bg-primary">
            <CyberBackground>
              <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
                <Text className="text-lg font-semibold text-text-primary">画笔设置</Text>
                <Pressable onPress={() => setShowToolPanel(false)} className="p-sm">
                  <Ionicons name="close" size={24} color={COLORS.text.primary} />
                </Pressable>
              </View>

              <ScrollView className="flex-1 p-lg">
                {/* 颜色选择 */}
                <View className="mb-xl">
                  <Text className="text-sm text-text-secondary mb-md">画笔颜色</Text>
                  <ColorPicker selectedColor={brushColor} onSelect={setBrushColor} />
                </View>

                {/* 大小选择 */}
                <View className="mb-xl">
                  <Text className="text-sm text-text-secondary mb-md">画笔大小</Text>
                  <SizePicker
                    selectedSize={brushSize}
                    color={brushColor}
                    onSelect={setBrushSize}
                  />
                </View>

                {/* 预览 */}
                <View className="mb-xl">
                  <Text className="text-sm text-text-secondary mb-md">预览</Text>
                  <GlassCard>
                    <View
                      className="h-20 items-center justify-center"
                      style={{ backgroundColor: COLORS.background.primary }}
                    >
                      <Svg width={200} height={60}>
                        <Path
                          d="M 20 30 Q 60 10 100 30 Q 140 50 180 30"
                          stroke={brushColor}
                          strokeWidth={brushSize}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                          opacity={brushType === 'highlighter' ? 0.4 : 1}
                        />
                      </Svg>
                    </View>
                  </GlassCard>
                </View>
              </ScrollView>
            </CyberBackground>
          </SafeAreaView>
        </Modal>

        {/* 标题编辑模态框 */}
        <Modal
          visible={isEditingTitle}
          animationType="fade"
          transparent
          onRequestClose={() => setIsEditingTitle(false)}
        >
          <Pressable
            className="flex-1 bg-black/60 items-center justify-center"
            onPress={() => setIsEditingTitle(false)}
          >
            <Pressable
              className="w-[80%] bg-bg-secondary rounded-xl p-lg"
              onPress={(e) => e.stopPropagation()}
            >
              <Text className="text-lg font-semibold text-text-primary mb-md">
                画布名称
              </Text>
              <TextInput
                className="bg-glass-surface rounded-lg px-md py-md text-md text-text-primary border border-glass-border"
                value={title}
                onChangeText={setTitle}
                placeholder="输入名称..."
                placeholderTextColor={COLORS.text.disabled}
                autoFocus
              />
              <View className="flex-row justify-end mt-lg gap-md">
                <Pressable
                  onPress={() => setIsEditingTitle(false)}
                  className="px-lg py-sm"
                >
                  <Text className="text-md text-text-secondary">取消</Text>
                </Pressable>
                <Pressable
                  onPress={() => setIsEditingTitle(false)}
                  className="px-lg py-sm"
                >
                  <Text className="text-md text-neon-red font-semibold">确定</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>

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
      </CyberBackground>
    </SafeAreaView>
  );
};
