/**
 * 任务模块导航（优化动画）
 * Tasks Module Navigator - Optimized Transitions
 */

import React from 'react';
import { createStackNavigator, CardStyleInterpolators } from '@react-navigation/stack';
import { COLORS } from '../constants/theme';
import { TasksListScreen, TaskDetailScreen, TaskEditScreen } from '../modules/tasks/screens';

export type TasksStackParamList = {
  TasksList: undefined;
  TaskDetail: { taskId: string };
  TaskEdit: { taskId: string };
};

const Stack = createStackNavigator<TasksStackParamList>();

export const TasksNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: COLORS.background.primary },
        // 使用水平滑动动画，更流畅不闪烁
        cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
        // 启用手势返回
        gestureEnabled: true,
        gestureDirection: 'horizontal',
        // 优化性能
        detachPreviousScreen: false,
      }}
    >
      <Stack.Screen name="TasksList" component={TasksListScreen} />
      <Stack.Screen name="TaskDetail" component={TaskDetailScreen} />
      <Stack.Screen name="TaskEdit" component={TaskEditScreen} />
    </Stack.Navigator>
  );
};
