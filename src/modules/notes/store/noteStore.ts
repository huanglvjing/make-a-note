/**
 * 笔记状态管理
 * Note State Management with Zustand
 */

import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { Note, NoteFilter, SortDirection, SortType, Block, BlockType } from '../types/note.types';
import { AsyncStorageService } from '../../../services/storage';
import { STORAGE_KEYS } from '../../../constants';

/**
 * 笔记状态接口
 */
interface NoteState {
  // 数据
  notes: Note[];
  isLoading: boolean;
  error: string | null;
  
  // 筛选条件
  filter: NoteFilter;
  
  // 操作方法
  loadNotes: () => Promise<void>;
  createNote: (parentId?: string | null) => Promise<Note>;
  updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  togglePin: (id: string) => Promise<void>;
  
  // 块操作方法
  addBlock: (noteId: string, type: BlockType, position?: number, pageId?: string) => Promise<Block>;
  updateBlock: (noteId: string, blockId: string, content: string) => Promise<void>;
  deleteBlock: (noteId: string, blockId: string) => Promise<void>;
  reorderBlocks: (noteId: string, blocks: Block[]) => Promise<void>;
  
  // 拖拽排序方法
  reorderNotes: (parentId: string | null, reorderedNotes: Note[]) => Promise<void>;
  moveSubPageToNote: (subPageId: string, targetNoteId: string, position?: number) => Promise<void>;
  
  // 筛选方法
  setFilter: (filter: Partial<NoteFilter>) => void;
  clearFilter: () => void;
  
  // 工具方法
  getNoteById: (id: string) => Note | undefined;
  getChildNotes: (parentId: string | null) => Note[];
  getFilteredNotes: () => Note[];
}

/**
 * 保存到本地存储
 */
const saveToStorage = async (notes: Note[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.NOTES, notes);
  } catch (error) {
    console.error('Failed to save notes:', error);
  }
};

/**
 * 从本地存储加载（带数据迁移）
 */
const loadFromStorage = async (): Promise<Note[]> => {
  try {
    const notes = await AsyncStorageService.getItem<any[]>(STORAGE_KEYS.NOTES);
    if (!notes) return [];
    
    // 数据迁移：将旧的 content 字段迁移到 blocks
    const migratedNotes = notes.map((note) => {
      if (!note.blocks && note.content !== undefined) {
        // 旧数据结构，需要迁移
        return {
          ...note,
          blocks: [
            {
              id: uuidv4(),
              type: 'text' as BlockType,
              content: note.content || '',
              order: 0,
            },
          ],
        };
      }
      return note;
    });
    
    return migratedNotes as Note[];
  } catch (error) {
    console.error('Failed to load notes:', error);
    return [];
  }
};

/**
 * 笔记 Store
 */
