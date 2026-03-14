/**
 * 片段详情/编辑页面
 * Fragment Detail/Edit Screen - Create or Edit a Soul Moment
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  Keyboard,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styled } from 'nativewind';
import * as ImagePicker from 'expo-image-picker';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { haptic, hapticSuccess } from '../../../utils/haptics';
import { useFragmentStore } from '../store';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, FONT_SIZES, SHADOWS, GRADIENTS } from '../../../constants/theme';
import { Fragment, FragmentType, MoodType, MoodConfig } from '../types';

const TWLinearGradient = styled(LinearGradient);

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
 * 获取心情配置
 */
const getMoodConfig = (mood?: MoodType): MoodConfig | undefined => {
  return MOOD_CONFIGS.find((m) => m.type === mood);
};

/**
 * 获取类型显示名称
 */
const getTypeName = (type: FragmentType): string => {
  return { thought: '随想', quote: '摘录', moment: '瞬间' }[type] || '片段';
};

/**
 * 获取类型图标
 */
const getTypeIcon = (type: FragmentType): keyof typeof Ionicons.glyphMap => {
  return { thought: 'bulb-outline', quote: 'bookmark-outline', moment: 'camera-outline' }[type] as any;
};

/**
 * 获取占位符文本
 */
const getPlaceholder = (type: FragmentType): string => {
  switch (type) {
    case 'thought':
      return '写下此刻的想法...\n\n可以是一个灵感、一段感悟、或是内心的独白';
    case 'quote':
      return '记录那些触动你的文字...\n\n一句名言、一段书摘、一句歌词';
    case 'moment':
      return '描述这个瞬间...\n\n为这张照片写下你的感受';
    default:
      return '写下你想记录的...';
  }
};

interface FragmentDetailScreenProps {
  route: any;
  navigation: any;
}

