/**
 * 任务类型定义
 * Task Types
 */

export type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskAttachment {
  id: string;
  uri: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: number;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate?: number;
  remindAt?: number;
  reminderNotificationId?: string; // 提醒通知ID
  tags: string[];
  attachments: TaskAttachment[];
  subtasks: Subtask[];
  completed: boolean;
  completedAt?: number;
  displayOrder?: number;
  createdAt: number;
  updatedAt: number;
}

export type TaskView = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed' | 'tag' | 'noDueDate';

export type TaskSortMode = 'smart' | 'manual' | 'priority' | 'dueDate' | 'createdAt' | 'completed';

export interface TaskFilter {
  searchQuery: string;
  view: TaskView;
  selectedTag?: string;
  sortMode: TaskSortMode;
}

