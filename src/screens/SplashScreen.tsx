/**
 * 启动页面（精致赛博朋克）
 * Premium Cyberpunk Splash Screen
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CyberBackground } from '../components/common';
import { styled } from 'nativewind';
import { COLORS, SHADOWS } from '../constants/theme';
import { useNoteStore } from '../modules/notes/store';
import { useTaskStore } from '../modules/tasks/store';
import { useFragmentStore } from '../modules/fragments/store';
import { useFinanceStore } from '../modules/finance/store';
import { useSettingsStore } from '../modules/settings/store';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const loadNotes = useNoteStore((state) => state.loadNotes);
  const loadTasks = useTaskStore((state) => state.loadTasks);
  const loadFragments = useFragmentStore((state) => state.loadFragments);
  const loadFinance = useFinanceStore((state) => state.loadAllData);
  const loadSettings = useSettingsStore((state) => state.loadDrawings);
  
  const [isReady, setIsReady] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 入场动画
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 30,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1800,
            useNativeDriver: true,
          }),
        ])
      ),
    ]).start();

    // 异步加载数据
    const init = async () => {
      try {
        await Promise.all([
          loadNotes(), 
          loadTasks(), 
          loadFragments(),
          loadFinance(), 
          loadSettings()
        ]);
        // 数据加载完成后等待至少 1.2 秒让用户看到启动页
        await new Promise(resolve => setTimeout(resolve, 1200));
        setIsReady(true);
      } catch (error) {
        console.error('Splash init error:', error);
        setIsReady(true);
      }
    };

    init();
  }, []);

  // 退出动画
  useEffect(() => {
    if (isReady) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onFinish();
      });
    }
  }, [isReady]);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  return (
    <CyberBackground>
      <View className="flex-1 items-center justify-center">
        <AView
          className="items-center"
          style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}
        >
          {/* Logo */}
          <View className="relative mb-xl" style={{ alignItems: 'center', justifyContent: 'center' }}>
            {/* 外发光 */}
            <AView
              style={{
                position: 'absolute',
                width: 140,
                height: 140,
                borderRadius: 70,
                backgroundColor: COLORS.neon.red,
                opacity: glowOpacity,
                top: -10,
                left: -10,
                ...SHADOWS.glow,
              }}
            />
            {/* Logo 主体 */}
            <View
              style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                borderWidth: 2,
                borderColor: COLORS.neon.red,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: COLORS.background.tertiary,
                overflow: 'hidden',
              }}
            >
              <TWLinearGradient
                colors={['transparent', 'rgba(255, 51, 102, 0.05)', 'rgba(255, 51, 102, 0.1)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                }}
              />
              <Ionicons name="sparkles" size={52} color={COLORS.neon.red} />
            </View>
          </View>

          {/* 标题 */}
          <Text className="text-huge font-bold text-text-primary mb-sm" style={{ letterSpacing: 1.5 }}>
            Make a Note
          </Text>
          <Text className="text-sm text-text-secondary" style={{ letterSpacing: 2 }}>
            记录 · 计划 · 成长
          </Text>
        </AView>

        {/* 底部版本 */}
        <AView className="absolute bottom-xxxl" style={{ opacity: fadeAnim }}>
          <Text className="text-xs text-text-tertiary">v1.0.0</Text>
        </AView>
      </View>
    </CyberBackground>
  );
};
