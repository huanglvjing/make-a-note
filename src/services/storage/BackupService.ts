/**
 * 数据备份/恢复服务
 * Backup and Restore Service
 */

import { AsyncStorageService } from './AsyncStorageService';

export interface BackupData {
  version: string;
  timestamp: number;
  data: {
    [key: string]: any;
  };
}

/**
 * 备份服务
 */
export class BackupService {
  /**
   * 创建备份
   */
  static async createBackup(keys: string[]): Promise<BackupData> {
    const data: { [key: string]: any } = {};

    for (const key of keys) {
      const value = await AsyncStorageService.getItem(key);
      if (value !== null) {
        data[key] = value;
      }
    }

    return {
      version: '1.0.0',
      timestamp: Date.now(),
      data,
    };
  }

  /**
   * 恢复备份
   */
  static async restoreBackup(backup: BackupData): Promise<void> {
    const { data } = backup;

    for (const [key, value] of Object.entries(data)) {
      await AsyncStorageService.setItem(key, value);
    }
  }

  /**
   * 导出为JSON字符串
   */
  static async exportToJson(keys: string[]): Promise<string> {
    const backup = await this.createBackup(keys);
    return JSON.stringify(backup, null, 2);
  }

  /**
   * 从JSON字符串导入
   */
  static async importFromJson(json: string): Promise<void> {
    try {
      const backup: BackupData = JSON.parse(json);
      await this.restoreBackup(backup);
    } catch (error) {
      console.error('Failed to import backup:', error);
      throw new Error('无效的备份文件');
    }
  }
}
