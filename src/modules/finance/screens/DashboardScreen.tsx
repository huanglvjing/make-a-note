/**
 * 记账首页 - Dashboard 总览
 * Finance Dashboard Screen
 */

import React, { useEffect, useCallback, useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { useFinanceStore } from '../store';
import { CyberBackground, GlassCard } from '../../../components/common';
import { COLORS, SPACING, SHADOWS, GRADIENTS } from '../../../constants/theme';
import { Transaction } from '../types';

const TWLinearGradient = styled(LinearGradient);
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface DashboardScreenProps {
  navigation: any;
}

/**
 * 金额格式化
 */
const formatAmount = (amount: number, showSign = false): string => {
  const formatted = Math.abs(amount).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (showSign && amount !== 0) {
    return amount > 0 ? `+${formatted}` : `-${formatted}`;
  }
  return formatted;
};

/**
 * 总资产卡片
 */
const TotalAssetsCard: React.FC<{
  totalAssets: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyBalance: number;
}> = ({ totalAssets, monthlyIncome, monthlyExpense, monthlyBalance }) => {
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.02,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  return (
    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
      <TWLinearGradient
        colors={['rgba(255, 0, 60, 0.15)', 'rgba(255, 0, 60, 0.05)', 'rgba(17, 17, 24, 0.8)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="rounded-xl border border-glass-border overflow-hidden"
        style={SHADOWS.glow}
      >
        <View className="p-lg">
          {/* 总资产 */}
          <View className="items-center mb-lg">
            <Text className="text-sm text-text-secondary mb-xs">总资产</Text>
            <View className="flex-row items-baseline">
              <Text className="text-sm text-text-tertiary mr-xs">¥</Text>
              <Text className="text-xxxl font-bold text-text-primary">
                {formatAmount(totalAssets)}
              </Text>
            </View>
          </View>

          {/* 分隔线 */}
          <View className="h-[1] bg-glass-hairline mb-md" />

          {/* 本月收支 */}
          <View className="flex-row justify-between">
            <View className="flex-1 items-center">
              <Text className="text-xs text-text-tertiary mb-xs">本月收入</Text>
              <Text className="text-md font-semibold text-success">
                +{formatAmount(monthlyIncome)}
              </Text>
            </View>
            <View className="w-[1] bg-glass-hairline" />
            <View className="flex-1 items-center">
              <Text className="text-xs text-text-tertiary mb-xs">本月支出</Text>
              <Text className="text-md font-semibold text-neon-red">
                -{formatAmount(monthlyExpense)}
              </Text>
            </View>
            <View className="w-[1] bg-glass-hairline" />
            <View className="flex-1 items-center">
              <Text className="text-xs text-text-tertiary mb-xs">本月结余</Text>
              <Text
                className={`text-md font-semibold ${
                  monthlyBalance >= 0 ? 'text-success' : 'text-neon-red'
                }`}
              >
                {formatAmount(monthlyBalance, true)}
              </Text>
            </View>
          </View>
        </View>
      </TWLinearGradient>
    </Animated.View>
  );
};

/**
 * 快捷入口
 */
const QuickActions: React.FC<{
  onAddTransaction: () => void;
  onViewAccounts: () => void;
  onViewStats: () => void;
  onViewGoals: () => void;
}> = ({ onAddTransaction, onViewAccounts, onViewStats, onViewGoals }) => {
  const actions = [
    { icon: 'add-circle', label: '记一笔', color: COLORS.neon.red, onPress: onAddTransaction },
    { icon: 'wallet', label: '账户', color: COLORS.neon.orange, onPress: onViewAccounts },
    { icon: 'stats-chart', label: '统计', color: COLORS.success, onPress: onViewStats },
    { icon: 'flag', label: '目标', color: '#9C27B0', onPress: onViewGoals },
  ];

  return (
    <View className="flex-row justify-between mt-lg">
      {actions.map((action, index) => (
        <Pressable
          key={action.label}
          onPress={() => {
            haptic('light');
            action.onPress();
          }}
          className="items-center flex-1"
          style={({ pressed }) => pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] }}
        >
          <View
            className="w-14 h-14 rounded-xl items-center justify-center mb-sm"
            style={{
              backgroundColor: `${action.color}20`,
              borderWidth: 1,
              borderColor: `${action.color}40`,
            }}
          >
            <Ionicons name={action.icon as any} size={26} color={action.color} />
          </View>
          <Text className="text-xs text-text-secondary">{action.label}</Text>
        </Pressable>
      ))}
    </View>
  );
};

/**
 * 迷你趋势图
 */
const MiniTrendChart: React.FC<{
  data: { income: number; expense: number }[];
}> = ({ data }) => {
  const maxValue = Math.max(...data.map((d) => Math.max(d.income, d.expense)), 1);
  const chartHeight = 60;
  const barWidth = (SCREEN_WIDTH - SPACING.lg * 2 - SPACING.md * 2 - 8 * data.length) / data.length;

  return (
    <View className="mt-md">
      <View className="flex-row items-end justify-between h-[60]">
        {data.slice(-7).map((item, index) => {
          const expenseHeight = (item.expense / maxValue) * chartHeight;
          const incomeHeight = (item.income / maxValue) * chartHeight;
          return (
            <View key={index} className="items-center gap-[2]">
              {/* 收入条 */}
              <View
                style={{
                  width: barWidth,
                  height: Math.max(incomeHeight, 2),
                  backgroundColor: COLORS.success + '60',
                  borderRadius: 2,
                }}
              />
              {/* 支出条 */}
              <View
                style={{
                  width: barWidth,
                  height: Math.max(expenseHeight, 2),
                  backgroundColor: COLORS.neon.red + '80',
                  borderRadius: 2,
                }}
              />
            </View>
          );
        })}
      </View>
      <View className="flex-row justify-between mt-xs">
        <View className="flex-row items-center">
          <View className="w-2 h-2 rounded-full mr-xs" style={{ backgroundColor: COLORS.success + '60' }} />
          <Text className="text-xs text-text-tertiary">收入</Text>
        </View>
        <View className="flex-row items-center">
          <View className="w-2 h-2 rounded-full mr-xs" style={{ backgroundColor: COLORS.neon.red + '80' }} />
          <Text className="text-xs text-text-tertiary">支出</Text>
        </View>
      </View>
    </View>
  );
};

/**
 * 最近账单项
 */
const TransactionItem: React.FC<{
  transaction: Transaction;
  categoryName: string;
  categoryIcon: string;
  accountName: string;
  onPress: () => void;
}> = ({ transaction, categoryName, categoryIcon, accountName, onPress }) => {
  const isExpense = transaction.type === 'expense';
  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';

  const displayDate = useMemo(() => {
    const date = new Date(transaction.date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return '今天 ' + format(date, 'HH:mm');
    } else if (date.toDateString() === yesterday.toDateString()) {
      return '昨天 ' + format(date, 'HH:mm');
    }
    return format(date, 'MM/dd HH:mm');
  }, [transaction.date]);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center py-md border-b border-glass-hairline"
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      {/* 图标 */}
      <View
        className="w-10 h-10 rounded-lg items-center justify-center mr-md"
        style={{
          backgroundColor: isTransfer
            ? `${COLORS.neon.orange}20`
            : isExpense
            ? `${COLORS.neon.red}20`
            : `${COLORS.success}20`,
        }}
      >
        <Ionicons
          name={isTransfer ? 'swap-horizontal' : (categoryIcon as any)}
          size={20}
          color={isTransfer ? COLORS.neon.orange : isExpense ? COLORS.neon.red : COLORS.success}
        />
      </View>

      {/* 信息 */}
      <View className="flex-1">
        <Text className="text-md text-text-primary font-medium" numberOfLines={1}>
          {isTransfer ? '转账' : categoryName}
        </Text>
        <Text className="text-xs text-text-tertiary mt-xs">
          {accountName} · {displayDate}
        </Text>
      </View>

      {/* 金额 */}
      <Text
        className={`text-md font-semibold ${
          isIncome ? 'text-success' : isExpense ? 'text-neon-red' : 'text-text-primary'
        }`}
      >
        {isIncome ? '+' : isExpense ? '-' : ''}
        ¥{formatAmount(transaction.amount)}
      </Text>
    </Pressable>
  );
};

