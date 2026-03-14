/**
 * 底部导航栏（极致动画版）
 * Bottom Tab Navigator - Premium Animated Edition
 */

import React, { memo, useEffect, useRef, useState, useCallback } from 'react';
import { Animated, View, Pressable, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZES, SPACING } from '../constants/theme';
import { haptic } from '../utils/haptics';
import { NotesNavigator } from './NotesNavigator';
import { TasksNavigator } from './TasksNavigator';
import { FragmentsNavigator } from './FragmentsNavigator';
import { FinanceNavigator } from './FinanceNavigator';
import { SettingsNavigator } from './SettingsNavigator';

export type TabParamList = {
  NotesTab: undefined;
  TasksTab: undefined;
  FragmentsTab: undefined;
  FinanceTab: undefined;
  SettingsTab: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

/**
 * 带淡入动画的页面包装器
 */
const AnimatedTabScreen: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: COLORS.background.primary }}>
      {children}
    </Animated.View>
  );
};

// 使用 memo 包装导航器组件
const MemoizedNotesNavigator = memo(() => (
  <AnimatedTabScreen>
    <NotesNavigator />
  </AnimatedTabScreen>
));
const MemoizedTasksNavigator = memo(() => (
  <AnimatedTabScreen>
    <TasksNavigator />
  </AnimatedTabScreen>
));
const MemoizedFragmentsNavigator = memo(() => (
  <AnimatedTabScreen>
    <FragmentsNavigator />
  </AnimatedTabScreen>
));
const MemoizedFinanceNavigator = memo(() => (
  <AnimatedTabScreen>
    <FinanceNavigator />
  </AnimatedTabScreen>
));
const MemoizedSettingsNavigator = memo(() => (
  <AnimatedTabScreen>
    <SettingsNavigator />
  </AnimatedTabScreen>
));

// 粒子数量
const PARTICLE_COUNT = 6;

/**
 * 粒子组件 - 点击时散开的小光点
 */
interface ParticleProps {
  index: number;
  color: string;
  trigger: boolean;
}

const Particle: React.FC<ParticleProps> = ({ index, color, trigger }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trigger) {
      // 随机角度和距离
      const angle = (index / PARTICLE_COUNT) * Math.PI * 2 + Math.random() * 0.5;
      const distance = 25 + Math.random() * 15;
      const targetX = Math.cos(angle) * distance;
      const targetY = Math.sin(angle) * distance;

      // 重置位置
      translateX.setValue(0);
      translateY.setValue(0);
      opacity.setValue(1);
      scale.setValue(0.3);

      // 动画
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: targetX,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: targetY,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [trigger]);

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          backgroundColor: color,
          transform: [{ translateX }, { translateY }, { scale }],
          opacity,
        },
      ]}
    />
  );
};

/**
 * 动画图标组件
 */
interface AnimatedTabIconProps {
  routeName: string;
  focused: boolean;
  color: string;
  size: number;
  onPress?: () => void;
}

