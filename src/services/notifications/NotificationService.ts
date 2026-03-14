/**
 * 通知服务（优化版）
 * Notification Service - Optimized for Local Notifications
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// 配置通知行为 - 确保在前台也显示通知
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * 通知服务
 */
export class NotificationService {
  private static isInitialized = false;
  private static permissionGranted = false;

  /**
   * 初始化通知服务
   */
  static async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      return this.permissionGranted;
    }

    try {
      // 请求权限
      this.permissionGranted = await this.requestPermissions();
      this.isInitialized = true;

      // 设置 Android 通知渠道
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: '默认通知',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF003C',
          sound: 'default',
          enableLights: true,
          enableVibrate: true,
          showBadge: true,
        });

        await Notifications.setNotificationChannelAsync('task-reminders', {
          name: '任务提醒',
          description: '任务截止和提醒通知',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF003C',
          sound: 'default',
          enableLights: true,
          enableVibrate: true,
          showBadge: true,
        });

        await Notifications.setNotificationChannelAsync('task-completed', {
          name: '任务完成',
          description: '任务完成通知',
          importance: Notifications.AndroidImportance.DEFAULT,
          vibrationPattern: [0, 100, 100],
          lightColor: '#00FF88',
          sound: 'default',
          enableLights: true,
          enableVibrate: true,
          showBadge: true,
        });
      }

      console.log('[NotificationService] 初始化成功，权限:', this.permissionGranted);
      return this.permissionGranted;
    } catch (error) {
      console.error('[NotificationService] 初始化失败:', error);
      return false;
    }
  }

  /**
   * 请求通知权限
   */
  static async requestPermissions(): Promise<boolean> {
    try {
      // 初始化（如果尚未初始化）
      if (!this.isInitialized && Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: '默认通知',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF003C',
        });
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('[NotificationService] 通知权限未授予');
        this.permissionGranted = false;
        return false;
      }

      this.permissionGranted = true;
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('[NotificationService] 请求权限失败:', error);
      return false;
    }
  }

  /**
   * 发送即时本地通知
   */
  static async sendImmediateNotification(
    title: string,
    body: string,
    data?: Record<string, any>,
    channelId?: string
  ): Promise<string | null> {
    try {
      // 确保已初始化
      if (!this.isInitialized) {
        await this.initialize();
      }

      if (!this.permissionGranted) {
        console.warn('[NotificationService] 无通知权限，跳过发送');
        return null;
      }

      const content: Notifications.NotificationContentInput = {
        title,
        body,
        sound: true,
        data,
      };

      // Android 特定配置
      if (Platform.OS === 'android') {
        (content as any).priority = Notifications.AndroidNotificationPriority.HIGH;
        if (channelId) {
          (content as any).channelId = channelId;
        }
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content,
        trigger: null, // 立即发送
      });

      console.log('[NotificationService] 即时通知已发送:', notificationId, title);
      return notificationId;
    } catch (error) {
      console.error('[NotificationService] 发送即时通知失败:', error);
      return null;
    }
  }

  /**
   * 发送定时本地通知
   */
  static async scheduleNotification(
    title: string,
    body: string,
    triggerDate: Date,
    data?: Record<string, any>,
    channelId?: string
  ): Promise<string | null> {
    try {
      // 确保已初始化
      if (!this.isInitialized) {
        await this.initialize();
      }

      if (!this.permissionGranted) {
        console.warn('[NotificationService] 无通知权限，跳过发送');
        return null;
      }

      // 检查时间是否在未来
      const now = new Date();
      if (triggerDate <= now) {
        console.warn('[NotificationService] 触发时间已过，立即发送');
        return await this.sendImmediateNotification(title, body, data, channelId);
      }

      // 计算秒数
      const seconds = Math.floor((triggerDate.getTime() - now.getTime()) / 1000);
      
      if (seconds <= 0) {
        return await this.sendImmediateNotification(title, body, data, channelId);
      }

      const content: Notifications.NotificationContentInput = {
        title,
        body,
        sound: true,
        data,
      };

      // Android 特定配置
      if (Platform.OS === 'android') {
        (content as any).priority = Notifications.AndroidNotificationPriority.HIGH;
        if (channelId) {
          (content as any).channelId = channelId;
        }
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          seconds,
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        },
      });

      console.log('[NotificationService] 定时通知已安排:', notificationId, '将在', seconds, '秒后发送');
      return notificationId;
    } catch (error) {
      console.error('[NotificationService] 安排定时通知失败:', error);
      return null;
    }
  }

  /**
   * 取消通知
   */
  static async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      console.log('[NotificationService] 已取消通知:', notificationId);
    } catch (error) {
      console.error('[NotificationService] 取消通知失败:', error);
    }
  }

  /**
   * 取消所有通知
   */
  static async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('[NotificationService] 已取消所有通知');
    } catch (error) {
      console.error('[NotificationService] 取消所有通知失败:', error);
    }
  }

  /**
   * 获取所有待发送的通知
   */
  static async getAllScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('[NotificationService] 获取通知列表失败:', error);
      return [];
    }
  }

  /**
   * 为任务设置提醒通知（兼容旧接口）
   */
  static async scheduleTaskReminder(
    taskTitle: string,
    remindAt: number
  ): Promise<string | null> {
    const reminderDate = new Date(remindAt);
    return await this.scheduleNotification(
      '📋 任务提醒',
      `别忘了: ${taskTitle}`,
      reminderDate,
      { type: 'task_reminder' },
      'task-reminders'
    );
  }

  /**
   * 为任务截止日期设置通知
   */
  static async scheduleTaskDueNotification(
    taskId: string,
    taskTitle: string,
    dueDate: number
  ): Promise<string | null> {
    const dueDateTime = new Date(dueDate);
    return await this.scheduleNotification(
      '⏰ 任务即将到期',
      `任务「${taskTitle}」即将到期`,
      dueDateTime,
      { type: 'task_due', taskId },
      'task-reminders'
    );
  }

  /**
   * 发送任务完成通知（立即通知）
   */
  static async notifyTaskCompleted(taskTitle: string): Promise<string | null> {
    return await this.sendImmediateNotification(
      '✅ 任务完成',
      `恭喜！「${taskTitle}」已完成`,
      { type: 'task_completed' },
      'task-completed'
    );
  }

  /**
   * 发送任务逾期通知
   */
  static async notifyTaskOverdue(taskTitle: string): Promise<string | null> {
    return await this.sendImmediateNotification(
      '⚠️ 任务已逾期',
      `「${taskTitle}」已超过截止时间`,
      { type: 'task_overdue' },
      'task-reminders'
    );
  }
}
