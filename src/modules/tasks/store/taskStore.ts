/**
 * 任务状态管理
 * Task State Management with Zustand
 */

import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { AsyncStorageService } from '../../../services/storage';
import { NotificationService } from '../../../services/notifications';
import { STORAGE_KEYS } from '../../../constants';
import type {
  Subtask,
  Task,
  TaskAttachment,
  TaskFilter,
  TaskPriority,
  TaskSortMode,
  TaskView,
} from '../types';

interface TaskState {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;

  filter: TaskFilter;

  loadTasks: () => Promise<void>;
  createTask: (params: { title: string; openInDetail?: boolean }) => Promise<Task>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleCompleted: (id: string) => Promise<void>;

  addAttachment: (taskId: string, attachment: Omit<TaskAttachment, 'id' | 'createdAt'>) => Promise<void>;
  removeAttachment: (taskId: string, attachmentId: string) => Promise<void>;

  addSubtask: (taskId: string, title: string) => Promise<void>;
  toggleSubtask: (taskId: string, subtaskId: string) => Promise<void>;
  deleteSubtask: (taskId: string, subtaskId: string) => Promise<void>;

  setFilter: (filter: Partial<TaskFilter>) => void;
  setView: (view: TaskView, selectedTag?: string) => void;
  setSortMode: (sortMode: TaskSortMode) => void;

  reorderTasks: (reorderedTasks: Task[]) => Promise<void>;

  getTaskById: (id: string) => Task | undefined;
  getAllTags: () => string[];
  getFilteredTasks: () => Task[];
  checkOverdueTasks: () => Promise<void>;
}

const saveToStorage = async (tasks: Task[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.TASKS, tasks);
  } catch (error) {
    console.error('Failed to save tasks:', error);
  }
};

const normalizePriority = (priority?: string): TaskPriority => {
  if (priority === 'high' || priority === 'medium' || priority === 'low') return priority;
  return 'medium';
};

const loadFromStorage = async (): Promise<Task[]> => {
  try {
    const tasks = await AsyncStorageService.getItem<any[]>(STORAGE_KEYS.TASKS);
    if (!tasks) return [];

    // 数据迁移/归一化（防止旧字段缺失）
    const migrated: Task[] = tasks.map((t) => {
      const now = Date.now();
      return {
        id: t.id || uuidv4(),
        title: t.title || '无标题任务',
        description: typeof t.description === 'string' ? t.description : '',
        priority: normalizePriority(t.priority),
        dueDate: typeof t.dueDate === 'number' ? t.dueDate : undefined,
        remindAt: typeof t.remindAt === 'number' ? t.remindAt : undefined,
        tags: Array.isArray(t.tags) ? t.tags.filter(Boolean) : [],
        attachments: Array.isArray(t.attachments) ? t.attachments : [],
        subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
        completed: Boolean(t.completed),
        completedAt: typeof t.completedAt === 'number' ? t.completedAt : undefined,
        displayOrder: typeof t.displayOrder === 'number' ? t.displayOrder : undefined,
        createdAt: typeof t.createdAt === 'number' ? t.createdAt : now,
        updatedAt: typeof t.updatedAt === 'number' ? t.updatedAt : now,
      };
    });

    return migrated;
  } catch (error) {
    console.error('Failed to load tasks:', error);
    return [];
  }
};

const startOfDay = (ts: number) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const isSameDay = (a: number, b: number) => startOfDay(a) === startOfDay(b);

