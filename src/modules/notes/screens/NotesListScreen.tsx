/**
 * 笔记列表页面（侧边栏式层级结构 + 拖拽排序 + 性能优化）
 * Notes List Screen with Drag & Drop Reordering - Optimized
 */

import React, { useEffect, useMemo, useRef, useState, useCallback, memo } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  StatusBar,
  Animated,
  LayoutAnimation,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styled } from 'nativewind';
import { haptic, HAPTIC_PRESETS } from '../../../utils/haptics';
import { useNoteStore } from '../store';
import { CyberBackground } from '../../../components/common';
import { COLORS, SPACING, GRADIENTS, SHADOWS } from '../../../constants/theme';
import { Note } from '../types';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

// 行高度常量
const ROW_HEIGHT = 48;

interface NotesListScreenProps {
  navigation: any;
}

// 单独的行组件，使用 memo 优化
interface NoteRowProps {
  note: Note;
  level: number;
  index: number;
  hasChildren: boolean;
  isExpanded: boolean;
  isBeingDragged: boolean;
  isHovered: boolean;
  willNestIntoHovered: boolean;
  dropAfterRow: boolean;
  draggedNoteId: string | null;
  onToggleExpand: (noteId: string) => void;
  onNavigateToDetail: (noteId: string) => void;
  onCreateNote: (parentId: string) => void;
  onTogglePin: (noteId: string) => void;
  onTouchStart: (e: any, noteId: string, index: number) => void;
  onTouchMove: (e: any, noteId: string) => void;
  onTouchEnd: (noteId: string) => void;
  onTouchCancel: (noteId: string) => void;
  dragY: Animated.Value;
  dragOpacity: Animated.Value;
  borderAnimation: Animated.Value;
}