const AnimatedTabIcon: React.FC<AnimatedTabIconProps> = ({
  routeName,
  focused,
  color,
  size,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const [particleTrigger, setParticleTrigger] = useState(false);
  const prevFocused = useRef(focused);

  useEffect(() => {
    // 检测从未激活变为激活
    if (focused && !prevFocused.current) {
      // 触发粒子效果
      setParticleTrigger(true);
      setTimeout(() => setParticleTrigger(false), 50);

      // 弹跳动画
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.3,
          friction: 3,
          tension: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1.1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();

      // 向上弹跳
      Animated.sequence([
        Animated.timing(translateYAnim, {
          toValue: -6,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 3,
          tension: 80,
          useNativeDriver: true,
        }),
      ]).start();

      // 发光效果
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!focused && prevFocused.current) {
      // 从激活变为未激活
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }).start();
    }

    prevFocused.current = focused;
  }, [focused]);

  // 记账图标特殊旋转
  useEffect(() => {
    if (routeName === 'FinanceTab') {
      Animated.spring(rotateAnim, {
        toValue: focused ? 1 : 0,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }).start();
    }

    // 设置图标旋转（仅针对设置页面）
    if (routeName === 'SettingsTab') {
      Animated.spring(rotateAnim, {
        toValue: focused ? 1 : 0,
        friction: 8,
        tension: 60,
        useNativeDriver: true,
      }).start();
    }
  }, [focused, routeName]);

  // 选择图标
  let iconName: keyof typeof Ionicons.glyphMap = 'help-circle';
  if (routeName === 'NotesTab') {
    iconName = focused ? 'document-text' : 'document-text-outline';
  } else if (routeName === 'TasksTab') {
    iconName = focused ? 'checkbox' : 'checkbox-outline';
  } else if (routeName === 'FragmentsTab') {
    iconName = focused ? 'leaf' : 'leaf-outline';
  } else if (routeName === 'FinanceTab') {
    iconName = focused ? 'wallet' : 'wallet-outline';
  } else if (routeName === 'SettingsTab') {
    iconName = focused ? 'settings' : 'settings-outline';
  }

  // 计算旋转角度
  let rotation = '0deg';
  if (routeName === 'FinanceTab') {
    rotation = rotateAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '15deg'],
    }) as any;
  } else if (routeName === 'SettingsTab') {
    rotation = rotateAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '90deg'],
    }) as any;
  }

  // 粒子颜色
  const particleColor = focused ? COLORS.neon.red : COLORS.text.tertiary;

  return (
    <View style={styles.iconContainer}>
      {/* 粒子效果 */}
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <Particle key={i} index={i} color={particleColor} trigger={particleTrigger} />
      ))}

      {/* 发光背景 */}
      <Animated.View
        style={[
          styles.glowBackground,
          {
            backgroundColor: COLORS.neon.red,
            opacity: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.3],
            }),
            transform: [
              {
                scale: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.5, 1.5],
                }),
              },
            ],
          },
        ]}
      />

      {/* 图标 */}
      <Animated.View
        style={{
          transform: [
            { scale: scaleAnim },
            { translateY: translateYAnim },
            { rotate: rotation },
          ],
        }}
      >
        <Ionicons name={iconName} size={size} color={color} />
      </Animated.View>
    </View>
  );
};

/**
 * 自定义 Tab Bar 按钮
 */
const CustomTabBarButton: React.FC<any> = ({
  children,
  onPress,
  ...rest
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      friction: 5,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 100,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = (e: any) => {
    haptic('light');
    onPress?.(e);
  };

  return (
    <Pressable
      {...rest}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabButton}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        {children}
      </Animated.View>
    </Pressable>
  );
};

export const TabNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, SPACING.sm);

  return (
    <Tab.Navigator
      initialRouteName="FragmentsTab"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => (
          <AnimatedTabIcon
            routeName={route.name}
            focused={focused}
            color={color}
            size={size}
          />
        ),
        tabBarButton: (props) => <CustomTabBarButton {...props} />,
        tabBarActiveTintColor: COLORS.neon.red,
        tabBarInactiveTintColor: COLORS.text.tertiary,
        tabBarStyle: {
          backgroundColor: COLORS.background.secondary,
          borderTopColor: COLORS.glass.hairline,
          borderTopWidth: 1,
          height: 75 + bottomPadding,
          paddingBottom: bottomPadding + SPACING.xs,
          paddingTop: SPACING.md,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: {
          fontSize: FONT_SIZES.xs,
          fontWeight: '600',
          marginTop: 2,
        },
        // 关键优化：预加载所有页面，避免首次切换闪屏
        lazy: false,
        // 不在失焦时卸载，保持页面状态
        unmountOnBlur: false,
        // 冻结后台页面，减少重渲染
        freezeOnBlur: true,
      })}
    >
      <Tab.Screen
        name="NotesTab"
        component={MemoizedNotesNavigator}
        options={{ tabBarLabel: '笔记' }}
      />
      <Tab.Screen
        name="TasksTab"
        component={MemoizedTasksNavigator}
        options={{ tabBarLabel: '任务' }}
      />
      <Tab.Screen
        name="FragmentsTab"
        component={MemoizedFragmentsNavigator}
        options={{ tabBarLabel: '片段' }}
      />
      <Tab.Screen
        name="FinanceTab"
        component={MemoizedFinanceNavigator}
        options={{ tabBarLabel: '记账' }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={MemoizedSettingsNavigator}
        options={{ tabBarLabel: '设置' }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    width: 50,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  particle: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  glowBackground: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
