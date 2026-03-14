/**
 * 存钱目标列表页面
 * Savings Goals List Screen
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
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
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFinanceStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { SavingsGoal, Account } from '../types';

const TWLinearGradient = styled(LinearGradient);
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SavingsGoalsScreenProps {
  navigation: any;
}

/**
 * 金额格式化
 */
const formatAmount = (amount: number): string => {
  return amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

/**
 * 存钱目标卡片
 */
const GoalCard: React.FC<{
  goal: SavingsGoal;
  account: Account | undefined;
  onPress: () => void;
}> = ({ goal, account, onPress }) => {
  const progress = goal.targetAmount > 0 
    ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
    : 0;
  const isCompleted = goal.status === 'completed';
  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isCompleted) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: false,
          }),
        ])
      ).start();
    }
  }, [isCompleted, glowAnim]);

  const glowColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(255, 0, 60, 0.2)', 'rgba(255, 0, 60, 0.5)'],
  });

  return (
    <Pressable
      onPress={() => {
        haptic('light');
        onPress();
      }}
      style={({ pressed }) => pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }}
    >
      <Animated.View
        style={[
          isCompleted && {
            shadowColor: COLORS.neon.red,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.6,
            shadowRadius: 20,
            elevation: 10,
          },
        ]}
      >
        <TWLinearGradient
          colors={
            isCompleted
              ? ['rgba(255, 0, 60, 0.25)', 'rgba(255, 51, 97, 0.15)', 'rgba(17, 17, 24, 0.9)']
              : ['rgba(17, 17, 24, 0.8)', 'rgba(17, 17, 24, 0.9)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="rounded-xl border overflow-hidden mb-md"
          style={{
            borderColor: isCompleted ? COLORS.neon.red : COLORS.glass.border,
          }}
        >
          <View className="p-md">
            {/* 头部：标题和状态 */}
            <View className="flex-row justify-between items-start mb-md">
              <View className="flex-1">
                <Text className="text-lg font-bold text-text-primary" numberOfLines={1}>
                  {goal.title}
                </Text>
                <Text className="text-xs text-text-tertiary mt-xs">
                  {account?.name || '未关联账户'}
                  {goal.deadline && ` · 截止 ${format(goal.deadline, 'MM/dd')}`}
                </Text>
              </View>
              {isCompleted && (
                <View className="bg-neon-red px-sm py-xs rounded-full">
                  <Text className="text-xs text-text-primary font-semibold">已完成</Text>
                </View>
              )}
            </View>

            {/* 金额显示 */}
            <View className="flex-row items-baseline mb-md">
              <Text className="text-xxl font-bold text-text-primary">
                ¥{formatAmount(goal.currentAmount)}
              </Text>
              <Text className="text-sm text-text-tertiary ml-xs">
                / ¥{formatAmount(goal.targetAmount)}
              </Text>
            </View>

            {/* 进度条 */}
            <View className="h-2 bg-glass-surface rounded-full overflow-hidden mb-sm">
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.redLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  width: `${progress}%`,
                  height: '100%',
                  borderRadius: 4,
                }}
              />
            </View>

            {/* 进度百分比 */}
            <View className="flex-row justify-between items-center">
              <Text className="text-sm text-text-secondary">
                {progress.toFixed(1)}%
              </Text>
              <Text className="text-xs text-text-tertiary">
                还需 ¥{formatAmount(Math.max(0, goal.targetAmount - goal.currentAmount))}
              </Text>
            </View>
          </View>
        </TWLinearGradient>
      </Animated.View>
    </Pressable>
  );
};

/**
 * 新建目标模态框
 */
