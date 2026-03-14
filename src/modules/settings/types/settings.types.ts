/**
 * 设置模块类型定义
 * Settings Module Type Definitions
 */

/**
 * 应用设置
 */
export interface AppSettings {
  // 主题
  theme: 'dark' | 'light' | 'system';
  
  // 通知
  notificationsEnabled: boolean;
  
  // 触觉反馈
  hapticsEnabled: boolean;
  
  // 自动备份
  autoBackup: boolean;
  
  // 语言
  language: 'zh-CN' | 'en-US';
}

/**
 * 画布绘图数据
 */
export interface CanvasDrawing {
  id: string;
  title: string;
  thumbnail?: string;      // base64 缩略图
  paths: DrawingPath[];    // 绘制路径
  width: number;
  height: number;
  backgroundColor: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * 绘制路径
 */
export interface DrawingPath {
  id: string;
  points: { x: number; y: number }[];
  color: string;
  strokeWidth: number;
  opacity: number;
}

/**
 * 画笔工具类型
 */
export type BrushType = 'pen' | 'highlighter' | 'eraser';

/**
 * 画笔预设颜色
 */
export const BRUSH_COLORS = [
  '#FFFFFF',   // 白色
  '#FF003C',   // 霓虹红
  '#FF6B35',   // 橙色
  '#FFD600',   // 黄色
  '#00E676',   // 绿色
  '#2196F3',   // 蓝色
  '#9C27B0',   // 紫色
  '#FF4081',   // 粉色
  '#795548',   // 棕色
  '#607D8B',   // 灰色
];

/**
 * 画笔大小预设
 */
export const BRUSH_SIZES = [2, 4, 6, 8, 12, 16, 24];

/**
 * 默认应用设置
 */
export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  notificationsEnabled: true,
  hapticsEnabled: true,
  autoBackup: false,
  language: 'zh-CN',
};
