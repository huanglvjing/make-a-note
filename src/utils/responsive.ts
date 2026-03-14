/**
 * 响应式工具
 * Responsive Utilities for Different Screen Sizes
 */

import { Dimensions, PixelRatio, Platform } from 'react-native';

// 获取屏幕尺寸
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 设计稿基准宽度（iPhone 14 Pro）
const BASE_WIDTH = 393;
const BASE_HEIGHT = 852;

/**
 * 设备类型
 */
export type DeviceType = 'phone_small' | 'phone' | 'phone_large' | 'tablet';

/**
 * 获取设备类型
 */
export const getDeviceType = (): DeviceType => {
  const width = Math.min(SCREEN_WIDTH, SCREEN_HEIGHT);
  
  if (width < 360) return 'phone_small';
  if (width < 600) return 'phone';
  if (width < 768) return 'phone_large';
  return 'tablet';
};

/**
 * 是否是平板设备
 */
export const isTablet = (): boolean => {
  return getDeviceType() === 'tablet';
};

/**
 * 是否是小屏手机
 */
export const isSmallPhone = (): boolean => {
  return getDeviceType() === 'phone_small';
};

/**
 * 屏幕宽度适配（基于设计稿）
 * @param size 设计稿上的尺寸
 * @returns 适配后的尺寸
 */
export const wp = (size: number): number => {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  const newSize = size * scale;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * 屏幕高度适配（基于设计稿）
 * @param size 设计稿上的尺寸
 * @returns 适配后的尺寸
 */
export const hp = (size: number): number => {
  const scale = SCREEN_HEIGHT / BASE_HEIGHT;
  const newSize = size * scale;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
};

/**
 * 字体大小适配（考虑系统字体缩放）
 * @param size 设计稿上的字体大小
 * @returns 适配后的字体大小
 */
export const fp = (size: number): number => {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  const newSize = size * scale;
  
  // 限制缩放范围，避免字体过大或过小
  const minScale = 0.8;
  const maxScale = 1.3;
  const clampedScale = Math.max(minScale, Math.min(maxScale, scale));
  
  return Math.round(PixelRatio.roundToNearestPixel(size * clampedScale));
};

/**
 * 响应式间距
 */
export const responsiveSpacing = {
  xs: wp(4),
  sm: wp(8),
  md: wp(16),
  lg: wp(24),
  xl: wp(32),
  xxl: wp(48),
  xxxl: wp(64),
};

/**
 * 响应式字体大小
 */
export const responsiveFontSizes = {
  xs: fp(11),
  sm: fp(13),
  md: fp(15),
  lg: fp(17),
  xl: fp(20),
  xxl: fp(24),
  xxxl: fp(32),
  huge: fp(48),
};

/**
 * 响应式布局配置
 */
export const getResponsiveLayout = () => {
  const deviceType = getDeviceType();
  
  return {
    // 列表每行显示数量
    gridColumns: deviceType === 'tablet' ? 3 : deviceType === 'phone_large' ? 2 : 2,
    
    // 侧边栏宽度（平板）
    sidebarWidth: deviceType === 'tablet' ? 280 : 0,
    
    // 是否显示侧边栏
    showSidebar: deviceType === 'tablet',
    
    // 内容最大宽度
    maxContentWidth: deviceType === 'tablet' ? 800 : SCREEN_WIDTH,
    
    // 模态框宽度
    modalWidth: deviceType === 'tablet' ? 480 : SCREEN_WIDTH - 48,
    
    // 卡片宽度（画布列表等）
    cardWidth: deviceType === 'tablet' 
      ? (SCREEN_WIDTH - 48 - 32) / 3 
      : (SCREEN_WIDTH - 48 - 16) / 2,
    
    // 水平边距
    horizontalPadding: deviceType === 'tablet' ? 32 : 24,
    
    // 按钮大小
    buttonSize: deviceType === 'phone_small' ? 'small' : 'normal',
    
    // 图标大小缩放
    iconScale: deviceType === 'phone_small' ? 0.9 : 1,
  };
};

/**
 * 获取安全的触摸目标大小（最小 44x44）
 */
export const getTouchableSize = (desiredSize: number): number => {
  const minSize = 44; // Apple HIG 推荐的最小触摸目标
  return Math.max(desiredSize, minSize);
};

/**
 * 屏幕信息
 */
export const screenInfo = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  isSmall: SCREEN_WIDTH < 360,
  isMedium: SCREEN_WIDTH >= 360 && SCREEN_WIDTH < 600,
  isLarge: SCREEN_WIDTH >= 600 && SCREEN_WIDTH < 768,
  isTablet: SCREEN_WIDTH >= 768,
  aspectRatio: SCREEN_HEIGHT / SCREEN_WIDTH,
  pixelRatio: PixelRatio.get(),
};

/**
 * 监听屏幕尺寸变化
 */
export const addDimensionsListener = (callback: () => void) => {
  const subscription = Dimensions.addEventListener('change', callback);
  return () => subscription.remove();
};
