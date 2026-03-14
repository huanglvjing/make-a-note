/**
 * 记账列表页面
 * Transactions List Screen
 */

import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
  SectionList,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import { format, isToday, isYesterday, startOfDay, isSameDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { useFinanceStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { Transaction, Category, Account } from '../types';

const TWLinearGradient = styled(LinearGradient);

interface TransactionsScreenProps {
  navigation: any;
}

/**
 * 金额格式化
 */
const formatAmount = (amount: number): string => {
  return amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * 日期分组标题格式化
 */
const formatDateHeader = (date: Date): string => {
  if (isToday(date)) {
    return '今天';
  } else if (isYesterday(date)) {
    return '昨天';
  }
  return format(date, 'MM月dd日 EEEE', { locale: zhCN });
};

/**
 * 筛选标签
 */
const FilterChip: React.FC<{
  label: string;
  isActive: boolean;
  onPress: () => void;
}> = ({ label, isActive, onPress }) => (
  <Pressable
    onPress={() => {
      haptic('light');
      onPress();
    }}
    className="px-md py-xs rounded-full mr-sm"
    style={{
      backgroundColor: isActive ? `${COLORS.neon.red}25` : COLORS.glass.surface,
      borderWidth: 1,
      borderColor: isActive ? COLORS.neon.red : COLORS.glass.hairline,
    }}
  >
    <Text
      className={`text-sm ${isActive ? 'font-semibold text-neon-red' : 'text-text-secondary'}`}
    >
      {label}
    </Text>
  </Pressable>
);

/**
 * 交易项组件
 */
const TransactionItem: React.FC<{
  transaction: Transaction;
  category: Category | undefined;
  account: Account | undefined;
  targetAccount: Account | undefined;
  onPress: () => void;
  onDelete: () => void;
}> = ({ transaction, category, account, targetAccount, onPress, onDelete }) => {
  const swipeableRef = useRef<Swipeable>(null);

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    const scale = dragX.interpolate({
      inputRange: [-80, 0],
      outputRange: [1, 0],
      extrapolate: 'clamp',
    });

    return (
      <Pressable
        onPress={() => {
          swipeableRef.current?.close();
          onDelete();
        }}
        className="w-20 items-center justify-center bg-error rounded-r-lg"
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <Ionicons name="trash-outline" size={24} color={COLORS.neon.white} />
        </Animated.View>
      </Pressable>
    );
  };

  const isExpense = transaction.type === 'expense';
  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';

  const getIcon = () => {
    if (isTransfer) return 'swap-horizontal';
    return category?.icon || 'help-circle';
  };

  const getColor = () => {
    if (isTransfer) return COLORS.neon.orange;
    if (isExpense) return COLORS.neon.red;
    return COLORS.success;
  };

  const getTitle = () => {
    if (isTransfer) {
      return `${account?.name || '未知'} → ${targetAccount?.name || '未知'}`;
    }
    return category?.name || '未分类';
  };

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      rightThreshold={40}
      overshootRight={false}
    >
      <Pressable
        onPress={onPress}
        className="flex-row items-center py-md px-lg bg-bg-primary"
        style={({ pressed }) => pressed && { backgroundColor: COLORS.glass.surface }}
      >
        {/* 图标 */}
        <View
          className="w-11 h-11 rounded-xl items-center justify-center mr-md"
          style={{
            backgroundColor: `${getColor()}20`,
          }}
        >
          <Ionicons name={getIcon() as any} size={22} color={getColor()} />
        </View>

        {/* 信息 */}
        <View className="flex-1">
          <Text className="text-md text-text-primary font-medium" numberOfLines={1}>
            {getTitle()}
          </Text>
          <View className="flex-row items-center mt-xs">
            <Text className="text-xs text-text-tertiary">
              {!isTransfer && `${account?.name || '未知'} · `}
              {format(transaction.date, 'HH:mm')}
            </Text>
            {transaction.note && (
              <Text className="text-xs text-text-disabled ml-sm" numberOfLines={1}>
                {transaction.note}
              </Text>
            )}
          </View>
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
    </Swipeable>
  );
};

/**
 * 日期分组头部
 */
const SectionHeader: React.FC<{
  date: Date;
  income: number;
  expense: number;
}> = ({ date, income, expense }) => (
  <View className="flex-row justify-between items-center px-lg py-sm bg-bg-secondary border-b border-glass-hairline">
    <Text className="text-sm font-semibold text-text-primary">
      {formatDateHeader(date)}
    </Text>
    <View className="flex-row items-center gap-md">
      {income > 0 && (
        <Text className="text-xs text-success">+{formatAmount(income)}</Text>
      )}
      {expense > 0 && (
        <Text className="text-xs text-neon-red">-{formatAmount(expense)}</Text>
      )}
    </View>
  </View>
);

/**
 * 记账列表主页面
 */
export const TransactionsScreen: React.FC<TransactionsScreenProps> = ({ navigation }) => {
  const {
    transactions,
    accounts,
    categories,
    getAccountById,
    getCategoryById,
    deleteTransaction,
  } = useFinanceStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const { toast, success, error, hide: hideToast } = useToast();
  const { dialog, showConfirm, hideDialog } = useConfirmDialog();

  // 筛选和分组数据
  const sections = useMemo(() => {
    // 筛选
    let filtered = [...transactions];

    // 按类型筛选
    if (filterType !== 'all') {
      filtered = filtered.filter((t) => t.type === filterType);
    }

    // 按搜索词筛选
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((t) => {
        const category = t.categoryId ? getCategoryById(t.categoryId) : null;
        const account = getAccountById(t.accountId);
        return (
          category?.name.toLowerCase().includes(query) ||
          account?.name.toLowerCase().includes(query) ||
          t.note?.toLowerCase().includes(query)
        );
      });
    }

    // 按日期排序
    filtered.sort((a, b) => b.date - a.date);

    // 按日期分组
    const grouped: { [key: string]: Transaction[] } = {};
    filtered.forEach((t) => {
      const dayKey = format(t.date, 'yyyy-MM-dd');
      if (!grouped[dayKey]) {
        grouped[dayKey] = [];
      }
      grouped[dayKey].push(t);
    });

    // 转换为 SectionList 格式
    return Object.entries(grouped).map(([dateKey, data]) => {
      const date = new Date(dateKey);
      const income = data
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      const expense = data
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        date,
        income,
        expense,
        data,
      };
    });
  }, [transactions, filterType, searchQuery, getCategoryById, getAccountById]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const handleTransactionPress = useCallback(
    (transactionId: string) => {
      navigation.navigate('TransactionForm', { transactionId });
    },
    [navigation]
  );

  const handleDeleteTransaction = useCallback(
    (transaction: Transaction) => {
      const category = transaction.categoryId
        ? getCategoryById(transaction.categoryId)
        : null;
      showConfirm({
        title: '删除记录',
        message: `确定要删除这条${category?.name || '转账'}记录吗？账户余额将被恢复。`,
        type: 'danger',
        confirmText: '删除',
        onConfirm: async () => {
          await deleteTransaction(transaction.id);
          success('已删除');
        },
      });
    },
    [deleteTransaction, getCategoryById, showConfirm, success]
  );

  const handleAddTransaction = useCallback(() => {
    navigation.navigate('TransactionForm');
  }, [navigation]);

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 头部 */}
        <View className="px-lg py-md border-b border-glass-hairline">
          <View className="flex-row justify-between items-center mb-md">
            <Pressable onPress={() => navigation.goBack()} className="p-sm">
              <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
            </Pressable>
            <Text className="text-lg font-semibold text-text-primary">账单记录</Text>
            <View className="w-10" />
          </View>

          {/* 搜索栏 */}
          <View className="flex-row items-center bg-glass-surface rounded-lg px-md border border-glass-border">
            <Ionicons name="search" size={18} color={COLORS.text.tertiary} />
            <TextInput
              className="flex-1 py-sm px-sm text-md text-text-primary"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="搜索分类、账户或备注..."
              placeholderTextColor={COLORS.text.disabled}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.text.tertiary} />
              </Pressable>
            )}
          </View>

          {/* 筛选标签 */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-md"
            contentContainerStyle={{ paddingRight: SPACING.md }}
          >
            <FilterChip
              label="全部"
              isActive={filterType === 'all'}
              onPress={() => setFilterType('all')}
            />
            <FilterChip
              label="支出"
              isActive={filterType === 'expense'}
              onPress={() => setFilterType('expense')}
            />
            <FilterChip
              label="收入"
              isActive={filterType === 'income'}
              onPress={() => setFilterType('income')}
            />
            <FilterChip
              label="转账"
              isActive={filterType === 'transfer'}
              onPress={() => setFilterType('transfer')}
            />
          </ScrollView>
        </View>

        {/* 列表 */}
        {sections.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <Ionicons name="receipt-outline" size={64} color={COLORS.text.disabled} />
            <Text className="text-md text-text-tertiary mt-lg">
              {searchQuery ? '未找到匹配的记录' : '暂无账单记录'}
            </Text>
            {!searchQuery && (
              <Pressable
                onPress={handleAddTransaction}
                className="mt-lg"
                style={({ pressed }) => pressed && { opacity: 0.7 }}
              >
                <TWLinearGradient
                  colors={[COLORS.neon.red, COLORS.neon.redLight]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  className="px-xl py-md rounded-lg"
                  style={SHADOWS.sm}
                >
                  <Text className="text-md font-semibold text-text-primary">记一笔</Text>
                </TWLinearGradient>
              </Pressable>
            )}
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TransactionItem
                transaction={item}
                category={item.categoryId ? getCategoryById(item.categoryId) : undefined}
                account={getAccountById(item.accountId)}
                targetAccount={
                  item.targetAccountId ? getAccountById(item.targetAccountId) : undefined
                }
                onPress={() => handleTransactionPress(item.id)}
                onDelete={() => handleDeleteTransaction(item)}
              />
            )}
            renderSectionHeader={({ section }) => (
              <SectionHeader
                date={section.date}
                income={section.income}
                expense={section.expense}
              />
            )}
            stickySectionHeadersEnabled
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: SPACING.xxxl }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={COLORS.neon.red}
                colors={[COLORS.neon.red]}
              />
            }
          />
        )}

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

        {/* Toast */}
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />

        {/* 确认对话框 */}
        <ConfirmDialog
          visible={dialog.visible}
          title={dialog.title}
          message={dialog.message}
          confirmText={dialog.confirmText}
          cancelText={dialog.cancelText}
          type={dialog.type}
          onConfirm={dialog.onConfirm}
          onCancel={dialog.onCancel}
        />
      </CyberBackground>
    </SafeAreaView>
  );
};
