/**
 * 笔记模块类型定义
 * Note Module Type Definitions
 */

/**
 * 内容块类型
 */
export type BlockType = 
  | 'text'       // 普通文本
  | 'richtext'   // 富文本
  | 'page'       // 子页面
  | 'image'      // 图片
  | 'audio'      // 音频（录音）
  | 'file';      // 附件

/**
 * 图片数据
 */
export interface ImageData {
  /** 图片URI */
  uri: string;
  /** 宽度 */
  width?: number;
  /** 高度 */
  height?: number;
  /** 文件大小 */
  size?: number;
  /** 图片标题/描述 */
  caption?: string;
}

/**
 * 音频数据
 */
export interface AudioData {
  /** 音频URI */
  uri: string;
  /** 时长（毫秒） */
  duration: number;
  /** 文件大小 */
  size: number;
  /** 音频标题/描述 */
  caption?: string;
  /** 录音时间 */
  recordedAt: number;
}

/**
 * 文件数据
 */
export interface FileData {
  /** 文件URI */
  uri: string;
  /** 文件名 */
  name: string;
  /** 文件类型 */
  mimeType: string;
  /** 文件大小 */
  size: number;
}

/**
 * 内容块（Block）
 */
export interface Block {
  /** 块ID */
  id: string;
  /** 块类型 */
  type: BlockType;
  /** 文本内容（type=text/richtext时使用） */
  content?: string;
  /** 子页面ID（type=page时使用） */
  pageId?: string;
  /** 图片数据（type=image时使用） */
  imageData?: ImageData;
  /** 音频数据（type=audio时使用） */
  audioData?: AudioData;
  /** 文件数据（type=file时使用） */
  fileData?: FileData;
  /** 排序顺序 */
  order: number;
}

/**
 * 笔记页面（Page）
 */
export interface Note {
  /** 唯一标识 */
  id: string;
  /** 标题（列表展示名） */
  title: string;
  /** 内容块列表 */
  blocks: Block[];
  /** 父页面ID（支持子页面） */
  parentId: string | null;
  /** 标签 */
  tags: string[];
  /** 是否收藏 */
  isFavorite: boolean;
  /** 是否置顶 */
  isPinned: boolean;
  /** 创建时间 */
  createdAt: number;
  /** 修改时间 */
  updatedAt: number;
  /** 附件列表 */
  attachments: Attachment[];
  /** 显示顺序（用于拖拽排序） */
  displayOrder?: number;
}

/**
 * 附件
 */
export interface Attachment {
  /** 附件ID */
  id: string;
  /** 附件类型 */
  type: 'image' | 'file';
  /** 附件名称 */
  name: string;
  /** 附件URI */
  uri: string;
  /** 文件大小（字节） */
  size: number;
  /** 创建时间 */
  createdAt: number;
}

/**
 * 排序方式
 */
export type SortType = 'updatedAt' | 'createdAt' | 'title';

/**
 * 排序方向
 */
export type SortDirection = 'asc' | 'desc';

/**
 * 筛选条件
 */
export interface NoteFilter {
  /** 搜索关键词 */
  searchQuery?: string;
  /** 标签筛选 */
  tags?: string[];
  /** 是否只显示收藏 */
  favoriteOnly?: boolean;
  /** 排序方式 */
  sortBy?: SortType;
  /** 排序方向 */
  sortDirection?: SortDirection;
}
