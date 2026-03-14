/**
 * 设置主页面
 * Settings Main Screen
 */

import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import { useSettingsStore } from '../store';
import { CyberBackground, GlassCard, Toast } from '../../../components/common';
import { useToast } from '../../../hooks';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';

const TWLinearGradient = styled(LinearGradient);

interface SettingsScreenProps {
  navigation: any;
}

/**
 * 设置项组件
 */
const SettingItem: React.FC<{
  icon: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  showArrow?: boolean;
}> = ({ icon, iconColor = COLORS.text.secondary, title, subtitle, onPress, rightElement, showArrow = true }) => (
  <Pressable
    onPress={() => {
      if (onPress) {
        haptic('light');
        onPress();
      }
    }}
    disabled={!onPress && !rightElement}
    className="flex-row items-center py-md border-b border-glass-hairline"
    style={({ pressed }) => pressed && onPress && { opacity: 0.7 }}
  >
    <View
      className="w-9 h-9 rounded-lg items-center justify-center mr-md"
      style={{ backgroundColor: `${iconColor}20` }}
    >
      <Ionicons name={icon as any} size={20} color={iconColor} />
    </View>
    <View className="flex-1">
      <Text className="text-md text-text-primary">{title}</Text>
      {subtitle && (
        <Text className="text-xs text-text-tertiary mt-xs">{subtitle}</Text>
      )}
    </View>
    {rightElement}
    {showArrow && onPress && !rightElement && (
      <Ionicons name="chevron-forward" size={18} color={COLORS.text.tertiary} />
    )}
  </Pressable>
);

/**
 * 设置分组组件
 */
const SettingSection: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <View className="mb-lg">
    <Text className="text-xs text-text-tertiary uppercase tracking-wider mb-sm px-sm">
      {title}
    </Text>
    <GlassCard>
      <View className="px-md">{children}</View>
    </GlassCard>
  </View>
);

/**
 * 设置主页面
 */
export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const { settings, loadSettings, updateSettings, drawings, loadDrawings } = useSettingsStore();
  const { toast, success, hide: hideToast } = useToast();

  useEffect(() => {
    loadSettings();
    loadDrawings();
  }, []);

  const handleToggleHaptics = useCallback(
    async (value: boolean) => {
      await updateSettings({ hapticsEnabled: value });
      if (value) {
        haptic('medium');
      }
    },
    [updateSettings]
  );

  const handleToggleNotifications = useCallback(
    async (value: boolean) => {
      await updateSettings({ notificationsEnabled: value });
      haptic('light');
    },
    [updateSettings]
  );

  const handleToggleAutoBackup = useCallback(
    async (value: boolean) => {
      await updateSettings({ autoBackup: value });
      haptic('light');
      if (value) {
        success('已开启自动备份');
      }
    },
    [updateSettings, success]
  );

  const handleContactEmail = useCallback(() => {
    Linking.openURL('mailto:2357331198@qq.com?subject=关于APP的建议');
  }, []);

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 标题栏 */}
        <View className="px-lg py-md border-b border-glass-hairline">
          <Text className="text-xxl font-bold text-text-primary">设置</Text>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {/* 创作工具 */}
          <SettingSection title="创作工具">
            <SettingItem
              icon="brush"
              iconColor={COLORS.neon.red}
              title="画布"
              subtitle={`${drawings.length} 幅作品`}
              onPress={() => navigation.navigate('CanvasList')}
            />
          </SettingSection>

          {/* 偏好设置 */}
          <SettingSection title="偏好设置">
            <SettingItem
              icon="notifications"
              iconColor={COLORS.neon.orange}
              title="通知提醒"
              subtitle="任务和事项提醒"
              rightElement={
                <Switch
                  value={settings.notificationsEnabled}
                  onValueChange={handleToggleNotifications}
                  trackColor={{ false: COLORS.glass.surface, true: COLORS.neon.red }}
                  thumbColor={COLORS.text.primary}
                />
              }
              showArrow={false}
            />
            <SettingItem
              icon="phone-portrait"
              iconColor="#9C27B0"
              title="触觉反馈"
              subtitle="操作时的振动反馈"
              rightElement={
                <Switch
                  value={settings.hapticsEnabled}
                  onValueChange={handleToggleHaptics}
                  trackColor={{ false: COLORS.glass.surface, true: COLORS.neon.red }}
                  thumbColor={COLORS.text.primary}
                />
              }
              showArrow={false}
            />
            <SettingItem
              icon="cloud-upload"
              iconColor={COLORS.success}
              title="自动备份"
              subtitle="定期备份数据到本地"
              rightElement={
                <Switch
                  value={settings.autoBackup}
                  onValueChange={handleToggleAutoBackup}
                  trackColor={{ false: COLORS.glass.surface, true: COLORS.neon.red }}
                  thumbColor={COLORS.text.primary}
                />
              }
              showArrow={false}
            />
          </SettingSection>

          {/* 数据管理 */}
          <SettingSection title="数据管理">
            <SettingItem
              icon="download"
              iconColor="#2196F3"
              title="导出数据"
              subtitle="导出笔记、任务和账单"
              onPress={() => success('功能即将上线')}
            />
            <SettingItem
              icon="cloud-download"
              iconColor="#00BCD4"
              title="导入数据"
              subtitle="从备份文件恢复"
              onPress={() => success('功能即将上线')}
            />
          </SettingSection>

          {/* 关于与支持 */}
          <SettingSection title="关于与支持">
            <SettingItem
              icon="heart"
              iconColor={COLORS.neon.red}
              title="关于我们"
              subtitle="了解产品理念与愿景"
              onPress={() => navigation.navigate('About')}
            />
            <SettingItem
              icon="cafe"
              iconColor="#FFB74D"
              title="支持作者"
              subtitle="请开发者喝杯咖啡"
              onPress={() => navigation.navigate('Donate')}
            />
            <SettingItem
              icon="mail"
              iconColor={COLORS.neon.orange}
              title="意见反馈"
              subtitle="2357331198@qq.com"
              onPress={handleContactEmail}
            />
            <SettingItem
              icon="logo-github"
              iconColor={COLORS.text.secondary}
              title="开源计划"
              subtitle="即将开源，敬请期待"
              onPress={() => success('开源计划筹备中')}
            />
          </SettingSection>

          {/* 版本信息 */}
          <View className="items-center mt-lg">
            <View className="flex-row items-center mb-sm">
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.redLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-10 h-10 rounded-xl items-center justify-center mr-sm"
                style={SHADOWS.sm}
              >
                <Ionicons name="sparkles" size={20} color={COLORS.neon.white} />
              </TWLinearGradient>
              <Text className="text-lg font-bold text-text-primary">Make a note App</Text>
            </View>
            <Text className="text-xs text-text-tertiary">Version 1.0.0</Text>
            <Text className="text-xs text-text-disabled mt-xs">Made with ❤️</Text>
          </View>
        </ScrollView>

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
