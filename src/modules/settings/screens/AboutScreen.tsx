/**
 * 关于我们页面
 * About Screen - 产品介绍与愿景
 */

import React, { useRef, useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  Linking,
  Dimensions,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import { haptic } from '../../../utils/haptics';
import { CyberBackground, GlassCard } from '../../../components/common';
import { COLORS, SPACING, SHADOWS, FONT_SIZES } from '../../../constants/theme';

const TWLinearGradient = styled(LinearGradient);
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 团队成员数据
const TEAM_CREDITS = [
  { role: 'APP 总体设计师 & 架构师', name: '黄***' },
  { role: '美术总监', name: '潘**' },
  { role: '创意总监', name: '网友***' },
  { role: 'UI 设计师', name: '暂无' },
  { role: '交互设计师', name: '暂无' },
  { role: '产品经理', name: '暂无' },
  { role: '前端开发工程师', name: '暂无' },
  { role: '后端开发工程师', name: '暂无' },
  { role: '测试工程师', name: '暂无' },
  { role: '运维工程师', name: '暂无' },
  { role: '市场推广', name: '暂无' },
  { role: '特别鸣谢', name: '所有支持者' },
];

/**
 * 赛博朋克风格的粒子背景
 */
const CyberParticle: React.FC<{ delay: number }> = ({ delay }) => {
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT + 50)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const leftPos = useRef(Math.random() * SCREEN_WIDTH).current;
  const size = useRef(Math.random() * 3 + 1).current;
  const duration = useRef(8000 + Math.random() * 6000).current;

  useEffect(() => {
    const animate = () => {
      translateY.setValue(SCREEN_HEIGHT + 50);
      opacity.setValue(0);

      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: -50,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.8,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0.8,
              duration: duration - 2000,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]).start(() => animate());
    };
    animate();
  }, []);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: leftPos,
        width: size,
        height: size * 15,
        borderRadius: size / 2,
        backgroundColor: COLORS.neon.red,
        opacity,
        transform: [{ translateY }],
        shadowColor: COLORS.neon.red,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 4,
      }}
    />
  );
};

/**
 * 电影字幕风格的团队展示（循环播放 + 赛博朋克背景）
 */
