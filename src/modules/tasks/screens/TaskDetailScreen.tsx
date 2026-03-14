/**
 * 任务详情页（只读展示）
 * Task Detail Screen - Read-only beautiful display
 */

import React, { useMemo, useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { format, formatDistanceToNow, isPast, isToday, isTomorrow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ConfirmDialog, CyberBackground, GlassCard, Toast } from '../../../components/common';
import { useConfirmDialog, useToast } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { FileService } from '../../../services/media';
import { useTaskStore } from '../store';
import type { TaskPriority } from '../types';

const TWLinearGradient = styled(LinearGradient);

interface TaskDetailScreenProps {
  route: any;
  navigation: any;
}

const priorityConfig: Record<TaskPriority, { label: string; color: string; bgColor: string; icon: keyof typeof Ionicons.glyphMap }> = {
  high: { label: '高优先级', color: COLORS.neon.red, bgColor: 'rgba(255, 0, 60, 0.15)', icon: 'flame' },
  medium: { label: '中优先级', color: COLORS.neon.orange, bgColor: 'rgba(255, 107, 53, 0.15)', icon: 'remove' },
  low: { label: '低优先级', color: COLORS.text.tertiary, bgColor: 'rgba(102, 102, 102, 0.15)', icon: 'arrow-down' },
};

const formatDueDate = (dueDate: number) => {
  const now = Date.now();
  if (isToday(dueDate)) return '今天';
  if (isTomorrow(dueDate)) return '明天';
  if (isPast(dueDate)) {
    return `已逾期 ${formatDistanceToNow(dueDate, { locale: zhCN })}`;
  }
  return format(dueDate, 'MM月dd日 EEEE', { locale: zhCN });
};

// 去除HTML标签的辅助函数
const stripHtmlTags = (html: string): string => {
  return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
};

export const TaskDetailScreen: React.FC<TaskDetailScreenProps> = ({ route, navigation }) => {
  const taskId: string = route?.params?.taskId;

  const { tasks, getTaskById, toggleCompleted, deleteTask, toggleSubtask } = useTaskStore();
  const { dialog, showConfirm } = useConfirmDialog();
  const { toast, error, success, hide: hideToast } = useToast();

  // 修复1: 使用tasks数组作为依赖，确保数据更新时重新渲染
  const task = useMemo(() => getTaskById(taskId), [taskId, tasks]);

  // 监听路由参数变化，用于从编辑页返回时刷新数据
  useEffect(() => {
    // 强制重新获取任务数据（通过依赖tasks已自动处理）
  }, [route?.params?.refresh]);

  const handleDelete = () => {
    showConfirm({
      title: '删除任务',
      message: '确定要删除此任务吗？此操作不可撤销。',
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        await deleteTask(taskId);
        success('任务已删除');
        setTimeout(() => navigation.goBack(), 300);
      },
    });
  };

  // 修复3: 添加标记完成的处理函数，包含toast提示
  const handleToggleCompleted = async () => {
    await toggleCompleted(taskId);
    if (task?.completed) {
      success('已标记为未完成');
    } else {
      success('已标记为已完成');
    }
  };

  const handleOpenAttachment = async (uri: string, mimeType: string) => {
    try {
      await FileService.openFile(uri, mimeType);
    } catch {
      error('无法打开此文件');
    }
  };

  if (!task) {
    return (
      <SafeAreaView className="flex-1">
        <CyberBackground>
          <View className="flex-1 items-center justify-center">
            <Ionicons name="alert-circle-outline" size={64} color={COLORS.text.tertiary} />
            <Text className="text-lg text-text-secondary mt-lg">任务未找到</Text>
            <Pressable onPress={() => navigation.goBack()} className="mt-lg px-lg py-sm rounded-md bg-bg-tertiary">
              <Text className="text-sm text-text-primary">返回</Text>
            </Pressable>
          </View>
        </CyberBackground>
      </SafeAreaView>
    );
  }

  const priority = priorityConfig[task.priority];
  const isOverdue = task.dueDate && isPast(task.dueDate) && !task.completed;
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const totalSubtasks = task.subtasks.length;

  return (
    <SafeAreaView className="flex-1">
      <CyberBackground>
        {/* Header */}
        <View className="flex-row items-center justify-between px-lg py-md border-b border-glass-hairline">
          <Pressable onPress={() => navigation.goBack()} className="w-10 h-10 rounded-md items-center justify-center">
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>

          <View className="flex-row items-center">
            <Pressable
              onPress={() => navigation.navigate('TaskEdit', { taskId })}
              className="w-10 h-10 rounded-md items-center justify-center mr-xs"
            >
              <Ionicons name="create-outline" size={22} color={COLORS.text.secondary} />
            </Pressable>
            <Pressable onPress={handleDelete} className="w-10 h-10 rounded-md items-center justify-center">
              <Ionicons name="trash-outline" size={22} color={COLORS.text.tertiary} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Section */}
          <View className="px-lg pt-xl pb-lg">
            {/* Status Badge */}
            <View className="flex-row items-center mb-md">
              <Pressable
                onPress={handleToggleCompleted}
                className="flex-row items-center px-sm py-xs rounded-lg"
                style={{ backgroundColor: task.completed ? 'rgba(0, 230, 118, 0.15)' : priority.bgColor }}
              >
                <Ionicons
                  name={task.completed ? 'checkmark-circle' : 'ellipse-outline'}
                  size={18}
                  color={task.completed ? COLORS.success : priority.color}
                />
                <Text className="ml-xs text-sm font-medium" style={{ color: task.completed ? COLORS.success : priority.color }}>
                  {task.completed ? '已完成' : priority.label}
                </Text>
              </Pressable>

              {isOverdue && !task.completed && (
                <View className="ml-sm flex-row items-center px-sm py-xs rounded-lg" style={{ backgroundColor: 'rgba(255, 0, 60, 0.15)' }}>
                  <Ionicons name="warning" size={16} color={COLORS.neon.red} />
                  <Text className="ml-xs text-sm font-medium" style={{ color: COLORS.neon.red }}>已逾期</Text>
                </View>
              )}
            </View>

            {/* Title */}
            <Text
              className={task.completed ? 'text-2xl font-bold text-text-tertiary line-through' : 'text-2xl font-bold text-text-primary'}
              style={{ lineHeight: 32 }}
            >
              {task.title}
            </Text>

            {/* Tags */}
            {task.tags.length > 0 && (
              <View className="flex-row flex-wrap gap-xs mt-md">
                {task.tags.map((tag) => (
                  <View key={tag} className="flex-row items-center px-sm py-xs rounded-md bg-bg-tertiary border border-glass-hairline">
                    <Ionicons name="pricetag" size={12} color={COLORS.text.tertiary} />
                    <Text className="ml-xs text-xs text-text-secondary">{tag}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Info Cards */}
          <View className="px-lg">
            <GlassCard intensity="soft">
              <View className="px-md py-md">
                {/* Due Date */}
                <View className="flex-row items-center py-sm">
                  <View className="w-9 h-9 rounded-md items-center justify-center" style={{ backgroundColor: isOverdue ? 'rgba(255, 0, 60, 0.15)' : 'rgba(255, 255, 255, 0.05)' }}>
                    <Ionicons name="calendar" size={18} color={isOverdue ? COLORS.neon.red : COLORS.text.tertiary} />
                  </View>
                  <View className="ml-md flex-1">
                    <Text className="text-xs text-text-tertiary">截止日期</Text>
                    <Text className="text-sm mt-[2]" style={{ color: isOverdue ? COLORS.neon.red : COLORS.text.primary }}>
                      {task.dueDate ? formatDueDate(task.dueDate) : '未设置'}
                    </Text>
                    {task.dueDate && (
                      <Text className="text-xs text-text-tertiary mt-[2]">
                        {format(task.dueDate, 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                      </Text>
                    )}
                  </View>
                </View>

                <View className="h-px bg-glass-hairline my-xs" />

                {/* Reminder */}
                <View className="flex-row items-center py-sm">
                  <View className="w-9 h-9 rounded-md items-center justify-center" style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}>
                    <Ionicons name="notifications" size={18} color={COLORS.text.tertiary} />
                  </View>
                  <View className="ml-md flex-1">
                    <Text className="text-xs text-text-tertiary">提醒</Text>
                    <Text className="text-sm text-text-primary mt-[2]">
                      {task.remindAt ? format(task.remindAt, 'MM月dd日 HH:mm', { locale: zhCN }) : '未设置'}
                    </Text>
                  </View>
                </View>

                <View className="h-px bg-glass-hairline my-xs" />

                {/* Priority */}
                <View className="flex-row items-center py-sm">
                  <View className="w-9 h-9 rounded-md items-center justify-center" style={{ backgroundColor: priority.bgColor }}>
                    <Ionicons name={priority.icon} size={18} color={priority.color} />
                  </View>
                  <View className="ml-md flex-1">
                    <Text className="text-xs text-text-tertiary">优先级</Text>
                    <Text className="text-sm mt-[2]" style={{ color: priority.color }}>{priority.label}</Text>
                  </View>
                </View>

                {/* Completed At */}
                {task.completed && task.completedAt && (
                  <>
                    <View className="h-px bg-glass-hairline my-xs" />
                    <View className="flex-row items-center py-sm">
                      <View className="w-9 h-9 rounded-md items-center justify-center" style={{ backgroundColor: 'rgba(0, 230, 118, 0.15)' }}>
                        <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                      </View>
                      <View className="ml-md flex-1">
                        <Text className="text-xs text-text-tertiary">完成时间</Text>
                        <Text className="text-sm text-text-primary mt-[2]">
                          {format(task.completedAt, 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                        </Text>
                      </View>
                    </View>
                  </>
                )}
              </View>
            </GlassCard>
          </View>

          {/* Description */}
          {task.description && (
            <View className="px-lg mt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">描述</Text>
              <GlassCard intensity="soft">
                <View className="px-md py-md">
                  <Text className="text-sm text-text-primary leading-relaxed" style={{ lineHeight: 22 }}>
                    {/* 修复2: 去除HTML标签 */}
                    {stripHtmlTags(task.description)}
                  </Text>
                </View>
              </GlassCard>
            </View>
          )}

          {/* Subtasks */}
          {totalSubtasks > 0 && (
            <View className="px-lg mt-lg">
              <View className="flex-row items-center justify-between mb-sm">
                <Text className="text-xs text-text-tertiary tracking-widest">子任务</Text>
                <Text className="text-xs text-text-tertiary">{completedSubtasks}/{totalSubtasks} 已完成</Text>
              </View>

              {/* Progress Bar */}
              <View className="h-1 bg-bg-tertiary rounded-full mb-md overflow-hidden">
                <View
                  className="h-full rounded-full"
                  style={{
                    width: `${(completedSubtasks / totalSubtasks) * 100}%`,
                    backgroundColor: completedSubtasks === totalSubtasks ? COLORS.success : COLORS.neon.redDark,
                  }}
                />
              </View>

              <GlassCard intensity="soft">
                <View className="px-md py-sm">
                  {task.subtasks.map((subtask, index) => (
                    <View key={subtask.id}>
                      {index > 0 && <View className="h-px bg-glass-hairline my-sm" />}
                      <Pressable 
                        onPress={() => toggleSubtask(taskId, subtask.id)}
                        className="flex-row items-center py-xs"
                      >
                        <View
                          className="w-6 h-6 rounded-md items-center justify-center border"
                          style={{
                            borderColor: subtask.completed ? COLORS.success : COLORS.glass.hairline,
                            backgroundColor: subtask.completed ? 'rgba(0, 230, 118, 0.15)' : 'transparent',
                          }}
                        >
                          {subtask.completed && <Ionicons name="checkmark" size={14} color={COLORS.success} />}
                        </View>
                        <Text
                          className={subtask.completed ? 'ml-sm flex-1 text-sm text-text-tertiary line-through' : 'ml-sm flex-1 text-sm text-text-primary'}
                        >
                          {subtask.title}
                        </Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              </GlassCard>
            </View>
          )}

          {/* Attachments */}
          {task.attachments.length > 0 && (
            <View className="px-lg mt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">附件 ({task.attachments.length})</Text>
              <GlassCard intensity="soft">
                <View className="px-md py-sm">
                  {task.attachments.map((attachment, index) => (
                    <View key={attachment.id}>
                      {index > 0 && <View className="h-px bg-glass-hairline my-sm" />}
                      <Pressable
                        onPress={() => handleOpenAttachment(attachment.uri, attachment.mimeType)}
                        className="flex-row items-center py-sm"
                      >
                        <View className="w-10 h-10 rounded-md items-center justify-center bg-bg-tertiary">
                          <Ionicons name="document-attach" size={20} color={COLORS.text.tertiary} />
                        </View>
                        <View className="ml-md flex-1">
                          <Text className="text-sm text-text-primary" numberOfLines={1}>{attachment.name}</Text>
                          <Text className="text-xs text-text-tertiary mt-[2]">
                            {(attachment.size / 1024).toFixed(1)} KB
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.text.tertiary} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </GlassCard>
            </View>
          )}

          {/* Meta Info */}
          <View className="px-lg mt-xl">
            <View className="flex-row items-center justify-center">
              <Text className="text-xs text-text-tertiary">
                创建于 {format(task.createdAt, 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
              </Text>
            </View>
            {task.updatedAt !== task.createdAt && (
              <View className="flex-row items-center justify-center mt-xs">
                <Text className="text-xs text-text-tertiary">
                  更新于 {format(task.updatedAt, 'MM月dd日 HH:mm', { locale: zhCN })}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom Action Bar */}
        <View className="px-lg py-md border-t border-glass-hairline">
          <View className="flex-row gap-sm">
            <Pressable
              onPress={handleToggleCompleted}
              className="flex-1 rounded-lg overflow-hidden"
            >
              <TWLinearGradient
                colors={task.completed ? [COLORS.text.tertiary, '#555555'] : [COLORS.neon.redDark, COLORS.neon.red]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="flex-row items-center justify-center py-md"
                style={SHADOWS.sm}
              >
                <Ionicons
                  name={task.completed ? 'arrow-undo' : 'checkmark-circle'}
                  size={20}
                  color={COLORS.text.primary}
                />
                <Text className="ml-sm text-sm font-semibold text-text-primary">
                  {task.completed ? '标记为未完成' : '标记为已完成'}
                </Text>
              </TWLinearGradient>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('TaskEdit', { taskId })}
              className="px-lg rounded-lg border border-glass-border items-center justify-center"
              style={{ backgroundColor: COLORS.glass.surface }}
            >
              <Ionicons name="create-outline" size={20} color={COLORS.text.secondary} />
            </Pressable>
          </View>
        </View>

        {/* Toast */}
        <Toast visible={toast.visible} message={toast.message} type={toast.type} onHide={hideToast} />

        {/* Confirm Dialog */}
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
