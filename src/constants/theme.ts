/**
 * 赛博朋克主题常量（高级黑红配色）
 * Cyberpunk Theme - Premium Black & Red
 */

export const COLORS = {
  // 背景色（深邃黑色系）
  background: {
    primary: '#0A0A0F',     // 深黑偏冷
    secondary: '#111118',   // 面板黑
    tertiary: '#15151D',    // 次级面板
    surface: '#1B1B24',     // 表面色
  },
  
  // 霓虹红色（柔和但鲜明）
  neon: {
    red: '#FF003C',         // 主红色
    redLight: '#FF3361',    // 浅红
    redDark: '#AA0028',     // 深红
    orange: '#FF6B35',      // 橙红
    white: '#FFFFFF',       // 纯白
  },
  
  // 玻璃效果
  glass: {
    surface: 'rgba(17, 17, 24, 0.55)',
    surfaceHover: 'rgba(17, 17, 24, 0.68)',
    border: 'rgba(255, 0, 60, 0.2)',
    hairline: 'rgba(255, 255, 255, 0.06)',
    glow: 'rgba(255, 0, 60, 0.12)',
  },
  
  // 文本色
  text: {
    primary: '#E6E6E6',
    secondary: '#888888',
    tertiary: '#666666',
    disabled: '#404040',
  },
  
  // 功能色
  success: '#00E676',
  warning: '#FFD600',
  error: '#FF1744',
  info: '#FFFFFF',
};

/**
 * 渐变配方
 */
export const GRADIENTS: {
  background: readonly [string, string];
  primary: readonly [string, string];
  redGlow: readonly [string, string, string];
  subtle: readonly [string, string];
} = {
  background: ['#0A0A0F', '#111118'],
  primary: [COLORS.neon.red, COLORS.neon.redLight],
  redGlow: ['rgba(255, 0, 60, 0)', 'rgba(255, 0, 60, 0.12)', 'rgba(255, 0, 60, 0)'],
  subtle: ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.45)'],
};

/**
 * 间距系统
 */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

/**
 * 字体大小
 */
export const FONT_SIZES = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

/**
 * 阴影样式（柔和红色光晕）
 */
export const SHADOWS = {
  sm: {
    shadowColor: COLORS.neon.red,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: COLORS.neon.red,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: COLORS.neon.red,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: {
    shadowColor: COLORS.neon.red,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
};

/**
 * 圆角
 */
export const RADIUS = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

/**
 * 动画时长
 */
export const ANIMATION_DURATION = {
  fast: 150,
  normal: 250,
  slow: 400,
};

/**
 * Z-Index 层级
 */
export const Z_INDEX = {
  background: 0,
  content: 1,
  card: 10,
  header: 100,
  modal: 1000,
  toast: 2000,
};
