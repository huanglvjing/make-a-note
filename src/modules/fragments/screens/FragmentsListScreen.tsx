/**
 * 片段列表页面 - 心境记录空间
 * Fragments List Screen - Inner Space for Soul Moments
 * 
 * "这里是我留给自己的地方。"
 */

import React, { useEffect, useState, useCallback, useMemo, useRef, memo } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StatusBar,
  Animated,
  Image,
  TextInput,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styled } from 'nativewind';
import { format, isToday, isYesterday, isThisWeek, isThisMonth } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { haptic } from '../../../utils/haptics';
import { useFragmentStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, FONT_SIZES, SHADOWS, GRADIENTS } from '../../../constants/theme';
import { Fragment, FragmentType, MoodType, MoodConfig } from '../types';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * 心情配置
 */
const MOOD_CONFIGS: MoodConfig[] = [
  { type: 'peaceful', label: '平静', icon: '🌊', color: '#64B5F6' },
  { type: 'happy', label: '开心', icon: '☀️', color: '#FFD54F' },
  { type: 'melancholy', label: '忧郁', icon: '🌧️', color: '#90A4AE' },
  { type: 'inspired', label: '灵感', icon: '💡', color: '#FF8A65' },
  { type: 'grateful', label: '感恩', icon: '🙏', color: '#81C784' },
  { type: 'thoughtful', label: '沉思', icon: '🌙', color: '#7986CB' },
  { type: 'hopeful', label: '希望', icon: '🌅', color: '#FFB74D' },
  { type: 'nostalgic', label: '怀念', icon: '🍂', color: '#A1887F' },
  { type: 'excited', label: '兴奋', icon: '✨', color: '#F06292' },
  { type: 'calm', label: '宁静', icon: '🍃', color: '#4DB6AC' },
];

/**
 * 类型配置
 */
const TYPE_CONFIGS: { type: FragmentType | 'all'; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { type: 'all', label: '全部', icon: 'infinite' },
  { type: 'thought', label: '随想', icon: 'bulb-outline' },
  { type: 'quote', label: '摘录', icon: 'bookmark-outline' },
  { type: 'moment', label: '瞬间', icon: 'camera-outline' },
];

/**
 * 获取心情配置
 */
const getMoodConfig = (mood?: MoodType): MoodConfig | undefined => {
  return MOOD_CONFIGS.find((m) => m.type === mood);
};

/**
 * 格式化时间
 */
const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  if (isToday(date)) {
    return format(date, 'HH:mm');
  }
  if (isYesterday(date)) {
    return '昨天';
  }
  if (isThisWeek(date)) {
    return format(date, 'EEEE', { locale: zhCN });
  }
  if (isThisMonth(date)) {
    return format(date, 'M月d日', { locale: zhCN });
  }
  return format(date, 'yyyy/M/d', { locale: zhCN });
};

/**
 * 单个片段卡片
 */
interface FragmentCardProps {
  fragment: Fragment;
  onPress: () => void;
  onLongPress: () => void;
  onToggleFavorite: () => void;
}

