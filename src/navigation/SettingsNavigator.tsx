/**
 * 设置模块导航器（优化动画）
 * Settings Module Navigator - Optimized Transitions
 */

import React from 'react';
import { createStackNavigator, CardStyleInterpolators } from '@react-navigation/stack';
import { COLORS } from '../constants/theme';
import {
  SettingsScreen,
  CanvasListScreen,
  CanvasEditorScreen,
  AboutScreen,
  DonateScreen,
} from '../modules/settings/screens';

export type SettingsStackParamList = {
  Settings: undefined;
  CanvasList: undefined;
  CanvasEditor: { drawingId: string };
  About: undefined;
  Donate: undefined;
};

const Stack = createStackNavigator<SettingsStackParamList>();

export const SettingsNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: COLORS.background.primary },
        cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
        gestureEnabled: true,
        gestureDirection: 'horizontal',
        detachPreviousScreen: false,
      }}
    >
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="CanvasList" component={CanvasListScreen} />
      <Stack.Screen
        name="CanvasEditor"
        component={CanvasEditorScreen}
        options={{
          gestureEnabled: false,
        }}
      />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Donate" component={DonateScreen} />
    </Stack.Navigator>
  );
};
