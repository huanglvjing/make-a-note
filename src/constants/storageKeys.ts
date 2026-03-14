/**
 * 存储键常量
 * Storage Keys Constants
 */

/**
 * 存储键
 */
export const STORAGE_KEYS = {
  // 笔记模块
  NOTES: '@notes_storage',
  
  // 任务模块
  TASKS: '@tasks_storage',
  
  // 片段模块（心境记录）
  FRAGMENTS: '@fragments_storage',
  
  // 记账模块
  ACCOUNTS: '@accounts_storage',
  TRANSACTIONS: '@transactions_storage',
  CATEGORIES: '@categories_storage',
  SAVINGS_GOALS: '@savings_goals_storage',
  SAVINGS_RECORDS: '@savings_records_storage',
  
  // 设置
  SETTINGS: '@settings_storage',
  THEME: '@theme_storage',
  
  // 画布模块
  CANVAS_DRAWINGS: '@canvas_drawings_storage',
  
  // 通用
  TAGS: '@tags_storage',
  
  // 欢迎须知
  WELCOME_DISMISSED: '@welcome_dismissed',
} as const;