const CreateGoalModal: React.FC<{
  visible: boolean;
  accounts: Account[];
  onClose: () => void;
  onSave: (data: { title: string; targetAmount: number; accountId: string; deadline?: number }) => void;
}> = ({ visible, accounts, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; amount?: string; account?: string }>({});

  useEffect(() => {
    if (visible) {
      setTitle('');
      setTargetAmount('');
      setAccountId(accounts.length > 0 ? accounts[0].id : null);
      setDeadline(null);
      setErrors({});
    }
  }, [visible, accounts]);

  const handleSave = () => {
    const newErrors: typeof errors = {};
    
    if (!title.trim()) {
      newErrors.title = '请输入目标名称';
    }
    
    const amount = parseFloat(targetAmount);
    if (!targetAmount || isNaN(amount) || amount <= 0) {
      newErrors.amount = '请输入有效的目标金额';
    }
    
    if (!accountId) {
      newErrors.account = '请选择关联账户';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave({
      title: title.trim(),
      targetAmount: parseFloat(targetAmount),
      accountId: accountId!,
      deadline: deadline?.getTime(),
    });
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
            <Text className="text-lg font-semibold text-text-primary">新建存钱目标</Text>
            <Pressable onPress={handleSave} className="p-sm">
              <Text className="text-md text-neon-red font-semibold">创建</Text>
            </Pressable>
          </View>

          <ScrollView className="flex-1 p-lg">
            {/* 目标名称 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">目标名称</Text>
              <TextInput
                className="bg-glass-surface rounded-lg px-md py-md text-md text-text-primary border border-glass-border"
                value={title}
                onChangeText={setTitle}
                placeholder="例如：买相机、旅行基金"
                placeholderTextColor={COLORS.text.disabled}
              />
              {errors.title && (
                <Text className="text-xs text-error mt-xs">{errors.title}</Text>
              )}
            </View>

            {/* 目标金额 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">目标金额</Text>
              <View className="flex-row items-center bg-glass-surface rounded-lg px-md border border-glass-border">
                <Text className="text-lg text-text-tertiary mr-sm">¥</Text>
                <TextInput
                  className="flex-1 py-md text-lg text-text-primary"
                  value={targetAmount}
                  onChangeText={setTargetAmount}
                  placeholder="0"
                  placeholderTextColor={COLORS.text.disabled}
                  keyboardType="decimal-pad"
                />
              </View>
              {errors.amount && (
                <Text className="text-xs text-error mt-xs">{errors.amount}</Text>
              )}
            </View>

            {/* 关联账户 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">关联账户</Text>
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
                          className={`text-sm ml-xs ${
                            isSelected ? 'font-semibold text-neon-red' : 'text-text-secondary'
                          }`}
                        >
                          {account.name}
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

            {/* 截止日期（可选） */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">截止日期（可选）</Text>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                className="bg-glass-surface rounded-lg px-md py-md border border-glass-border flex-row justify-between items-center"
              >
                <Text className={deadline ? 'text-md text-text-primary' : 'text-md text-text-disabled'}>
                  {deadline ? format(deadline, 'yyyy年MM月dd日', { locale: zhCN }) : '选择日期'}
                </Text>
                <Ionicons name="calendar-outline" size={20} color={COLORS.text.tertiary} />
              </Pressable>
              {deadline && (
                <Pressable
                  onPress={() => setDeadline(null)}
                  className="mt-xs"
                >
                  <Text className="text-xs text-text-tertiary">清除日期</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>

          {/* 日期选择器 */}
          {showDatePicker && (
            <DateTimePicker
              value={deadline || new Date()}
              mode="date"
              display="spinner"
              minimumDate={new Date()}
              onChange={(event, date) => {
                setShowDatePicker(false);
                if (date) {
                  setDeadline(date);
                }
              }}
              locale="zh-CN"
            />
          )}
        </CyberBackground>
      </SafeAreaView>
    </Modal>
  );
};

/**
 * 存钱目标列表主页面
 */
export const SavingsGoalsScreen: React.FC<SavingsGoalsScreenProps> = ({ navigation }) => {
  const {
    savingsGoals,
    accounts,
    getAccountById,
    createSavingsGoal,
  } = useFinanceStore();

  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed'>('all');
  const { toast, success, error, hide: hideToast } = useToast();

  // 筛选目标
  const filteredGoals = savingsGoals.filter((goal) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'active') return goal.status === 'active';
    if (filterStatus === 'completed') return goal.status === 'completed';
    return true;
  }).sort((a, b) => b.createdAt - a.createdAt);

  // 统计
  const totalTarget = savingsGoals.reduce((sum, g) => sum + g.targetAmount, 0);
  const totalCurrent = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const activeCount = savingsGoals.filter((g) => g.status === 'active').length;
  const completedCount = savingsGoals.filter((g) => g.status === 'completed').length;

  const handleCreateGoal = useCallback(
    async (data: { title: string; targetAmount: number; accountId: string; deadline?: number }) => {
      try {
        await createSavingsGoal(data);
        success('目标已创建');
        setIsCreateModalVisible(false);
      } catch (err) {
        error('创建失败');
      }
    },
    [createSavingsGoal, success, error]
  );

  const handleGoalPress = useCallback(
    (goalId: string) => {
      navigation.navigate('SavingsGoalDetail', { goalId });
    },
    [navigation]
  );

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 头部 */}
        <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
          <Pressable onPress={() => navigation.goBack()} className="p-sm">
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>
          <Text className="text-lg font-semibold text-text-primary">存钱目标</Text>
          <Pressable onPress={() => setIsCreateModalVisible(true)} className="p-sm">
            <Ionicons name="add" size={24} color={COLORS.neon.red} />
          </Pressable>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {/* 总览卡片 */}
          <TWLinearGradient
            colors={['rgba(255, 0, 60, 0.15)', 'rgba(17, 17, 24, 0.8)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="rounded-xl p-lg mb-lg border border-glass-border"
            style={SHADOWS.sm}
          >
            <View className="items-center mb-md">
              <Text className="text-xs text-text-tertiary mb-xs">累计已存</Text>
              <Text className="text-xxxl font-bold text-text-primary">
                ¥{formatAmount(totalCurrent)}
              </Text>
              <Text className="text-xs text-text-tertiary mt-xs">
                目标总额 ¥{formatAmount(totalTarget)}
              </Text>
            </View>
            <View className="flex-row justify-center gap-xl">
              <View className="items-center">
                <Text className="text-lg font-bold text-neon-red">{activeCount}</Text>
                <Text className="text-xs text-text-tertiary">进行中</Text>
              </View>
              <View className="items-center">
                <Text className="text-lg font-bold text-success">{completedCount}</Text>
                <Text className="text-xs text-text-tertiary">已完成</Text>
              </View>
            </View>
          </TWLinearGradient>

          {/* 筛选标签 */}
          <View className="flex-row mb-lg">
            {[
              { value: 'all', label: '全部' },
              { value: 'active', label: '进行中' },
              { value: 'completed', label: '已完成' },
            ].map((filter) => {
              const isActive = filterStatus === filter.value;
              return (
                <Pressable
                  key={filter.value}
                  onPress={() => {
                    haptic('light');
                    setFilterStatus(filter.value as typeof filterStatus);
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
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 目标列表 */}
          {filteredGoals.length === 0 ? (
            <View className="items-center py-xxl">
              <Ionicons name="flag-outline" size={64} color={COLORS.text.disabled} />
              <Text className="text-md text-text-tertiary mt-lg">
                {filterStatus === 'all' ? '暂无存钱目标' : '暂无该状态的目标'}
              </Text>
              {filterStatus === 'all' && (
                <Pressable
                  onPress={() => setIsCreateModalVisible(true)}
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
                    <Text className="text-md font-semibold text-text-primary">创建第一个目标</Text>
                  </TWLinearGradient>
                </Pressable>
              )}
            </View>
          ) : (
            filteredGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                account={getAccountById(goal.accountId)}
                onPress={() => handleGoalPress(goal.id)}
              />
            ))
          )}
        </ScrollView>

        {/* 创建目标模态框 */}
        <CreateGoalModal
          visible={isCreateModalVisible}
          accounts={accounts}
          onClose={() => setIsCreateModalVisible(false)}
          onSave={handleCreateGoal}
        />

        {/* Toast */}
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
        />
      </CyberBackground>
    </SafeAreaView>
  );
};
