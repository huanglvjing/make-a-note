/**
 * 主导航容器
 * Main App Navigator
 */

import React, { useState, useEffect, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from '../constants/theme';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { TabNavigator } from './TabNavigator';
import { SplashScreen } from '../screens/SplashScreen';
import { WelcomeModal } from '../components/common';

export type RootStackParamList = {
  Splash: undefined;
  Main: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

interface AppNavigatorProps {
  isLoading: boolean;
  onFinishLoading: () => void;
}

export const AppNavigator: React.FC<AppNavigatorProps> = ({
  isLoading,
  onFinishLoading,
}) => {
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeChecked, setWelcomeChecked] = useState(false);

  // 检查是否需要显示欢迎弹窗
  useEffect(() => {
    const checkWelcomeDismissed = async () => {
      try {
        const dismissed = await AsyncStorage.getItem(STORAGE_KEYS.WELCOME_DISMISSED);
        if (dismissed !== 'true') {
          // 延迟显示，等待主界面加载完成
          setTimeout(() => setShowWelcome(true), 800);
        }
      } catch (error) {
        console.warn('检查欢迎弹窗状态失败:', error);
      } finally {
        setWelcomeChecked(true);
      }
    };

    if (!isLoading) {
      checkWelcomeDismissed();
    }
  }, [isLoading]);

  // 确认按钮
  const handleWelcomeConfirm = useCallback(() => {
    setShowWelcome(false);
  }, []);

  // 不再提示按钮
  const handleWelcomeDismissForever = useCallback(async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.WELCOME_DISMISSED, 'true');
    } catch (error) {
      console.warn('保存欢迎弹窗状态失败:', error);
    }
    setShowWelcome(false);
  }, []);

  if (isLoading) {
    return <SplashScreen onFinish={onFinishLoading} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            cardStyle: { backgroundColor: COLORS.background.primary },
          }}
        >
          <Stack.Screen name="Main" component={TabNavigator} />
        </Stack.Navigator>
      </NavigationContainer>

      {/* 欢迎须知弹窗 */}
      <WelcomeModal
        visible={showWelcome}
        onConfirm={handleWelcomeConfirm}
        onDismissForever={handleWelcomeDismissForever}
      />
    </SafeAreaProvider>
  );
};
