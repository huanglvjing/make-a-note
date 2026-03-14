/**
 * 任务列表页（控制中心）
 * Tasks Control Center Screen
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Animated,
  LayoutAnimation,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { format } from 'date-fns';
import { ActionSheet, CyberBackground, GlassCard, Toast } from '../../../components/common';
import type { ActionSheetOption } from '../../../components/common';
import { useActionSheet, useToast } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { useTaskStore } from '../store';
import type { Task, TaskSortMode, TaskView } from '../types';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

interface TasksListScreenProps {
  navigation: any;
}

const PANEL_WIDTH = 220;

const priorityLabel: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

const priorityColor: Record<string, string> = {
  high: COLORS.neon.red,
  medium: COLORS.neon.orange,
  low: COLORS.text.tertiary,
};

const isSameDay = (a: number, b: number) => {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
};

const startOfDay = (ts: number) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const TasksListScreen: React.FC<TasksListScreenProps> = ({ navigation }) => {
  const {
    tasks,
    filter,
    loadTasks,
    toggleCompleted,
    setFilter,
    setView,
    setSortMode,
    reorderTasks,
    getAllTags,
    getFilteredTasks,
  } = useTaskStore();

  const { actionSheet, showActionSheet, hideActionSheet } = useActionSheet();
  const { toast, hide: hideToast } = useToast();

  const [layoutWidth, setLayoutWidth] = useState(Dimensions.get('window').width);

  // drag state（仅手动排序启用）
  const ROW_HEIGHT = 68;
  const [isDragging, setIsDragging] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const dragOpacity = useRef(new Animated.Value(1)).current;
  const rowLayoutsRef = useRef<{ y: number; height: number; id: string }[]>([]);
  const longPressTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const activeGestureRef = useRef<{
    id: string;
    index: number;
    startPageY: number;
    lastPageY: number;
    dragStartPageY: number;
  } | null>(null);

  // 入场动画（克制）
  const appearMapRef = useRef<Map<string, Animated.Value>>(new Map());
  const listTopYRef = useRef(0);
  const scrollOffsetYRef = useRef(0);
  const listRef = useRef<FlatList>(null);
  const listContainerRef = useRef<View>(null);
  const overduePulse = useRef(new Animated.Value(0.4)).current;

  const filteredTasks = useMemo(() => getFilteredTasks(), [tasks, filter]);
  const tags = useMemo(() => getAllTags(), [tasks]);
  const showSidebar = layoutWidth >= 820;

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }) => setLayoutWidth(window.width));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(overduePulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(overduePulse, { toValue: 0.35, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (!tasks.length) {
      loadTasks();
    }
  }, []);

  // 启动入场动画（只对当前列表）
  useEffect(() => {
    filteredTasks.slice(0, 40).forEach((t, idx) => {
      if (!appearMapRef.current.has(t.id)) {
        appearMapRef.current.set(t.id, new Animated.Value(0));
      }
      const v = appearMapRef.current.get(t.id)!;
      v.stopAnimation();
      v.setValue(0);
      Animated.timing(v, {
        toValue: 1,
        duration: 260,
        delay: Math.min(idx * 60, 600),
        useNativeDriver: true,
      }).start();
    });
  }, [filter.view, filter.selectedTag, filter.sortMode, filter.searchQuery]);

  const openSortMenu = () => {
    const make = (mode: TaskSortMode, text: string, icon: any, danger?: boolean): ActionSheetOption => ({
      text,
      icon,
      onPress: () => setSortMode(mode),
      type: (danger ? 'danger' : 'default') as 'default' | 'danger',
    });
    showActionSheet({
      title: '排序模式',
      message: '默认：未完成在前，按优先级+截止日期排序',
      options: [
        make('smart', '默认排序（推荐）', 'sparkles'),
        make('manual', '自定义排序（拖拽）', 'swap-vertical'),
        make('priority', '仅按优先级', 'flame'),
        make('dueDate', '仅按截止日期', 'calendar'),
        make('createdAt', '按创建时间', 'time'),
        make('completed', '按完成状态', 'checkmark-done'),
      ],
    });
  };

  const openViewMenu = () => {
    const make = (view: TaskView, text: string, icon: any, tag?: string) => ({
      text,
      icon,
      onPress: () => setView(view, tag),
    });
    showActionSheet({
      title: '视图',
      message: '切换任务列表范围',
      options: [
        make('all', '全部任务', 'apps'),
        make('today', '今日任务', 'today'),
        make('upcoming', '即将到期', 'calendar-outline'),
        make('overdue', '已逾期', 'alert-circle-outline'),
        make('noDueDate', '无截止日期', 'hourglass-outline'),
        make('completed', '已完成', 'checkmark-circle-outline'),
        ...tags.slice(0, 12).map((tag) => make('tag', `标签: ${tag}`, 'pricetag', tag)),
      ],
    });
  };


  const calculateHoverIndex = (pageY: number) => {
    const localY = pageY - listTopYRef.current + scrollOffsetYRef.current;
    const layouts = rowLayoutsRef.current;
    if (!layouts.length) return null;

    for (let i = 0; i < layouts.length; i++) {
      const r = layouts[i];
      if (localY < r.y + r.height / 2) return i;
    }
    return layouts.length - 1;
  };

  const commitReorder = async (fromId: string, toIndex: number) => {
    const list = [...filteredTasks];
    const fromIndex = list.findIndex((t) => t.id === fromId);
    if (fromIndex === -1) return;
    if (toIndex === fromIndex) return;

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const [moved] = list.splice(fromIndex, 1);
    list.splice(toIndex, 0, moved);
    await reorderTasks(list);
  };

  const manualSortable = filter.sortMode === 'manual';

  const renderSidebar = () => {
    const Item = ({
      label,
      icon,
      active,
      onPress,
      badge,
    }: {
      label: string;
      icon: keyof typeof Ionicons.glyphMap;
      active: boolean;
      onPress: () => void;
      badge?: string;
    }) => (
      <Pressable
        onPress={onPress}
        className={active ? 'flex-row items-center px-md py-sm rounded-md bg-glass-surfaceHover border border-glass-border' : 'flex-row items-center px-md py-sm rounded-md'}
      >
        <Ionicons name={icon} size={18} color={active ? COLORS.neon.redDark : COLORS.text.tertiary} />
        <Text className={active ? 'ml-sm text-sm text-text-primary font-semibold' : 'ml-sm text-sm text-text-secondary'}>
          {label}
        </Text>
        {badge ? (
          <View className="ml-auto px-xs py-[2] rounded-sm bg-bg-tertiary border border-glass-hairline">
            <Text className="text-xs text-text-tertiary">{badge}</Text>
          </View>
        ) : null}
      </Pressable>
    );

    return (
      <View style={{ width: PANEL_WIDTH }} className="pr-md">
        <GlassCard intensity="soft" style={{ flex: 1 }}>
          <View className="px-md py-md">
            <Text className="mb-sm text-xs text-text-tertiary tracking-widest">筛选</Text>

            <Item
              label="全部任务"
              icon="apps"
              active={filter.view === 'all'}
              onPress={() => setView('all')}
            />
            <Item
              label="今日任务"
              icon="today"
              active={filter.view === 'today'}
              onPress={() => setView('today')}
            />
            <Item
              label="即将到期"
              icon="calendar-outline"
              active={filter.view === 'upcoming'}
              onPress={() => setView('upcoming')}
            />
            <Item
              label="已逾期"
              icon="alert-circle-outline"
              active={filter.view === 'overdue'}
              onPress={() => setView('overdue')}
            />
            <Item
              label="无截止日期"
              icon="hourglass-outline"
              active={filter.view === 'noDueDate'}
              onPress={() => setView('noDueDate')}
            />
            <Item
              label="已完成"
              icon="checkmark-circle-outline"
              active={filter.view === 'completed'}
              onPress={() => setView('completed')}
            />

            <View className="mt-lg" />
            <Text className="mb-sm text-xs text-text-tertiary tracking-widest">标签</Text>
            {tags.length === 0 ? (
              <View className="py-sm">
                <Text className="text-xs text-text-tertiary">暂无标签</Text>
              </View>
            ) : (
              tags.slice(0, 12).map((tag) => (
                <Item
                  key={tag}
                  label={tag}
                  icon="pricetag"
                  active={filter.view === 'tag' && filter.selectedTag === tag}
                  onPress={() => setView('tag', tag)}
                />
              ))
            )}
          </View>
        </GlassCard>
      </View>
    );
  };

  const renderTaskRow = ({ item, index }: { item: Task; index: number }) => {
    const now = Date.now();
    const isOverdue = Boolean(item.dueDate && item.dueDate < now && !item.completed);
    const isToday = Boolean(item.dueDate && isSameDay(item.dueDate, now) && !item.completed);
    const appear = appearMapRef.current.get(item.id) || new Animated.Value(1);

    const isBeingDragged = draggedId === item.id;
    const isHovered = hoverIndex === index && draggedId !== null && !isBeingDragged;

    return (
      <View
        onLayout={(e) => {
          const { y, height } = e.nativeEvent.layout;
          rowLayoutsRef.current[index] = { y, height, id: item.id };
        }}
        className="relative"
      >
        {/* placeholder */}
        {isBeingDragged && <View style={{ height: ROW_HEIGHT }} />}

        {/* drop indicator */}
        {isHovered && (
          <View className="absolute left-0 right-0 h-[3] z-[999]" style={{ top: -SPACING.xs }}>
            <TWLinearGradient
              colors={[COLORS.neon.redDark, COLORS.neon.red]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="flex-1 rounded-sm"
              style={SHADOWS.sm}
            />
          </View>
        )}

        <View
          className={isBeingDragged ? 'absolute left-0 right-0 top-0 z-[1000]' : undefined}
          style={isBeingDragged ? SHADOWS.lg : undefined}
          onTouchStart={(e: any) => {
            if (!manualSortable) return;
            const touch = e.nativeEvent.touches?.[0];
            if (!touch) return;

            activeGestureRef.current = {
              id: item.id,
              index,
              startPageY: touch.pageY,
              lastPageY: touch.pageY,
              dragStartPageY: touch.pageY,
            };

            const existing = longPressTimersRef.current.get(item.id);
            if (existing) clearTimeout(existing);
            const timer = setTimeout(() => {
              const g = activeGestureRef.current;
              if (!g || g.id !== item.id || g.index !== index) return;
              setDraggedId(item.id);
              setHoverIndex(index);
              setIsDragging(true);
              activeGestureRef.current = { ...g, dragStartPageY: g.lastPageY };
              dragY.setValue(0);
              Animated.timing(dragOpacity, { toValue: 0.95, duration: 120, useNativeDriver: true }).start();
            }, 500);
            longPressTimersRef.current.set(item.id, timer);
          }}
          onTouchMove={(e: any) => {
            if (!manualSortable) return;
            const touch = e.nativeEvent.touches?.[0];
            if (!touch) return;
            const g = activeGestureRef.current;
            if (!g || g.id !== item.id || g.index !== index) return;

            activeGestureRef.current = { ...g, lastPageY: touch.pageY };

            if (!isDragging || draggedId !== item.id) {
              const dy = Math.abs(touch.pageY - g.startPageY);
              if (dy > 10) {
                const timer = longPressTimersRef.current.get(item.id);
                if (timer) {
                  clearTimeout(timer);
                  longPressTimersRef.current.delete(item.id);
                }
              }
              return;
            }

            const offsetY = touch.pageY - g.dragStartPageY;
            dragY.setValue(offsetY);
            const newHover = calculateHoverIndex(touch.pageY);
            if (newHover !== null && newHover !== hoverIndex) {
              setHoverIndex(newHover);
            }
          }}
          onTouchEnd={async () => {
            if (!manualSortable) return;
            const timer = longPressTimersRef.current.get(item.id);
            if (timer) {
              clearTimeout(timer);
              longPressTimersRef.current.delete(item.id);
            }

            if (isDragging && draggedId === item.id) {
              const target = hoverIndex ?? index;
              setIsDragging(false);
              setDraggedId(null);
              setHoverIndex(null);
              Animated.parallel([
                Animated.spring(dragY, { toValue: 0, useNativeDriver: true }),
                Animated.timing(dragOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
              ]).start();
              await commitReorder(item.id, target);
            }

            activeGestureRef.current = null;
          }}
          onTouchCancel={() => {
            if (!manualSortable) return;
            const timer = longPressTimersRef.current.get(item.id);
            if (timer) {
              clearTimeout(timer);
              longPressTimersRef.current.delete(item.id);
            }
            setIsDragging(false);
            setDraggedId(null);
            setHoverIndex(null);
            Animated.parallel([
              Animated.spring(dragY, { toValue: 0, useNativeDriver: true }),
              Animated.timing(dragOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
            ]).start();
            activeGestureRef.current = null;
          }}
        >
          <AView
            className="px-md mb-sm"
            style={[
              {
                opacity: appear,
                transform: [
                  {
                    translateY: appear.interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                  ...(isBeingDragged ? [{ translateY: dragY }] : []),
                  ...(isBeingDragged ? [{ scale: 1.02 }] : []),
                ],
              },
              isBeingDragged ? { opacity: dragOpacity } : undefined,
            ]}
          >
            <GlassCard intensity={isBeingDragged ? 'strong' : item.completed ? 'soft' : 'medium'}>
              <View className="flex-row items-center px-md py-sm" style={{ opacity: item.completed ? 0.5 : 1 }}>
                {/* overdue energy line */}
                {isOverdue ? (
                  <AView
                    className="absolute left-0 top-0 bottom-0 w-[2] bg-neon-red"
                    style={{ opacity: overduePulse }}
                    pointerEvents="none"
                  />
                ) : null}
                {/* checkbox */}
                <Pressable
                  onPress={() => toggleCompleted(item.id)}
                  className="w-8 h-8 rounded-md border border-glass-hairline items-center justify-center"
                  style={item.completed ? { borderColor: COLORS.neon.red } : undefined}
                >
                  {item.completed ? (
                    <Ionicons name="checkmark" size={18} color={COLORS.neon.red} />
                  ) : (
                    <View className="w-2 h-2 rounded-full bg-glass-hairline" />
                  )}
                </Pressable>

                {/* main */}
                <Pressable
                  onPress={() => navigation.navigate('TaskDetail', { taskId: item.id })}
                  className="flex-1 ml-md"
                >
                  <Text
                    className={item.completed ? 'text-sm text-text-tertiary line-through' : 'text-sm text-text-primary'}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>

                  <View className="flex-row items-center mt-xs">
                    {/* priority */}
                    <View
                      className="px-xs py-[2] rounded-sm border"
                      style={{ borderColor: `${priorityColor[item.priority]}55` }}
                    >
                      <Text className="text-xs" style={{ color: priorityColor[item.priority] }}>
                        {priorityLabel[item.priority]}
                      </Text>
                    </View>

                    {/* due */}
                    {item.dueDate ? (
                      <View className="ml-sm flex-row items-center">
                        <Ionicons
                          name="calendar"
                          size={12}
                          color={isOverdue ? COLORS.neon.red : isToday ? COLORS.neon.orange : COLORS.text.tertiary}
                        />
                        <Text
                          className="text-xs ml-[4]"
                          style={{ color: isOverdue ? COLORS.neon.red : isToday ? COLORS.neon.orange : COLORS.text.tertiary }}
                        >
                          {format(item.dueDate, 'MM-dd')}
                        </Text>
                      </View>
                    ) : null}

                    {/* reminder */}
                    {item.remindAt ? (
                      <View className="ml-sm flex-row items-center">
                        <Ionicons name="notifications" size={12} color={COLORS.text.tertiary} />
                      </View>
                    ) : null}
                  </View>
                </Pressable>

                {/* quick edit */}
                <Pressable
                  onPress={() => navigation.navigate('TaskDetail', { taskId: item.id })}
                  className="ml-sm w-9 h-9 rounded-md items-center justify-center"
                >
                  <Ionicons name="chevron-forward" size={18} color={COLORS.text.tertiary} />
                </Pressable>
              </View>
            </GlassCard>
          </AView>
        </View>
      </View>
    );
  };

  const listHeader = (
    <View className="px-lg pt-md pb-sm">
      {/* search + controls */}
      <View className="flex-row items-center">
        <View className="flex-1 flex-row items-center bg-bg-tertiary rounded-md border border-glass-hairline px-md py-sm">
          <Ionicons name="search" size={16} color={COLORS.text.tertiary} />
          <TextInput
            className="flex-1 ml-sm text-sm text-text-primary p-0"
            placeholder="搜索任务/标签/子任务"
            placeholderTextColor={COLORS.text.tertiary}
            value={filter.searchQuery}
            onChangeText={(t) => setFilter({ searchQuery: t })}
          />
          {filter.searchQuery ? (
            <Pressable onPress={() => setFilter({ searchQuery: '' })} className="ml-sm">
              <Ionicons name="close-circle" size={16} color={COLORS.text.tertiary} />
            </Pressable>
          ) : null}
        </View>

        {!showSidebar ? (
          <Pressable onPress={openViewMenu} className="ml-sm w-11 h-11 rounded-md border border-glass-hairline items-center justify-center">
            <Ionicons name="funnel-outline" size={18} color={COLORS.text.tertiary} />
          </Pressable>
        ) : null}

        <Pressable onPress={openSortMenu} className="ml-sm w-11 h-11 rounded-md border border-glass-hairline items-center justify-center">
          <Ionicons name="swap-vertical" size={18} color={manualSortable ? COLORS.neon.redDark : COLORS.text.tertiary} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1">
      <CyberBackground>
        {/* top bar */}
        <View className="flex-row items-center justify-between px-lg py-md border-b border-glass-hairline">
          <View className="flex-row items-center">
            <Text className="text-xl font-bold text-text-primary" style={{ letterSpacing: 0.5 }}>
              任务
            </Text>
            {manualSortable ? (
              <View className="ml-sm px-xs py-[2] rounded-sm border" style={{ borderColor: `${COLORS.neon.redDark}55` }}>
                <Text className="text-xs" style={{ color: COLORS.neon.redDark }}>拖拽模式</Text>
              </View>
            ) : null}
          </View>
          <Pressable
            onPress={() => navigation.navigate('TaskEdit', { taskId: 'NEW' })}
            className="rounded-md overflow-hidden"
          >
            <TWLinearGradient
              colors={[COLORS.neon.red, COLORS.neon.redLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="w-10 h-10 items-center justify-center"
              style={SHADOWS.md}
            >
              <Ionicons name="add" size={22} color={COLORS.text.primary} />
            </TWLinearGradient>
          </Pressable>
        </View>

        <View
          className="flex-1 flex-row"
          onLayout={(e) => setLayoutWidth(e.nativeEvent.layout.width)}
        >
          {showSidebar ? renderSidebar() : null}

          <View className="flex-1">
            <View
              ref={listContainerRef}
              className="flex-1"
              onLayout={() => {
                // @ts-ignore
                listContainerRef.current?.measureInWindow?.((x: number, y: number) => {
                  listTopYRef.current = y;
                });
              }}
            >
              <FlatList
                ref={listRef}
                data={filteredTasks}
                keyExtractor={(t) => t.id}
                renderItem={renderTaskRow}
                ListHeaderComponent={listHeader}
                contentContainerStyle={{ paddingBottom: SPACING.xxl }}
                scrollEnabled={!isDragging}
                onScroll={(e) => {
                  scrollOffsetYRef.current = e.nativeEvent.contentOffset.y;
                }}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View className="items-center justify-center py-[120]">
                    <Ionicons name="checkbox-outline" size={64} color={COLORS.text.tertiary} />
                    <Text className="text-lg font-bold text-text-primary mt-lg mb-sm">暂无任务</Text>
                    <Text className="text-sm text-text-tertiary">点击右上角 + 新建任务</Text>
                  </View>
                }
              />
            </View>
          </View>
        </View>

        {/* Drag hint */}
        {isDragging && manualSortable ? (
          <View className="absolute left-0 right-0 items-center z-[1001]" style={{ bottom: SPACING.xl + 20 }} pointerEvents="none">
            <TWLinearGradient
              colors={[COLORS.neon.redDark, COLORS.neon.red]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="flex-row items-center gap-sm py-sm px-lg rounded-lg"
              style={SHADOWS.sm}
            >
              <Ionicons name="hand-left-outline" size={20} color={COLORS.text.primary} />
              <Text className="text-xs font-semibold text-text-primary">拖动到目标位置后松手</Text>
            </TWLinearGradient>
          </View>
        ) : null}

        {/* ActionSheet */}
        <ActionSheet
          visible={actionSheet.visible}
          title={actionSheet.title}
          message={actionSheet.message}
          options={actionSheet.options}
          onCancel={hideActionSheet}
        />

        {/* Toast */}
        <Toast visible={toast.visible} message={toast.message} type={toast.type} onHide={hideToast} />
      </CyberBackground>
    </SafeAreaView>
  );
};

