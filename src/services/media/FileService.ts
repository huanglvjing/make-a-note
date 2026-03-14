/**
 * 文件选择和处理服务
 * File Picker and Processing Service
 */

import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

export interface FilePickerResult {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}

/**
 * 文件服务
 */
export class FileService {
  /**
   * 选择文件
   */
  static async pickFile(): Promise<FilePickerResult | null> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets[0];
      
      return {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || 'application/octet-stream',
        size: asset.size || 0,
      };
    } catch (error) {
      console.error('Failed to pick file:', error);
      throw error;
    }
  }

  /**
   * 选择多个文件
   */
  static async pickMultipleFiles(): Promise<FilePickerResult[]> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (result.canceled) {
        return [];
      }

      return result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || 'application/octet-stream',
        size: asset.size || 0,
      }));
    } catch (error) {
      console.error('Failed to pick multiple files:', error);
      throw error;
    }
  }

  /**
   * 获取文件信息
   */
  static async getFileInfo(uri: string): Promise<{
    exists: boolean;
    size: number;
    modificationTime: number;
  }> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      
      if (!fileInfo.exists) {
        return {
          exists: false,
          size: 0,
          modificationTime: 0,
        };
      }

      return {
        exists: true,
        size: (fileInfo as any).size || 0,
        modificationTime: (fileInfo as any).modificationTime || 0,
      };
    } catch (error) {
      console.error('Failed to get file info:', error);
      return {
        exists: false,
        size: 0,
        modificationTime: 0,
      };
    }
  }

  /**
   * 删除文件
   */
  static async deleteFile(uri: string): Promise<void> {
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    } catch (error) {
      console.error('Failed to delete file:', error);
    }
  }

  /**
   * 复制文件
   */
  static async copyFile(sourceUri: string, destinationUri: string): Promise<void> {
    try {
      await FileSystem.copyAsync({
        from: sourceUri,
        to: destinationUri,
      });
    } catch (error) {
      console.error('Failed to copy file:', error);
      throw error;
    }
  }

  /**
   * 获取文件扩展名
   */
  static getFileExtension(filename: string): string {
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) return '';
    return filename.substring(lastDotIndex + 1).toLowerCase();
  }

  /**
   * 打开文件
   */
  static async openFile(uri: string, mimeType?: string): Promise<void> {
    try {
      if (Platform.OS === 'android') {
        // Android 使用 IntentLauncher
        const contentUri = await FileSystem.getContentUriAsync(uri);
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: contentUri,
          flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
          type: mimeType || '*/*',
        });
      } else {
        // iOS 使用 Linking
        const supported = await Linking.canOpenURL(uri);
        if (supported) {
          await Linking.openURL(uri);
        } else {
          throw new Error('Cannot open this file type');
        }
      }
    } catch (error) {
      console.error('Failed to open file:', error);
      throw error;
    }
  }

  /**
   * 格式化文件大小
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }
}
