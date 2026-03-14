/**
 * 片段状态管理
 * Fragment Store - Inner Space State Management
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { STORAGE_KEYS } from '../../../constants/storageKeys';
import {
  Fragment,
  FragmentFilter,
  FragmentSortBy,
  SortDirection,
  FragmentState,
  FragmentStats,
} from '../types';

/**
 * 保存片段到本地存储
 */
const saveFragments = async (fragments: Fragment[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.FRAGMENTS, JSON.stringify(fragments));
  } catch (error) {
    console.error('Failed to save fragments:', error);
  }
};

/**
 * 从本地存储加载片段
 */
const loadFragmentsFromStorage = async (): Promise<Fragment[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.FRAGMENTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load fragments:', error);
    return [];
  }
};

/**
 * 片段 Store
 */
export const useFragmentStore = create<FragmentState>((set, get) => ({
  fragments: [],
  filter: {
    type: 'all',
    mood: 'all',
    searchQuery: '',
    isFavorite: undefined,
  },
  sortBy: 'createdAt',
  sortDirection: 'desc',
  isLoading: false,

  /**
   * 加载片段
   */
  loadFragments: async () => {
    set({ isLoading: true });
    try {
      const fragments = await loadFragmentsFromStorage();
      set({ fragments, isLoading: false });
    } catch (error) {
      console.error('Load fragments error:', error);
      set({ isLoading: false });
    }
  },

  /**
   * 创建片段
   */
  createFragment: async (data) => {
    const now = Date.now();
    const newFragment: Fragment = {
      ...data,
      id: uuidv4(),
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };

    const fragments = [newFragment, ...get().fragments];
    set({ fragments });
    await saveFragments(fragments);
    return newFragment;
  },

  /**
   * 更新片段
   */
  updateFragment: async (id, updates) => {
    const fragments = get().fragments.map((fragment) =>
      fragment.id === id
        ? { ...fragment, ...updates, updatedAt: Date.now() }
        : fragment
    );
    set({ fragments });
    await saveFragments(fragments);
  },

  /**
   * 删除片段
   */
  deleteFragment: async (id) => {
    const fragments = get().fragments.filter((f) => f.id !== id);
    set({ fragments });
    await saveFragments(fragments);
  },

  /**
   * 切换收藏
   */
  toggleFavorite: async (id) => {
    const fragments = get().fragments.map((fragment) =>
      fragment.id === id
        ? { ...fragment, isFavorite: !fragment.isFavorite, updatedAt: Date.now() }
        : fragment
    );
    set({ fragments });
    await saveFragments(fragments);
  },

  /**
   * 设置筛选条件
   */
  setFilter: (filter) => {
    set((state) => ({
      filter: { ...state.filter, ...filter },
    }));
  },

  /**
   * 设置排序方式
   */
  setSortBy: (sortBy) => {
    set({ sortBy });
  },

  /**
   * 设置排序方向
   */
  setSortDirection: (direction) => {
    set({ sortDirection: direction });
  },

  /**
   * 获取筛选后的片段
   */
  getFilteredFragments: () => {
    const { fragments, filter, sortBy, sortDirection } = get();

    let result = [...fragments];

    // 类型筛选
    if (filter.type && filter.type !== 'all') {
      result = result.filter((f) => f.type === filter.type);
    }

    // 心情筛选
    if (filter.mood && filter.mood !== 'all') {
      result = result.filter((f) => f.mood === filter.mood);
    }

    // 搜索筛选
    if (filter.searchQuery) {
      const query = filter.searchQuery.toLowerCase();
      result = result.filter(
        (f) =>
          f.content.toLowerCase().includes(query) ||
          f.source?.toLowerCase().includes(query) ||
          f.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    // 收藏筛选
    if (filter.isFavorite !== undefined) {
      result = result.filter((f) => f.isFavorite === filter.isFavorite);
    }

    // 日期范围筛选
    if (filter.dateRange) {
      result = result.filter(
        (f) =>
          f.createdAt >= filter.dateRange!.start &&
          f.createdAt <= filter.dateRange!.end
      );
    }

    // 排序
    result.sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      return sortDirection === 'desc' ? bValue - aValue : aValue - bValue;
    });

    return result;
  },

  /**
   * 根据 ID 获取片段
   */
  getFragmentById: (id) => {
    return get().fragments.find((f) => f.id === id);
  },

  /**
   * 获取统计数据
   */
  getStats: (): FragmentStats => {
    const { fragments } = get();
    const now = Date.now();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStart = today.getTime();

    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekStartTime = weekStart.getTime();

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthStartTime = monthStart.getTime();

    return {
      total: fragments.length,
      thoughts: fragments.filter((f) => f.type === 'thought').length,
      quotes: fragments.filter((f) => f.type === 'quote').length,
      moments: fragments.filter((f) => f.type === 'moment').length,
      favorites: fragments.filter((f) => f.isFavorite).length,
      todayCount: fragments.filter((f) => f.createdAt >= todayStart).length,
      thisWeekCount: fragments.filter((f) => f.createdAt >= weekStartTime).length,
      thisMonthCount: fragments.filter((f) => f.createdAt >= monthStartTime).length,
    };
  },
}));