const NoteRow = memo<NoteRowProps>(({
  note,
  level,
  index,
  hasChildren,
  isExpanded,
  isBeingDragged,
  isHovered,
  willNestIntoHovered,
  dropAfterRow,
  draggedNoteId,
  onToggleExpand,
  onNavigateToDetail,
  onCreateNote,
  onTogglePin,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onTouchCancel,
  dragY,
  dragOpacity,
  borderAnimation,
}) => {
  const placeholderHeight = ROW_HEIGHT;

  return (
    <View
      className="relative"
      style={{ paddingLeft: level * 20 }}
    >
      {/* 层级连接线 */}
      {level > 0 && (
        <View
          className="absolute top-0 w-px h-full bg-glass-hairline"
          style={{ left: level * 20 - 10 }}
        />
      )}

      {/* placeholder */}
      {isBeingDragged && <View style={{ height: placeholderHeight }} />}

      {/* drop 指示器 */}
      {isHovered && draggedNoteId !== null && draggedNoteId !== note.id && (
        <View
          className="absolute left-0 right-0 h-[3] z-[999]"
          style={{
            left: willNestIntoHovered ? 54 : 0,
            top: dropAfterRow ? ROW_HEIGHT - 1 : -SPACING.xs,
          }}
        >
          <TWLinearGradient
            colors={[COLORS.neon.red, COLORS.neon.redLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            className="flex-1 rounded-sm"
            style={SHADOWS.glow}
          />
        </View>
      )}

      {/* 行内容 */}
      <View
        className={isBeingDragged ? 'absolute left-0 right-0 top-0 z-[1000]' : undefined}
        style={isBeingDragged ? SHADOWS.lg : undefined}
        onTouchStart={(e) => onTouchStart(e, note.id, index)}
        onTouchMove={(e) => onTouchMove(e, note.id)}
        onTouchEnd={() => onTouchEnd(note.id)}
        onTouchCancel={() => onTouchCancel(note.id)}
      >
        <AView
          className="relative flex-row items-center h-12 pr-xs"
          style={[
            isBeingDragged && {
              transform: [{ translateY: dragY }],
              opacity: dragOpacity,
            },
          ]}
        >
          {/* 渐显边框 */}
          <AView
            pointerEvents="none"
            className="absolute top-[-2] left-[-2] right-[-2] bottom-[-2] rounded-[8]"
            style={[
              SHADOWS.glow,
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

          {/* 展开/收起按钮 */}
          {hasChildren ? (
            <Pressable
              onPress={() => onToggleExpand(note.id)}
              className="w-6 h-6 items-center justify-center mr-sm"
            >
              <Ionicons
                name={isExpanded ? 'chevron-down' : 'chevron-forward'}
                size={18}
                color={COLORS.text.tertiary}
              />
            </Pressable>
          ) : (
            <View className="w-6 mr-sm" />
          )}

          {/* 笔记图标 */}
          <View className="mr-sm">
            <Ionicons name="document-text-outline" size={22} color={COLORS.neon.red} />
          </View>

          {/* 标题 */}
          <Pressable
            onPress={() => onNavigateToDetail(note.id)}
            className="flex-1 flex-row items-center"
          >
            <Text className="text-md text-text-primary mr-xs" numberOfLines={1}>
              {note.title}
            </Text>
            {note.isPinned && (
              <Ionicons name="pin" size={15} color={COLORS.neon.orange} style={{ marginLeft: SPACING.xs }} />
            )}
            {note.isFavorite && (
              <Ionicons name="star" size={15} color={COLORS.neon.red} style={{ marginLeft: SPACING.xs }} />
            )}
          </Pressable>

          {/* 添加子页面按钮 */}
          <Pressable
            onPress={() => onCreateNote(note.id)}
            className="w-8 h-8 items-center justify-center ml-sm opacity-70"
          >
            <Ionicons name="add" size={20} color={COLORS.text.tertiary} />
          </Pressable>

          {/* 置顶按钮 */}
          <Pressable
            onPress={() => onTogglePin(note.id)}
            className="w-8 h-8 items-center justify-center ml-xs opacity-70"
          >
            <Ionicons
              name={note.isPinned ? 'pin' : 'pin-outline'}
              size={18}
              color={note.isPinned ? COLORS.neon.orange : COLORS.text.tertiary}
            />
          </Pressable>
        </AView>
      </View>
    </View>
  );
});

export const NotesListScreen: React.FC<NotesListScreenProps> = ({ navigation }) => {
  const {
    notes,
    filter,
    setFilter,
    createNote,
    getFilteredNotes,
    getChildNotes,
    getNoteById,
    updateNote,
    reorderNotes,
    moveSubPageToNote,
    togglePin,
  } = useNoteStore();

  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  // 拖拽状态
  const [isDragging, setIsDragging] = useState(false);
  const [draggedNoteId, setDraggedNoteId] = useState<string | null>(null);
  const [hoverRowIndex, setHoverRowIndex] = useState<number | null>(null);
  const [willNestIntoHovered, setWillNestIntoHovered] = useState(false);
  const [dropAfterRow, setDropAfterRow] = useState(false);

  // FlatList 坐标
  const listRef = useRef<FlatList>(null);
  const listContainerRef = useRef<View>(null);
  const listTopYRef = useRef(0);
  const listLeftXRef = useRef(0);
  const scrollOffsetYRef = useRef(0);

  // 行布局
  const rowLayoutsRef = useRef<{ y: number; height: number; noteId: string }[]>([]);

  // 拖动动画
  const dragY = useRef(new Animated.Value(0)).current;
  const dragOpacity = useRef(new Animated.Value(1)).current;
  const borderAnimationsRef = useRef<Map<string, Animated.Value>>(new Map());
  const longPressTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const activeGestureRef = useRef<{
    noteId: string;
    rowIndex: number;
    startPageX: number;
    startPageY: number;
    lastPageX: number;
    lastPageY: number;
    dragStartPageY: number;
  } | null>(null);

  // 获取筛选后的可见 ID
  const filteredNotes = getFilteredNotes() || [];
  const filteredIdSet = useMemo(() => new Set(filteredNotes.map((n) => n.id)), [filteredNotes]);

  // 同父级排序
  const sortSiblings = useCallback((arr: Note[]) => {
    return [...arr].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const ao = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
      const bo = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
      if (ao !== bo) return ao - bo;
      return a.createdAt - b.createdAt;
    });
  }, []);

  // 顶层笔记
  const topLevelNotes = useMemo(() => {
    const top = getChildNotes(null) || [];
    return sortSiblings(top.filter((n) => filteredIdSet.has(n.id)));
  }, [getChildNotes, filteredIdSet, notes, sortSiblings]);

  useEffect(() => {
    setFilter({ searchQuery });
  }, [searchQuery, setFilter]);

  // 切换展开/收起
  const toggleExpand = useCallback((noteId: string) => {
    setExpandedNotes(prev => {
      const newExpanded = new Set(prev);
    if (newExpanded.has(noteId)) {
      newExpanded.delete(noteId);
    } else {
      newExpanded.add(noteId);
    }
      return newExpanded;
    });
  }, []);

  // 构建展开后的可见行
  const visibleRows = useMemo(() => {
    const rows: { note: Note; level: number }[] = [];

    const walk = (note: Note, level: number) => {
      if (!filteredIdSet.has(note.id)) return;
      rows.push({ note, level });

      const isExpanded = expandedNotes.has(note.id);
      if (!isExpanded) return;

      const children = sortSiblings((getChildNotes(note.id) || []).filter((c) => filteredIdSet.has(c.id)));
      children.forEach((child) => walk(child, level + 1));
    };

    topLevelNotes.forEach((n) => walk(n, 0));
    return rows;
  }, [topLevelNotes, expandedNotes, getChildNotes, filteredIdSet, sortSiblings]);

  // 每次可见行变化，重建布局缓存
  useEffect(() => {
    rowLayoutsRef.current = visibleRows.map((row, i) => ({
      y: i * ROW_HEIGHT,
      height: ROW_HEIGHT,
      noteId: row.note.id,
    }));
  }, [visibleRows]);

  // 测量 FlatList 位置
  useEffect(() => {
    if (listContainerRef.current) {
      listContainerRef.current.measureInWindow((x, y) => {
        listLeftXRef.current = x;
        listTopYRef.current = y;
      });
    }
  }, [visibleRows]);

  // hover 计算
  const calculateHoverRowIndex = useCallback((pageY: number) => {
    if (draggedNoteId === null) return null;
    const localY = pageY - listTopYRef.current + scrollOffsetYRef.current;
    const maxIndex = Math.max(0, visibleRows.length - 1);
    const rawIndex = Math.floor(localY / ROW_HEIGHT);
    const clampedIndex = Math.min(Math.max(rawIndex, 0), maxIndex);
    const after = localY > (clampedIndex + 0.5) * ROW_HEIGHT;
    return { index: clampedIndex, after };
  }, [draggedNoteId, visibleRows.length]);

  const getRowContentStartX = useCallback((rowIndex: number) => {
    const row = visibleRows[rowIndex];
    if (!row) return listLeftXRef.current;
    const indentX = row.level * 20;
    const contentStart = SPACING.md + indentX + 20 + 18 + 12;
    return listLeftXRef.current + contentStart;
  }, [visibleRows]);

  const shouldNestByX = useCallback((pageX: number, rowIndex: number, currentNest: boolean, dx: number) => {
    const MIN_NEST_DX = 40;
    if (dx < MIN_NEST_DX) return false;
    const contentStartX = getRowContentStartX(rowIndex);
    const enterX = contentStartX + 32;
    const exitX = contentStartX + 12;
    return currentNest ? pageX >= exitX : pageX >= enterX;
  }, [getRowContentStartX]);

  // 防止循环
  const isInvalidNewParent = useCallback((dragId: string, candidateParentId: string | null) => {
    if (!candidateParentId) return false;
    if (candidateParentId === dragId) return true;
    let current = getNoteById(candidateParentId);
    while (current) {
      if (current.id === dragId) return true;
      current = current.parentId ? getNoteById(current.parentId) : undefined;
    }
    return false;
  }, [getNoteById]);

  // 松手时提交
  const commitDrop = useCallback(async (dragId: string, targetRowIdx: number, pageX: number, insertAfter: boolean, dx: number) => {
    const draggedNote = getNoteById(dragId);
    if (!draggedNote) return;

    const targetRow = visibleRows[targetRowIdx];
    if (!targetRow) return;

    const shouldNest = shouldNestByX(pageX, targetRowIdx, false, dx);
    const destinationParentId = shouldNest ? targetRow.note.id : targetRow.note.parentId;

    if (isInvalidNewParent(dragId, destinationParentId)) {
      return;
    }

    const sourceParentId = draggedNote.parentId;
    const destinationSiblings = sortSiblings((getChildNotes(destinationParentId) || [])).filter((n) => n.id !== dragId);

    let insertIndex = destinationSiblings.length;
    if (!shouldNest) {
      const hoveredId = targetRow.note.id;
      const idx = destinationSiblings.findIndex((n) => n.id === hoveredId);
      const baseIndex = idx >= 0 ? idx : destinationSiblings.length;
      insertIndex = insertAfter ? Math.min(baseIndex + 1, destinationSiblings.length) : baseIndex;
    }

    const nextDestination = [
      ...destinationSiblings.slice(0, insertIndex),
      { ...draggedNote, parentId: destinationParentId },
      ...destinationSiblings.slice(insertIndex),
    ];

    const sourceSiblings = sortSiblings((getChildNotes(sourceParentId) || [])).filter((n) => n.id !== dragId);

    if (sourceParentId !== destinationParentId) {
      if (sourceParentId) {
        const oldParent = getNoteById(sourceParentId);
        if (oldParent) {
          const cleanedBlocks = oldParent.blocks
            .filter((b) => !(b.type === 'page' && b.pageId === dragId))
            .map((b, idx) => ({ ...b, order: idx }));
          await updateNote(sourceParentId, { blocks: cleanedBlocks });
        }
      }

      if (destinationParentId) {
        await moveSubPageToNote(dragId, destinationParentId, insertIndex);
        if (shouldNest) {
          setExpandedNotes((prev) => new Set(prev).add(destinationParentId));
        }
      } else {
        await updateNote(dragId, { parentId: null });
      }
    }

    if (sourceParentId === destinationParentId) {
      await reorderNotes(destinationParentId, nextDestination as Note[]);
    } else {
      await reorderNotes(sourceParentId, sourceSiblings);
      await reorderNotes(destinationParentId, nextDestination as Note[]);
    }
  }, [getNoteById, visibleRows, shouldNestByX, isInvalidNewParent, sortSiblings, getChildNotes, updateNote, moveSubPageToNote, reorderNotes]);

  // 创建新笔记
  const handleCreateNote = useCallback(async (parentId?: string | null) => {
    try {
      const newNote = await createNote(parentId);
      navigation.navigate('NoteDetail', { noteId: newNote.id });
    } catch (error) {
      console.error('Error creating note:', error);
    }
  }, [createNote, navigation]);

  // 触摸事件处理（使用 useCallback 优化）
  const handleTouchStart = useCallback((e: any, noteId: string, index: number) => {
            const touch = e.nativeEvent.touches?.[0];
            if (!touch) return;

            setWillNestIntoHovered(false);
            setDropAfterRow(false);

            activeGestureRef.current = {
      noteId,
              rowIndex: index,
              startPageX: touch.pageX,
              startPageY: touch.pageY,
              lastPageX: touch.pageX,
              lastPageY: touch.pageY,
              dragStartPageY: touch.pageY,
            };

    let borderAnimation = borderAnimationsRef.current.get(noteId);
    if (!borderAnimation) {
      borderAnimation = new Animated.Value(0);
      borderAnimationsRef.current.set(noteId, borderAnimation);
    }

            borderAnimation.stopAnimation();
            borderAnimation.setValue(0);
            Animated.timing(borderAnimation, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: false,
            }).start();

    const existing = longPressTimersRef.current.get(noteId);
            if (existing) clearTimeout(existing);
            const timer = setTimeout(() => {
              const g = activeGestureRef.current;
      if (!g || g.noteId !== noteId || g.rowIndex !== index) return;
              if (isDragging) return;

      haptic(HAPTIC_PRESETS.dragStart);
      setDraggedNoteId(noteId);
              setHoverRowIndex(index);
              setIsDragging(true);

              activeGestureRef.current = { ...g, dragStartPageY: g.lastPageY };
              dragY.setValue(0);
              Animated.timing(dragOpacity, {
                toValue: 0.95,
                duration: 120,
                useNativeDriver: true,
              }).start();
            }, 1000);
    longPressTimersRef.current.set(noteId, timer);
  }, [isDragging, dragY, dragOpacity]);

  const handleTouchMove = useCallback((e: any, noteId: string) => {
            const touch = e.nativeEvent.touches?.[0];
            if (!touch) return;
            const g = activeGestureRef.current;
    if (!g || g.noteId !== noteId) return;

            activeGestureRef.current = { ...g, lastPageX: touch.pageX, lastPageY: touch.pageY };

            if (!isDragging) {
              const dx = touch.pageX - g.startPageX;
              const dy = touch.pageY - g.startPageY;
              if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        const t = longPressTimersRef.current.get(noteId);
                if (t) {
                  clearTimeout(t);
          longPressTimersRef.current.delete(noteId);
                }
        const borderAnimation = borderAnimationsRef.current.get(noteId);
        if (borderAnimation) {
                Animated.timing(borderAnimation, { toValue: 0, duration: 120, useNativeDriver: false }).start();
        }
              }
              return;
            }

    if (draggedNoteId === noteId && g.rowIndex !== undefined) {
              const offsetY = touch.pageY - g.dragStartPageY;
              dragY.setValue(offsetY);

              const newHover = calculateHoverRowIndex(touch.pageY);
              if (newHover !== null && newHover.index !== hoverRowIndex) {
                setHoverRowIndex(newHover.index);
                setDropAfterRow(newHover.after);
        haptic(HAPTIC_PRESETS.dragMove);
              }
              if (newHover !== null && newHover.index === hoverRowIndex) {
                setDropAfterRow(newHover.after);
              }

              if (newHover !== null) {
                const dx = touch.pageX - g.startPageX;
                const willNest = shouldNestByX(touch.pageX, newHover.index, willNestIntoHovered, dx);
                if (willNest !== willNestIntoHovered) {
                  setWillNestIntoHovered(willNest);
                }
              }
            }
  }, [isDragging, draggedNoteId, hoverRowIndex, willNestIntoHovered, dragY, calculateHoverRowIndex, shouldNestByX]);

  const handleTouchEnd = useCallback(async (noteId: string) => {
    const t = longPressTimersRef.current.get(noteId);
            if (t) {
              clearTimeout(t);
      longPressTimersRef.current.delete(noteId);
            }

    const borderAnimation = borderAnimationsRef.current.get(noteId);
    if (borderAnimation) {
            Animated.timing(borderAnimation, { toValue: 0, duration: 120, useNativeDriver: false }).start();
    }

    if (isDragging && draggedNoteId === noteId) {
              const g = activeGestureRef.current;
              const pageX = g ? g.lastPageX : 0;
              const dx = g ? g.lastPageX - g.startPageX : 0;
      const targetIdx = hoverRowIndex ?? (g?.rowIndex ?? 0);

              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      await commitDrop(noteId, targetIdx, pageX, dropAfterRow, dx);

              setIsDragging(false);
              setDraggedNoteId(null);
              setHoverRowIndex(null);
              setWillNestIntoHovered(false);
              setDropAfterRow(false);

              Animated.parallel([
                Animated.spring(dragY, { toValue: 0, useNativeDriver: true }),
                Animated.timing(dragOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
              ]).start();
            }

            activeGestureRef.current = null;
  }, [isDragging, draggedNoteId, hoverRowIndex, dropAfterRow, commitDrop, dragY, dragOpacity]);

  const handleTouchCancel = useCallback((noteId: string) => {
    const t = longPressTimersRef.current.get(noteId);
            if (t) {
              clearTimeout(t);
      longPressTimersRef.current.delete(noteId);
            }
    const borderAnimation = borderAnimationsRef.current.get(noteId);
    if (borderAnimation) {
            Animated.timing(borderAnimation, { toValue: 0, duration: 120, useNativeDriver: false }).start();
    }

            setIsDragging(false);
            setDraggedNoteId(null);
            setHoverRowIndex(null);
            setWillNestIntoHovered(false);
            setDropAfterRow(false);
            activeGestureRef.current = null;

            Animated.parallel([
              Animated.spring(dragY, { toValue: 0, useNativeDriver: true }),
              Animated.timing(dragOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
            ]).start();
  }, [dragY, dragOpacity]);

  // 导航处理
  const handleNavigateToDetail = useCallback((noteId: string) => {
    navigation.navigate('NoteDetail', { noteId });
  }, [navigation]);

  const handleTogglePin = useCallback((noteId: string) => {
    togglePin(noteId);
  }, [togglePin]);

  // 渲染行
  const renderRow = useCallback(({ item, index }: { item: { note: Note; level: number }; index: number }) => {
    const note = item.note;
    const level = item.level;
    const children = getChildNotes(note.id) || [];
    const hasChildren = children.some((c) => filteredIdSet.has(c.id));
    const isExpanded = expandedNotes.has(note.id);

    const isBeingDragged = draggedNoteId === note.id;
    const isHovered = hoverRowIndex === index && !isBeingDragged;

    let borderAnimation = borderAnimationsRef.current.get(note.id);
    if (!borderAnimation) {
      borderAnimation = new Animated.Value(0);
      borderAnimationsRef.current.set(note.id, borderAnimation);
    }

    return (
      <NoteRow
        note={note}
        level={level}
        index={index}
        hasChildren={hasChildren}
        isExpanded={isExpanded}
        isBeingDragged={isBeingDragged}
        isHovered={isHovered}
        willNestIntoHovered={willNestIntoHovered}
        dropAfterRow={dropAfterRow}
        draggedNoteId={draggedNoteId}
        onToggleExpand={toggleExpand}
        onNavigateToDetail={handleNavigateToDetail}
        onCreateNote={handleCreateNote}
        onTogglePin={handleTogglePin}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        dragY={dragY}
        dragOpacity={dragOpacity}
        borderAnimation={borderAnimation}
      />
    );
  }, [
    getChildNotes,
    filteredIdSet,
    expandedNotes,
    draggedNoteId,
    hoverRowIndex,
    willNestIntoHovered,
    dropAfterRow,
    toggleExpand,
    handleNavigateToDetail,
    handleCreateNote,
    handleTogglePin,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    dragY,
    dragOpacity,
  ]);

  // 清理资源
  useEffect(() => {
    const noteIds = new Set(visibleRows.map((r) => r.note.id));

    Array.from(borderAnimationsRef.current.keys()).forEach((id) => {
      if (!noteIds.has(id)) {
        borderAnimationsRef.current.delete(id);
      }
    });

    Array.from(longPressTimersRef.current.keys()).forEach((id) => {
      if (!noteIds.has(id)) {
        const timer = longPressTimersRef.current.get(id);
        if (timer) clearTimeout(timer);
        longPressTimersRef.current.delete(id);
      }
    });
  }, [visibleRows]);

  // keyExtractor 优化
  const keyExtractor = useCallback((item: { note: Note; level: number }) => item.note.id, []);

  // getItemLayout 优化
  const getItemLayout = useCallback((_: any, index: number) => ({
    length: ROW_HEIGHT,
    offset: ROW_HEIGHT * index,
    index,
  }), []);

  // 滚动事件处理
  const handleScroll = useCallback((e: any) => {
    scrollOffsetYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  // 空列表组件
  const ListEmptyComponent = useMemo(() => (
    <View className="items-center justify-center py-[128]">
      <Ionicons name="document-outline" size={64} color={COLORS.text.tertiary} />
      <Text className="text-lg font-bold text-text-primary mt-lg mb-sm">还没有笔记</Text>
      <Text className="text-sm text-text-tertiary">点击右上角 + 创建你的第一个页面</Text>
    </View>
  ), []);

  return (
    <SafeAreaView className="flex-1">
      <StatusBar barStyle="light-content" />

      <CyberBackground>
        {/* 顶部栏 */}
        <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
          <Text className="text-xl font-bold text-text-primary" style={{ letterSpacing: 0.5 }}>笔记</Text>
          <Pressable onPress={() => handleCreateNote()} className="rounded-md overflow-hidden">
            <TWLinearGradient
              colors={GRADIENTS.primary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="w-10 h-10 items-center justify-center"
              style={SHADOWS.md}
            >
              <Ionicons name="add" size={22} color={COLORS.text.primary} />
            </TWLinearGradient>
          </Pressable>
        </View>

        {/* 搜索栏 */}
        <View className="px-lg py-sm">
          <View className="flex-row items-center bg-bg-tertiary rounded-sm border border-glass-hairline px-sm h-10">
            <Ionicons
              name="search"
              size={16}
              color={COLORS.text.tertiary}
              style={{ marginRight: SPACING.xs }}
            />
            <TextInput
              className="flex-1 text-sm text-text-primary p-0"
              placeholder="搜索笔记..."
              placeholderTextColor={COLORS.text.tertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={COLORS.text.tertiary} />
              </Pressable>
            )}
          </View>
        </View>

        {/* 笔记列表 */}
        <View ref={listContainerRef} style={{ flex: 1 }}>
          <FlatList
            ref={listRef}
            data={visibleRows}
            renderItem={renderRow}
            keyExtractor={keyExtractor}
            contentContainerStyle={{
              paddingHorizontal: SPACING.md,
              paddingBottom: SPACING.xxl,
            }}
            getItemLayout={getItemLayout}
            scrollEnabled={!isDragging}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            ListEmptyComponent={ListEmptyComponent}
            showsVerticalScrollIndicator={false}
            // 性能优化选项
            removeClippedSubviews={true}
            maxToRenderPerBatch={15}
            windowSize={10}
            initialNumToRender={20}
            updateCellsBatchingPeriod={50}
          />
        </View>

        {/* 拖拽提示 */}
        {isDragging && (
          <View className="absolute left-0 right-0 items-center z-[1001]" style={{ bottom: SPACING.xl + 20 }} pointerEvents="none">
            <TWLinearGradient
              colors={[COLORS.neon.red, COLORS.neon.redLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="flex-row items-center gap-sm py-sm px-lg rounded-lg"
              style={SHADOWS.glow}
            >
              <Ionicons name="hand-left-outline" size={20} color={COLORS.text.primary} />
              <View className="flex-col gap-[2]">
                <Text className="text-xs font-semibold text-text-primary">
                  {willNestIntoHovered ? '子页面模式：松手嵌入' : '同级模式：松手重排'}
                </Text>
                <Text className="text-xs text-text-primary opacity-80">
                  向右拖进入子页面，向左回退为同级
                </Text>
              </View>
            </TWLinearGradient>
          </View>
        )}
      </CyberBackground>
    </SafeAreaView>
  );
};