/**
 * Dashboard 主页面
 */
export const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const {
    loadAllData,
    accounts,
    transactions,
    categories,
    getTotalBalance,
    getMonthlyIncome,
    getMonthlyExpense,
    getMonthlyBalance,
    getRecentTransactions,
    getAccountById,
    getCategoryById,
    getStats,
  } = useFinanceStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  }, [loadAllData]);

  // 计算数据
  const totalAssets = getTotalBalance();
  const monthlyIncome = getMonthlyIncome();
  const monthlyExpense = getMonthlyExpense();
  const monthlyBalance = getMonthlyBalance();
  const recentTransactions = getRecentTransactions(5);
  const weekStats = getStats('week');

  // 导航处理
  const handleAddTransaction = useCallback(() => {
    navigation.navigate('TransactionForm');
  }, [navigation]);

  const handleViewAccounts = useCallback(() => {
    navigation.navigate('Accounts');
  }, [navigation]);

  const handleViewStats = useCallback(() => {
    navigation.navigate('Statistics');
  }, [navigation]);

  const handleViewGoals = useCallback(() => {
    navigation.navigate('SavingsGoals');
  }, [navigation]);

  const handleViewTransactions = useCallback(() => {
    navigation.navigate('Transactions');
  }, [navigation]);

  const handleTransactionPress = useCallback(
    (transactionId: string) => {
      navigation.navigate('TransactionForm', { transactionId });
    },
    [navigation]
  );

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 标题栏 */}
        <View className="flex-row justify-between items-center px-lg py-md">
          <View>
            <Text className="text-xxl font-bold text-text-primary">记账</Text>
            <Text className="text-xs text-text-tertiary mt-xs">
              {format(new Date(), 'yyyy年MM月dd日 EEEE', { locale: zhCN })}
            </Text>
          </View>
          <Pressable
            onPress={handleViewTransactions}
            className="p-sm"
            style={({ pressed }) => pressed && { opacity: 0.7 }}
          >
            <Ionicons name="list" size={24} color={COLORS.text.secondary} />
          </Pressable>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.neon.red}
              colors={[COLORS.neon.red]}
            />
          }
        >
          {/* 总资产卡片 */}
          <TotalAssetsCard
            totalAssets={totalAssets}
            monthlyIncome={monthlyIncome}
            monthlyExpense={monthlyExpense}
            monthlyBalance={monthlyBalance}
          />

          {/* 快捷入口 */}
          <QuickActions
            onAddTransaction={handleAddTransaction}
            onViewAccounts={handleViewAccounts}
            onViewStats={handleViewStats}
            onViewGoals={handleViewGoals}
          />

          {/* 收支趋势 */}
          <GlassCard style={{ marginTop: SPACING.lg }}>
            <View className="p-md">
              <View className="flex-row justify-between items-center mb-sm">
                <Text className="text-md font-semibold text-text-primary">近7日收支</Text>
                <Pressable
                  onPress={handleViewStats}
                  className="flex-row items-center"
                  style={({ pressed }) => pressed && { opacity: 0.7 }}
                >
                  <Text className="text-xs text-text-tertiary mr-xs">更多</Text>
                  <Ionicons name="chevron-forward" size={14} color={COLORS.text.tertiary} />
                </Pressable>
              </View>
              <MiniTrendChart data={weekStats.trendData} />
            </View>
          </GlassCard>

          {/* 最近账单 */}
          <GlassCard style={{ marginTop: SPACING.lg }}>
            <View className="p-md">
              <View className="flex-row justify-between items-center mb-sm">
                <Text className="text-md font-semibold text-text-primary">最近账单</Text>
                <Pressable
                  onPress={handleViewTransactions}
                  className="flex-row items-center"
                  style={({ pressed }) => pressed && { opacity: 0.7 }}
                >
                  <Text className="text-xs text-text-tertiary mr-xs">全部</Text>
                  <Ionicons name="chevron-forward" size={14} color={COLORS.text.tertiary} />
                </Pressable>
              </View>

              {recentTransactions.length === 0 ? (
                <View className="items-center py-xl">
                  <Ionicons name="receipt-outline" size={48} color={COLORS.text.disabled} />
                  <Text className="text-sm text-text-tertiary mt-md">暂无账单记录</Text>
                  <Pressable
                    onPress={handleAddTransaction}
                    className="mt-md"
                    style={({ pressed }) => pressed && { opacity: 0.7 }}
                  >
                    <Text className="text-sm text-neon-red">记一笔</Text>
                  </Pressable>
                </View>
              ) : (
                recentTransactions.map((transaction) => {
                  const account = getAccountById(transaction.accountId);
                  const category = transaction.categoryId
                    ? getCategoryById(transaction.categoryId)
                    : null;
                  return (
                    <TransactionItem
                      key={transaction.id}
                      transaction={transaction}
                      categoryName={category?.name || '未分类'}
                      categoryIcon={category?.icon || 'help-circle'}
                      accountName={account?.name || '未知账户'}
                      onPress={() => handleTransactionPress(transaction.id)}
                    />
                  );
                })
              )}
            </View>
          </GlassCard>
        </ScrollView>

        {/* 悬浮记账按钮 */}
        <Pressable
          onPress={() => {
            haptic('medium');
            handleAddTransaction();
          }}
          className="absolute right-lg bottom-lg"
          style={({ pressed }) => [
            pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
          ]}
        >
          <TWLinearGradient
            colors={[COLORS.neon.red, COLORS.neon.redLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="w-14 h-14 rounded-full items-center justify-center"
            style={SHADOWS.glow}
          >
            <Ionicons name="add" size={28} color={COLORS.neon.white} />
          </TWLinearGradient>
        </Pressable>
      </CyberBackground>
    </SafeAreaView>
  );
};
