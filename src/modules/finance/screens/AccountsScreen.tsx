/**
 * 账户管理页面
 * Accounts Management Screen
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
  LayoutAnimation,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import { useFinanceStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog, ActionSheet } from '../../../components/common';
import { useToast, useConfirmDialog, useActionSheet } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { Account, AccountType, ACCOUNT_TYPE_CONFIG } from '../types';

const TWLinearGradient = styled(LinearGradient);

interface AccountsScreenProps {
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
 * 账户卡片
 */
const AccountCard: React.FC<{
  account: Account;
  onPress: () => void;
  onLongPress: () => void;
}> = ({ account, onPress, onLongPress }) => {
  const config = ACCOUNT_TYPE_CONFIG[account.type];
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        delayLongPress={500}
      >
        <GlassCard intensity="medium" style={{ marginBottom: SPACING.md }}>
          <View className="p-md">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                {/* 图标 */}
                <View
                  className="w-12 h-12 rounded-xl items-center justify-center mr-md"
                  style={{
                    backgroundColor: `${account.color || config.color}20`,
                    borderWidth: 1,
                    borderColor: `${account.color || config.color}40`,
                  }}
                >
                  <Ionicons
                    name={(account.icon || config.icon) as any}
                    size={24}
                    color={account.color || config.color}
                  />
                </View>

                {/* 名称和类型 */}
                <View className="flex-1">
                  <Text className="text-md font-semibold text-text-primary" numberOfLines={1}>
                    {account.name}
                  </Text>
                  <Text className="text-xs text-text-tertiary mt-xs">{config.label}</Text>
                </View>
              </View>

              {/* 余额 */}
              <View className="items-end">
                <Text className="text-xs text-text-tertiary mb-xs">余额</Text>
                <Text
                  className={`text-lg font-bold ${
                    account.balance >= 0 ? 'text-text-primary' : 'text-neon-red'
                  }`}
                >
                  ¥{formatAmount(account.balance)}
                </Text>
              </View>
            </View>
          </View>
        </GlassCard>
      </Pressable>
    </Animated.View>
  );
};

/**
 * 账户类型选择器
 */
