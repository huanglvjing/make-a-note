/**
 * 图片选择和处理服务
 * Image Picker and Processing Service
 */

import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';

export interface ImagePickerResult {
  uri: string;
  width: number;
  height: number;
  size: number;
}

/**
 * 图片服务
 */
export class ImageService {
  /**
   * 请求相册权限
   */
  static async requestMediaLibraryPermissions(): Promise<boolean> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === 'granted';
  }

  /**
   * 请求相机权限
   */
  static async requestCameraPermissions(): Promise<boolean> {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  }

  /**
   * 从相册选择图片
   */
  static async pickImageFromLibrary(): Promise<ImagePickerResult | null> {
    try {
      const hasPermission = await this.requestMediaLibraryPermissions();
      if (!hasPermission) {
        throw new Error('没有相册权限');
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets[0];
      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      const size = fileInfo.exists ? (fileInfo as any).size || 0 : 0;

      return {
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        size,
      };
    } catch (error) {
      console.error('Failed to pick image from library:', error);
      throw error;
    }
  }

  /**
   * 拍照
   */
  static async takePhoto(): Promise<ImagePickerResult | null> {
    try {
      const hasPermission = await this.requestCameraPermissions();
      if (!hasPermission) {
        throw new Error('没有相机权限');
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (result.canceled) {
        return null;
      }

      const asset = result.assets[0];
      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      const size = fileInfo.exists ? (fileInfo as any).size || 0 : 0;

      return {
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        size,
      };
    } catch (error) {
      console.error('Failed to take photo:', error);
      throw error;
    }
  }

  /**
   * 裁剪图片
   */
  static async cropImage(
    uri: string,
    cropArea: { x: number; y: number; width: number; height: number }
  ): Promise<string> {
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [
          {
            crop: {
              originX: cropArea.x,
              originY: cropArea.y,
              width: cropArea.width,
              height: cropArea.height,
            },
          },
        ],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );

      return manipResult.uri;
    } catch (error) {
      console.error('Failed to crop image:', error);
      throw error;
    }
  }

  /**
   * 调整图片大小
   */
  static async resizeImage(
    uri: string,
    width: number,
    height: number
  ): Promise<string> {
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width, height } }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );

      return manipResult.uri;
    } catch (error) {
      console.error('Failed to resize image:', error);
      throw error;
    }
  }

  /**
   * 压缩图片
   */
  static async compressImage(uri: string, quality: number = 0.7): Promise<string> {
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [],
        { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
      );

      return manipResult.uri;
    } catch (error) {
      console.error('Failed to compress image:', error);
      throw error;
    }
  }

  /**
   * 删除图片文件
   */
  static async deleteImageFile(uri: string): Promise<void> {
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    } catch (error) {
      console.error('Failed to delete image file:', error);
    }
  }
}
