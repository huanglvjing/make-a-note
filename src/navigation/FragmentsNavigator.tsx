/**
 * 片段模块导航器
 * Fragments Module Navigator - Inner Space Navigation
 */

import React from 'react';
import { createStackNavigator, CardStyleInterpolators } from '@react-navigation/stack';
import { COLORS } from '../constants/theme';
import { FragmentsListScreen, FragmentViewScreen, FragmentDetailScreen } from '../modules/fragments/screens';

export type FragmentsStackParamList = {
  FragmentsList: undefined;
  FragmentView: { fragmentId: string };
  FragmentEdit: { fragmentId?: string; type?: 'thought' | 'quote' | 'moment' };
};

const Stack = createStackNavigator<FragmentsStackParamList>();

export const FragmentsNavigator: React.FC = () => {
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
      <Stack.Screen name="FragmentsList" component={FragmentsListScreen} />
      <Stack.Screen name="FragmentView" component={FragmentViewScreen} />
      <Stack.Screen
        name="FragmentEdit"
        component={FragmentDetailScreen}
        options={{
          cardStyleInterpolator: CardStyleInterpolators.forModalPresentationIOS,
          gestureDirection: 'vertical',
        }}
      />
    </Stack.Navigator>
  );
};
