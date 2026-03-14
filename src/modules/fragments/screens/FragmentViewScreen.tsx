/**
 * 片段查看详情页面 - 沉浸式阅读体验
 * Fragment View Screen - Immersive Reading Experience
 * 
 * "在这里，静静地感受那一刻的心境"
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Animated,
  Dimensions,
  Share,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styled } from 'nativewind';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { haptic, hapticSuccess } from '../../../utils/haptics';
import { useFragmentStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, FONT_SIZES, SHADOWS, GRADIENTS } from '../../../constants/theme';
import { MoodType, MoodConfig } from '../types';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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

const getMoodConfig = (mood?: MoodType): MoodConfig | undefined => {
  return MOOD_CONFIGS.find((m) => m.type === mood);
};

interface FragmentViewScreenProps {
  route: any;
  navigation: any;
}

export const FragmentViewScreen: React.FC<FragmentViewScreenProps> = ({
  route,
  navigation,
}) => {
  const { fragmentId } = route.params;
  const { getFragmentById, toggleFavorite, deleteFragment } = useFragmentStore();
  
  const fragment = getFragmentById(fragmentId);
  const moodConfig = fragment ? getMoodConfig(fragment.mood) : undefined;
  
  // 动画
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;

  // Hooks
  const { toast, hide: hideToast, success } = useToast();
  const { dialog, showConfirm } = useConfirmDialog();

  // 入场动画
  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // 分享
  const handleShare = useCallback(async () => {
    if (!fragment) return;
    
    try {
      let shareContent = fragment.content;
      if (fragment.source) {
        shareContent += `\n\n—— ${fragment.source}`;
      }
      
      await Share.share({
        message: shareContent,
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  }, [fragment]);

  // 编辑
  const handleEdit = useCallback(() => {
    navigation.replace('FragmentEdit', { fragmentId });
  }, [navigation, fragmentId]);

  // 删除
  const handleDelete = useCallback(() => {
    showConfirm({
      title: '删除片段',
      message: '确定要删除这段记录吗？删除后无法恢复。',
      type: 'danger',
      confirmText: '删除',
      onConfirm: async () => {
        await deleteFragment(fragmentId);
        hapticSuccess();
        success('已删除');
        setTimeout(() => navigation.goBack(), 300);
      },
    });
  }, [fragmentId, deleteFragment, showConfirm, success, navigation]);

  // 收藏
  const handleToggleFavorite = useCallback(() => {
    toggleFavorite(fragmentId);
    haptic('light');
  }, [fragmentId, toggleFavorite]);

  if (!fragment) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <CyberBackground>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: FONT_SIZES.lg, color: COLORS.error }}>片段未找到</Text>
          </View>
        </CyberBackground>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background.primary }}>
      <StatusBar barStyle="light-content" />
      
      <CyberBackground>
        {/* 顶部操作栏 */}
        <SafeAreaView edges={['top']}>
          <AView
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: SPACING.lg,
              paddingVertical: SPACING.md,
              opacity: fadeAnim,
            }}
          >
            <Pressable
              onPress={() => navigation.goBack()}
              style={{ padding: SPACING.sm }}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
            </Pressable>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable onPress={handleShare} style={{ padding: SPACING.sm }}>
                <Ionicons name="share-outline" size={22} color={COLORS.text.secondary} />
              </Pressable>
              <Pressable onPress={handleToggleFavorite} style={{ padding: SPACING.sm }}>
                <Ionicons
                  name={fragment.isFavorite ? 'heart' : 'heart-outline'}
                  size={22}
                  color={fragment.isFavorite ? COLORS.neon.red : COLORS.text.secondary}
                />
              </Pressable>
              <Pressable onPress={handleEdit} style={{ padding: SPACING.sm }}>
                <Ionicons name="create-outline" size={22} color={COLORS.text.secondary} />
              </Pressable>
              <Pressable onPress={handleDelete} style={{ padding: SPACING.sm }}>
                <Ionicons name="trash-outline" size={22} color={COLORS.text.tertiary} />
              </Pressable>
            </View>
          </AView>
        </SafeAreaView>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* 图片（瞬间类型） */}
          {fragment.type === 'moment' && fragment.imageUri && (
            <AView
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }}
            >
              <Image
                source={{ uri: fragment.imageUri }}
                style={{
                  width: SCREEN_WIDTH,
                  height: SCREEN_WIDTH * 0.75,
                }}
                resizeMode="cover"
              />
              {/* 渐变遮罩 */}
              <LinearGradient
                colors={['transparent', COLORS.background.primary]}
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 80,
                }}
              />
            </AView>
          )}

          {/* 内容区域 */}
          <AView
            style={{
              paddingHorizontal: SPACING.xl,
              paddingTop: fragment.type === 'moment' && fragment.imageUri ? 0 : SPACING.xl,
              opacity: contentFadeAnim,
            }}
          >
            {/* 心情标签 */}
            {moodConfig && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: SPACING.lg,
                }}
              >
                <Text style={{ fontSize: 28 }}>{moodConfig.icon}</Text>
                <Text
                  style={{
                    fontSize: FONT_SIZES.md,
                    color: moodConfig.color,
                    marginLeft: SPACING.sm,
                    fontWeight: '500',
                  }}
                >
                  {moodConfig.label}
                </Text>
              </View>
            )}

            {/* 主要内容 */}
            <Text
              style={{
                fontSize: fragment.type === 'quote' ? 22 : 18,
                color: COLORS.text.primary,
                lineHeight: fragment.type === 'quote' ? 36 : 32,
                fontWeight: fragment.type === 'quote' ? '300' : '400',
                letterSpacing: fragment.type === 'quote' ? 1 : 0.5,
                fontStyle: fragment.type === 'quote' ? 'italic' : 'normal',
              }}
            >
              {fragment.type === 'quote' && '"'}
              {fragment.content}
              {fragment.type === 'quote' && '"'}
            </Text>

            {/* 来源（摘录类型） */}
            {fragment.type === 'quote' && fragment.source && (
              <View
                style={{
                  marginTop: SPACING.xl,
                  paddingLeft: SPACING.lg,
                  borderLeftWidth: 2,
                  borderLeftColor: COLORS.neon.red,
                }}
              >
                <Text
                  style={{
                    fontSize: FONT_SIZES.md,
                    color: COLORS.text.tertiary,
                  }}
                >
                  —— {fragment.source}
                </Text>
              </View>
            )}

            {/* 标签 */}
            {fragment.tags && fragment.tags.length > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  marginTop: SPACING.xl,
                }}
              >
                {fragment.tags.map((tag, index) => (
                  <View
                    key={index}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 15,
                      backgroundColor: 'rgba(255, 51, 102, 0.1)',
                      marginRight: SPACING.sm,
                      marginBottom: SPACING.sm,
                    }}
                  >
                    <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.neon.red }}>
                      #{tag}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* 分割线 */}
            <View
              style={{
                height: 1,
                backgroundColor: COLORS.glass.hairline,
                marginVertical: SPACING.xxl,
              }}
            />

            {/* 元信息 */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor:
                      fragment.type === 'thought'
                        ? '#FF8A65'
                        : fragment.type === 'quote'
                        ? '#7986CB'
                        : COLORS.neon.red,
                    marginRight: SPACING.sm,
                  }}
                />
                <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.tertiary }}>
                  {fragment.type === 'thought' ? '随想' : fragment.type === 'quote' ? '摘录' : '瞬间'}
                </Text>
              </View>

              <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.disabled }}>
                {format(fragment.createdAt, 'yyyy年M月d日 HH:mm', { locale: zhCN })}
              </Text>
            </View>

            {/* 底部装饰 */}
            <View
              style={{
                alignItems: 'center',
                marginTop: SPACING.xxxl,
                opacity: 0.3,
              }}
            >
              <Ionicons name="leaf-outline" size={24} color={COLORS.text.disabled} />
            </View>
          </AView>
        </ScrollView>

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
    </View>
  );
};
