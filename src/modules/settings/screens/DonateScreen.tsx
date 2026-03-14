/**
 * 赞赏页面
 * Donate Screen - Support the Developer
 * 
 * 感谢每一位支持者的鼓励与认可
 */

import React, { useRef, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { styled } from 'nativewind';
import { haptic, hapticSuccess } from '../../../utils/haptics';
import { CyberBackground, GlassCard, Toast, ConfirmDialog } from '../../../components/common';
import { useToast, useConfirmDialog } from '../../../hooks';
import { COLORS, SPACING, FONT_SIZES, SHADOWS } from '../../../constants/theme';

const TWLinearGradient = styled(LinearGradient);
const AView = styled(Animated.View);

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const QR_SIZE = SCREEN_WIDTH * 0.6;

// 微信收款码图片
const WECHAT_QR_CODE = require('../../../../assets/wechat-qr.jpg');

interface DonateScreenProps {
  navigation: any;
}

export const DonateScreen: React.FC<DonateScreenProps> = ({ navigation }) => {
  const [isPressed, setIsPressed] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Hooks
  const { toast, hide: hideToast, success } = useToast();
  const { dialog, showConfirm } = useConfirmDialog();

  // 长按提示保存
  const handleSaveImage = useCallback(() => {
    showConfirm({
      title: '保存二维码',
      message: '请截图保存到相册，然后打开微信扫一扫识别',
      type: 'default',
      confirmText: '我知道了',
      cancelText: '取消',
      onConfirm: () => {
        hapticSuccess();
        success('请截图保存图片');
      },
    });
  }, [showConfirm, success]);

  // 按下动画
  const handlePressIn = () => {
    setIsPressed(true);
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    setIsPressed(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 100,
      useNativeDriver: true,
    }).start();
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <CyberBackground>
        {/* 顶部栏 */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: SPACING.lg,
            paddingVertical: SPACING.md,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.glass.hairline,
          }}
        >
          <Pressable onPress={() => navigation.goBack()} style={{ padding: SPACING.sm }}>
            <Ionicons name="arrow-back" size={22} color={COLORS.text.primary} />
          </Pressable>
          <Text
            style={{
              flex: 1,
              fontSize: FONT_SIZES.lg,
              fontWeight: '600',
              color: COLORS.text.primary,
              textAlign: 'center',
              marginRight: 34,
            }}
          >
            支持作者
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: SPACING.lg,
            paddingTop: SPACING.xl,
            paddingBottom: SPACING.xxxl,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* 感谢语 */}
          <View style={{ alignItems: 'center', marginBottom: SPACING.xxl }}>
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: 'rgba(255, 51, 102, 0.1)',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: SPACING.lg,
              }}
            >
              <Ionicons name="heart" size={28} color={COLORS.neon.red} />
            </View>

            <Text
              style={{
                fontSize: FONT_SIZES.xl,
                fontWeight: '600',
                color: COLORS.text.primary,
                marginBottom: SPACING.sm,
              }}
            >
              感谢你的支持
            </Text>

            <Text
              style={{
                fontSize: FONT_SIZES.sm,
                color: COLORS.text.tertiary,
                textAlign: 'center',
                lineHeight: 22,
                paddingHorizontal: SPACING.lg,
              }}
            >
              如果这款 APP 对你有所帮助{'\n'}
              能给你的生活带来一点便利或乐趣{'\n'}
              你的支持将是我继续前行的动力
            </Text>
          </View>

          {/* 二维码卡片 */}
          <GlassCard intensity="medium">
            <View style={{ padding: SPACING.xl, alignItems: 'center' }}>
              <Pressable
                onLongPress={() => {
                  haptic('medium');
                  handleSaveImage();
                }}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                delayLongPress={500}
              >
                <AView
                  style={{
                    transform: [{ scale: scaleAnim }],
                  }}
                >
                  <View
                    style={{
                      width: QR_SIZE,
                      height: QR_SIZE,
                      borderRadius: 12,
                      overflow: 'hidden',
                      backgroundColor: '#fff',
                      padding: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {WECHAT_QR_CODE ? (
                      <Image
                        source={WECHAT_QR_CODE}
                        style={{
                          width: '100%',
                          height: '100%',
                          borderRadius: 8,
                        }}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={{ alignItems: 'center', justifyContent: 'center', padding: SPACING.md }}>
                        <Ionicons name="qr-code-outline" size={64} color={COLORS.text.tertiary} />
                        <Text style={{ fontSize: FONT_SIZES.sm, color: COLORS.text.tertiary, marginTop: SPACING.sm, textAlign: 'center' }}>
                          二维码图片未找到{'\n'}请稍后再试
                        </Text>
                      </View>
                    )}
                  </View>
                </AView>
              </Pressable>

              {/* 提示文字 */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: SPACING.lg,
                }}
              >
                <Ionicons name="finger-print" size={16} color={COLORS.text.disabled} />
                <Text
                  style={{
                    fontSize: FONT_SIZES.xs,
                    color: COLORS.text.disabled,
                    marginLeft: SPACING.xs,
                  }}
                >
                  可截图保存到相册
                </Text>
              </View>

              {/* 微信标识 */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: SPACING.md,
                  paddingHorizontal: SPACING.md,
                  paddingVertical: SPACING.sm,
                  borderRadius: 20,
                  backgroundColor: 'rgba(7, 193, 96, 0.1)',
                }}
              >
                <Ionicons name="logo-wechat" size={18} color="#07C160" />
                <Text
                  style={{
                    fontSize: FONT_SIZES.sm,
                    color: '#07C160',
                    marginLeft: SPACING.xs,
                    fontWeight: '500',
                  }}
                >
                  微信扫一扫
                </Text>
              </View>
            </View>
          </GlassCard>

          {/* 温馨话语 */}
          <View style={{ marginTop: SPACING.xxl }}>
            <GlassCard intensity="soft">
              <View style={{ padding: SPACING.lg }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={20}
                    color={COLORS.neon.red}
                    style={{ marginTop: 2 }}
                  />
                  <View style={{ flex: 1, marginLeft: SPACING.sm }}>
                    <Text
                      style={{
                        fontSize: FONT_SIZES.md,
                        color: COLORS.text.secondary,
                        lineHeight: 24,
                      }}
                    >
                      作为一名大学生，我深知自己的技术和经验还有很多不足。
                      但我希望能做出一款真正好用、纯粹的工具，没有广告，不收集隐私，只为让记录变得更简单。
                    </Text>

                    <Text
                      style={{
                        fontSize: FONT_SIZES.md,
                        color: COLORS.text.secondary,
                        lineHeight: 24,
                        marginTop: SPACING.md,
                      }}
                    >
                      你的每一份支持，无论多少，都是对我最大的鼓励。
                      如果愿意的话，可以在赞赏时留下你的名字，
                      我会记住每一位支持过这个小项目的朋友。
                    </Text>

                    <Text
                      style={{
                        fontSize: FONT_SIZES.sm,
                        color: COLORS.text.tertiary,
                        marginTop: SPACING.lg,
                        fontStyle: 'italic',
                      }}
                    >
                      —— 真心感谢你能看到这里 ❤️
                    </Text>
                  </View>
                </View>
              </View>
            </GlassCard>
          </View>

          {/* 投资者列表（可选） */}
          <View style={{ marginTop: SPACING.xxl }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: SPACING.md,
              }}
            >
              <Ionicons name="people-outline" size={18} color={COLORS.text.tertiary} />
              <Text
                style={{
                  fontSize: FONT_SIZES.sm,
                  color: COLORS.text.tertiary,
                  marginLeft: SPACING.xs,
                }}
              >
                感谢以下支持者
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              {['期待你的名字...'].map((name, index) => (
                <View
                  key={index}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 15,
                    backgroundColor: 'rgba(255, 51, 102, 0.08)',
                    marginRight: SPACING.sm,
                    marginBottom: SPACING.sm,
                  }}
                >
                  <Text
                    style={{
                      fontSize: FONT_SIZES.xs,
                      color: COLORS.text.tertiary,
                      fontStyle: 'italic',
                    }}
                  >
                    {name}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* 底部装饰 */}
          <View
            style={{
              alignItems: 'center',
              marginTop: SPACING.xxxl,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                opacity: 0.5,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 1,
                  backgroundColor: COLORS.glass.border,
                }}
              />
              <Ionicons
                name="sparkles"
                size={16}
                color={COLORS.text.disabled}
                style={{ marginHorizontal: SPACING.sm }}
              />
              <View
                style={{
                  width: 40,
                  height: 1,
                  backgroundColor: COLORS.glass.border,
                }}
              />
            </View>
            <Text
              style={{
                fontSize: FONT_SIZES.xs,
                color: COLORS.text.disabled,
                marginTop: SPACING.sm,
              }}
            >
              每一份心意都是前行的力量
            </Text>
          </View>
        </ScrollView>

        {/* Toast */}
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
