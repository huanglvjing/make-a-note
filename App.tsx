/**
 * App 入口文件
 * Application Entry Point
 */

import React, { useState, useEffect } from 'react';
import { LogBox } from 'react-native';
import { AppNavigator } from './src/navigation';

// 忽略已知的第三方库警告
LogBox.ignoreLogs([
  'VirtualizedLists should never be nested',
  'Expo AV has been deprecated',
  'expo-notifications',
]);

export default function App() {
  const [isLoading, setIsLoading] = useState(true);

  // 应用启动时初始化通知服务
  useEffect(() => {
    const initNotifications = async () => {
      try {
        // 动态导入，避免启动时的问题
        const { NotificationService } = await import('./src/services/notifications');
        if (NotificationService && typeof NotificationService.initialize === 'function') {
          const hasPermission = await NotificationService.initialize();
          console.log('[App] 通知服务初始化:', hasPermission ? '成功' : '无权限');
        } else {
          console.log('[App] 通知服务加载中...');
          // 备用方案：直接请求权限
          if (NotificationService && typeof NotificationService.requestPermissions === 'function') {
            await NotificationService.requestPermissions();
          }
        }
      } catch (error) {
        console.warn('[App] 通知服务初始化失败（可忽略）:', error);
      }
    };

    // 延迟初始化，等待模块加载完成
    const timer = setTimeout(initNotifications, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AppNavigator 
      isLoading={isLoading} 
      onFinishLoading={() => setIsLoading(false)} 
    />
  );
}