export const useNoteStore = create<NoteState>((set, get) => ({
  // 初始状态
  notes: [],
  isLoading: false,
  error: null,
  filter: {
    searchQuery: '',
    tags: [],
    favoriteOnly: false,
    sortBy: 'updatedAt',
    sortDirection: 'desc',
  },

  /**
   * 加载笔记
   */
  loadNotes: async () => {
    set({ isLoading: true, error: null });
    try {
      const notes = await loadFromStorage();
      set({ notes, isLoading: false });
    } catch (error) {
      set({ error: 'Failed to load notes', isLoading: false });
    }
  },

  /**
   * 创建笔记
   */
  createNote: async (parentId = null) => {
    const now = Date.now();
    const newNote: Note = {
      id: uuidv4(),
      title: '无标题',
      blocks: [
        {
          id: uuidv4(),
          type: 'text',
          content: '',
          order: 0,
        },
      ],
      parentId,
      tags: [],
      isFavorite: false,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
      attachments: [],
    };

    const notes = [...get().notes, newNote];
    set({ notes });
    await saveToStorage(notes);
    return newNote;
  },

  /**
   * 更新笔记
   */
  updateNote: async (id, updates) => {
    const notes = get().notes.map((note) =>
      note.id === id
        ? { 
            ...note, 
            ...updates, 
            title: updates.title || note.title || '无标题',
            updatedAt: Date.now() 
          }
        : note
    );
    set({ notes });
    await saveToStorage(notes);
  },

  /**
   * 删除笔记（递归删除子页面）
   */
  deleteNote: async (id) => {
    const getAllChildIds = (parentId: string): string[] => {
      const children = get().notes.filter((n) => n.parentId === parentId);
      const childIds = children.map((c) => c.id);
      const grandChildIds = children.flatMap((c) => getAllChildIds(c.id));
      return [...childIds, ...grandChildIds];
    };

    const idsToDelete = [id, ...getAllChildIds(id)];
    const notes = get().notes.filter((note) => !idsToDelete.includes(note.id));
    set({ notes });
    await saveToStorage(notes);
  },

  /**
   * 切换收藏
   */
  toggleFavorite: async (id) => {
    const note = get().notes.find((n) => n.id === id);
    if (note) {
      await get().updateNote(id, { isFavorite: !note.isFavorite });
    }
  },

  /**
   * 切换置顶
   */
  togglePin: async (id) => {
    const note = get().notes.find((n) => n.id === id);
    if (note) {
      await get().updateNote(id, { isPinned: !note.isPinned });
    }
  },

  /**
   * 添加块到指定位置
   */
  addBlock: async (noteId, type, position, pageId) => {
    const note = get().notes.find((n) => n.id === noteId);
    if (!note) {
      throw new Error('Note not found');
    }

    const newBlock: Block = {
      id: uuidv4(),
      type,
      content: type === 'text' ? '' : undefined,
      pageId: type === 'page' ? pageId : undefined,
      order: position !== undefined ? position : note.blocks.length,
    };

    // 重新排序：在插入位置之后的块都后移
    const updatedBlocks = [...note.blocks];
    if (position !== undefined && position < updatedBlocks.length) {
      updatedBlocks.forEach((block) => {
        if (block.order >= position) {
          block.order += 1;
        }
      });
    }
    updatedBlocks.push(newBlock);
    updatedBlocks.sort((a, b) => a.order - b.order);

    await get().updateNote(noteId, { blocks: updatedBlocks });
    return newBlock;
  },

  /**
   * 更新块内容
   */
  updateBlock: async (noteId, blockId, content) => {
    const note = get().notes.find((n) => n.id === noteId);
    if (!note) return;

    const updatedBlocks = note.blocks.map((block) =>
      block.id === blockId ? { ...block, content } : block
    );

    await get().updateNote(noteId, { blocks: updatedBlocks });
  },

  /**
   * 删除块
   */
  deleteBlock: async (noteId, blockId) => {
    const note = get().notes.find((n) => n.id === noteId);
    if (!note) return;

    const blockToDelete = note.blocks.find((b) => b.id === blockId);
    if (!blockToDelete) return;

    // 如果是子页面块，同时删除子页面
    if (blockToDelete.type === 'page' && blockToDelete.pageId) {
      await get().deleteNote(blockToDelete.pageId);
    }

    const updatedBlocks = note.blocks
      .filter((block) => block.id !== blockId)
      .map((block, index) => ({ ...block, order: index }));

    await get().updateNote(noteId, { blocks: updatedBlocks });
  },

  /**
   * 重新排序块
   */
  reorderBlocks: async (noteId, blocks) => {
    const reorderedBlocks = blocks.map((block, index) => ({
      ...block,
      order: index,
    }));
    await get().updateNote(noteId, { blocks: reorderedBlocks });
  },

  /**
   * 重新排序笔记（拖拽排序）
   * Reorder Notes (Drag & Drop Sorting)
   */
  reorderNotes: async (parentId, reorderedNotes) => {
    const allNotes = get().notes;
    const otherNotes = allNotes.filter(
      (note) => note.parentId !== parentId
    );
    
    // 更新排序后笔记的 displayOrder
    const updatedReorderedNotes = reorderedNotes.map((note, index) => ({
      ...note,
      displayOrder: index,
    }));
    
    const notes = [...otherNotes, ...updatedReorderedNotes];
    set({ notes });
    await saveToStorage(notes);
  },

  /**
   * 移动子页面到另一个笔记
   * Move SubPage to Another Note
   */
  moveSubPageToNote: async (subPageId, targetNoteId, position) => {
    const subPage = get().notes.find((n) => n.id === subPageId);
    const targetNote = get().notes.find((n) => n.id === targetNoteId);
    
    if (!subPage || !targetNote) {
      throw new Error('SubPage or Target Note not found');
    }

    // 创建新的子页面块在目标笔记中
    const newBlock: Block = {
      id: uuidv4(),
      type: 'page',
      pageId: subPageId,
      order: position !== undefined ? position : targetNote.blocks.length,
    };

    // 更新目标笔记，添加子页面块
    const updatedBlocks = [...targetNote.blocks];
    if (position !== undefined && position < updatedBlocks.length) {
      // 在指定位置插入，后面的块顺序后移
      updatedBlocks.forEach((block) => {
        if (block.order >= position) {
          block.order += 1;
        }
      });
    }
    updatedBlocks.push(newBlock);
    updatedBlocks.sort((a, b) => a.order - b.order);

    // 更新子页面的 parentId
    const notes = get().notes.map((note) => {
      if (note.id === targetNoteId) {
        return { ...note, blocks: updatedBlocks, updatedAt: Date.now() };
      }
      if (note.id === subPageId) {
        return { ...note, parentId: targetNoteId, updatedAt: Date.now() };
      }
      return note;
    });

    set({ notes });
    await saveToStorage(notes);
  },

  /**
   * 设置筛选条件
   */
  setFilter: (filter) => {
    set({ filter: { ...get().filter, ...filter } });
  },

  /**
   * 清除筛选条件
   */
  clearFilter: () => {
    set({
      filter: {
        searchQuery: '',
        tags: [],
        favoriteOnly: false,
        sortBy: 'updatedAt',
        sortDirection: 'desc',
      },
    });
  },

  /**
   * 根据 ID 获取笔记
   */
  getNoteById: (id) => {
    return get().notes.find((note) => note.id === id);
  },

  /**
   * 获取子页面（按 displayOrder 排序）
   * Get Child Notes (Sorted by displayOrder)
   */
  getChildNotes: (parentId) => {
    const notes = get().notes || [];
    const childNotes = notes.filter((note) => note.parentId === parentId);
    
    // 按 displayOrder 排序，如果没有则按 createdAt 排序
    return childNotes.sort((a, b) => {
      if (a.displayOrder !== undefined && b.displayOrder !== undefined) {
        return a.displayOrder - b.displayOrder;
      }
      if (a.displayOrder !== undefined) return -1;
      if (b.displayOrder !== undefined) return 1;
      return a.createdAt - b.createdAt;
    });
  },

  /**
   * 获取筛选后的笔记
   */
  getFilteredNotes: () => {
    const { notes, filter } = get();
    if (!notes || !Array.isArray(notes)) {
      return [];
    }
    let filtered = [...notes];

    // 搜索筛选
    if (filter.searchQuery) {
      const query = filter.searchQuery.toLowerCase();
      filtered = filtered.filter((note) => {
        // 搜索标题
        if (note.title.toLowerCase().includes(query)) {
          return true;
        }
        // 搜索所有文本块的内容
        return note.blocks.some(
          (block) =>
            block.type === 'text' &&
            block.content &&
            block.content.toLowerCase().includes(query)
        );
      });
    }

    // 标签筛选
    if (filter.tags && filter.tags.length > 0) {
      filtered = filtered.filter((note) =>
        filter.tags!.some((tag) => note.tags.includes(tag))
      );
    }

    // 收藏筛选
    if (filter.favoriteOnly) {
      filtered = filtered.filter((note) => note.isFavorite);
    }

    // 排序
    const sortBy = filter.sortBy || 'updatedAt';
    const sortDirection = filter.sortDirection || 'desc';
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy];
      let bValue: any = b[sortBy];

      if (sortBy === 'title') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    // 置顶优先
    filtered.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return 0;
    });

    return filtered;
  },
}));
