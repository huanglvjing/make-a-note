/**
 * 数据统计页面
 * Statistics Screen
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import Svg, { Path, Circle, G, Text as SvgText, Line } from 'react-native-svg';
import { useFinanceStore } from '../store';
import { CyberBackground, GlassCard } from '../../../components/common';
import { COLORS, SPACING, SHADOWS } from '../../../constants/theme';
import { StatsPeriod, StatsData } from '../types';

const TWLinearGradient = styled(LinearGradient);
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface StatisticsScreenProps {
  navigation: any;
}

/**
 * 金额格式化
 */
const formatAmount = (amount: number): string => {
  if (amount >= 10000) {
    return (amount / 10000).toFixed(1) + 'w';
  }
  return amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

/**
 * 时间周期选择器
 */
const PeriodSelector: React.FC<{
  selected: StatsPeriod;
  onSelect: (period: StatsPeriod) => void;
}> = ({ selected, onSelect }) => {
  const periods: { value: StatsPeriod; label: string }[] = [
    { value: 'week', label: '本周' },
    { value: 'month', label: '本月' },
    { value: 'year', label: '本年' },
  ];

  return (
    <View className="flex-row bg-glass-surface rounded-xl p-xs border border-glass-border">
      {periods.map((period) => {
        const isSelected = selected === period.value;
        return (
          <Pressable
            key={period.value}
            onPress={() => {
              haptic('light');
              onSelect(period.value);
            }}
            className="flex-1 py-sm rounded-lg items-center"
            style={isSelected ? { backgroundColor: `${COLORS.neon.red}25` } : undefined}
          >
            <Text
              className={`text-sm ${isSelected ? 'font-semibold text-neon-red' : 'text-text-tertiary'}`}
            >
              {period.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

/**
 * 收支概览卡片
 */
const OverviewCard: React.FC<{
  stats: StatsData;
}> = ({ stats }) => (
  <TWLinearGradient
    colors={['rgba(255, 0, 60, 0.12)', 'rgba(17, 17, 24, 0.8)']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    className="rounded-xl p-lg border border-glass-border"
    style={SHADOWS.sm}
  >
    <View className="flex-row justify-between">
      <View className="flex-1 items-center">
        <Text className="text-xs text-text-tertiary mb-xs">收入</Text>
        <Text className="text-lg font-bold text-success">
          ¥{formatAmount(stats.totalIncome)}
        </Text>
      </View>
      <View className="w-[1] bg-glass-hairline" />
      <View className="flex-1 items-center">
        <Text className="text-xs text-text-tertiary mb-xs">支出</Text>
        <Text className="text-lg font-bold text-neon-red">
          ¥{formatAmount(stats.totalExpense)}
        </Text>
      </View>
      <View className="w-[1] bg-glass-hairline" />
      <View className="flex-1 items-center">
        <Text className="text-xs text-text-tertiary mb-xs">结余</Text>
        <Text
          className={`text-lg font-bold ${
            stats.balance >= 0 ? 'text-success' : 'text-neon-red'
          }`}
        >
          ¥{formatAmount(stats.balance)}
        </Text>
      </View>
    </View>
  </TWLinearGradient>
);

/**
 * 折线图组件
 */
const TrendChart: React.FC<{
  data: { date: string; income: number; expense: number }[];
}> = ({ data }) => {
  const chartWidth = SCREEN_WIDTH - SPACING.lg * 2 - SPACING.md * 2;
  const chartHeight = 180;
  const paddingTop = 20;
  const paddingBottom = 30;
  const paddingLeft = 10;
  const paddingRight = 10;

  const effectiveHeight = chartHeight - paddingTop - paddingBottom;
  const effectiveWidth = chartWidth - paddingLeft - paddingRight;

  // 计算最大值
  const maxValue = Math.max(
    ...data.map((d) => Math.max(d.income, d.expense)),
    1
  );

  // 生成路径
  const generatePath = (values: number[]): string => {
    if (values.length === 0) return '';
    const stepX = effectiveWidth / (values.length - 1 || 1);
    
    return values
      .map((value, index) => {
        const x = paddingLeft + index * stepX;
        const y = paddingTop + effectiveHeight - (value / maxValue) * effectiveHeight;
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  };

  const incomePath = generatePath(data.map((d) => d.income));
  const expensePath = generatePath(data.map((d) => d.expense));

  // X轴标签
  const xLabels = data.length <= 7 
    ? data.map((d) => d.date) 
    : data.filter((_, i) => i % Math.ceil(data.length / 6) === 0).map((d) => d.date);

  return (
    <View>
      <Svg width={chartWidth} height={chartHeight}>
        {/* Y轴网格线 */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <Line
            key={ratio}
            x1={paddingLeft}
            y1={paddingTop + effectiveHeight * (1 - ratio)}
            x2={chartWidth - paddingRight}
            y2={paddingTop + effectiveHeight * (1 - ratio)}
            stroke={COLORS.glass.hairline}
            strokeDasharray="4,4"
          />
        ))}

        {/* 收入线 */}
        {data.length > 0 && (
          <Path
            d={incomePath}
            stroke={COLORS.success}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* 支出线 */}
        {data.length > 0 && (
          <Path
            d={expensePath}
            stroke={COLORS.neon.red}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* 数据点 - 收入 */}
        {data.map((d, i) => {
          const stepX = effectiveWidth / (data.length - 1 || 1);
          const x = paddingLeft + i * stepX;
          const y = paddingTop + effectiveHeight - (d.income / maxValue) * effectiveHeight;
          return (
            <Circle
              key={`income-${i}`}
              cx={x}
              cy={y}
              r={3}
              fill={COLORS.success}
            />
          );
        })}

        {/* 数据点 - 支出 */}
        {data.map((d, i) => {
          const stepX = effectiveWidth / (data.length - 1 || 1);
          const x = paddingLeft + i * stepX;
          const y = paddingTop + effectiveHeight - (d.expense / maxValue) * effectiveHeight;
          return (
            <Circle
              key={`expense-${i}`}
              cx={x}
              cy={y}
              r={3}
              fill={COLORS.neon.red}
            />
          );
        })}
      </Svg>

      {/* X轴标签 */}
      <View className="flex-row justify-between px-sm mt-xs">
        {xLabels.map((label, index) => (
          <Text key={index} className="text-xs text-text-tertiary">
            {label}
          </Text>
        ))}
      </View>

      {/* 图例 */}
      <View className="flex-row justify-center gap-lg mt-md">
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded-full mr-xs" style={{ backgroundColor: COLORS.success }} />
          <Text className="text-xs text-text-tertiary">收入</Text>
        </View>
        <View className="flex-row items-center">
          <View className="w-3 h-3 rounded-full mr-xs" style={{ backgroundColor: COLORS.neon.red }} />
          <Text className="text-xs text-text-tertiary">支出</Text>
        </View>
      </View>
    </View>
  );
};

/**
 * 环形图组件
 */
const DonutChart: React.FC<{
  data: { categoryName: string; amount: number; percentage: number; icon: string }[];
}> = ({ data }) => {
  const size = 180;
  const strokeWidth = 30;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  // 颜色数组
  const colors = [
    COLORS.neon.red,
    COLORS.neon.orange,
    '#9C27B0',
    COLORS.success,
    '#2196F3',
    '#FF9800',
    '#795548',
    '#607D8B',
  ];

  // 计算每个分类的弧度
  let currentAngle = -90; // 从顶部开始
  const segments = data.slice(0, 8).map((item, index) => {
    const angle = (item.percentage / 100) * 360;
    const startAngle = currentAngle;
    currentAngle += angle;
    return {
      ...item,
      startAngle,
      angle,
      color: colors[index % colors.length],
    };
  });

  // 绘制弧形路径
  const describeArc = (startAngle: number, endAngle: number): string => {
    const start = polarToCartesian(center, center, radius, endAngle);
    const end = polarToCartesian(center, center, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
  };

  const polarToCartesian = (
    centerX: number,
    centerY: number,
    r: number,
    angleInDegrees: number
  ) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
    return {
      x: centerX + r * Math.cos(angleInRadians),
      y: centerY + r * Math.sin(angleInRadians),
    };
  };

  const totalAmount = data.reduce((sum, item) => sum + item.amount, 0);

  if (data.length === 0) {
    return (
      <View className="items-center py-lg">
        <View
          className="w-[180] h-[180] rounded-full items-center justify-center border-[30]"
          style={{ borderColor: COLORS.glass.surface }}
        >
          <Text className="text-sm text-text-tertiary">暂无数据</Text>
        </View>
      </View>
    );
  }

  return (
    <View>
      {/* 总支出标签移到图表上方左侧 */}
      <View className="flex-row items-center justify-between mb-md">
        <View>
          <Text className="text-xs text-text-tertiary">总支出</Text>
          <Text className="text-xl font-bold text-neon-red">
            ¥{formatAmount(totalAmount)}
          </Text>
        </View>
        <Text className="text-xs text-text-disabled">
          {data.length} 个分类
        </Text>
      </View>

      {/* 环形图居中显示 */}
      <View className="items-center">
        <View style={{ width: size, height: size }}>
          <Svg width={size} height={size}>
            {/* 底层圆环 */}
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={COLORS.glass.surface}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {/* 各分类弧形 */}
            {segments.map((segment, index) => (
              <Path
                key={index}
                d={describeArc(segment.startAngle, segment.startAngle + segment.angle - 1)}
                stroke={segment.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                fill="none"
              />
            ))}
          </Svg>
        </View>
      </View>

      {/* 图例列表 */}
      <View className="mt-lg w-full">
        {segments.map((segment, index) => (
          <View
            key={index}
            className="flex-row items-center justify-between py-sm border-b border-glass-hairline"
          >
            <View className="flex-row items-center flex-1">
              <View
                className="w-3 h-3 rounded-full mr-sm"
                style={{ backgroundColor: segment.color }}
              />
              <Ionicons
                name={segment.icon as any}
                size={16}
                color={COLORS.text.secondary}
                style={{ marginRight: 8 }}
              />
              <Text className="text-sm text-text-primary">{segment.categoryName}</Text>
            </View>
            <View className="flex-row items-center">
              <Text className="text-sm text-text-secondary mr-md">
                ¥{formatAmount(segment.amount)}
              </Text>
              <Text className="text-xs text-text-tertiary w-12 text-right">
                {segment.percentage.toFixed(1)}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

/**
 * 账户分布条形图
 */
const AccountsBar: React.FC<{
  accounts: { id: string; name: string; balance: number }[];
}> = ({ accounts }) => {
  const sortedAccounts = [...accounts]
    .filter((a) => a.balance > 0)
    .sort((a, b) => b.balance - a.balance);

  const maxBalance = Math.max(...sortedAccounts.map((a) => a.balance), 1);
  const totalBalance = sortedAccounts.reduce((sum, a) => sum + a.balance, 0);

  if (sortedAccounts.length === 0) {
    return (
      <View className="items-center py-lg">
        <Text className="text-sm text-text-tertiary">暂无账户数据</Text>
      </View>
    );
  }

  return (
    <View>
      {sortedAccounts.map((account, index) => {
        const percentage = (account.balance / totalBalance) * 100;
        const barWidth = (account.balance / maxBalance) * 100;
        return (
          <View key={account.id} className="mb-md">
            <View className="flex-row justify-between mb-xs">
              <Text className="text-sm text-text-primary">{account.name}</Text>
              <Text className="text-sm text-text-secondary">
                ¥{formatAmount(account.balance)} ({percentage.toFixed(1)}%)
              </Text>
            </View>
            <View className="h-3 bg-glass-surface rounded-full overflow-hidden">
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.redLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ width: `${barWidth}%`, height: '100%', borderRadius: 6 }}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
};

/**
 * 统计页面主组件
 */
export const StatisticsScreen: React.FC<StatisticsScreenProps> = ({ navigation }) => {
  const { accounts, getStats } = useFinanceStore();
  const [period, setPeriod] = useState<StatsPeriod>('month');

  const stats = useMemo(() => getStats(period), [period, getStats]);

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 头部 */}
        <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
          <Pressable onPress={() => navigation.goBack()} className="p-sm">
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>
          <Text className="text-lg font-semibold text-text-primary">数据统计</Text>
          <View className="w-10" />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {/* 时间周期选择 */}
          <PeriodSelector selected={period} onSelect={setPeriod} />

          {/* 收支概览 */}
          <View className="mt-lg">
            <OverviewCard stats={stats} />
          </View>

          {/* 收支趋势 */}
          <GlassCard style={{ marginTop: SPACING.lg }}>
            <View className="p-md">
              <Text className="text-md font-semibold text-text-primary mb-md">
                收支趋势
              </Text>
              <TrendChart data={stats.trendData} />
            </View>
          </GlassCard>

          {/* 支出分类 */}
          <GlassCard style={{ marginTop: SPACING.lg }}>
            <View className="p-md">
              <Text className="text-md font-semibold text-text-primary mb-md">
                支出分类
              </Text>
              <DonutChart data={stats.categoryBreakdown} />
            </View>
          </GlassCard>

          {/* 账户分布 */}
          <GlassCard style={{ marginTop: SPACING.lg }}>
            <View className="p-md">
              <Text className="text-md font-semibold text-text-primary mb-md">
                账户分布
              </Text>
              <AccountsBar
                accounts={accounts.map((a) => ({
                  id: a.id,
                  name: a.name,
                  balance: a.balance,
                }))}
              />
            </View>
          </GlassCard>
        </ScrollView>
      </CyberBackground>
    </SafeAreaView>
  );
};
