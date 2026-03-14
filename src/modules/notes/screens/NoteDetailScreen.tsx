/**
 * 笔记详情/编辑页面（长按拖拽排序 - 参考笔记列表风格）
 * Note Detail/Edit Screen with Drag & Drop like NotesListScreen
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Platform,
  Modal,
  Keyboard,
  BackHandler,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic, hapticSuccess, HAPTIC_PRESETS } from '../../../utils/haptics';
import { format } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import { useNoteStore } from '../store';
import { CyberBackground, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { 
  AudioBlock, 
  ImageBlock, 
  FileBlock, 
  RichTextEditorComponent, 
  BlockToolbar,
} from '../components';
import { COLORS, SPACING, FONT_SIZES, SHADOWS } from '../../../constants/theme';
import { Block, BlockType } from '../types';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

const SAVE_DEBOUNCE_MS = 800;
const KEYBOARD_TOOLBAR_OFFSET = -80;
const LONG_PRESS_DURATION = 800; // 长按触发时间

interface NoteDetailScreenProps {
  route: any;
  navigation: any;
}

interface QuickAction {
  type: BlockType;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
}

const quickActions: QuickAction[] = [
  { type: 'text', icon: 'text', label: '文本', color: COLORS.text.secondary },
  { type: 'image', icon: 'image', label: '图片', color: COLORS.neon.red },
  { type: 'audio', icon: 'mic', label: '录音', color: COLORS.neon.orange },
  { type: 'file', icon: 'document-attach', label: '文件', color: COLORS.neon.red },
  { type: 'page', icon: 'document-text', label: '子页面', color: COLORS.text.secondary },
];

export const NoteDetailScreen: React.FC<NoteDetailScreenProps> = ({ route, navigation }) => {
  const { noteId } = route.params;
  const { getNoteById, updateNote, deleteNote, toggleFavorite, togglePin, createNote } = useNoteStore();

  // 核心状态
  const [title, setTitle] = useState('');
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [isBlockToolbarVisible, setIsBlockToolbarVisible] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [focusedBlockIndex, setFocusedBlockIndex] = useState(0);
  const [cursorPosition, setCursorPosition] = useState(0);

  // 拖拽状态
  const [isDragging, setIsDragging] = useState(false);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // 保存状态
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<number | null>(null);
  
  // Refs
  const scrollViewRef = useRef<ScrollView>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pendingSaveRef = useRef<{ title: string; blocks: Block[] } | null>(null);
  const blockInputRefs = useRef<Map<string, TextInput>>(new Map());
  const blockLayoutsRef = useRef<Map<string, { y: number; height: number }>>(new Map());
  const scrollOffsetRef = useRef(0);
  const scrollViewTopRef = useRef(0);

  // 拖拽动画
  const dragY = useRef(new Animated.Value(0)).current;
  const dragOpacity = useRef(new Animated.Value(1)).current;
  const borderAnimationsRef = useRef<Map<string, Animated.Value>>(new Map());
  const longPressTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const activeGestureRef = useRef<{
    blockId: string;
    index: number;
    startPageY: number;
    lastPageY: number;
    dragStartPageY: number;
  } | null>(null);

  // Hooks
  const { toast, hide: hideToast, success, error } = useToast();
  const { dialog, showConfirm } = useConfirmDialog();

  const note = getNoteById(noteId);

  // ========== 保存逻辑 ==========
  const performSave = useCallback(async (titleToSave: string, blocksToSave: Block[]) => {
    try {
      setIsSaving(true);
      // 清理空文本块：只保留有内容的文本块或非文本块
      const cleanedBlocks = blocksToSave
        .filter((b) => {
          // 非文本块总是保留
          if (b.type !== 'text') return true;
          // 有内容的文本块保留
          if ((b.content || '').trim().length > 0) return true;
          // 空文本块删除
          return false;
        })
        .map((b, i) => ({ ...b, order: i }));
      
      await updateNote(noteId, { 
        title: titleToSave.trim() || '无标题', 
        blocks: cleanedBlocks 
      });
      setHasUnsavedChanges(false);
      setLastSavedTime(Date.now());
      pendingSaveRef.current = null;
    } catch (err) {
      error('保存失败');
    } finally {
      setIsSaving(false);
    }
  }, [noteId, updateNote, error]);

  const debouncedSave = useCallback((titleToSave: string, blocksToSave: Block[]) => {
    pendingSaveRef.current = { title: titleToSave, blocks: blocksToSave };
    setHasUnsavedChanges(true);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => performSave(titleToSave, blocksToSave), SAVE_DEBOUNCE_MS);
  }, [performSave]);

  const saveImmediately = useCallback(async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (pendingSaveRef.current) {
      await performSave(pendingSaveRef.current.title, pendingSaveRef.current.blocks);
    } else if (hasUnsavedChanges) {
      await performSave(title, blocks);
    }
  }, [performSave, hasUnsavedChanges, title, blocks]);

  // ========== 导航 ==========
  const handleGoBack = useCallback(() => {
    if (hasUnsavedChanges || pendingSaveRef.current) {
      showConfirm({
        title: '未保存的更改',
        message: '是否保存后退出？',
        type: 'warning',
        confirmText: '保存并退出',
        cancelText: '不保存',
        onConfirm: async () => {
          await saveImmediately();
          navigation.goBack();
        },
        onCancel: () => {
          pendingSaveRef.current = null;
          setHasUnsavedChanges(false);
          navigation.goBack();
        },
      });
    } else {
      navigation.goBack();
    }
  }, [hasUnsavedChanges, showConfirm, saveImmediately, navigation]);

  // ========== 文本处理 ==========
  const handleTitleChange = useCallback((newTitle: string) => {
    setTitle(newTitle);
    debouncedSave(newTitle, blocks);
  }, [blocks, debouncedSave]);

  const handleUpdateTextBlock = useCallback((blockId: string, content: string) => {
    const updatedBlocks = blocks.map(b => b.id === blockId ? { ...b, content } : b);
    setBlocks(updatedBlocks);
    debouncedSave(title, updatedBlocks);
  }, [blocks, title, debouncedSave]);

  // ========== 媒体块处理 ==========
  const handleUpdateMediaBlock = useCallback(async (blockId: string, data: any, dataKey: string) => {
    const updatedBlocks = blocks.map(b => b.id === blockId ? { ...b, [dataKey]: data } : b);
    setBlocks(updatedBlocks);
    await performSave(title, updatedBlocks);
  }, [blocks, title, performSave]);

  // ========== 添加块 ==========
  const handleAddBlock = useCallback(async (type: BlockType) => {
    setIsBlockToolbarVisible(false);
    Keyboard.dismiss();
    
    let childNote;
    if (type === 'page') {
      childNote = await createNote(noteId);
    }

    const currentBlock = blocks[focusedBlockIndex];
    const isCurrentTextBlock = currentBlock?.type === 'text';
    const currentContent = (currentBlock?.content || '').trim();
    
    let updatedBlocks: Block[] = [];
    let newFocusIndex = 0;

      const newBlock: Block = {
        id: uuidv4(),
        type,
      order: 0,
      content: type === 'text' ? '' : undefined,
        ...(type === 'page' && childNote ? { pageId: childNote.id } : {}),
      };
      
    // 情况1：当前是有内容的文本块，需要分割
    if (isCurrentTextBlock && currentContent.length > 0) {
      const rawContent = currentBlock.content || '';
      const beforeCursor = rawContent.slice(0, cursorPosition).trim();
      const afterCursor = rawContent.slice(cursorPosition).trim();

    const newBlocks: Block[] = [];
    
    for (let i = 0; i < blocks.length; i++) {
        if (i !== focusedBlockIndex) {
          newBlocks.push({ ...blocks[i], order: newBlocks.length });
        } else {
          // 光标前有内容，保留
          if (beforeCursor.length > 0) {
          newBlocks.push({
              ...currentBlock,
              content: beforeCursor,
            order: newBlocks.length,
          });
        }
        
          // 插入新块
          newBlock.order = newBlocks.length;
          newBlocks.push(newBlock);
          newFocusIndex = newBlocks.length - 1;
        
          // 光标后有内容，创建新文本块
          if (afterCursor.length > 0) {
          newBlocks.push({
            id: uuidv4(),
            type: 'text',
              content: afterCursor,
            order: newBlocks.length,
          });
        }
        }
      }
      
      updatedBlocks = newBlocks;
      }
    // 情况2：当前是空文本块，直接替换
    else if (isCurrentTextBlock && currentContent.length === 0) {
      updatedBlocks = blocks.map((b, i) => {
        if (i === focusedBlockIndex) {
          return { ...newBlock, order: i };
      }
        return { ...b, order: i };
      });
      newFocusIndex = focusedBlockIndex;
    }
    // 情况3：当前是非文本块或没有块，在后面插入
    else {
      const insertIndex = blocks.length === 0 ? 0 : Math.min(focusedBlockIndex + 1, blocks.length);
      
      updatedBlocks = [
        ...blocks.slice(0, insertIndex),
        newBlock,
        ...blocks.slice(insertIndex),
      ].map((b, i) => ({ ...b, order: i }));
      
      newFocusIndex = insertIndex;
    }

    setBlocks(updatedBlocks);
    setFocusedBlockIndex(newFocusIndex);
    setCursorPosition(0);
    debouncedSave(title, updatedBlocks);

    if (type === 'text') {
      setTimeout(() => {
        const newBlockId = updatedBlocks[newFocusIndex]?.id;
        if (newBlockId) {
          const input = blockInputRefs.current.get(newBlockId);
          input?.focus();
        }
      }, 150);
    }
  }, [blocks, focusedBlockIndex, cursorPosition, noteId, createNote, title, debouncedSave]);

  // ========== 删除块 ==========
  const handleDeleteBlock = useCallback((blockId: string, blockType?: string) => {
    const typeText = { text: '文本块', image: '图片', audio: '录音', file: '附件', page: '子页面', richtext: '富文本' }[blockType || 'text'] || '内容块';
    showConfirm({
      title: `删除${typeText}`,
      message: '确定删除此内容？',
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        const updatedBlocks = blocks
          .filter(b => b.id !== blockId)
          .map((b, i) => ({ ...b, order: i }));
        setBlocks(updatedBlocks);
        await performSave(title, updatedBlocks);
        success('已删除');
      },
    });
  }, [blocks, title, performSave, showConfirm, success]);

  // ========== 删除笔记 ==========
  const handleDeleteNote = useCallback(() => {
    showConfirm({
      title: '删除笔记',
      message: '确定删除？所有子页面也将被删除。',
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        pendingSaveRef.current = null;
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        await deleteNote(noteId);
        success('已删除');
        setTimeout(() => navigation.goBack(), 300);
      },
    });
  }, [noteId, deleteNote, showConfirm, success, navigation]);

  // ========== 拖拽逻辑 ==========
  const calculateHoverIndex = useCallback((pageY: number): number => {
    const localY = pageY - scrollViewTopRef.current + scrollOffsetRef.current;

    for (let i = 0; i < blocks.length; i++) {
      const layout = blockLayoutsRef.current.get(blocks[i].id);
      if (layout) {
        const midPoint = layout.y + layout.height / 2;
        if (localY < midPoint) {
          return i;
        }
      }
    }
    return blocks.length - 1;
  }, [blocks]);

  const handleTouchStart = useCallback((e: any, blockId: string, index: number) => {
            const touch = e.nativeEvent.touches?.[0];
            if (!touch) return;

            activeGestureRef.current = {
      blockId,
              index,
              startPageY: touch.pageY,
              lastPageY: touch.pageY,
              dragStartPageY: touch.pageY,
            };

    // 边框动画
    let borderAnimation = borderAnimationsRef.current.get(blockId);
    if (!borderAnimation) {
      borderAnimation = new Animated.Value(0);
      borderAnimationsRef.current.set(blockId, borderAnimation);
    }
    borderAnimation.stopAnimation();
    borderAnimation.setValue(0);
            Animated.timing(borderAnimation, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: false,
            }).start();

    // 长按定时器
    const existing = longPressTimersRef.current.get(blockId);
    if (existing) clearTimeout(existing);
    
            const timer = setTimeout(() => {
              const g = activeGestureRef.current;
      if (!g || g.blockId !== blockId || g.index !== index) return;
      if (isDragging) return;

      haptic(HAPTIC_PRESETS.dragStart);
      setDraggedBlockId(blockId);
              setHoverIndex(index);
              setIsDragging(true);

              activeGestureRef.current = { ...g, dragStartPageY: g.lastPageY };
              dragY.setValue(0);
              Animated.timing(dragOpacity, {
        toValue: 0.9,
                duration: 120,
                useNativeDriver: true,
              }).start();
    }, LONG_PRESS_DURATION);
    longPressTimersRef.current.set(blockId, timer);
  }, [isDragging, dragY, dragOpacity]);

  const handleTouchMove = useCallback((e: any, blockId: string) => {
            const touch = e.nativeEvent.touches?.[0];
            if (!touch) return;
            const g = activeGestureRef.current;
    if (!g || g.blockId !== blockId) return;

            activeGestureRef.current = { ...g, lastPageY: touch.pageY };

    // 如果还没开始拖拽，检查是否移动了太多（取消长按）
    if (!isDragging) {
      const dy = Math.abs(touch.pageY - g.startPageY);
      if (dy > 10) {
        const t = longPressTimersRef.current.get(blockId);
        if (t) {
          clearTimeout(t);
          longPressTimersRef.current.delete(blockId);
                }
        const borderAnimation = borderAnimationsRef.current.get(blockId);
        if (borderAnimation) {
          Animated.timing(borderAnimation, { toValue: 0, duration: 120, useNativeDriver: false }).start();
        }
              }
              return;
            }

    // 拖拽中
    if (draggedBlockId === blockId) {
              const offsetY = touch.pageY - g.dragStartPageY;
              dragY.setValue(offsetY);

              const newHoverIndex = calculateHoverIndex(touch.pageY);
      if (newHoverIndex !== hoverIndex) {
                setHoverIndex(newHoverIndex);
        haptic(HAPTIC_PRESETS.dragMove);
      }
    }
  }, [isDragging, draggedBlockId, hoverIndex, calculateHoverIndex, dragY]);

  const handleTouchEnd = useCallback(async (blockId: string) => {
    const t = longPressTimersRef.current.get(blockId);
    if (t) {
      clearTimeout(t);
      longPressTimersRef.current.delete(blockId);
            }

    const borderAnimation = borderAnimationsRef.current.get(blockId);
    if (borderAnimation) {
      Animated.timing(borderAnimation, { toValue: 0, duration: 120, useNativeDriver: false }).start();
    }

    if (isDragging && draggedBlockId === blockId) {
      const g = activeGestureRef.current;
      const fromIndex = g?.index ?? 0;
      const toIndex = hoverIndex ?? fromIndex;

      if (fromIndex !== toIndex) {
        const newBlocks = [...blocks];
        const [removed] = newBlocks.splice(fromIndex, 1);
        newBlocks.splice(toIndex, 0, removed);
        const reorderedBlocks = newBlocks.map((b, i) => ({ ...b, order: i }));
        
        setBlocks(reorderedBlocks);
        await performSave(title, reorderedBlocks);
        hapticSuccess();
      }

      setIsDragging(false);
      setDraggedBlockId(null);
      setHoverIndex(null);

              Animated.parallel([
                Animated.spring(dragY, { toValue: 0, useNativeDriver: true }),
                Animated.timing(dragOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
              ]).start();
    }

            activeGestureRef.current = null;
  }, [isDragging, draggedBlockId, hoverIndex, blocks, title, performSave, dragY, dragOpacity]);

  const handleTouchCancel = useCallback((blockId: string) => {
    const t = longPressTimersRef.current.get(blockId);
    if (t) {
      clearTimeout(t);
      longPressTimersRef.current.delete(blockId);
            }
    const borderAnimation = borderAnimationsRef.current.get(blockId);
    if (borderAnimation) {
      Animated.timing(borderAnimation, { toValue: 0, duration: 120, useNativeDriver: false }).start();
    }

            setIsDragging(false);
    setDraggedBlockId(null);
            setHoverIndex(null);
    activeGestureRef.current = null;

            Animated.parallel([
              Animated.spring(dragY, { toValue: 0, useNativeDriver: true }),
              Animated.timing(dragOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
            ]).start();
  }, [dragY, dragOpacity]);

  // ========== 渲染单个块 ==========
  const renderBlock = useCallback((block: Block, index: number) => {
    const isBeingDragged = draggedBlockId === block.id;
    const isHoverTarget = hoverIndex === index && draggedBlockId !== null && !isBeingDragged;
    
    let borderAnimation = borderAnimationsRef.current.get(block.id);
    if (!borderAnimation) {
      borderAnimation = new Animated.Value(0);
      borderAnimationsRef.current.set(block.id, borderAnimation);
    }

    return (
      <View
        key={block.id}
        onLayout={(e) => {
          if (!isDragging) {
            blockLayoutsRef.current.set(block.id, {
              y: e.nativeEvent.layout.y,
              height: e.nativeEvent.layout.height,
            });
          }
        }}
        style={{ position: 'relative', marginBottom: 8 }}
      >
        {/* 占位符 */}
        {isBeingDragged && (
          <View style={{ height: blockLayoutsRef.current.get(block.id)?.height || 60 }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: '100%', height: 2, backgroundColor: COLORS.neon.red, opacity: 0.3 }} />
            </View>
          </View>
        )}

        {/* 目标指示线 */}
        {isHoverTarget && (
          <View
            style={{
              position: 'absolute',
              top: -4,
              left: 0,
              right: 0,
              height: 3,
              zIndex: 999,
            }}
          >
            <TWLinearGradient
              colors={[COLORS.neon.red, COLORS.neon.redLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1, borderRadius: 2, ...SHADOWS.glow }}
            />
          </View>
        )}

        {/* 块内容 */}
        <View
          style={isBeingDragged ? { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 1000 } : undefined}
          onTouchStart={(e) => handleTouchStart(e, block.id, index)}
          onTouchMove={(e) => handleTouchMove(e, block.id)}
          onTouchEnd={() => handleTouchEnd(block.id)}
          onTouchCancel={() => handleTouchCancel(block.id)}
        >
          <AView
            style={[
              { position: 'relative' },
              isBeingDragged && {
                transform: [{ translateY: dragY }],
                opacity: dragOpacity,
                ...SHADOWS.lg,
              },
            ]}
          >
            {/* 边框动画 */}
            <AView
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  top: -2,
                  left: -2,
                  right: -2,
                  bottom: -2,
                  borderRadius: 8,
                  ...SHADOWS.glow,
                },
                {
                  opacity: borderAnimation,
                  borderColor: borderAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['rgba(255, 51, 102, 0)', COLORS.neon.red],
                  }),
                  borderWidth: borderAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 2],
                  }),
                },
              ]}
            />

            {/* 块内容 */}
            <View
              style={{ backgroundColor: 'transparent', borderRadius: 8 }}
              pointerEvents={isBeingDragged ? 'none' : 'auto'}
            >
              {block.type === 'text' && (
                <TextInput
                  ref={(ref) => { if (ref) blockInputRefs.current.set(block.id, ref); }}
                  style={{
                    fontSize: FONT_SIZES.md,
                    lineHeight: FONT_SIZES.md * 1.6,
                    color: COLORS.text.primary,
                    minHeight: FONT_SIZES.md * 1.6 + 8,
                    paddingVertical: 4,
                    paddingHorizontal: 0,
                  }}
                  value={block.content || ''}
                  onChangeText={(text) => handleUpdateTextBlock(block.id, text)}
                  onFocus={() => setFocusedBlockIndex(index)}
                  onSelectionChange={(e) => setCursorPosition(e.nativeEvent.selection.start)}
                  placeholder="输入文字..."
                  placeholderTextColor={COLORS.text.tertiary}
                  multiline
                  textAlignVertical="top"
                  scrollEnabled={false}
                  autoCorrect={false}
                  blurOnSubmit={false}
                  editable={!isDragging}
                />
              )}

              {block.type === 'richtext' && (
                <View style={{ marginVertical: 4 }}>
                  <RichTextEditorComponent
                    content={block.content || ''}
                    onChangeText={(text) => handleUpdateTextBlock(block.id, text)}
                    placeholder="输入富文本..."
                  />
                </View>
              )}

              {block.type === 'image' && (
                <View style={{ marginVertical: 4 }}>
                  <ImageBlock
                    imageData={block.imageData}
                    onSave={(data) => handleUpdateMediaBlock(block.id, data, 'imageData')}
                    onDelete={() => handleDeleteBlock(block.id, 'image')}
                  />
                </View>
              )}

              {block.type === 'audio' && (
                <View style={{ marginVertical: 4 }}>
                  <AudioBlock
                    audioData={block.audioData}
                    onSave={(data) => handleUpdateMediaBlock(block.id, data, 'audioData')}
                    onDelete={() => handleDeleteBlock(block.id, 'audio')}
                  />
                </View>
              )}

              {block.type === 'file' && (
                <View style={{ marginVertical: 4 }}>
                  <FileBlock
                    fileData={block.fileData}
                    onSave={(data) => handleUpdateMediaBlock(block.id, data, 'fileData')}
                    onDelete={() => handleDeleteBlock(block.id, 'file')}
                  />
                </View>
              )}

              {block.type === 'page' && (() => {
                const childNote = block.pageId ? getNoteById(block.pageId) : null;
                if (!childNote) return null;
                return (
                  <Pressable
                    onPress={() => {
                      if (!isDragging) {
                        saveImmediately().then(() => navigation.push('NoteDetail', { noteId: block.pageId }));
                      }
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: COLORS.glass.surface,
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderWidth: 1,
                      borderColor: 'rgba(255, 0, 60, 0.35)',
                      marginVertical: 4,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                      <Ionicons name="document-text-outline" size={16} color={COLORS.neon.red} />
                      <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.primary, marginLeft: 8, flex: 1 }} numberOfLines={1}>
                        {childNote.title}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={14} color={COLORS.text.tertiary} />
                  </Pressable>
                );
              })()}
            </View>
          </AView>
        </View>
      </View>
    );
  }, [
    draggedBlockId,
    hoverIndex,
    isDragging,
    dragY,
    dragOpacity,
    handleUpdateTextBlock,
    handleUpdateMediaBlock,
    handleDeleteBlock,
    getNoteById,
    navigation,
    saveImmediately,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
  ]);

  // ========== Effects ==========
  useEffect(() => {
    if (note) {
      setTitle(note.title);
      const sortedBlocks = [...note.blocks].sort((a, b) => a.order - b.order);
      setBlocks(sortedBlocks);
      setHasUnsavedChanges(false);
      setLastSavedTime(note.updatedAt);
    }
  }, [note?.id]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleGoBack();
      return true;
    });
    return () => backHandler.remove();
  }, [handleGoBack]);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setIsKeyboardVisible(true);
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setIsKeyboardVisible(false);
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      longPressTimersRef.current.forEach((t) => clearTimeout(t));
      if (pendingSaveRef.current) {
        updateNote(noteId, {
          title: pendingSaveRef.current.title.trim() || '无标题',
          blocks: pendingSaveRef.current.blocks,
        }).catch(console.error);
      }
    };
  }, [noteId, updateNote]);

  // 清理不存在的块的动画
  useEffect(() => {
    const blockIds = new Set(blocks.map(b => b.id));
    borderAnimationsRef.current.forEach((_, id) => {
      if (!blockIds.has(id)) borderAnimationsRef.current.delete(id);
    });
    blockLayoutsRef.current.forEach((_, id) => {
      if (!blockIds.has(id)) blockLayoutsRef.current.delete(id);
    });
  }, [blocks]);

  // ========== 渲染 ==========
  if (!note) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <CyberBackground>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: FONT_SIZES.lg, color: COLORS.error }}>笔记未找到</Text>
          </View>
        </CyberBackground>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <CyberBackground>
        <View style={{ flex: 1 }}>
          {/* 顶部工具栏 */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: SPACING.lg,
              paddingVertical: SPACING.md,
              borderBottomWidth: 1,
              borderBottomColor: COLORS.glass.hairline,
            }}
          >
            <Pressable onPress={handleGoBack} style={{ padding: SPACING.sm }}>
              <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
            </Pressable>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {isSaving ? (
                <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.tertiary, marginRight: SPACING.sm }}>
                  保存中...
                </Text>
              ) : hasUnsavedChanges ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: SPACING.sm }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.neon.orange, marginRight: 4 }} />
                  <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.neon.orange }}>未保存</Text>
                </View>
              ) : lastSavedTime ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: SPACING.sm }}>
                  <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                  <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.tertiary, marginLeft: 4 }}>已保存</Text>
                </View>
              ) : null}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable
                onPress={async () => {
                  await saveImmediately();
                  success('已保存');
                  hapticSuccess();
                }}
                style={{ padding: SPACING.sm }}
                disabled={!hasUnsavedChanges}
              >
                <Ionicons
                  name="save-outline"
                  size={22}
                  color={hasUnsavedChanges ? COLORS.neon.red : COLORS.text.tertiary}
                />
              </Pressable>
              <Pressable onPress={() => setIsBlockToolbarVisible(true)} style={{ padding: SPACING.sm }}>
                <Ionicons name="add" size={24} color={COLORS.neon.red} />
              </Pressable>
              <Pressable onPress={() => togglePin(noteId)} style={{ padding: SPACING.sm }}>
                <Ionicons
                  name={note.isPinned ? 'pin' : 'pin-outline'}
                  size={22}
                  color={note.isPinned ? COLORS.neon.orange : COLORS.text.tertiary}
                />
              </Pressable>
              <Pressable onPress={() => toggleFavorite(noteId)} style={{ padding: SPACING.sm }}>
                <Ionicons
                  name={note.isFavorite ? 'star' : 'star-outline'}
                  size={22}
                  color={note.isFavorite ? COLORS.neon.red : COLORS.text.tertiary}
                />
              </Pressable>
              <Pressable onPress={handleDeleteNote} style={{ padding: SPACING.sm }}>
                <Ionicons name="trash-outline" size={22} color={COLORS.text.tertiary} />
              </Pressable>
            </View>
          </View>

          {/* 标题 */}
          <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg }}>
            <TextInput
              style={{
                fontSize: FONT_SIZES.xxl,
                fontWeight: 'bold',
                color: COLORS.text.primary,
                padding: 0,
              }}
              value={title}
              onChangeText={handleTitleChange}
              placeholder="无标题"
              placeholderTextColor={COLORS.text.tertiary}
              scrollEnabled={false}
              editable={!isDragging}
            />
          </View>

          <View
            style={{
              borderTopWidth: 1,
              borderStyle: 'dashed',
              borderColor: COLORS.glass.hairline,
              marginHorizontal: SPACING.lg,
              marginVertical: SPACING.lg,
            }}
          />

          {/* 内容区域 */}
          <ScrollView
            ref={scrollViewRef}
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: SPACING.lg,
              paddingBottom: isKeyboardVisible ? keyboardHeight + 80 : SPACING.xxl,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="none"
            scrollEnabled={!isDragging}
            onScroll={(e) => {
              scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
            }}
            onLayout={(e) => {
              // @ts-ignore
              scrollViewRef.current?.measureInWindow?.((x: number, y: number) => {
                scrollViewTopRef.current = y;
              });
            }}
            scrollEventThrottle={16}
          >
            {blocks.length === 0 ? (
              <Pressable
                onPress={() => setIsBlockToolbarVisible(true)}
                style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 80 }}
              >
                <Ionicons name="add-circle-outline" size={48} color={COLORS.text.tertiary} />
                <Text style={{ fontSize: FONT_SIZES.md, color: COLORS.text.tertiary, marginTop: SPACING.md }}>
                  点击 + 添加内容块
                </Text>
                <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.disabled, marginTop: SPACING.xs }}>
                  长按内容块可拖拽排序
                </Text>
              </Pressable>
            ) : (
              <View>
                {blocks.map((block, index) => renderBlock(block, index))}
              </View>
            )}

            {blocks.length > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: SPACING.xxl,
                  paddingTop: SPACING.lg,
                  borderTopWidth: 1,
                  borderTopColor: COLORS.glass.hairline,
                }}
              >
                <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.tertiary }}>
                  {format(note.createdAt, 'yyyy-MM-dd')} 创建
                </Text>
                <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.tertiary }}> · </Text>
                <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.tertiary }}>
                  {format(note.updatedAt, 'HH:mm')} 编辑
                </Text>
              </View>
            )}
          </ScrollView>

          {/* 拖拽提示 */}
          {isDragging && (
            <View
              style={{
                position: 'absolute',
                bottom: 100,
                left: 0,
                right: 0,
                alignItems: 'center',
              }}
              pointerEvents="none"
            >
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.redLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 20,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  ...SHADOWS.glow,
                }}
              >
                <Ionicons name="hand-left-outline" size={20} color={COLORS.text.primary} />
                <Text style={{ color: COLORS.text.primary, fontSize: FONT_SIZES.sm, fontWeight: '600' }}>
                  拖动到目标位置后松手
                </Text>
              </TWLinearGradient>
            </View>
          )}

          {/* 键盘上方的快捷工具栏 */}
          {isKeyboardVisible && !isDragging && (
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: keyboardHeight + KEYBOARD_TOOLBAR_OFFSET,
                backgroundColor: COLORS.background.secondary,
                borderTopWidth: 1,
                borderTopColor: COLORS.glass.hairline,
                paddingVertical: 8,
                paddingHorizontal: SPACING.md,
                zIndex: 1000,
              }}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 16 }}
                keyboardShouldPersistTaps="always"
              >
                {quickActions.map((action) => (
                  <Pressable
                    key={action.type}
                    onPress={() => handleAddBlock(action.type)}
                    style={{
                      alignItems: 'center',
                      minWidth: 56,
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: `${action.color}20`,
                      }}
                    >
                      <Ionicons name={action.icon} size={22} color={action.color} />
                    </View>
                    <Text style={{ fontSize: 10, color: COLORS.text.secondary, marginTop: 4, textAlign: 'center' }}>
                      {action.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* 块类型选择器 */}
        <Modal
          visible={isBlockToolbarVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setIsBlockToolbarVisible(false)}
        >
          <BlockToolbar
            onSelectType={handleAddBlock}
            onClose={() => setIsBlockToolbarVisible(false)}
          />
        </Modal>

        {/* Toast */}
        <Toast visible={toast.visible} message={toast.message} type={toast.type} onHide={hideToast} />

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
