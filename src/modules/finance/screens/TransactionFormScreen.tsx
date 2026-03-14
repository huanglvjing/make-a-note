/**
 * 记账表单页面（新增/编辑）
 * Transaction Form Screen
 */

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
  Keyboard,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { useFinanceStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { TransactionType, Category, Account } from '../types';

const TWLinearGradient = styled(LinearGradient);

interface TransactionFormScreenProps {
  route: any;
  navigation: any;
}

/**
 * 交易类型标签
 */
const TransactionTypeTabs: React.FC<{
  selected: TransactionType;
  onSelect: (type: TransactionType) => void;
}> = ({ selected, onSelect }) => {
  const tabs: { type: TransactionType; label: string; color: string }[] = [
    { type: 'expense', label: '支出', color: COLORS.neon.red },
    { type: 'income', label: '收入', color: COLORS.success },
    { type: 'transfer', label: '转账', color: COLORS.neon.orange },
  ];

  return (
    <View className="flex-row bg-glass-surface rounded-xl p-xs border border-glass-border">
      {tabs.map((tab) => {
        const isSelected = selected === tab.type;
        return (
          <Pressable
            key={tab.type}
            onPress={() => {
              haptic('light');
              onSelect(tab.type);
            }}
            className="flex-1 py-sm rounded-lg items-center"
            style={isSelected ? { backgroundColor: `${tab.color}25` } : undefined}
          >
            <Text
              className={`text-md ${isSelected ? 'font-semibold' : ''}`}
              style={{ color: isSelected ? tab.color : COLORS.text.tertiary }}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

/**
 * 数字键盘
 */
const NumberPad: React.FC<{
  onInput: (value: string) => void;
  onDelete: () => void;
  onClear: () => void;
  onDone: () => void;
}> = ({ onInput, onDelete, onClear, onDone }) => {
  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['.', '0', 'delete'],
  ];

  const handlePress = (key: string) => {
    haptic('light');
    if (key === 'delete') {
      onDelete();
    } else {
      onInput(key);
    }
  };

  return (
    <View className="bg-bg-secondary rounded-t-xl pt-sm pb-lg px-sm">
      <View className="flex-row">
        <View className="flex-[3]">
          {keys.map((row, rowIndex) => (
            <View key={rowIndex} className="flex-row">
              {row.map((key) => (
                <Pressable
                  key={key}
                  onPress={() => handlePress(key)}
                  className="flex-1 h-14 items-center justify-center m-xs rounded-lg bg-glass-surface"
                  style={({ pressed }) => pressed && { backgroundColor: COLORS.glass.surfaceHover }}
                >
                  {key === 'delete' ? (
                    <Ionicons name="backspace-outline" size={24} color={COLORS.text.secondary} />
                  ) : (
                    <Text className="text-xl text-text-primary font-medium">{key}</Text>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        </View>
        <View className="flex-1 ml-xs">
          <Pressable
            onPress={() => {
              haptic('light');
              onClear();
            }}
            className="flex-1 items-center justify-center m-xs rounded-lg bg-glass-surface"
            style={({ pressed }) => pressed && { backgroundColor: COLORS.glass.surfaceHover }}
          >
            <Text className="text-md text-text-tertiary">清空</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              haptic('medium');
              onDone();
            }}
            className="flex-[3] items-center justify-center m-xs rounded-lg overflow-hidden"
          >
            <TWLinearGradient
              colors={[COLORS.neon.red, COLORS.neon.redLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="flex-1 w-full items-center justify-center"
            >
              <Text className="text-lg text-text-primary font-semibold">完成</Text>
            </TWLinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

/**
 * 分类选择器
 */
const CategorySelector: React.FC<{
  categories: Category[];
  selected: string | null;
  onSelect: (categoryId: string) => void;
}> = ({ categories, selected, onSelect }) => {
  return (
    <View className="flex-row flex-wrap gap-sm">
      {categories.map((category) => {
        const isSelected = selected === category.id;
        return (
          <Pressable
            key={category.id}
            onPress={() => {
              haptic('light');
              onSelect(category.id);
            }}
            className="items-center py-sm px-md rounded-xl"
            style={{
              backgroundColor: isSelected ? `${COLORS.neon.red}25` : COLORS.glass.surface,
              borderWidth: 1,
              borderColor: isSelected ? COLORS.neon.red : COLORS.glass.hairline,
              minWidth: 70,
            }}
          >
            <View
              className="w-10 h-10 rounded-full items-center justify-center mb-xs"
              style={{
                backgroundColor: isSelected ? `${COLORS.neon.red}30` : COLORS.glass.surfaceHover,
              }}
            >
              <Ionicons
                name={category.icon as any}
                size={20}
                color={isSelected ? COLORS.neon.red : COLORS.text.secondary}
              />
            </View>
            <Text
              className={`text-xs ${isSelected ? 'font-semibold text-neon-red' : 'text-text-secondary'}`}
            >
              {category.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

/**
 * 账户选择器
 */
const AccountSelector: React.FC<{
  accounts: Account[];
  selected: string | null;
  onSelect: (accountId: string) => void;
  label?: string;
}> = ({ accounts, selected, onSelect, label = '选择账户' }) => {
  const selectedAccount = accounts.find((a) => a.id === selected);

  if (accounts.length === 0) {
    return (
      <View className="p-md bg-glass-surface rounded-lg border border-glass-border">
        <Text className="text-sm text-text-tertiary text-center">暂无账户，请先添加账户</Text>
      </View>
    );
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="flex-row gap-sm">
        {accounts.map((account) => {
          const isSelected = selected === account.id;
          return (
            <Pressable
              key={account.id}
              onPress={() => {
                haptic('light');
                onSelect(account.id);
              }}
              className="py-sm px-md rounded-xl flex-row items-center"
              style={{
                backgroundColor: isSelected ? `${COLORS.neon.red}25` : COLORS.glass.surface,
                borderWidth: 1,
                borderColor: isSelected ? COLORS.neon.red : COLORS.glass.hairline,
              }}
            >
              <Ionicons
                name="wallet-outline"
                size={16}
                color={isSelected ? COLORS.neon.red : COLORS.text.tertiary}
              />
              <Text
                className={`text-sm ml-xs ${isSelected ? 'font-semibold text-neon-red' : 'text-text-secondary'}`}
              >
                {account.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
};

/**
 * 记账表单主页面
 */
export const TransactionFormScreen: React.FC<TransactionFormScreenProps> = ({
  route,
  navigation,
}) => {
  const { transactionId } = route.params || {};
  const isEditing = !!transactionId;

  const {
    accounts,
    categories,
    transactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    getTransactionById,
    getCategoriesByType,
  } = useFinanceStore();

  // 表单状态
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [targetAccountId, setTargetAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showNumberPad, setShowNumberPad] = useState(false);

  const { toast, show: showToast, success, error, hide: hideToast } = useToast();
  const { dialog, showConfirm, hideDialog } = useConfirmDialog();

  // 加载编辑数据
  useEffect(() => {
    if (isEditing) {
      const transaction = getTransactionById(transactionId);
      if (transaction) {
        setType(transaction.type);
        setAmount(transaction.amount.toString());
        setAccountId(transaction.accountId);
        setTargetAccountId(transaction.targetAccountId || null);
        setCategoryId(transaction.categoryId || null);
        setNote(transaction.note || '');
        setDate(new Date(transaction.date));
        setShowAdvanced(!!transaction.note);
      }
    } else {
      // 默认选择第一个账户
      if (accounts.length > 0) {
        setAccountId(accounts[0].id);
      }
    }
  }, [isEditing, transactionId, accounts]);

  // 获取当前类型的分类
  const currentCategories = useMemo(() => {
    if (type === 'transfer') return [];
    return getCategoriesByType(type === 'expense' ? 'expense' : 'income');
  }, [type, getCategoriesByType]);

  // 金额输入处理
  const handleAmountInput = useCallback((value: string) => {
    setAmount((prev) => {
      // 限制小数点
      if (value === '.' && prev.includes('.')) return prev;
      // 限制小数位数
      const parts = prev.split('.');
      if (parts[1] && parts[1].length >= 2) return prev;
      // 限制整数位数
      if (parts[0] && parts[0].length >= 9 && value !== '.') return prev;
      return prev + value;
    });
  }, []);

  const handleAmountDelete = useCallback(() => {
    setAmount((prev) => prev.slice(0, -1));
  }, []);

  const handleAmountClear = useCallback(() => {
    setAmount('');
  }, []);

  // 保存处理
  const handleSave = useCallback(async () => {
    // 验证
    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      error('请输入有效金额');
      return;
    }

    if (!accountId) {
      error('请选择账户');
      return;
    }

    if (type === 'transfer' && !targetAccountId) {
      error('请选择转入账户');
      return;
    }

    if (type !== 'transfer' && !categoryId) {
      error('请选择分类');
      return;
    }

    try {
      const transactionData = {
        type,
        amount: amountNum,
        accountId,
        targetAccountId: type === 'transfer' ? targetAccountId : undefined,
        categoryId: type !== 'transfer' ? categoryId : undefined,
        note: note.trim() || undefined,
        date: date.getTime(),
      };

      if (isEditing) {
        await updateTransaction(transactionId, transactionData);
        success('已更新');
      } else {
        await createTransaction(transactionData);
        success('已记录');
      }

      setTimeout(() => navigation.goBack(), 300);
    } catch (err) {
      error('保存失败');
    }
  }, [
    amount,
    accountId,
    targetAccountId,
    categoryId,
    type,
    note,
    date,
    isEditing,
    transactionId,
    createTransaction,
    updateTransaction,
    success,
    error,
    navigation,
  ]);

  // 删除处理
  const handleDelete = useCallback(() => {
    showConfirm({
      title: '删除记录',
      message: '确定要删除这条记录吗？账户余额将被恢复。',
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        await deleteTransaction(transactionId);
        success('已删除');
        setTimeout(() => navigation.goBack(), 300);
      },
    });
  }, [transactionId, deleteTransaction, showConfirm, success, navigation]);

  // 日期选择
  const handleDateChange = useCallback((event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setDate(selectedDate);
    }
  }, []);

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* 头部 */}
          <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
            <Pressable onPress={() => navigation.goBack()} className="p-sm">
              <Ionicons name="close" size={24} color={COLORS.text.primary} />
            </Pressable>
            <Text className="text-lg font-semibold text-text-primary">
              {isEditing ? '编辑记录' : '记一笔'}
            </Text>
            {isEditing ? (
              <Pressable onPress={handleDelete} className="p-sm">
                <Ionicons name="trash-outline" size={22} color={COLORS.error} />
              </Pressable>
            ) : (
              <View className="w-10" />
            )}
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: SPACING.lg, paddingBottom: showNumberPad ? 320 : SPACING.xxxl }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* 类型选择 */}
            <TransactionTypeTabs selected={type} onSelect={setType} />

            {/* 金额显示 - 点击打开数字键盘 */}
            <Pressable
              onPress={() => setShowNumberPad(true)}
              className="items-center py-xl"
            >
              <Text className="text-sm text-text-tertiary mb-sm">
                {type === 'expense' ? '支出金额' : type === 'income' ? '收入金额' : '转账金额'}
              </Text>
              <View className="flex-row items-baseline">
                <Text className="text-xl text-text-tertiary mr-xs">¥</Text>
                <Text
                  className={`text-huge font-bold ${
                    amount ? 'text-text-primary' : 'text-text-disabled'
                  }`}
                >
                  {amount || '0.00'}
                </Text>
              </View>
              {!showNumberPad && (
                <Text className="text-xs text-neon-red mt-sm">点击输入金额</Text>
              )}
            </Pressable>

            {/* 账户选择 */}
            <GlassCard style={{ marginBottom: SPACING.md }}>
              <View className="p-md">
                <Text className="text-sm text-text-secondary mb-sm">
                  {type === 'transfer' ? '转出账户' : '账户'}
                </Text>
                <AccountSelector
                  accounts={accounts}
                  selected={accountId}
                  onSelect={setAccountId}
                />
              </View>
            </GlassCard>

            {/* 转账目标账户 */}
            {type === 'transfer' && (
              <GlassCard style={{ marginBottom: SPACING.md }}>
                <View className="p-md">
                  <Text className="text-sm text-text-secondary mb-sm">转入账户</Text>
                  <AccountSelector
                    accounts={accounts.filter((a) => a.id !== accountId)}
                    selected={targetAccountId}
                    onSelect={setTargetAccountId}
                  />
                </View>
              </GlassCard>
            )}

            {/* 分类选择 */}
            {type !== 'transfer' && (
              <GlassCard style={{ marginBottom: SPACING.md }}>
                <View className="p-md">
                  <Text className="text-sm text-text-secondary mb-sm">分类</Text>
                  <CategorySelector
                    categories={currentCategories}
                    selected={categoryId}
                    onSelect={setCategoryId}
                  />
                </View>
              </GlassCard>
            )}

            {/* 高级选项切换 */}
            <Pressable
              onPress={() => setShowAdvanced(!showAdvanced)}
              className="flex-row items-center justify-center py-sm mb-md"
              style={({ pressed }) => pressed && { opacity: 0.7 }}
            >
              <Text className="text-sm text-text-tertiary mr-xs">
                {showAdvanced ? '收起选项' : '更多选项'}
              </Text>
              <Ionicons
                name={showAdvanced ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={COLORS.text.tertiary}
              />
            </Pressable>

            {/* 高级选项 */}
            {showAdvanced && (
              <>
                {/* 日期选择 */}
                <GlassCard style={{ marginBottom: SPACING.md }}>
                  <Pressable
                    onPress={() => setShowDatePicker(true)}
                    className="p-md flex-row justify-between items-center"
                  >
                    <View className="flex-row items-center">
                      <Ionicons name="calendar-outline" size={20} color={COLORS.text.secondary} />
                      <Text className="text-sm text-text-secondary ml-sm">日期</Text>
                    </View>
                    <Text className="text-md text-text-primary">
                      {format(date, 'yyyy年MM月dd日', { locale: zhCN })}
                    </Text>
                  </Pressable>
                </GlassCard>

                {/* 备注 */}
                <GlassCard style={{ marginBottom: SPACING.md }}>
                  <View className="p-md">
                    <View className="flex-row items-center mb-sm">
                      <Ionicons name="create-outline" size={20} color={COLORS.text.secondary} />
                      <Text className="text-sm text-text-secondary ml-sm">备注</Text>
                    </View>
                    <TextInput
                      className="bg-glass-surface rounded-lg px-md py-sm text-md text-text-primary"
                      value={note}
                      onChangeText={setNote}
                      placeholder="添加备注..."
                      placeholderTextColor={COLORS.text.disabled}
                      multiline
                      maxLength={200}
                    />
                  </View>
                </GlassCard>
              </>
            )}
          </ScrollView>

          {/* 数字键盘 - 仅在需要时显示 */}
          {showNumberPad && (
            <View>
              {/* 关闭按钮 */}
              <View className="flex-row justify-between items-center px-md py-sm bg-bg-secondary border-t border-glass-hairline">
                <Pressable
                  onPress={() => setShowNumberPad(false)}
                  className="flex-row items-center"
                >
                  <Ionicons name="chevron-down" size={20} color={COLORS.text.tertiary} />
                  <Text className="text-sm text-text-tertiary ml-xs">收起键盘</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setShowNumberPad(false);
                    handleSave();
                  }}
                  className="px-md py-xs rounded-lg"
                  style={{ backgroundColor: `${COLORS.neon.red}20` }}
                >
                  <Text className="text-sm text-neon-red font-semibold">完成</Text>
                </Pressable>
              </View>
              <NumberPad
                onInput={handleAmountInput}
                onDelete={handleAmountDelete}
                onClear={handleAmountClear}
                onDone={() => {
                  setShowNumberPad(false);
                  handleSave();
                }}
              />
            </View>
          )}

          {/* 日期选择器 - 包装为符合主题的样式 */}
          {showDatePicker && (
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: COLORS.background.secondary,
                borderTopWidth: 1,
                borderTopColor: COLORS.glass.hairline,
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
                paddingBottom: Platform.OS === 'ios' ? 20 : 0,
              }}
            >
              <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
                <Pressable onPress={() => setShowDatePicker(false)}>
                  <Text className="text-md text-text-tertiary">取消</Text>
                </Pressable>
                <Text className="text-md font-semibold text-text-primary">选择日期</Text>
                <Pressable
                  onPress={() => setShowDatePicker(false)}
                >
                  <Text className="text-md text-neon-red font-semibold">确定</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={date}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                maximumDate={new Date()}
                locale="zh-CN"
                textColor={COLORS.text.primary}
                style={{ backgroundColor: COLORS.background.secondary }}
              />
            </View>
          )}
        </KeyboardAvoidingView>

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
