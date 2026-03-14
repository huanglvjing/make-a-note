/**
 * 音频录制和播放服务
 * Audio Recording and Playback Service
 */

import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

export interface RecordingStatus {
  isRecording: boolean;
  duration: number;
  uri?: string;
}

/**
 * 音频服务
 */
export class AudioService {
  private static recording: Audio.Recording | null = null;
  private static sound: Audio.Sound | null = null;

  /**
   * 请求录音权限
   */
  static async requestPermissions(): Promise<boolean> {
    try {
      const permission = await Audio.requestPermissionsAsync();
      return permission.status === 'granted';
    } catch (error) {
      console.error('Failed to request audio permissions:', error);
      return false;
    }
  }

  /**
   * 开始录音
   */
  static async startRecording(): Promise<void> {
    try {
      // 请求权限
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('没有录音权限');
      }

      // 配置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // 创建录音对象
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      this.recording = recording;
    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }

  /**
   * 停止录音
   */
  static async stopRecording(): Promise<{ uri: string; duration: number; size: number }> {
    try {
      if (!this.recording) {
        throw new Error('没有正在进行的录音');
      }

      // 停止录音
      await this.recording.stopAndUnloadAsync();
      
      // 获取录音状态
      const status = await this.recording.getStatusAsync();
      const uri = this.recording.getURI();
      
      if (!uri) {
        throw new Error('录音文件URI为空');
      }

      // 获取文件信息
      const fileInfo = await FileSystem.getInfoAsync(uri);
      const size = fileInfo.exists ? (fileInfo as any).size || 0 : 0;
      const duration = status.durationMillis || 0;

      // 重置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });

      // 清除录音对象
      this.recording = null;

      return {
        uri,
        duration,
        size,
      };
    } catch (error) {
      console.error('Failed to stop recording:', error);
      throw error;
    }
  }

  /**
   * 取消录音
   */
  static async cancelRecording(): Promise<void> {
    try {
      if (this.recording) {
        await this.recording.stopAndUnloadAsync();
        this.recording = null;

        // 重置音频模式
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
        });
      }
    } catch (error) {
      console.error('Failed to cancel recording:', error);
    }
  }

  /**
   * 获取录音状态
   */
  static async getRecordingStatus(): Promise<RecordingStatus> {
    if (!this.recording) {
      return {
        isRecording: false,
        duration: 0,
      };
    }

    try {
      const status = await this.recording.getStatusAsync();
      return {
        isRecording: status.isRecording || false,
        duration: status.durationMillis || 0,
        uri: this.recording.getURI() || undefined,
      };
    } catch (error) {
      return {
        isRecording: false,
        duration: 0,
      };
    }
  }

  /**
   * 播放音频
   */
  static async playAudio(uri: string): Promise<void> {
    try {
      // 停止当前播放
      await this.stopAudio();

      // 配置音频模式
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
      });

      // 加载音频
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true }
      );

      this.sound = sound;

      // 监听播放完成
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          this.stopAudio();
        }
      });
    } catch (error) {
      console.error('Failed to play audio:', error);
      throw error;
    }
  }

  /**
   * 暂停播放
   */
  static async pauseAudio(): Promise<void> {
    try {
      if (this.sound) {
        await this.sound.pauseAsync();
      }
    } catch (error) {
      console.error('Failed to pause audio:', error);
    }
  }

  /**
   * 恢复播放
   */
  static async resumeAudio(): Promise<void> {
    try {
      if (this.sound) {
        await this.sound.playAsync();
      }
    } catch (error) {
      console.error('Failed to resume audio:', error);
    }
  }

  /**
   * 停止播放
   */
  static async stopAudio(): Promise<void> {
    try {
      if (this.sound) {
        await this.sound.unloadAsync();
        this.sound = null;
      }
    } catch (error) {
      console.error('Failed to stop audio:', error);
    }
  }

  /**
   * 获取播放状态
   */
  static async getPlaybackStatus(): Promise<{
    isPlaying: boolean;
    position: number;
    duration: number;
  }> {
    if (!this.sound) {
      return {
        isPlaying: false,
        position: 0,
        duration: 0,
      };
    }

    try {
      const status = await this.sound.getStatusAsync();
      if (status.isLoaded) {
        return {
          isPlaying: status.isPlaying,
          position: status.positionMillis,
          duration: status.durationMillis || 0,
        };
      }
    } catch (error) {
      console.error('Failed to get playback status:', error);
    }

    return {
      isPlaying: false,
      position: 0,
      duration: 0,
    };
  }

  /**
   * 删除音频文件
   */
  static async deleteAudioFile(uri: string): Promise<void> {
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    } catch (error) {
      console.error('Failed to delete audio file:', error);
    }
  }
}