const computeSmartWeight = (task: Task, now: number) => {
  const priorityScore = task.priority === 'high' ? 3 : task.priority === 'medium' ? 2 : 1;
  const hasReminder = Boolean(task.remindAt);
  const isOverdue = Boolean(task.dueDate && task.dueDate < now && !task.completed);
  const isDueSoon = Boolean(task.dueDate && task.dueDate >= now && task.dueDate <= now + 24 * 60 * 60 * 1000 && !task.completed);
  const weight = priorityScore * 3 + (isDueSoon ? 2 : 0) + (isOverdue ? 4 : 0) + (hasReminder ? 1 : 0);
  return weight;
};

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  isLoading: false,
  error: null,

  filter: {
    searchQuery: '',
    view: 'all',
    selectedTag: undefined,
    sortMode: 'smart',
  },

  loadTasks: async () => {
    set({ isLoading: true, error: null });
    try {
      const tasks = await loadFromStorage();
      set({ tasks, isLoading: false });
      
      // 请求通知权限
      NotificationService.requestPermissions().catch(console.error);
      
      // 检查逾期任务（延迟执行，避免阻塞加载）
      setTimeout(() => {
        get().checkOverdueTasks().catch(console.error);
      }, 2000);
    } catch (error) {
      set({ error: 'Failed to load tasks', isLoading: false });
    }
  },

  createTask: async ({ title }) => {
    const now = Date.now();
    const cleanTitle = title.trim() || '无标题任务';
    const newTask: Task = {
      id: uuidv4(),
      title: cleanTitle,
      description: '',
      priority: 'medium',
      tags: [],
      attachments: [],
      subtasks: [],
      completed: false,
      createdAt: now,
      updatedAt: now,
    };

    const tasks = [...get().tasks, newTask];
    set({ tasks });
    await saveToStorage(tasks);
    return newTask;
  },

  updateTask: async (id, updates) => {
    const oldTask = get().tasks.find((t) => t.id === id);
    if (!oldTask) return;

    // 处理提醒通知
    let reminderNotificationId = oldTask.reminderNotificationId;
    
    // 如果更新了提醒时间
    if ('remindAt' in updates) {
      // 取消旧的提醒通知
      if (reminderNotificationId) {
        try {
          await NotificationService.cancelNotification(reminderNotificationId);
        } catch (error) {
          console.log('取消旧通知失败:', error);
        }
      }

      // 设置新的提醒通知
      if (updates.remindAt && updates.remindAt > Date.now()) {
        try {
          const notificationId = await NotificationService.scheduleTaskReminder(
            oldTask.title,
            updates.remindAt
          );
          reminderNotificationId = notificationId;
        } catch (error) {
          console.log('设置提醒通知失败:', error);
          reminderNotificationId = undefined;
        }
      } else {
        reminderNotificationId = undefined;
      }
    }

    const tasks = get().tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            ...updates,
            title: (updates.title ?? t.title ?? '无标题任务') || '无标题任务',
            priority: updates.priority ? normalizePriority(updates.priority as any) : t.priority,
            reminderNotificationId,
            updatedAt: Date.now(),
          }
        : t
    );
    set({ tasks });
    await saveToStorage(tasks);
  },

  deleteTask: async (id) => {
    const tasks = get().tasks.filter((t) => t.id !== id);
    set({ tasks });
    await saveToStorage(tasks);
  },

  toggleCompleted: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const now = Date.now();
    const willBeCompleted = !task.completed;
    
    await get().updateTask(id, {
      completed: willBeCompleted,
      completedAt: willBeCompleted ? now : undefined,
    });

    // 发送完成通知
    if (willBeCompleted) {
      NotificationService.notifyTaskCompleted(task.title).catch(console.error);
    }
  },

  addAttachment: async (taskId, attachment) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;

    const now = Date.now();
    const newAttachment: TaskAttachment = {
      id: uuidv4(),
      createdAt: now,
      ...attachment,
    };

    await get().updateTask(taskId, {
      attachments: [...task.attachments, newAttachment],
    });
  },

  removeAttachment: async (taskId, attachmentId) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;
    await get().updateTask(taskId, {
      attachments: task.attachments.filter((a) => a.id !== attachmentId),
    });
  },

  addSubtask: async (taskId, title) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;
    const now = Date.now();
    const newSubtask: Subtask = {
      id: uuidv4(),
      title: title.trim() || '未命名子任务',
      completed: false,
      createdAt: now,
      updatedAt: now,
    };
    await get().updateTask(taskId, {
      subtasks: [...task.subtasks, newSubtask],
    });
  },

  toggleSubtask: async (taskId, subtaskId) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;
    const subtasks = task.subtasks.map((s) =>
      s.id === subtaskId ? { ...s, completed: !s.completed, updatedAt: Date.now() } : s
    );
    await get().updateTask(taskId, { subtasks });
  },

  deleteSubtask: async (taskId, subtaskId) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;
    await get().updateTask(taskId, {
      subtasks: task.subtasks.filter((s) => s.id !== subtaskId),
    });
  },

  setFilter: (filter) => {
    set({ filter: { ...get().filter, ...filter } });
  },

  setView: (view, selectedTag) => {
    set({
      filter: {
        ...get().filter,
        view,
        selectedTag: view === 'tag' ? selectedTag : undefined,
      },
    });
  },

  setSortMode: (sortMode) => {
    set({ filter: { ...get().filter, sortMode } });
  },

  reorderTasks: async (reorderedTasks) => {
    const all = get().tasks;
    const reorderedIds = new Set(reorderedTasks.map((t) => t.id));
    const other = all.filter((t) => !reorderedIds.has(t.id));
    const updatedReordered = reorderedTasks.map((t, idx) => ({
      ...t,
      displayOrder: idx,
      updatedAt: Date.now(),
    }));
    const tasks = [...other, ...updatedReordered];
    set({ tasks });
    await saveToStorage(tasks);
  },

  checkOverdueTasks: async () => {
    const now = Date.now();
    const tasks = get().tasks;
    
    for (const task of tasks) {
      if (!task.completed && task.dueDate && task.dueDate < now) {
        // 检查是否已经通知过（简单检查：如果逾期超过1小时才再次通知）
        const overdueHours = (now - task.dueDate) / (1000 * 60 * 60);
        if (overdueHours < 24) { // 只在逾期24小时内通知一次
          await NotificationService.notifyTaskOverdue(task.title);
        }
      }
    }
  },

  getTaskById: (id) => get().tasks.find((t) => t.id === id),

  getAllTags: () => {
    const setTags = new Set<string>();
    get().tasks.forEach((t) => t.tags.forEach((tag) => setTags.add(tag)));
    return Array.from(setTags).sort((a, b) => a.localeCompare(b));
  },

  getFilteredTasks: () => {
    const { tasks, filter } = get();
    const now = Date.now();
    const todayStart = startOfDay(now);
    const tomorrowStart = todayStart + 24 * 60 * 60 * 1000;

    let list = [...tasks];

    // view filter
    if (filter.view === 'completed') {
      list = list.filter((t) => t.completed);
    } else if (filter.view === 'overdue') {
      list = list.filter((t) => Boolean(t.dueDate && t.dueDate < now && !t.completed));
    } else if (filter.view === 'today') {
      list = list.filter((t) => Boolean(t.dueDate && isSameDay(t.dueDate, now) && !t.completed));
    } else if (filter.view === 'upcoming') {
      list = list.filter((t) => Boolean(t.dueDate && t.dueDate >= tomorrowStart && !t.completed));
    } else if (filter.view === 'tag' && filter.selectedTag) {
      list = list.filter((t) => t.tags.includes(filter.selectedTag!));
    } else if (filter.view === 'noDueDate') {
      // 筛选无截止日期的未完成任务
      list = list.filter((t) => !t.dueDate && !t.completed);
    } else {
      // all
      list = list;
    }

    // search filter
    if (filter.searchQuery.trim()) {
      const q = filter.searchQuery.trim().toLowerCase();
      list = list.filter((t) => {
        if (t.title.toLowerCase().includes(q)) return true;
        if (t.description.toLowerCase().includes(q)) return true;
        if (t.tags.some((tag) => tag.toLowerCase().includes(q))) return true;
        return t.subtasks.some((s) => s.title.toLowerCase().includes(q));
      });
    }

    const sortMode = filter.sortMode || 'smart';

    // 手动排序模式
    if (sortMode === 'manual') {
      list.sort((a, b) => {
        const ao = a.displayOrder ?? Number.MAX_SAFE_INTEGER;
        const bo = b.displayOrder ?? Number.MAX_SAFE_INTEGER;
        if (ao !== bo) return ao - bo;
        return a.createdAt - b.createdAt;
      });
      return list;
    }

    // 优先级分数（高 > 中 > 低）
    const priorityScore = (p: TaskPriority) => (p === 'high' ? 3 : p === 'medium' ? 2 : 1);

    // 默认智能排序规则：
    // 1. 未完成在前，已完成在后
    // 2. 未完成任务内部：按优先级（高→中→低），同优先级按截止日期正序
    // 3. 没有截止日期的任务放最后

    if (sortMode === 'smart') {
      list.sort((a, b) => {
        // 1. 完成状态：未完成在前
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }

        // 已完成任务：按完成时间倒序
        if (a.completed && b.completed) {
          return (b.completedAt ?? 0) - (a.completedAt ?? 0);
        }

        // 2. 未完成任务的排序规则
        // 先按优先级排序（高→中→低）
        const pa = priorityScore(a.priority);
        const pb = priorityScore(b.priority);
        if (pa !== pb) {
          return pb - pa; // 高优先级在前
        }

        // 同优先级：有截止日期的在前，无截止日期的在后
        const aHasDue = a.dueDate !== undefined;
        const bHasDue = b.dueDate !== undefined;
        if (aHasDue !== bHasDue) {
          return aHasDue ? -1 : 1; // 有截止日期在前
        }

        // 都有截止日期：按日期正序（越近越前）
        if (aHasDue && bHasDue) {
          return a.dueDate! - b.dueDate!;
        }

        // 都没有截止日期：按创建时间倒序
        return b.createdAt - a.createdAt;
      });
      return list;
    }

    // 其他排序模式
    if (sortMode === 'priority') {
      list.sort((a, b) => priorityScore(b.priority) - priorityScore(a.priority));
    } else if (sortMode === 'dueDate') {
      list.sort((a, b) => {
        const ad = a.dueDate ?? Number.MAX_SAFE_INTEGER;
        const bd = b.dueDate ?? Number.MAX_SAFE_INTEGER;
        return ad - bd;
      });
    } else if (sortMode === 'createdAt') {
      list.sort((a, b) => b.createdAt - a.createdAt);
    } else if (sortMode === 'completed') {
      list.sort((a, b) => Number(a.completed) - Number(b.completed));
    }

    // 非完成视图下：已完成任务放最后
    if (filter.view !== 'completed') {
      const uncompleted = list.filter((t) => !t.completed);
      const completed = list.filter((t) => t.completed);
      list = [...uncompleted, ...completed];
    }

    return list;
  },
}));

