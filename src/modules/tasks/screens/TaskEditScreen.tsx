/**
 * 任务编辑页（完整编辑）
 * Task Edit Screen - Full editing capabilities
 */

import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ActionSheet, ConfirmDialog, CyberBackground, GlassCard, Toast, RichTextEditor } from '../../../components/common';
import { useActionSheet, useConfirmDialog, useDebounce, useToast } from '../../../hooks';
import { COLORS, SPACING } from '../../../constants/theme';
import { FileService } from '../../../services/media';
import { useTaskStore } from '../store';
import type { TaskPriority } from '../types';

interface TaskEditScreenProps {
  route: any;
  navigation: any;
}

const priorityOptions: { value: TaskPriority; label: string; color: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'high', label: '高优先级', color: COLORS.neon.red, icon: 'flame' },
  { value: 'medium', label: '中优先级', color: COLORS.neon.orange, icon: 'remove' },
  { value: 'low', label: '低优先级', color: COLORS.text.tertiary, icon: 'arrow-down' },
];

const startOfDay = (ts: number) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const TaskEditScreen: React.FC<TaskEditScreenProps> = ({ route, navigation }) => {
  const taskIdParam: string = route?.params?.taskId;
  const isNewTask = taskIdParam === 'NEW';

  const {
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
    toggleCompleted,
    addAttachment,
    removeAttachment,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
  } = useTaskStore();

  const { actionSheet, showActionSheet, hideActionSheet } = useActionSheet();
  const { dialog, showConfirm } = useConfirmDialog();
  const { toast, error, success, hide: hideToast } = useToast();

  const [taskId, setTaskId] = useState<string>(taskIdParam);
  const taskFromStore = useMemo(() => (taskId === 'NEW' ? undefined : getTaskById(taskId)), [taskId, getTaskById]);

  const [title, setTitle] = useState(taskFromStore?.title ?? '');
  const [description, setDescription] = useState(taskFromStore?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(taskFromStore?.priority ?? 'medium');
  const [dueDate, setDueDate] = useState<number | undefined>(taskFromStore?.dueDate);
  const [remindAt, setRemindAt] = useState<number | undefined>(taskFromStore?.remindAt);
  const [tags, setTags] = useState<string[]>(taskFromStore?.tags ?? []);
  const [subtasks, setSubtasks] = useState(taskFromStore?.subtasks ?? []);
  const [attachments, setAttachments] = useState(taskFromStore?.attachments ?? []);
  const [completed, setCompleted] = useState(taskFromStore?.completed ?? false);
  
  const [newTag, setNewTag] = useState('');
  const [newSubtask, setNewSubtask] = useState('');

  // 日期时间选择器状态
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'dueDate' | 'reminder'>('dueDate');
  const [tempDate, setTempDate] = useState(new Date());

  const debouncedTitle = useDebounce(title, 450);
  const debouncedDesc = useDebounce(description, 600);

  // NEW -> create immediately
  useEffect(() => {
    const init = async () => {
      if (taskIdParam === 'NEW') {
        const created = await createTask({ title: '新任务' });
        setTaskId(created.id);
        setTitle(created.title);
        setDescription(created.description);
        setPriority(created.priority);
        setDueDate(created.dueDate);
        setRemindAt(created.remindAt);
        setTags(created.tags);
        setSubtasks(created.subtasks);
        setAttachments(created.attachments);
        setCompleted(created.completed);
      }
    };
    init();
  }, []);

  // sync from store (only once when task changes)
  useEffect(() => {
    if (!taskFromStore) return;
    setTitle(taskFromStore.title);
    setDescription(taskFromStore.description);
    setPriority(taskFromStore.priority);
    setDueDate(taskFromStore.dueDate);
    setRemindAt(taskFromStore.remindAt);
    setTags(taskFromStore.tags);
    setSubtasks(taskFromStore.subtasks);
    setAttachments(taskFromStore.attachments);
    setCompleted(taskFromStore.completed);
  }, [taskId]);

  // persist title/desc (debounced)
  useEffect(() => {
    if (!taskId || taskId === 'NEW') return;
    if (!taskFromStore) return;
    if (debouncedTitle !== taskFromStore.title) {
      updateTask(taskId, { title: debouncedTitle.trim() || '无标题任务' });
    }
  }, [debouncedTitle]);

  useEffect(() => {
    if (!taskId || taskId === 'NEW') return;
    if (!taskFromStore) return;
    if (debouncedDesc !== taskFromStore.description) {
      updateTask(taskId, { description: debouncedDesc });
    }
  }, [debouncedDesc]);

  const openPrioritySheet = () => {
    showActionSheet({
      title: '选择优先级',
      message: '设置任务的紧急程度',
      options: priorityOptions.map((o) => ({
        text: o.label,
        icon: o.icon,
        onPress: () => {
          setPriority(o.value);
          updateTask(taskId, { priority: o.value });
        },
      })),
    });
  };

  const openDueDatePicker = () => {
    setDatePickerMode('dueDate');
    setTempDate(dueDate ? new Date(dueDate) : new Date());
    setShowDatePicker(true);
  };

  const handleDueDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    
    if (selectedDate) {
      setTempDate(selectedDate);
      if (Platform.OS === 'android') {
        // Android: 直接显示时间选择器
        setTimeout(() => setShowTimePicker(true), 100);
      }
    }
  };

  const handleDueTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (Platform.OS === 'ios') {
      setShowDatePicker(false);
    }
    
    if (selectedTime) {
      const finalDate = selectedTime.getTime();
      setDueDate(finalDate);
      updateTask(taskId, { dueDate: finalDate });
    }
  };

  const clearDueDate = () => {
    setDueDate(undefined);
    updateTask(taskId, { dueDate: undefined });
  };

  const openReminderPicker = () => {
    setDatePickerMode('reminder');
    setTempDate(remindAt ? new Date(remindAt) : new Date());
    setShowDatePicker(true);
  };

  const handleReminderDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    
    if (selectedDate) {
      setTempDate(selectedDate);
      if (Platform.OS === 'android') {
        // Android: 直接显示时间选择器
        setTimeout(() => setShowTimePicker(true), 100);
      }
    }
  };

  const handleReminderTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (Platform.OS === 'ios') {
      setShowDatePicker(false);
    }
    
    if (selectedTime) {
      const finalDate = selectedTime.getTime();
      setRemindAt(finalDate);
      updateTask(taskId, { remindAt: finalDate });
    }
  };

  const clearReminder = () => {
    setRemindAt(undefined);
    updateTask(taskId, { remindAt: undefined });
  };

  const handleDeleteTask = () => {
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

  const handleAddTag = async () => {
    const tag = newTag.trim();
    if (!tag) return;
    if (tags.includes(tag)) {
      setNewTag('');
      return;
    }
    const newTags = [...tags, tag];
    setTags(newTags);
    await updateTask(taskId, { tags: newTags });
    setNewTag('');
  };

  const handleRemoveTag = async (tag: string) => {
    const newTags = tags.filter((t) => t !== tag);
    setTags(newTags);
    await updateTask(taskId, { tags: newTags });
  };

  const handlePickAttachment = async () => {
    try {
      const res = await FileService.pickFile();
      if (!res) return;
      
      // 立即更新本地状态
      const newAttachment = {
        id: Date.now().toString(),
        uri: res.uri,
        name: res.name,
        mimeType: res.mimeType,
        size: res.size,
        createdAt: Date.now(),
      };
      setAttachments([...attachments, newAttachment]);
      
      // 异步更新 store
      await addAttachment(taskId, {
        uri: res.uri,
        name: res.name,
        mimeType: res.mimeType,
        size: res.size,
      });
      success('附件添加成功');
    } catch (e) {
      error('添加附件失败');
    }
  };

  const handleAddSubtask = async () => {
    const t = newSubtask.trim();
    if (!t) return;
    
    // 立即更新本地状态
    const newSubtaskObj = {
      id: Date.now().toString(),
      title: t,
      completed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setSubtasks([...subtasks, newSubtaskObj]);
    setNewSubtask('');
    
    // 异步更新 store
    await addSubtask(taskId, t);
  };

  const handleSave = () => {
    success('保存成功');
    // 返回详情页
    if (isNewTask) {
      navigation.replace('TaskDetail', { taskId });
    } else {
      navigation.goBack();
    }
  };

  if (!taskFromStore && taskId !== 'NEW') {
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

  const priorityMeta = priorityOptions.find((p) => p.value === priority) || priorityOptions[1];

  return (
    <SafeAreaView className="flex-1">
      <CyberBackground>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {/* Header */}
          <View className="flex-row items-center justify-between px-lg py-md border-b border-glass-hairline">
            <Pressable onPress={() => navigation.goBack()} className="flex-row items-center">
              <Ionicons name="close" size={22} color={COLORS.text.secondary} />
              <Text className="ml-sm text-sm text-text-secondary">取消</Text>
            </Pressable>

            <Text className="text-md font-semibold text-text-primary">
              {isNewTask ? '新建任务' : '编辑任务'}
            </Text>

            <Pressable onPress={handleSave} className="flex-row items-center">
              <Ionicons name="checkmark" size={22} color={COLORS.neon.redDark} />
              <Text className="ml-xs text-sm font-semibold" style={{ color: COLORS.neon.redDark }}>完成</Text>
            </Pressable>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: SPACING.xxl }}
            showsVerticalScrollIndicator={false}
          >
            {/* Title Input */}
            <View className="px-lg pt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">任务标题</Text>
              <GlassCard intensity="medium">
                <View className="px-md py-sm">
                  <TextInput
                    className="text-lg font-semibold text-text-primary p-0"
                    placeholder="输入任务标题"
                    placeholderTextColor={COLORS.text.tertiary}
                    value={title}
                    onChangeText={setTitle}
                    multiline
                    style={{ minHeight: 40 }}
                  />
                </View>
              </GlassCard>
            </View>

            {/* Quick Settings */}
            <View className="px-lg mt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">快捷设置</Text>
              <GlassCard intensity="medium">
                <View className="px-md py-xs">
                  {/* Priority */}
                  <Pressable onPress={openPrioritySheet} className="flex-row items-center py-md">
                    <View className="w-9 h-9 rounded-md items-center justify-center" style={{ backgroundColor: `${priorityMeta.color}22` }}>
                      <Ionicons name={priorityMeta.icon} size={18} color={priorityMeta.color} />
                    </View>
                    <Text className="ml-md flex-1 text-sm text-text-secondary">优先级</Text>
                    <Text className="text-sm mr-sm" style={{ color: priorityMeta.color }}>{priorityMeta.label}</Text>
                    <Ionicons name="chevron-forward" size={16} color={COLORS.text.tertiary} />
                  </Pressable>

                  <View className="h-px bg-glass-hairline" />

                  {/* Due Date */}
                  <View className="flex-row items-center py-md">
                    <View className="w-9 h-9 rounded-md items-center justify-center bg-glass-surfaceHover">
                      <Ionicons name="calendar" size={18} color={COLORS.text.tertiary} />
                    </View>
                    <Text className="ml-md flex-1 text-sm text-text-secondary">截止日期</Text>
                    <View className="flex-row items-center gap-sm">
                      <Pressable onPress={openDueDatePicker}>
                        <Text className="text-sm text-text-primary">
                          {dueDate ? format(dueDate, 'MM月dd日 HH:mm', { locale: zhCN }) : '未设置'}
                        </Text>
                      </Pressable>
                      {dueDate && (
                        <Pressable onPress={clearDueDate} className="p-xs">
                          <Ionicons name="close-circle" size={18} color={COLORS.text.tertiary} />
                        </Pressable>
                      )}
                    </View>
                  </View>

                  <View className="h-px bg-glass-hairline" />

                  {/* Reminder */}
                  <View className="flex-row items-center py-md">
                    <View className="w-9 h-9 rounded-md items-center justify-center bg-glass-surfaceHover">
                      <Ionicons name="notifications" size={18} color={COLORS.text.tertiary} />
                    </View>
                    <Text className="ml-md flex-1 text-sm text-text-secondary">提醒</Text>
                    <View className="flex-row items-center gap-sm">
                      <Pressable onPress={openReminderPicker}>
                        <Text className="text-sm text-text-primary">
                          {remindAt ? format(remindAt, 'MM月dd日 HH:mm', { locale: zhCN }) : '未设置'}
                        </Text>
                      </Pressable>
                      {remindAt && (
                        <Pressable onPress={clearReminder} className="p-xs">
                          <Ionicons name="close-circle" size={18} color={COLORS.text.tertiary} />
                        </Pressable>
                      )}
                    </View>
                  </View>

                  <View className="h-px bg-glass-hairline" />

                  {/* Complete Status */}
                  <Pressable 
                    onPress={() => {
                      setCompleted(!completed);
                      toggleCompleted(taskId);
                    }} 
                    className="flex-row items-center py-md"
                  >
                    <View
                      className="w-9 h-9 rounded-md items-center justify-center"
                      style={{ backgroundColor: completed ? 'rgba(0, 230, 118, 0.15)' : 'rgba(255, 255, 255, 0.05)' }}
                    >
                      <Ionicons
                        name={completed ? 'checkmark-circle' : 'ellipse-outline'}
                        size={18}
                        color={completed ? COLORS.success : COLORS.text.tertiary}
                      />
                    </View>
                    <Text className="ml-md flex-1 text-sm text-text-secondary">完成状态</Text>
                    <Text className="text-sm mr-sm" style={{ color: completed ? COLORS.success : COLORS.text.tertiary }}>
                      {completed ? '已完成' : '未完成'}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={COLORS.text.tertiary} />
                  </Pressable>
                </View>
              </GlassCard>
            </View>

            {/* Description */}
            <View className="px-lg mt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">任务描述</Text>
              <RichTextEditor content={description} onChangeText={setDescription} placeholder="输入详细描述..." />
            </View>

            {/* Tags */}
            <View className="px-lg mt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">标签</Text>
              <GlassCard intensity="medium">
                <View className="px-md py-sm">
                  {tags.length > 0 ? (
                    <View className="flex-row flex-wrap gap-xs mb-sm">
                      {tags.map((tag) => (
                        <Pressable
                          key={tag}
                          onPress={() => handleRemoveTag(tag)}
                          className="flex-row items-center px-sm py-xs rounded-md border border-glass-hairline bg-bg-tertiary"
                        >
                          <Ionicons name="pricetag" size={12} color={COLORS.text.tertiary} />
                          <Text className="ml-xs text-xs text-text-secondary">{tag}</Text>
                          <Ionicons name="close" size={12} color={COLORS.text.tertiary} style={{ marginLeft: 6 }} />
                        </Pressable>
                      ))}
                    </View>
                  ) : null}

                  <View className="flex-row items-center bg-bg-tertiary rounded-md border border-glass-hairline px-md py-sm">
                    <Ionicons name="add" size={16} color={COLORS.text.tertiary} />
                    <TextInput
                      className="flex-1 ml-sm text-sm text-text-primary p-0"
                      placeholder="添加标签（回车确认）"
                      placeholderTextColor={COLORS.text.tertiary}
                      value={newTag}
                      onChangeText={setNewTag}
                      onSubmitEditing={handleAddTag}
                      returnKeyType="done"
                    />
                    {newTag.trim() ? (
                      <Pressable onPress={handleAddTag}>
                        <Ionicons name="checkmark" size={18} color={COLORS.neon.redDark} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </GlassCard>
            </View>

            {/* Subtasks */}
            <View className="px-lg mt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">子任务</Text>
              <GlassCard intensity="medium">
                <View className="px-md py-sm">
                  {subtasks.length > 0 ? (
                    <View className="gap-xs mb-sm">
                      {subtasks.map((s) => (
                        <View key={s.id} className="flex-row items-center">
                          <Pressable
                            onPress={() => {
                              // 立即更新本地状态
                              setSubtasks(subtasks.map((sub) => 
                                sub.id === s.id ? { ...sub, completed: !sub.completed } : sub
                              ));
                              // 异步更新 store
                              toggleSubtask(taskId, s.id);
                            }}
                            className="w-7 h-7 rounded-md border items-center justify-center"
                            style={{
                              borderColor: s.completed ? COLORS.success : COLORS.glass.hairline,
                              backgroundColor: s.completed ? 'rgba(0, 230, 118, 0.15)' : 'transparent',
                            }}
                          >
                            {s.completed && <Ionicons name="checkmark" size={14} color={COLORS.success} />}
                          </Pressable>
                          <Text className={s.completed ? 'ml-sm flex-1 text-sm text-text-tertiary line-through' : 'ml-sm flex-1 text-sm text-text-primary'}>
                            {s.title}
                          </Text>
                          <Pressable 
                            onPress={() => {
                              // 立即更新本地状态
                              setSubtasks(subtasks.filter((sub) => sub.id !== s.id));
                              // 异步更新 store
                              deleteSubtask(taskId, s.id);
                            }} 
                            className="p-xs"
                          >
                            <Ionicons name="trash-outline" size={16} color={COLORS.text.tertiary} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  <View className="flex-row items-center bg-bg-tertiary rounded-md border border-glass-hairline px-md py-sm">
                    <Ionicons name="add" size={16} color={COLORS.text.tertiary} />
                    <TextInput
                      className="flex-1 ml-sm text-sm text-text-primary p-0"
                      placeholder="添加子任务（回车确认）"
                      placeholderTextColor={COLORS.text.tertiary}
                      value={newSubtask}
                      onChangeText={setNewSubtask}
                      onSubmitEditing={handleAddSubtask}
                      returnKeyType="done"
                    />
                    {newSubtask.trim() ? (
                      <Pressable onPress={handleAddSubtask}>
                        <Ionicons name="checkmark" size={18} color={COLORS.neon.redDark} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </GlassCard>
            </View>

            {/* Attachments */}
            <View className="px-lg mt-lg">
              <Text className="text-xs text-text-tertiary tracking-widest mb-sm">附件</Text>
              <GlassCard intensity="medium">
                <View className="px-md py-sm">
                  <Pressable
                    onPress={handlePickAttachment}
                    className="flex-row items-center justify-center py-md rounded-md border border-dashed border-glass-border"
                  >
                    <Ionicons name="attach" size={18} color={COLORS.text.tertiary} />
                    <Text className="ml-sm text-sm text-text-secondary">点击添加附件</Text>
                  </Pressable>

                  {attachments.length > 0 ? (
                    <View className="mt-sm gap-xs">
                      {attachments.map((a) => (
                        <View
                          key={a.id}
                          className="flex-row items-center px-md py-sm rounded-md bg-bg-tertiary border border-glass-hairline"
                        >
                          <Ionicons name="document-attach" size={18} color={COLORS.text.tertiary} />
                          <Text className="ml-sm flex-1 text-sm text-text-primary" numberOfLines={1}>{a.name}</Text>
                          <Pressable 
                            onPress={() => {
                              // 立即更新本地状态
                              setAttachments(attachments.filter((att) => att.id !== a.id));
                              // 异步更新 store
                              removeAttachment(taskId, a.id);
                            }} 
                            className="p-xs"
                          >
                            <Ionicons name="close-circle" size={18} color={COLORS.text.tertiary} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </GlassCard>
            </View>

            {/* Danger Zone */}
            {!isNewTask && (
              <View className="px-lg mt-xl">
                <Pressable
                  onPress={handleDeleteTask}
                  className="flex-row items-center justify-center py-md rounded-md border border-neon-red/30"
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.neon.red} />
                  <Text className="ml-sm text-sm font-medium" style={{ color: COLORS.neon.red }}>删除此任务</Text>
                </Pressable>
              </View>
            )}

            {/* Meta */}
            {taskFromStore && (
              <View className="px-lg mt-xl">
                <Text className="text-xs text-text-tertiary text-center">
                  创建于 {format(taskFromStore.createdAt, 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                </Text>
              </View>
            )}
          </ScrollView>

          {/* ActionSheet */}
          <ActionSheet
            visible={actionSheet.visible}
            title={actionSheet.title}
            message={actionSheet.message}
            options={actionSheet.options}
            onCancel={hideActionSheet}
          />

          {/* Date Time Picker */}
          {Platform.OS === 'ios' ? (
            // iOS: Modal with date and time in one view
            <Modal
              visible={showDatePicker}
              transparent
              animationType="slide"
              onRequestClose={() => setShowDatePicker(false)}
            >
              <Pressable 
                className="flex-1 justify-end bg-black/50"
                onPress={() => setShowDatePicker(false)}
              >
                <Pressable onPress={(e) => e.stopPropagation()}>
                  <View className="bg-bg-secondary rounded-t-3xl">
                    <View className="flex-row items-center justify-between px-lg py-md border-b border-glass-hairline">
                      <Pressable onPress={() => setShowDatePicker(false)}>
                        <Text className="text-base text-text-secondary">取消</Text>
                      </Pressable>
                      <Text className="text-base font-semibold text-text-primary">
                        选择{datePickerMode === 'dueDate' ? '截止' : '提醒'}时间
                      </Text>
                      <Pressable 
                        onPress={() => {
                          const finalDate = tempDate.getTime();
                          if (datePickerMode === 'dueDate') {
                            setDueDate(finalDate);
                            updateTask(taskId, { dueDate: finalDate });
                          } else {
                            setRemindAt(finalDate);
                            updateTask(taskId, { remindAt: finalDate });
                          }
                          setShowDatePicker(false);
                        }}
                      >
                        <Text className="text-base font-semibold" style={{ color: COLORS.neon.redDark }}>
                          确定
                        </Text>
                      </Pressable>
                    </View>
                    <DateTimePicker
                      value={tempDate}
                      mode="datetime"
                      display="spinner"
                      onChange={(event, date) => date && setTempDate(date)}
                      textColor={COLORS.text.primary}
                      locale="zh-CN"
                    />
                    <View className="h-8" />
                  </View>
                </Pressable>
              </Pressable>
            </Modal>
          ) : (
            // Android: Separate date and time pickers
            <>
              {showDatePicker && (
                <DateTimePicker
                  value={tempDate}
                  mode="date"
                  display="default"
                  onChange={datePickerMode === 'dueDate' ? handleDueDateChange : handleReminderDateChange}
                />
              )}
              {showTimePicker && (
                <DateTimePicker
                  value={tempDate}
                  mode="time"
                  display="default"
                  onChange={datePickerMode === 'dueDate' ? handleDueTimeChange : handleReminderTimeChange}
                />
              )}
            </>
          )}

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
        </KeyboardAvoidingView>
      </CyberBackground>
    </SafeAreaView>
  );
};
