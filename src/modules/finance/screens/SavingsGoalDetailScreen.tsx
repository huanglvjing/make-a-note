/**
 * 存钱目标详情页面
 * Savings Goal Detail Screen
 */

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import Svg, { Circle, G } from 'react-native-svg';
import { useFinanceStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { SavingsGoal, SavingsRecord, Account } from '../types';

const TWLinearGradient = styled(LinearGradient);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SavingsGoalDetailScreenProps {
  route: any;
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
 * 圆形进度环组件
 */
const CircularProgress: React.FC<{
  progress: number;
  currentAmount: number;
  targetAmount: number;
  isCompleted: boolean;
}> = ({ progress, currentAmount, targetAmount, isCompleted }) => {
  const size = SCREEN_WIDTH * 0.6;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  const progressAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(progressAnim, {
      toValue: progress,
      tension: 30,
      friction: 10,
      useNativeDriver: false,
    }).start();

    if (isCompleted) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.3,
            duration: 1500,
            useNativeDriver: false,
          }),
        ])
      ).start();
    }
  }, [progress, isCompleted, progressAnim, glowAnim]);

  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  });

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  return (
    <View className="items-center">
      <Animated.View
        style={[
          isCompleted && {
            shadowColor: COLORS.neon.red,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: glowOpacity,
            shadowRadius: 30,
          },
        ]}
      >
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${center}, ${center}`}>
            {/* 背景圆环 */}
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={COLORS.glass.surface}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {/* 进度圆环 */}
            <AnimatedCircle
              cx={center}
              cy={center}
              r={radius}
              stroke={COLORS.neon.red}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </G>
        </Svg>
      </Animated.View>

      {/* 中心内容 */}
      <View className="absolute inset-0 items-center justify-center" style={{ width: size, height: size }}>
        <Text className="text-xs text-text-tertiary mb-xs">
          {isCompleted ? '🎉 已完成' : '已存'}
        </Text>
        <Text className="text-xxl font-bold text-text-primary">
          ¥{formatAmount(currentAmount)}
        </Text>
        <Text className="text-sm text-text-tertiary mt-xs">
          目标 ¥{formatAmount(targetAmount)}
        </Text>
        <View
          className="mt-sm px-md py-xs rounded-full"
          style={{ backgroundColor: `${COLORS.neon.red}25` }}
        >
          <Text className="text-sm font-semibold text-neon-red">
            {progress.toFixed(1)}%
          </Text>
        </View>
      </View>
    </View>
  );
};

/**
 * 存钱记录项
 */
const RecordItem: React.FC<{
  record: SavingsRecord;
  account: Account | undefined;
}> = ({ record, account }) => {
  const isDeposit = record.amount > 0;
  
  return (
    <View className="flex-row items-center py-md border-b border-glass-hairline">
      <View
        className="w-10 h-10 rounded-lg items-center justify-center mr-md"
        style={{
          backgroundColor: isDeposit ? `${COLORS.success}20` : `${COLORS.neon.orange}20`,
        }}
      >
        <Ionicons
          name={isDeposit ? 'arrow-down' : 'arrow-up'}
          size={20}
          color={isDeposit ? COLORS.success : COLORS.neon.orange}
        />
      </View>
      <View className="flex-1">
        <Text className="text-md text-text-primary">
          {isDeposit ? '存入' : '取出'}
        </Text>
        <Text className="text-xs text-text-tertiary mt-xs">
          {account?.name || '未知账户'} · {format(record.createdAt, 'MM/dd HH:mm')}
        </Text>
        {record.note && (
          <Text className="text-xs text-text-disabled mt-xs">{record.note}</Text>
        )}
      </View>
      <Text
        className={`text-md font-semibold ${isDeposit ? 'text-success' : 'text-neon-orange'}`}
      >
        {isDeposit ? '+' : ''}¥{formatAmount(Math.abs(record.amount))}
      </Text>
    </View>
  );
};

/**
 * 存钱模态框
 */
const DepositModal: React.FC<{
  visible: boolean;
  goal: SavingsGoal | undefined;
  accounts: Account[];
  onClose: () => void;
  onDeposit: (amount: number, accountId: string, note?: string) => void;
}> = ({ visible, goal, accounts, onClose, onDeposit }) => {
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; account?: string }>({});

  useEffect(() => {
    if (visible && goal) {
      setAmount('');
      setAccountId(goal.accountId);
      setNote('');
      setErrors({});
    }
  }, [visible, goal]);

  const remainingAmount = goal ? goal.targetAmount - goal.currentAmount : 0;

  const handleDeposit = () => {
    const newErrors: typeof errors = {};
    const amountNum = parseFloat(amount);
    
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      newErrors.amount = '请输入有效金额';
    }
    
    if (!accountId) {
      newErrors.account = '请选择账户';
    }

    const selectedAccount = accounts.find((a) => a.id === accountId);
    if (selectedAccount && amountNum > selectedAccount.balance) {
      newErrors.amount = '账户余额不足';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onDeposit(amountNum, accountId!, note.trim() || undefined);
  };

  const handleQuickAmount = (ratio: number) => {
    const targetAmount = Math.min(remainingAmount * ratio, accounts.find((a) => a.id === accountId)?.balance || 0);
    setAmount(targetAmount.toFixed(2));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-bg-primary">
        <CyberBackground>
          {/* 头部 */}
          <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
            <Pressable onPress={onClose} className="p-sm">
              <Text className="text-md text-text-secondary">取消</Text>
            </Pressable>
            <Text className="text-lg font-semibold text-text-primary">存一笔</Text>
            <Pressable onPress={handleDeposit} className="p-sm">
              <Text className="text-md text-neon-red font-semibold">确认</Text>
            </Pressable>
          </View>

          <ScrollView className="flex-1 p-lg">
            {/* 目标信息 */}
            <View className="items-center mb-lg">
              <Text className="text-sm text-text-tertiary">还需存入</Text>
              <Text className="text-xxl font-bold text-neon-red">
                ¥{formatAmount(remainingAmount)}
              </Text>
            </View>

            {/* 存入金额 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">存入金额</Text>
              <View className="flex-row items-center bg-glass-surface rounded-lg px-md border border-glass-border">
                <Text className="text-xl text-text-tertiary mr-sm">¥</Text>
                <TextInput
                  className="flex-1 py-md text-xl text-text-primary"
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.text.disabled}
                  keyboardType="decimal-pad"
                />
              </View>
              {errors.amount && (
                <Text className="text-xs text-error mt-xs">{errors.amount}</Text>
              )}
              
              {/* 快捷金额 */}
              <View className="flex-row gap-sm mt-md">
                {[0.25, 0.5, 0.75, 1].map((ratio) => (
                  <Pressable
                    key={ratio}
                    onPress={() => handleQuickAmount(ratio)}
                    className="flex-1 py-sm rounded-lg items-center border border-glass-border"
                    style={{ backgroundColor: COLORS.glass.surface }}
                  >
                    <Text className="text-sm text-text-secondary">
                      {ratio === 1 ? '全部' : `${ratio * 100}%`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* 来源账户 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">来源账户</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-sm">
                  {accounts.map((account) => {
                    const isSelected = accountId === account.id;
                    return (
                      <Pressable
                        key={account.id}
                        onPress={() => {
                          haptic('light');
                          setAccountId(account.id);
                        }}
                        className="py-sm px-md rounded-xl"
                        style={{
                          backgroundColor: isSelected ? `${COLORS.neon.red}25` : COLORS.glass.surface,
                          borderWidth: 1,
                          borderColor: isSelected ? COLORS.neon.red : COLORS.glass.hairline,
                        }}
                      >
                        <Text
                          className={`text-sm ${
                            isSelected ? 'font-semibold text-neon-red' : 'text-text-secondary'
                          }`}
                        >
                          {account.name}
                        </Text>
                        <Text className="text-xs text-text-tertiary mt-xs">
                          ¥{formatAmount(account.balance)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
              {errors.account && (
                <Text className="text-xs text-error mt-xs">{errors.account}</Text>
              )}
            </View>

            {/* 备注（可选） */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">备注（可选）</Text>
              <TextInput
                className="bg-glass-surface rounded-lg px-md py-md text-md text-text-primary border border-glass-border"
                value={note}
                onChangeText={setNote}
                placeholder="添加备注..."
                placeholderTextColor={COLORS.text.disabled}
              />
            </View>
          </ScrollView>
        </CyberBackground>
      </SafeAreaView>
    </Modal>
  );
};

/**
 * 存钱目标详情主页面
 */
export const SavingsGoalDetailScreen: React.FC<SavingsGoalDetailScreenProps> = ({
  route,
  navigation,
}) => {
  const { goalId } = route.params;

  const {
    savingsGoals,
    savingsRecords,
    accounts,
    getAccountById,
    getSavingsGoalById,
    getSavingsRecordsByGoalId,
    depositToGoal,
    deleteSavingsGoal,
  } = useFinanceStore();

  const goal = getSavingsGoalById(goalId);
  const records = getSavingsRecordsByGoalId(goalId);

  const [isDepositModalVisible, setIsDepositModalVisible] = useState(false);
  const { toast, success, error, hide: hideToast } = useToast();
  const { dialog, showConfirm, hideDialog } = useConfirmDialog();

  // 计算进度
  const progress = useMemo(() => {
    if (!goal || goal.targetAmount <= 0) return 0;
    return Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
  }, [goal]);

  const isCompleted = goal?.status === 'completed';
  const account = goal ? getAccountById(goal.accountId) : undefined;

  const handleDeposit = useCallback(
    async (amount: number, accountId: string, note?: string) => {
      try {
        await depositToGoal(goalId, amount, accountId, note);
        success('存入成功');
        setIsDepositModalVisible(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (err) {
        error('存入失败');
      }
    },
    [goalId, depositToGoal, success, error]
  );

  const handleDelete = useCallback(() => {
    showConfirm({
      title: '删除目标',
      message: '确定要删除这个存钱目标吗？已存入的金额将返还到关联账户。',
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        await deleteSavingsGoal(goalId);
        success('目标已删除');
        setTimeout(() => navigation.goBack(), 300);
      },
    });
  }, [goalId, deleteSavingsGoal, showConfirm, success, navigation]);

  if (!goal) {
    return (
      <SafeAreaView className="flex-1" edges={['top']}>
        <CyberBackground>
          <View className="flex-1 items-center justify-center">
            <Ionicons name="alert-circle-outline" size={48} color={COLORS.text.tertiary} />
            <Text className="text-md text-text-tertiary mt-md">目标不存在</Text>
          </View>
        </CyberBackground>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 头部 */}
        <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
          <Pressable onPress={() => navigation.goBack()} className="p-sm">
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>
          <Text className="text-lg font-semibold text-text-primary" numberOfLines={1}>
            {goal.title}
          </Text>
          <Pressable onPress={handleDelete} className="p-sm">
            <Ionicons name="trash-outline" size={22} color={COLORS.text.tertiary} />
          </Pressable>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {/* 进度环 */}
          <View className="items-center mb-lg">
            <CircularProgress
              progress={progress}
              currentAmount={goal.currentAmount}
              targetAmount={goal.targetAmount}
              isCompleted={isCompleted}
            />
          </View>

          {/* 目标信息 */}
          <GlassCard style={{ marginBottom: SPACING.lg }}>
            <View className="p-md">
              <View className="flex-row justify-between mb-sm">
                <Text className="text-sm text-text-tertiary">关联账户</Text>
                <Text className="text-sm text-text-primary">{account?.name || '未知'}</Text>
              </View>
              {goal.deadline && (
                <View className="flex-row justify-between mb-sm">
                  <Text className="text-sm text-text-tertiary">截止日期</Text>
                  <Text className="text-sm text-text-primary">
                    {format(goal.deadline, 'yyyy年MM月dd日', { locale: zhCN })}
                  </Text>
                </View>
              )}
              <View className="flex-row justify-between">
                <Text className="text-sm text-text-tertiary">创建时间</Text>
                <Text className="text-sm text-text-primary">
                  {format(goal.createdAt, 'yyyy年MM月dd日', { locale: zhCN })}
                </Text>
              </View>
            </View>
          </GlassCard>

          {/* 存钱记录 */}
          <GlassCard>
            <View className="p-md">
              <Text className="text-md font-semibold text-text-primary mb-md">
                存钱记录
              </Text>
              {records.length === 0 ? (
                <View className="items-center py-lg">
                  <Ionicons name="receipt-outline" size={32} color={COLORS.text.disabled} />
                  <Text className="text-sm text-text-tertiary mt-sm">暂无记录</Text>
                </View>
              ) : (
                records.map((record) => (
                  <RecordItem
                    key={record.id}
                    record={record}
                    account={getAccountById(record.accountId)}
                  />
                ))
              )}
            </View>
          </GlassCard>
        </ScrollView>

        {/* 底部操作按钮 */}
        {!isCompleted && (
          <View className="px-lg pb-lg">
            <Pressable
              onPress={() => {
                haptic('medium');
                setIsDepositModalVisible(true);
              }}
              style={({ pressed }) => pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }}
            >
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.redLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="py-md rounded-xl items-center"
                style={SHADOWS.glow}
              >
                <View className="flex-row items-center">
                  <Ionicons name="add-circle-outline" size={22} color={COLORS.neon.white} />
                  <Text className="text-lg font-semibold text-text-primary ml-sm">
                    存一笔
                  </Text>
                </View>
              </TWLinearGradient>
            </Pressable>
          </View>
        )}

        {/* 存钱模态框 */}
        <DepositModal
          visible={isDepositModalVisible}
          goal={goal}
          accounts={accounts}
          onClose={() => setIsDepositModalVisible(false)}
          onDeposit={handleDeposit}
        />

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
