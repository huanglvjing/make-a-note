/**
 * 设置模块状态管理
 * Settings Module State Management
 */

import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import {
  AppSettings,
  CanvasDrawing,
  DrawingPath,
  DEFAULT_SETTINGS,
} from '../types';
import { AsyncStorageService } from '../../../services/storage';
import { STORAGE_KEYS } from '../../../constants';

/**
 * 设置状态接口
 */
interface SettingsState {
  // 应用设置
  settings: AppSettings;
  
  // 画布绘图
  drawings: CanvasDrawing[];
  
  // 加载状态
  isLoading: boolean;
  
  // 设置操作
  loadSettings: () => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
  
  // 画布操作
  loadDrawings: () => Promise<void>;
  createDrawing: (title?: string) => Promise<CanvasDrawing>;
  updateDrawing: (id: string, updates: Partial<CanvasDrawing>) => Promise<void>;
  deleteDrawing: (id: string) => Promise<void>;
  getDrawingById: (id: string) => CanvasDrawing | undefined;
}

/**
 * 保存设置
 */
const saveSettings = async (settings: AppSettings) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.SETTINGS, settings);
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
};

/**
 * 保存画布
 */
const saveDrawings = async (drawings: CanvasDrawing[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.CANVAS_DRAWINGS, drawings);
  } catch (error) {
    console.error('Failed to save drawings:', error);
  }
};

/**
 * 设置 Store
 */
export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  drawings: [],
  isLoading: false,

  /**
   * 加载设置
   */
  loadSettings: async () => {
    set({ isLoading: true });
    try {
      const settings = await AsyncStorageService.getItem<AppSettings>(STORAGE_KEYS.SETTINGS);
      if (settings) {
        set({ settings: { ...DEFAULT_SETTINGS, ...settings } });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * 更新设置
   */
  updateSettings: async (updates) => {
    const newSettings = { ...get().settings, ...updates };
    set({ settings: newSettings });
    await saveSettings(newSettings);
  },

  /**
   * 重置设置
   */
  resetSettings: async () => {
    set({ settings: DEFAULT_SETTINGS });
    await saveSettings(DEFAULT_SETTINGS);
  },

  /**
   * 加载画布
   */
  loadDrawings: async () => {
    try {
      const drawings = await AsyncStorageService.getItem<CanvasDrawing[]>(STORAGE_KEYS.CANVAS_DRAWINGS);
      if (drawings) {
        set({ drawings });
      }
    } catch (error) {
      console.error('Failed to load drawings:', error);
    }
  },

  /**
   * 创建画布
   */
  createDrawing: async (title = '未命名画布') => {
    const now = Date.now();
    const newDrawing: CanvasDrawing = {
      id: uuidv4(),
      title,
      paths: [],
      width: 0,
      height: 0,
      backgroundColor: '#0A0A0F',
      createdAt: now,
      updatedAt: now,
    };

    const drawings = [...get().drawings, newDrawing];
    set({ drawings });
    await saveDrawings(drawings);
    return newDrawing;
  },

  /**
   * 更新画布
   */
  updateDrawing: async (id, updates) => {
    const drawings = get().drawings.map((drawing) =>
      drawing.id === id
        ? { ...drawing, ...updates, updatedAt: Date.now() }
        : drawing
    );
    set({ drawings });
    await saveDrawings(drawings);
  },

  /**
   * 删除画布
   */
  deleteDrawing: async (id) => {
    const drawings = get().drawings.filter((drawing) => drawing.id !== id);
    set({ drawings });
    await saveDrawings(drawings);
  },

  /**
   * 获取画布
   */
  getDrawingById: (id) => {
    return get().drawings.find((drawing) => drawing.id === id);
  },
}));
