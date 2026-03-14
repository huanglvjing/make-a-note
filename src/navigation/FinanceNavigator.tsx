/**
 * 记账模块导航器（优化动画）
 * Finance Module Navigator - Optimized Transitions
 */

import React from 'react';
import { createStackNavigator, CardStyleInterpolators } from '@react-navigation/stack';
import { COLORS } from '../constants/theme';
import {
  DashboardScreen,
  AccountsScreen,
  TransactionFormScreen,
  TransactionsScreen,
  StatisticsScreen,
  SavingsGoalsScreen,
  SavingsGoalDetailScreen,
} from '../modules/finance/screens';

export type FinanceStackParamList = {
  Dashboard: undefined;
  Accounts: undefined;
  TransactionForm: { transactionId?: string } | undefined;
  Transactions: undefined;
  Statistics: undefined;
  SavingsGoals: undefined;
  SavingsGoalDetail: { goalId: string };
};

const Stack = createStackNavigator<FinanceStackParamList>();

export const FinanceNavigator: React.FC = () => {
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
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="Accounts" component={AccountsScreen} />
      <Stack.Screen
        name="TransactionForm"
        component={TransactionFormScreen}
        options={{
          // 记账表单使用向上滑动动画
          cardStyleInterpolator: CardStyleInterpolators.forModalPresentationIOS,
          gestureDirection: 'vertical',
        }}
      />
      <Stack.Screen name="Transactions" component={TransactionsScreen} />
      <Stack.Screen name="Statistics" component={StatisticsScreen} />
      <Stack.Screen name="SavingsGoals" component={SavingsGoalsScreen} />
      <Stack.Screen name="SavingsGoalDetail" component={SavingsGoalDetailScreen} />
    </Stack.Navigator>
  );
};