const FragmentCard = memo<FragmentCardProps>(({ fragment, onPress, onLongPress, onToggleFavorite }) => {
  const moodConfig = getMoodConfig(fragment.mood);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 100,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={() => {
        haptic('light');
        onPress();
      }}
      onLongPress={() => {
        haptic('medium');
        onLongPress();
      }}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      delayLongPress={500}
    >
      <AView style={{ transform: [{ scale: scaleAnim }], marginBottom: SPACING.md }}>
        <GlassCard intensity="medium">
          <View style={{ padding: SPACING.md }}>
            {/* 顶部：类型标签 + 时间 + 收藏 */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {/* 类型标签 */}
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 4,
                    backgroundColor: fragment.type === 'thought' 
                      ? 'rgba(255, 138, 101, 0.2)' 
                      : fragment.type === 'quote' 
                      ? 'rgba(121, 134, 203, 0.2)' 
                      : 'rgba(255, 51, 102, 0.2)',
                  }}
                >
                  <Text
                    style={{
                      fontSize: FONT_SIZES.xs,
                      color: fragment.type === 'thought' 
                        ? '#FF8A65' 
                        : fragment.type === 'quote' 
                        ? '#7986CB' 
                        : COLORS.neon.red,
                      fontWeight: '500',
                    }}
                  >
                    {fragment.type === 'thought' ? '随想' : fragment.type === 'quote' ? '摘录' : '瞬间'}
                  </Text>
                </View>

                {/* 心情 */}
                {moodConfig && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: SPACING.sm }}>
                    <Text style={{ fontSize: 12 }}>{moodConfig.icon}</Text>
                    <Text style={{ fontSize: FONT_SIZES.xs, color: moodConfig.color, marginLeft: 4 }}>
                      {moodConfig.label}
                    </Text>
                  </View>
                )}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.disabled }}>
                  {formatTime(fragment.createdAt)}
                </Text>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    haptic('light');
                    onToggleFavorite();
                  }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={{ marginLeft: SPACING.sm }}
                >
                  <Ionicons
                    name={fragment.isFavorite ? 'heart' : 'heart-outline'}
                    size={18}
                    color={fragment.isFavorite ? COLORS.neon.red : COLORS.text.disabled}
                  />
                </Pressable>
              </View>
            </View>

            {/* 图片（如果是瞬间类型） */}
            {fragment.type === 'moment' && fragment.imageUri && (
              <View style={{ marginBottom: SPACING.sm, borderRadius: 8, overflow: 'hidden' }}>
                <Image
                  source={{ uri: fragment.imageUri }}
                  style={{ width: '100%', height: 180, borderRadius: 8 }}
                  resizeMode="cover"
                />
              </View>
            )}

            {/* 内容 */}
            <Text
              style={{
                fontSize: FONT_SIZES.md,
                color: COLORS.text.primary,
                lineHeight: FONT_SIZES.md * 1.8,
              }}
              numberOfLines={fragment.type === 'moment' ? 3 : 6}
            >
              {fragment.content}
            </Text>

            {/* 来源（摘录类型） */}
            {fragment.type === 'quote' && fragment.source && (
              <Text
                style={{
                  fontSize: FONT_SIZES.sm,
                  color: COLORS.text.tertiary,
                  marginTop: SPACING.sm,
                  fontStyle: 'italic',
                }}
              >
                —— {fragment.source}
              </Text>
            )}

            {/* 标签 */}
            {fragment.tags && fragment.tags.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: SPACING.sm }}>
                {fragment.tags.slice(0, 3).map((tag, index) => (
                  <View
                    key={index}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 10,
                      backgroundColor: 'rgba(255, 51, 102, 0.1)',
                      marginRight: SPACING.xs,
                      marginTop: SPACING.xs,
                    }}
                  >
                    <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.neon.red }}>
                      #{tag}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </GlassCard>
      </AView>
    </Pressable>
  );
});

/**
 * 类型筛选标签
 */
interface TypeTabProps {
  type: FragmentType | 'all';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  isActive: boolean;
  onPress: () => void;
}

const TypeTab = memo<TypeTabProps>(({ type, label, icon, isActive, onPress }) => {
  return (
    <Pressable
      onPress={() => {
        haptic('light');
        onPress();
      }}
      style={{ marginRight: 8 }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 16,
          backgroundColor: isActive ? 'rgba(255, 51, 102, 0.15)' : 'transparent',
          borderWidth: 1,
          borderColor: isActive ? COLORS.neon.red : COLORS.glass.border,
        }}
      >
        <Ionicons
          name={icon}
          size={14}
          color={isActive ? COLORS.neon.red : COLORS.text.tertiary}
        />
        <Text
          style={{
            fontSize: FONT_SIZES.xs,
            color: isActive ? COLORS.neon.red : COLORS.text.secondary,
            marginLeft: 4,
            fontWeight: isActive ? '600' : '400',
          }}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
});