export const FragmentDetailScreen: React.FC<FragmentDetailScreenProps> = ({
  route,
  navigation,
}) => {
  const { fragmentId, type: initialType } = route.params || {};
  const isEditing = !!fragmentId;

  const {
    getFragmentById,
    createFragment,
    updateFragment,
    deleteFragment,
    toggleFavorite,
  } = useFragmentStore();

  // 状态
  const [type, setType] = useState<FragmentType>(initialType || 'thought');
  const [content, setContent] = useState('');
  const [source, setSource] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>();
  const [mood, setMood] = useState<MoodType | undefined>();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Refs
  const contentInputRef = useRef<TextInput>(null);
  const originalData = useRef<Fragment | null>(null);

  // Hooks
  const { toast, hide: hideToast, success, error } = useToast();
  const { dialog, showConfirm } = useConfirmDialog();

  // 加载数据
  useEffect(() => {
    if (isEditing) {
      const fragment = getFragmentById(fragmentId);
      if (fragment) {
        originalData.current = fragment;
        setType(fragment.type);
        setContent(fragment.content);
        setSource(fragment.source || '');
        setImageUri(fragment.imageUri);
        setMood(fragment.mood);
        setTags(fragment.tags || []);
        setIsFavorite(fragment.isFavorite);
      }
    } else {
      // 新建时自动聚焦
      setTimeout(() => contentInputRef.current?.focus(), 300);
    }
  }, [fragmentId, isEditing, getFragmentById]);

  // 检测变化
  useEffect(() => {
    if (isEditing && originalData.current) {
      const hasContentChanged = content !== originalData.current.content;
      const hasSourceChanged = source !== (originalData.current.source || '');
      const hasImageChanged = imageUri !== originalData.current.imageUri;
      const hasMoodChanged = mood !== originalData.current.mood;
      const hasTagsChanged = JSON.stringify(tags) !== JSON.stringify(originalData.current.tags || []);
      setHasChanges(hasContentChanged || hasSourceChanged || hasImageChanged || hasMoodChanged || hasTagsChanged);
    } else if (!isEditing) {
      setHasChanges(content.trim().length > 0 || imageUri !== undefined);
    }
  }, [content, source, imageUri, mood, tags, isEditing]);

  // 返回处理
  const handleGoBack = useCallback(() => {
    if (hasChanges) {
      showConfirm({
        title: '未保存的更改',
        message: '是否保存后退出？',
        type: 'warning',
        confirmText: '保存',
        cancelText: '不保存',
        onConfirm: () => handleSave(),
        onCancel: () => navigation.goBack(),
      });
    } else {
      navigation.goBack();
    }
  }, [hasChanges, showConfirm, navigation]);

  // Android 返回键
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleGoBack();
      return true;
    });
    return () => backHandler.remove();
  }, [handleGoBack]);

  // 保存
  const handleSave = useCallback(async () => {
    if (!content.trim() && !imageUri) {
      error('请输入内容或添加图片');
      return;
    }

    Keyboard.dismiss();

    try {
      if (isEditing) {
        await updateFragment(fragmentId, {
          content: content.trim(),
          source: source.trim() || undefined,
          imageUri,
          mood,
          tags: tags.length > 0 ? tags : undefined,
        });
      } else {
        await createFragment({
          type,
          content: content.trim(),
          source: source.trim() || undefined,
          imageUri,
          mood,
          tags: tags.length > 0 ? tags : undefined,
        });
      }

      hapticSuccess();
      success(isEditing ? '已更新' : '已保存');
      setTimeout(() => navigation.goBack(), 300);
    } catch (err) {
      error('保存失败');
    }
  }, [content, source, imageUri, mood, tags, type, isEditing, fragmentId, createFragment, updateFragment, navigation, success, error]);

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

  // 选择图片
  const handlePickImage = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      error('需要相册访问权限');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      haptic('light');
    }
  }, [error]);

  // 拍照
  const handleTakePhoto = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      error('需要相机访问权限');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      haptic('light');
    }
  }, [error]);

  // 删除图片
  const handleRemoveImage = useCallback(() => {
    setImageUri(undefined);
    haptic('light');
  }, []);

  // 添加标签
  const handleAddTag = useCallback(() => {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags([...tags, tag]);
      setTagInput('');
      haptic('light');
    }
  }, [tagInput, tags]);

  // 删除标签
  const handleRemoveTag = useCallback((tag: string) => {
    setTags(tags.filter((t) => t !== tag));
    haptic('light');
  }, [tags]);

  const moodConfig = getMoodConfig(mood);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <CyberBackground>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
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
            <Pressable onPress={handleGoBack} style={{ padding: SPACING.sm }}>
              <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
            </Pressable>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name={getTypeIcon(type)} size={18} color={COLORS.text.tertiary} />
              <Text style={{ fontSize: FONT_SIZES.md, color: COLORS.text.secondary, marginLeft: 6 }}>
                {isEditing ? '编辑' : '新建'}{getTypeName(type)}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {isEditing && (
                <Pressable onPress={handleDelete} style={{ padding: SPACING.sm }}>
                  <Ionicons name="trash-outline" size={22} color={COLORS.text.tertiary} />
                </Pressable>
              )}
              <Pressable
                onPress={handleSave}
                disabled={!content.trim() && !imageUri}
                style={{ marginLeft: SPACING.xs }}
              >
                <TWLinearGradient
                  colors={content.trim() || imageUri ? GRADIENTS.primary : [COLORS.background.tertiary, COLORS.background.tertiary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingHorizontal: SPACING.md,
                    paddingVertical: SPACING.sm,
                    borderRadius: 20,
                  }}
                >
                  <Text
                    style={{
                      fontSize: FONT_SIZES.sm,
                      color: content.trim() || imageUri ? COLORS.text.primary : COLORS.text.disabled,
                      fontWeight: '600',
                    }}
                  >
                    保存
                  </Text>
                </TWLinearGradient>
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* 图片区域（瞬间类型） */}
            {type === 'moment' && (
              <View style={{ marginBottom: SPACING.lg }}>
                {imageUri ? (
                  <View style={{ position: 'relative' }}>
                    <Image
                      source={{ uri: imageUri }}
                      style={{ width: '100%', height: 220, borderRadius: 12 }}
                      resizeMode="cover"
                    />
                    <Pressable
                      onPress={handleRemoveImage}
                      style={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: 'rgba(0, 0, 0, 0.6)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="close" size={20} color={COLORS.text.primary} />
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row' }}>
                    <Pressable
                      onPress={handlePickImage}
                      style={{
                        flex: 1,
                        height: 120,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderStyle: 'dashed',
                        borderColor: COLORS.glass.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: SPACING.sm,
                      }}
                    >
                      <Ionicons name="image-outline" size={32} color={COLORS.text.tertiary} />
                      <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.tertiary, marginTop: SPACING.xs }}>
                        从相册选择
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={handleTakePhoto}
                      style={{
                        flex: 1,
                        height: 120,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderStyle: 'dashed',
                        borderColor: COLORS.glass.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="camera-outline" size={32} color={COLORS.text.tertiary} />
                      <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.tertiary, marginTop: SPACING.xs }}>
                        拍一张照片
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )}

            {/* 内容输入 */}
            <TextInput
              ref={contentInputRef}
              style={{
                fontSize: FONT_SIZES.lg,
                color: COLORS.text.primary,
                lineHeight: FONT_SIZES.lg * 1.8,
                minHeight: 200,
                textAlignVertical: 'top',
              }}
              value={content}
              onChangeText={setContent}
              placeholder={getPlaceholder(type)}
              placeholderTextColor={COLORS.text.disabled}
              multiline
              scrollEnabled={false}
              autoCorrect={false}
            />

            {/* 来源（摘录类型） */}
            {type === 'quote' && (
              <View style={{ marginTop: SPACING.lg }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderTopWidth: 1,
                    borderTopColor: COLORS.glass.hairline,
                    paddingTop: SPACING.md,
                  }}
                >
                  <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.tertiary, marginRight: SPACING.sm }}>
                    ——
                  </Text>
                  <TextInput
                    style={{
                      flex: 1,
                      fontSize: FONT_SIZES.md,
                      color: COLORS.text.secondary,
                      fontStyle: 'italic',
                    }}
                    value={source}
                    onChangeText={setSource}
                    placeholder="出处（作者、书名、歌曲等）"
                    placeholderTextColor={COLORS.text.disabled}
                  />
                </View>
              </View>
            )}

            {/* 心情选择 */}
            <View style={{ marginTop: SPACING.xl }}>
              <Pressable
                onPress={() => setShowMoodPicker(!showMoodPicker)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: SPACING.sm,
                }}
              >
                <Ionicons name="happy-outline" size={20} color={COLORS.text.tertiary} />
                <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.secondary, marginLeft: SPACING.sm }}>
                  {moodConfig ? `${moodConfig.icon} ${moodConfig.label}` : '选择心情'}
                </Text>
                <Ionicons
                  name={showMoodPicker ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={COLORS.text.tertiary}
                  style={{ marginLeft: 4 }}
                />
              </Pressable>

              {showMoodPicker && (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    marginTop: SPACING.sm,
                    paddingVertical: SPACING.sm,
                    borderRadius: 12,
                    backgroundColor: COLORS.glass.surface,
                  }}
                >
                  {MOOD_CONFIGS.map((config) => (
                    <Pressable
                      key={config.type}
                      onPress={() => {
                        setMood(mood === config.type ? undefined : config.type);
                        haptic('light');
                      }}
                      style={{
                        width: '20%',
                        alignItems: 'center',
                        paddingVertical: SPACING.sm,
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: mood === config.type ? `${config.color}30` : 'transparent',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: mood === config.type ? 2 : 0,
                          borderColor: config.color,
                        }}
                      >
                        <Text style={{ fontSize: 20 }}>{config.icon}</Text>
                      </View>
                      <Text
                        style={{
                          fontSize: FONT_SIZES.xs,
                          color: mood === config.type ? config.color : COLORS.text.tertiary,
                          marginTop: 4,
                        }}
                      >
                        {config.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            {/* 标签 */}
            <View style={{ marginTop: SPACING.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="pricetag-outline" size={20} color={COLORS.text.tertiary} />
                <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.secondary, marginLeft: SPACING.sm }}>
                  标签
                </Text>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: SPACING.sm }}>
                {tags.map((tag) => (
                  <Pressable
                    key={tag}
                    onPress={() => handleRemoveTag(tag)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 15,
                      backgroundColor: 'rgba(255, 51, 102, 0.15)',
                      marginRight: SPACING.xs,
                      marginTop: SPACING.xs,
                    }}
                  >
                    <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.neon.red }}>
                      #{tag}
                    </Text>
                    <Ionicons name="close" size={14} color={COLORS.neon.red} style={{ marginLeft: 4 }} />
                  </Pressable>
                ))}

                {tags.length < 5 && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginTop: SPACING.xs,
                    }}
                  >
                    <TextInput
                      style={{
                        fontSize: FONT_SIZES.sm,
                        color: COLORS.text.primary,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 15,
                        borderWidth: 1,
                        borderColor: COLORS.glass.border,
                        minWidth: 80,
                      }}
                      value={tagInput}
                      onChangeText={setTagInput}
                      placeholder="添加标签"
                      placeholderTextColor={COLORS.text.disabled}
                      onSubmitEditing={handleAddTag}
                      returnKeyType="done"
                      maxLength={10}
                    />
                  </View>
                )}
              </View>
            </View>

            {/* 创建时间 */}
            {isEditing && originalData.current && (
              <View style={{ marginTop: SPACING.xxl, paddingTop: SPACING.lg, borderTopWidth: 1, borderTopColor: COLORS.glass.hairline }}>
                <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.disabled }}>
                  创建于 {format(originalData.current.createdAt, 'yyyy年M月d日 HH:mm', { locale: zhCN })}
                </Text>
                {originalData.current.updatedAt !== originalData.current.createdAt && (
                  <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.disabled, marginTop: 4 }}>
                    修改于 {format(originalData.current.updatedAt, 'yyyy年M月d日 HH:mm', { locale: zhCN })}
                  </Text>
                )}
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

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