const CreditsRoll: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => {
  const scrollAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  const startScrollAnimation = useCallback(() => {
    scrollAnim.setValue(SCREEN_HEIGHT);

    animationRef.current = Animated.timing(scrollAnim, {
      toValue: -SCREEN_HEIGHT * 1.2,
      duration: 20000,
      useNativeDriver: true,
    });

    animationRef.current.start(({ finished }) => {
      if (finished) {
        // 循环播放
        startScrollAnimation();
      }
    });
  }, [scrollAnim]);

  useEffect(() => {
    if (visible) {
      scrollAnim.setValue(SCREEN_HEIGHT);
      fadeAnim.setValue(0);

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start(() => {
        startScrollAnimation();
      });
    } else {
      if (animationRef.current) {
        animationRef.current.stop();
      }
    }

    return () => {
      if (animationRef.current) {
        animationRef.current.stop();
      }
    };
  }, [visible, startScrollAnimation]);

  const handleClose = useCallback(() => {
    if (animationRef.current) {
      animationRef.current.stop();
    }
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true,
    }).start(onClose);
  }, [fadeAnim, onClose]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <Pressable style={{ flex: 1 }} onPress={handleClose}>
          {/* 赛博朋克渐变背景 */}
          <LinearGradient
            colors={['#0a0a0f', '#0d0d15', '#0a0a0f']}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
          />

          {/* 网格线背景 */}
          <View style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.1 }}>
            {Array.from({ length: 20 }).map((_, i) => (
              <View
                key={`h-${i}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: `${i * 5}%`,
                  height: 1,
                  backgroundColor: COLORS.neon.red,
                }}
              />
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
              <View
                key={`v-${i}`}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${i * 10}%`,
                  width: 1,
                  backgroundColor: COLORS.neon.red,
                }}
              />
            ))}
          </View>

          {/* 上升粒子 */}
          {Array.from({ length: 25 }).map((_, i) => (
            <CyberParticle key={i} delay={i * 300} />
          ))}

          {/* 顶部渐变遮罩 */}
          <LinearGradient
            colors={['#0a0a0f', 'transparent']}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 150 }}
          />

          {/* 底部渐变遮罩 */}
          <LinearGradient
            colors={['transparent', '#0a0a0f']}
            style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 150 }}
          />

          {/* 滚动内容 */}
          <Animated.View
            style={{
              transform: [{ translateY: scrollAnim }],
              alignItems: 'center',
              paddingHorizontal: SPACING.xl,
            }}
          >
            {/* Logo */}
            <View style={{ marginBottom: SPACING.xl, alignItems: 'center' }}>
              <View
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: 'rgba(255, 51, 102, 0.15)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderColor: COLORS.neon.red,
                  marginBottom: SPACING.lg,
                  ...SHADOWS.glow,
                }}
              >
                <Ionicons name="sparkles" size={36} color={COLORS.neon.red} />
              </View>
            </View>

            {/* 标题 */}
            <Text
              style={{
                fontSize: 36,
                fontWeight: 'bold',
                color: COLORS.neon.red,
                textAlign: 'center',
                marginBottom: SPACING.sm,
                letterSpacing: 6,
                textShadowColor: COLORS.neon.red,
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 20,
              }}
            >
              MAKE A NOTE
            </Text>

            <Text
              style={{
                fontSize: FONT_SIZES.md,
                color: COLORS.text.tertiary,
                textAlign: 'center',
                marginBottom: SPACING.xxxl * 2,
                letterSpacing: 4,
              }}
            >
              —— 制作团队 ——
            </Text>

            {/* 团队成员 */}
            {TEAM_CREDITS.map((member, index) => (
              <View key={index} style={{ alignItems: 'center', marginBottom: SPACING.xxl }}>
                <Text
                  style={{
                    fontSize: FONT_SIZES.xs,
                    color: COLORS.neon.red,
                    letterSpacing: 3,
                    marginBottom: SPACING.xs,
                    opacity: 0.8,
                  }}
                >
                  {member.role}
                </Text>
                <Text
                  style={{
                    fontSize: FONT_SIZES.xl,
                    fontWeight: '300',
                    color: COLORS.text.primary,
                    letterSpacing: 4,
                  }}
                >
                  {member.name}
                </Text>
              </View>
            ))}

            {/* 底部感谢 */}
            <View style={{ marginTop: SPACING.xxxl, alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg }}>
                <View style={{ width: 60, height: 1, backgroundColor: COLORS.neon.red, opacity: 0.5 }} />
                <Ionicons name="heart" size={24} color={COLORS.neon.red} style={{ marginHorizontal: SPACING.md }} />
                <View style={{ width: 60, height: 1, backgroundColor: COLORS.neon.red, opacity: 0.5 }} />
              </View>
              <Text
                style={{
                  fontSize: FONT_SIZES.sm,
                  color: COLORS.text.secondary,
                  textAlign: 'center',
                  letterSpacing: 1,
                  lineHeight: 24,
                }}
              >
                感谢每一位使用者的支持{'\n'}
                你们是我前进的动力
              </Text>
              <Text
                style={{
                  fontSize: FONT_SIZES.xs,
                  color: COLORS.text.disabled,
                  textAlign: 'center',
                  marginTop: SPACING.xl,
                  letterSpacing: 2,
                }}
              >
                © 2026 Make a Note
              </Text>
            </View>

            {/* 额外空间确保能滚动完 */}
            <View style={{ height: SCREEN_HEIGHT * 0.3 }} />
          </Animated.View>

          {/* 点击提示 */}
          <View
            style={{
              position: 'absolute',
              bottom: SPACING.xxxl,
              left: 0,
              right: 0,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: FONT_SIZES.xs, color: COLORS.text.disabled, letterSpacing: 1 }}>
              点击屏幕任意位置关闭
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
};

interface AboutScreenProps {
  navigation: any;
}

/**
 * 特性卡片
 */
const FeatureCard: React.FC<{
  icon: string;
  title: string;
  description: string;
  color: string;
  delay: number;
}> = ({ icon, title, description, color, delay }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, delay]);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        marginBottom: SPACING.md,
      }}
    >
      <GlassCard>
        <View className="flex-row items-center p-md">
          <View
            className="w-12 h-12 rounded-xl items-center justify-center mr-md"
            style={{ backgroundColor: `${color}20` }}
          >
            <Ionicons name={icon as any} size={24} color={color} />
          </View>
          <View className="flex-1">
            <Text className="text-md font-semibold text-text-primary">{title}</Text>
            <Text className="text-sm text-text-secondary mt-xs">{description}</Text>
          </View>
        </View>
      </GlassCard>
    </Animated.View>
  );
};

/**
 * 未来规划项
 */
