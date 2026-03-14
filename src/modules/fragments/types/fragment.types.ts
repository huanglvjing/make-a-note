/**
 * 片段模块类型定义
 * Fragment Module Types - Inner Space for Soul Moments
 */

/**
 * 片段类型
 * - thought: 自己写的话（心情、想法、日记、灵感、念头）
 * - quote: 收藏的句子（名言、书摘、歌词、台词）
 * - moment: 看到的一瞬间（照片、截图、场景）
 */
export type FragmentType = 'thought' | 'quote' | 'moment';

/**
 * 心情类型
 */
export type MoodType = 
  | 'peaceful'    // 平静
  | 'happy'       // 开心
  | 'melancholy'  // 忧郁
  | 'inspired'    // 灵感迸发
  | 'grateful'    // 感恩
  | 'thoughtful'  // 沉思
  | 'hopeful'     // 希望
  | 'nostalgic'   // 怀念
  | 'excited'     // 兴奋
  | 'calm';       // 宁静

/**
 * 心情配置
 */
export interface MoodConfig {
  type: MoodType;
  label: string;
  icon: string;
  color: string;
}

/**
 * 片段实体
 */
export interface Fragment {
  id: string;
  type: FragmentType;
  content: string;           // 文字内容
  imageUri?: string;         // 图片（瞬间类型）
  source?: string;           // 来源（名言的作者、书名、歌曲名等）
  mood?: MoodType;           // 心情
  tags?: string[];           // 标签
  weather?: string;          // 天气（可选记录）
  location?: string;         // 地点（可选记录）
  isFavorite: boolean;       // 是否收藏
  createdAt: number;
  updatedAt: number;
}

/**
 * 片段筛选条件
 */
export interface FragmentFilter {
  type?: FragmentType | 'all';
  mood?: MoodType | 'all';
  searchQuery?: string;
  isFavorite?: boolean;
  dateRange?: {
    start: number;
    end: number;
  };
}

/**
 * 片段排序方式
 */
export type FragmentSortBy = 'createdAt' | 'updatedAt';

/**
 * 排序方向
 */
export type SortDirection = 'asc' | 'desc';

/**
 * 片段统计
 */
export interface FragmentStats {
  total: number;
  thoughts: number;
  quotes: number;
  moments: number;
  favorites: number;
  todayCount: number;
  thisWeekCount: number;
  thisMonthCount: number;
}

/**
 * 片段 Store 状态
 */
export interface FragmentState {
  fragments: Fragment[];
  filter: FragmentFilter;
  sortBy: FragmentSortBy;
  sortDirection: SortDirection;
  isLoading: boolean;
  
  // Actions
  loadFragments: () => Promise<void>;
  createFragment: (data: Omit<Fragment, 'id' | 'createdAt' | 'updatedAt' | 'isFavorite'>) => Promise<Fragment>;
  updateFragment: (id: string, updates: Partial<Fragment>) => Promise<void>;
  deleteFragment: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  setFilter: (filter: Partial<FragmentFilter>) => void;
  setSortBy: (sortBy: FragmentSortBy) => void;
  setSortDirection: (direction: SortDirection) => void;
  getFilteredFragments: () => Fragment[];
  getFragmentById: (id: string) => Fragment | undefined;
  getStats: () => FragmentStats;
}