interface FragmentsListScreenProps {
  navigation: any;
}

export const FragmentsListScreen: React.FC<FragmentsListScreenProps> = ({ navigation }) => {
  const {
    fragments,
    filter,
    isLoading,
    loadFragments,
    setFilter,
    getFilteredFragments,
    toggleFavorite,
    deleteFragment,
    getStats,
  } = useFragmentStore();

  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<TextInput>(null);

  // Hooks
  const { toast, hide: hideToast, success } = useToast();
  const { dialog, showConfirm } = useConfirmDialog();

  // 加载数据
  useEffect(() => {
    loadFragments();
  }, [loadFragments]);

  // 筛选后的片段
  const filteredFragments = useMemo(() => getFilteredFragments(), [fragments, filter]);

  // 统计数据
  const stats = useMemo(() => getStats(), [fragments]);

  // 处理搜索
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilter({ searchQuery });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, setFilter]);

  // 处理类型筛选
  const handleTypeFilter = useCallback((type: FragmentType | 'all') => {
    setFilter({ type });
  }, [setFilter]);

  // 处理创建
  const handleCreate = useCallback((type: FragmentType) => {
    navigation.navigate('FragmentEdit', { type });
  }, [navigation]);

  // 处理删除
  const handleDelete = useCallback((fragment: Fragment) => {
    showConfirm({
      title: '删除片段',
      message: '确定要删除这段记录吗？删除后无法恢复。',
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        await deleteFragment(fragment.id);
        success('已删除');
      },
    });
  }, [deleteFragment, showConfirm, success]);

  // 渲染片段卡片 - 点击查看详情，长按删除
  const renderItem = useCallback(({ item }: { item: Fragment }) => (
    <FragmentCard
      fragment={item}
      onPress={() => navigation.navigate('FragmentView', { fragmentId: item.id })}
      onLongPress={() => handleDelete(item)}
      onToggleFavorite={() => toggleFavorite(item.id)}
    />
  ), [navigation, handleDelete, toggleFavorite]);

  // 空状态
  const renderEmpty = useMemo(() => (
    <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 80 }}>
      <View
        style={{
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: 'rgba(255, 51, 102, 0.1)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: SPACING.xl,
        }}
      >
        <Ionicons name="leaf-outline" size={48} color={COLORS.neon.red} />
      </View>
      <Text style={{ fontSize: FONT_SIZES.lg, color: COLORS.text.primary, fontWeight: '600', marginBottom: SPACING.sm }}>
        这里是留给自己的地方
      </Text>
      <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.tertiary, textAlign: 'center', lineHeight: 22 }}>
        记录每一个值得铭记的瞬间{'\n'}
        无论是一句话、一个想法、还是一道风景
      </Text>
      <Pressable
        onPress={() => handleCreate('thought')}
        style={{ marginTop: SPACING.xl }}
      >
        <TWLinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingHorizontal: SPACING.xl,
            paddingVertical: SPACING.md,
            borderRadius: 25,
            ...SHADOWS.glow,
          }}
        >
          <Text style={{ color: COLORS.text.primary, fontSize: FONT_SIZES.md, fontWeight: '600' }}>
            写下第一个片段
          </Text>
        </TWLinearGradient>
      </Pressable>
    </View>
  ), [handleCreate]);

  // 列表头部 - 筛选标签
  const renderHeader = useMemo(() => (
    <View style={{ flexDirection: 'row', marginBottom: SPACING.md }}>
      {TYPE_CONFIGS.map((item) => (
        <TypeTab
          key={item.type}
          type={item.type}
          label={item.label}
          icon={item.icon}
          isActive={filter.type === item.type || (filter.type === undefined && item.type === 'all')}
          onPress={() => handleTypeFilter(item.type)}
        />
      ))}
    </View>
  ), [filter.type, handleTypeFilter]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <StatusBar barStyle="light-content" />

      <CyberBackground>
        {/* 顶部栏 */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: SPACING.lg,
            paddingVertical: SPACING.md,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.glass.hairline,
          }}
        >
          {searchVisible ? (
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="search" size={18} color={COLORS.text.tertiary} />
              <TextInput
                ref={searchInputRef}
                style={{
                  flex: 1,
                  fontSize: FONT_SIZES.md,
                  color: COLORS.text.primary,
                  marginLeft: SPACING.sm,
                  paddingVertical: SPACING.sm,
                }}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="搜索片段..."
                placeholderTextColor={COLORS.text.tertiary}
                autoFocus
              />
              <Pressable
                onPress={() => {
                  setSearchVisible(false);
                  setSearchQuery('');
                  setFilter({ searchQuery: '' });
                }}
              >
                <Ionicons name="close" size={20} color={COLORS.text.tertiary} />
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={{ fontSize: FONT_SIZES.xl, fontWeight: 'bold', color: COLORS.text.primary }}>
                片段
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Pressable
                  onPress={() => {
                    setSearchVisible(true);
                    setTimeout(() => searchInputRef.current?.focus(), 100);
                  }}
                  style={{ padding: SPACING.sm }}
                >
                  <Ionicons name="search" size={22} color={COLORS.text.secondary} />
                </Pressable>
                <Pressable
                  onPress={() => handleCreate('thought')}
                  style={{ marginLeft: SPACING.xs }}
                >
                  <TWLinearGradient
                    colors={GRADIENTS.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      ...SHADOWS.md,
                    }}
                  >
                    <Ionicons name="add" size={22} color={COLORS.text.primary} />
                  </TWLinearGradient>
                </Pressable>
              </View>
            </>
          )}
        </View>

        {/* 片段列表 */}
        <FlatList
          data={filteredFragments}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: SPACING.lg,
            paddingTop: SPACING.md,
            paddingBottom: 120,
          }}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
          // 性能优化
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={10}
          initialNumToRender={10}
        />

        {/* 快速创建按钮 - 更紧凑 */}
        {stats.total > 0 && (
          <View
            style={{
              position: 'absolute',
              bottom: SPACING.lg,
              left: 0,
              right: 0,
              flexDirection: 'row',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: COLORS.background.secondary,
                borderRadius: 25,
                paddingVertical: 6,
                paddingHorizontal: 8,
                borderWidth: 1,
                borderColor: COLORS.glass.border,
                ...SHADOWS.lg,
              }}
            >
              <Pressable
                onPress={() => handleCreate('thought')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 18,
                  backgroundColor: 'rgba(255, 138, 101, 0.15)',
                  marginRight: 6,
                }}
              >
                <Ionicons name="bulb-outline" size={16} color="#FF8A65" />
                <Text style={{ fontSize: FONT_SIZES.xs, color: '#FF8A65', marginLeft: 4, fontWeight: '500' }}>
                  随想
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleCreate('quote')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 18,
                  backgroundColor: 'rgba(121, 134, 203, 0.15)',
                  marginRight: 6,
                }}
              >
                <Ionicons name="bookmark-outline" size={16} color="#7986CB" />
                <Text style={{ fontSize: FONT_SIZES.xs, color: '#7986CB', marginLeft: 4, fontWeight: '500' }}>
                  摘录
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleCreate('moment')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 18,
                  backgroundColor: 'rgba(255, 51, 102, 0.15)',
                }}
              >
                <Ionicons name="camera-outline" size={16} color={COLORS.neon.red} />
                <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.neon.red, marginLeft: 4, fontWeight: '500' }}>
                  瞬间
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Toast */}
        <Toast visible={toast.visible} message={toast.message} type={toast.type} onHide={hideToast} />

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
