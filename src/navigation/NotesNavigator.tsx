/**
 * 笔记模块导航（优化动画）
 * Notes Module Navigator - Optimized Transitions
 */

import React from 'react';
import { createStackNavigator, CardStyleInterpolators } from '@react-navigation/stack';
import { COLORS } from '../constants/theme';

// 导入笔记页面
import { NotesListScreen, NoteDetailScreen } from '../modules/notes/screens/index';

export type NotesStackParamList = {
  NotesList: undefined;
  NoteDetail: { noteId: string };
};

const Stack = createStackNavigator<NotesStackParamList>();

export const NotesNavigator: React.FC = () => {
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
      <Stack.Screen name="NotesList" component={NotesListScreen} />
      <Stack.Screen name="NoteDetail" component={NoteDetailScreen} />
    </Stack.Navigator>
  );
};