const RoadmapItem: React.FC<{
  icon: string;
  title: string;
  status: 'done' | 'progress' | 'planned';
}> = ({ icon, title, status }) => {
  const statusConfig = {
    done: { label: '已完成', color: COLORS.success },
    progress: { label: '开发中', color: COLORS.neon.orange },
    planned: { label: '规划中', color: COLORS.text.tertiary },
  };

  const config = statusConfig[status];

  return (
    <View className="flex-row items-center py-sm">
      <View
        className="w-8 h-8 rounded-lg items-center justify-center mr-md"
        style={{ backgroundColor: `${config.color}20` }}
      >
        <Ionicons name={icon as any} size={16} color={config.color} />
      </View>
      <Text className="text-sm text-text-primary flex-1">{title}</Text>
      <View
        className="px-sm py-xs rounded-full"
        style={{ backgroundColor: `${config.color}20` }}
      >
        <Text className="text-xs" style={{ color: config.color }}>
          {config.label}
        </Text>
      </View>
    </View>
  );
};

/**
 * 关于我们主页面
 */
export const AboutScreen: React.FC<AboutScreenProps> = ({ navigation }) => {
  const logoAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [showCredits, setShowCredits] = useState(false);

  useEffect(() => {
    // Logo 入场动画
    Animated.spring(logoAnim, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();

    // 脉冲动画
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [logoAnim, pulseAnim]);

  const handleContactEmail = useCallback(() => {
    haptic('light');
    Linking.openURL('mailto:2357331198@qq.com?subject=关于 Make a Note 的建议与反馈');
  }, []);

  const logoScale = logoAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <CyberBackground>
        {/* 头部 */}
        <View className="flex-row justify-between items-center px-lg py-md border-b border-glass-hairline">
          <Pressable onPress={() => navigation.goBack()} className="p-sm">
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>
          <Text className="text-lg font-semibold text-text-primary">关于我们</Text>
          <View className="w-10" />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {/* Logo 和标语 */}
          <View className="items-center mb-xl">
            <Animated.View
              style={{
                transform: [
                  { scale: Animated.multiply(logoScale, pulseAnim) },
                ],
              }}
            >
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.redLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-20 h-20 rounded-3xl items-center justify-center mb-lg"
                style={SHADOWS.glow}
              >
                <Ionicons name="sparkles" size={40} color={COLORS.neon.white} />
              </TWLinearGradient>
            </Animated.View>
            <Text className="text-xxl font-bold text-text-primary">Make a Note</Text>
            <Text className="text-sm text-text-tertiary mt-xs">简约高效，专注生活</Text>
          </View>

          {/* 产品理念 */}
          <GlassCard style={{ marginBottom: SPACING.lg }}>
            <View className="p-lg">
              <View className="flex-row items-center mb-md">
                <View
                  className="w-8 h-8 rounded-lg items-center justify-center mr-sm"
                  style={{ backgroundColor: `${COLORS.neon.red}20` }}
                >
                  <Ionicons name="heart" size={16} color={COLORS.neon.red} />
                </View>
                <Text className="text-md font-semibold text-text-primary">我们的初心</Text>
              </View>
              <Text className="text-sm text-text-secondary leading-6">
                这款 App 的诞生源于一个简单的想法——为每个人提供一款真正好用的效率工具。我们希望它能帮助你更好地管理生活中的大小事务，让记录变得轻松愉悦。
              </Text>
              <Text className="text-sm text-text-secondary leading-6 mt-md">
                在这里，你可以自由地记录笔记、管理任务、跟踪财务，甚至用画布捕捉灵感。我们相信，好的工具应该是安静的陪伴者，而不是打扰你的存在。
              </Text>
            </View>
          </GlassCard>

          {/* 承诺 */}
          <Text className="text-xs text-text-tertiary uppercase tracking-wider mb-sm px-sm">
            我们的承诺
          </Text>
          <FeatureCard
            icon="shield-checkmark"
            title="隐私保护"
            description="所有数据存储在本地，我们不会收集任何个人信息"
            color={COLORS.success}
            delay={100}
          />
          <FeatureCard
            icon="close-circle"
            title="永无广告"
            description="我们承诺永远不会在应用中植入任何形式的广告"
            color={COLORS.neon.orange}
            delay={200}
          />
          <FeatureCard
            icon="code-slash"
            title="即将开源"
            description="代码将会开源，让更多人参与共建更好的产品"
            color="#9C27B0"
            delay={300}
          />

          {/* 未来规划 */}
          <GlassCard style={{ marginTop: SPACING.md, marginBottom: SPACING.lg }}>
            <View className="p-lg">
              <View className="flex-row items-center mb-md">
                <View
                  className="w-8 h-8 rounded-lg items-center justify-center mr-sm"
                  style={{ backgroundColor: `${COLORS.neon.orange}20` }}
                >
                  <Ionicons name="rocket" size={16} color={COLORS.neon.orange} />
                </View>
                <Text className="text-md font-semibold text-text-primary">未来规划</Text>
              </View>
              <RoadmapItem icon="document-text" title="笔记与任务管理" status="done" />
              <RoadmapItem icon="leaf" title="片段心境记录" status="done" />
              <RoadmapItem icon="wallet" title="记账与财务追踪" status="done" />
              <RoadmapItem icon="brush" title="画布与涂鸦功能" status="done" />
              <RoadmapItem icon="cloud" title="云端同步与多设备共享" status="planned" />
              <RoadmapItem icon="sparkles" title="AI 智能助手" status="planned" />
              <RoadmapItem icon="share-social" title="笔记分享功能" status="planned" />
            </View>
          </GlassCard>

          {/* 开发者寄语 */}
          <GlassCard style={{ marginBottom: SPACING.lg }}>
            <TWLinearGradient
              colors={['rgba(255, 0, 60, 0.08)', 'rgba(17, 17, 24, 0.6)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="p-lg rounded-lg"
            >
              <View className="flex-row items-center mb-md">
                <View
                  className="w-8 h-8 rounded-lg items-center justify-center mr-sm"
                  style={{ backgroundColor: `${COLORS.neon.red}20` }}
                >
                  <Ionicons name="chatbubble-ellipses" size={16} color={COLORS.neon.red} />
                </View>
                <Text className="text-md font-semibold text-text-primary">开发者的话</Text>
              </View>
              <Text className="text-sm text-text-secondary leading-6 italic">
                "你好！我是一名大四学生，这款 App 是我用心打造的毕业作品。由于经验和经费有限，可能还有很多不完善的地方，但我会持续改进。
              </Text>
              <Text className="text-sm text-text-secondary leading-6 italic mt-md">
                如果你有任何想法或建议，欢迎随时告诉我，每一条反馈我都会认真阅读。这不仅仅是我的作品，更是我们一起打造的产品。
              </Text>
              <Text className="text-sm text-text-secondary leading-6 italic mt-md">
                感谢你的使用和支持，让我们一起创造更好的体验！"
              </Text>
              <Text className="text-sm text-neon-red mt-md">—— 一个热爱编程的学生 ❤️</Text>
            </TWLinearGradient>
          </GlassCard>

          {/* 联系方式 */}
          <Pressable
            onPress={handleContactEmail}
            style={({ pressed }) => pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }}
          >
            <TWLinearGradient
              colors={[COLORS.neon.red, COLORS.neon.redLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="rounded-xl p-lg flex-row items-center justify-center"
              style={SHADOWS.glow}
            >
              <Ionicons name="mail" size={22} color={COLORS.neon.white} />
              <View className="ml-md">
                <Text className="text-md font-semibold text-text-primary">
                  分享你的想法
                </Text>
                <Text className="text-xs text-text-primary opacity-80">
                  2357331198@qq.com
                </Text>
              </View>
            </TWLinearGradient>
          </Pressable>

          {/* 团队致谢按钮 */}
          <Pressable
            onPress={() => {
              haptic('medium');
              setShowCredits(true);
            }}
            style={({ pressed }) => [
              { marginTop: SPACING.lg },
              pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
            ]}
          >
            <GlassCard>
              <View className="flex-row items-center justify-center p-lg">
                <Ionicons name="people" size={22} color={COLORS.neon.red} />
                <View className="ml-md">
                  <Text className="text-md font-semibold text-text-primary">
                    制作团队
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={COLORS.text.tertiary}
                  style={{ marginLeft: 'auto' }}
                />
              </View>
            </GlassCard>
          </Pressable>

          {/* 底部信息 */}
          <View className="items-center mt-xl">
            <Text className="text-xs text-text-disabled">
              Made with ❤️ by a passionate developer
            </Text>
            <Text className="text-xs text-text-disabled mt-xs">
              © 2026 Make a Note. All rights reserved.
            </Text>
            <Text className="text-xs text-text-disabled mt-xs">
              Contact: 2357331198@qq.com
            </Text>
          </View>
        </ScrollView>

        {/* 电影字幕风格团队展示 */}
        <CreditsRoll visible={showCredits} onClose={() => setShowCredits(false)} />
      </CyberBackground>
    </SafeAreaView>
  );
};