const AccountTypeSelector: React.FC<{
  selected: AccountType;
  onSelect: (type: AccountType) => void;
}> = ({ selected, onSelect }) => {
  const types = Object.entries(ACCOUNT_TYPE_CONFIG) as [AccountType, typeof ACCOUNT_TYPE_CONFIG[AccountType]][];

  return (
    <View className="flex-row flex-wrap gap-sm">
      {types.map(([type, config]) => {
        const isSelected = selected === type;
        return (
          <Pressable
            key={type}
            onPress={() => {
              haptic('light');
              onSelect(type);
            }}
            className="px-md py-sm rounded-lg flex-row items-center"
            style={{
              backgroundColor: isSelected ? `${config.color}30` : COLORS.glass.surface,
              borderWidth: 1,
              borderColor: isSelected ? config.color : COLORS.glass.hairline,
            }}
          >
            <Ionicons
              name={config.icon as any}
              size={16}
              color={isSelected ? config.color : COLORS.text.tertiary}
            />
            <Text
              className={`text-sm ml-xs ${isSelected ? 'font-semibold' : ''}`}
              style={{ color: isSelected ? config.color : COLORS.text.secondary }}
            >
              {config.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

/**
 * 添加/编辑账户模态框
 */
const AccountFormModal: React.FC<{
  visible: boolean;
  account?: Account | null;
  onClose: () => void;
  onSave: (data: { name: string; type: AccountType; balance: number }) => void;
}> = ({ visible, account, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('cash');
  const [balance, setBalance] = useState('');
  const [errors, setErrors] = useState<{ name?: string; balance?: string }>({});

  useEffect(() => {
    if (account) {
      setName(account.name);
      setType(account.type);
      setBalance(account.balance.toString());
    } else {
      setName('');
      setType('cash');
      setBalance('');
    }
    setErrors({});
  }, [account, visible]);

  const handleSave = () => {
    const newErrors: { name?: string; balance?: string } = {};
    
    if (!name.trim()) {
      newErrors.name = '请输入账户名称';
    }
    
    const balanceNum = parseFloat(balance);
    if (balance && isNaN(balanceNum)) {
      newErrors.balance = '请输入有效金额';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave({
      name: name.trim(),
      type,
      balance: balance ? parseFloat(balance) : 0,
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
            <Text className="text-lg font-semibold text-text-primary">
              {account ? '编辑账户' : '新建账户'}
            </Text>
            <Pressable onPress={handleSave} className="p-sm">
              <Text className="text-md text-neon-red font-semibold">保存</Text>
            </Pressable>
          </View>

          <ScrollView className="flex-1 p-lg">
            {/* 账户名称 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">账户名称</Text>
              <TextInput
                className="bg-glass-surface rounded-lg px-md py-md text-md text-text-primary border border-glass-border"
                value={name}
                onChangeText={setName}
                placeholder="例如：工商银行储蓄卡"
                placeholderTextColor={COLORS.text.disabled}
              />
              {errors.name && (
                <Text className="text-xs text-error mt-xs">{errors.name}</Text>
              )}
            </View>

            {/* 账户类型 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">账户类型</Text>
              <AccountTypeSelector selected={type} onSelect={setType} />
            </View>

            {/* 初始余额 */}
            <View className="mb-lg">
              <Text className="text-sm text-text-secondary mb-sm">
                {account ? '当前余额' : '初始余额'}
              </Text>
              <View className="flex-row items-center bg-glass-surface rounded-lg px-md border border-glass-border">
                <Text className="text-lg text-text-tertiary mr-sm">¥</Text>
                <TextInput
                  className="flex-1 py-md text-lg text-text-primary"
                  value={balance}
                  onChangeText={setBalance}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.text.disabled}
                  keyboardType="decimal-pad"
                />
              </View>
              {errors.balance && (
                <Text className="text-xs text-error mt-xs">{errors.balance}</Text>
              )}
            </View>
          </ScrollView>
        </CyberBackground>
      </SafeAreaView>
    </Modal>
  );
};

/**
 * 账户管理主页面
 */
export const AccountsScreen: React.FC<AccountsScreenProps> = ({ navigation }) => {
  const {
    accounts,
    getTotalBalance,
    createAccount,
    updateAccount,
    deleteAccount,
  } = useFinanceStore();

  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const { toast, show: showToast, hide: hideToast, success, error } = useToast();
  const { dialog, showConfirm, hideDialog } = useConfirmDialog();
  const { actionSheet, showActionSheet, hideActionSheet } = useActionSheet();

  const totalBalance = getTotalBalance();
  const sortedAccounts = [...accounts].sort((a, b) => a.sortOrder - b.sortOrder);

  const handleAddAccount = useCallback(() => {
    setEditingAccount(null);
    setIsFormVisible(true);
  }, []);

  const handleEditAccount = useCallback((account: Account) => {
    setEditingAccount(account);
    setIsFormVisible(true);
  }, []);

  const handleDeleteAccount = useCallback(
    (account: Account) => {
      showConfirm({
        title: '删除账户',
        message: `确定要删除「${account.name}」吗？相关的交易记录不会被删除。`,
        type: 'danger',
        confirmText: '删除',
        onConfirm: async () => {
          await deleteAccount(account.id);
          success('账户已删除');
        },
      });
    },
    [deleteAccount, showConfirm, success]
  );

  const handleSaveAccount = useCallback(
    async (data: { name: string; type: AccountType; balance: number }) => {
      try {
        if (editingAccount) {
          await updateAccount(editingAccount.id, data);
          success('账户已更新');
        } else {
          await createAccount(data);
          success('账户已创建');
        }
        setIsFormVisible(false);
      } catch (err) {
        error('保存失败');
      }
    },
    [editingAccount, createAccount, updateAccount, success, error]
  );

  const handleAccountLongPress = useCallback(
    (account: Account) => {
      haptic('medium');
      showActionSheet({
        title: account.name,
        message: '选择操作',
        options: [
          {
            text: '编辑账户',
            icon: 'create-outline',
            onPress: () => handleEditAccount(account),
          },
          {
            text: '删除账户',
            icon: 'trash-outline',
            type: 'danger',
            onPress: () => handleDeleteAccount(account),
          },
        ],
      });
    },
    [handleEditAccount, handleDeleteAccount, showActionSheet]
  );

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 头部 */}
        <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
          <Pressable onPress={() => navigation.goBack()} className="p-sm">
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>
          <Text className="text-lg font-semibold text-text-primary">账户管理</Text>
          <Pressable onPress={handleAddAccount} className="p-sm">
            <Ionicons name="add" size={24} color={COLORS.neon.red} />
          </Pressable>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg }}
          showsVerticalScrollIndicator={false}
        >
          {/* 总资产卡片 */}
          <TWLinearGradient
            colors={['rgba(255, 0, 60, 0.12)', 'rgba(17, 17, 24, 0.8)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="rounded-xl p-lg mb-lg border border-glass-border"
            style={SHADOWS.sm}
          >
            <Text className="text-sm text-text-secondary text-center">净资产</Text>
            <Text className="text-xxxl font-bold text-text-primary text-center mt-sm">
              ¥{formatAmount(totalBalance)}
            </Text>
            <Text className="text-xs text-text-tertiary text-center mt-sm">
              {accounts.length} 个账户
            </Text>
          </TWLinearGradient>

          {/* 账户列表 */}
          {accounts.length === 0 ? (
            <View className="items-center py-xxl">
              <Ionicons name="wallet-outline" size={64} color={COLORS.text.disabled} />
              <Text className="text-md text-text-tertiary mt-lg">暂无账户</Text>
              <Pressable
                onPress={handleAddAccount}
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
                  <Text className="text-md font-semibold text-text-primary">添加账户</Text>
                </TWLinearGradient>
              </Pressable>
            </View>
          ) : (
            <>
              <Text className="text-sm text-text-tertiary mb-md">
                长按账户可编辑或删除
              </Text>
              {sortedAccounts.map((account) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  onPress={() => handleEditAccount(account)}
                  onLongPress={() => handleAccountLongPress(account)}
                />
              ))}
            </>
          )}
        </ScrollView>

        {/* 添加/编辑账户模态框 */}
        <AccountFormModal
          visible={isFormVisible}
          account={editingAccount}
          onClose={() => setIsFormVisible(false)}
          onSave={handleSaveAccount}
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

        {/* 操作菜单 */}
        <ActionSheet
          visible={actionSheet.visible}
          title={actionSheet.title}
          message={actionSheet.message}
          options={actionSheet.options}
          onCancel={hideActionSheet}
        />
      </CyberBackground>
    </SafeAreaView>
  );
};
