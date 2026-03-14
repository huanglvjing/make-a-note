/**
 * 统一触觉反馈工具
 * Unified Haptic Feedback Utilities
 */

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * 触觉反馈类型
 */
export type HapticType = 
  | 'light'      // 轻触 - 普通按钮点击
  | 'medium'     // 中等 - 重要操作、确认
  | 'heavy'      // 重度 - 删除、警告
  | 'success'    // 成功 - 操作完成
  | 'warning'    // 警告 - 提示注意
  | 'error'      // 错误 - 操作失败
  | 'selection'; // 选择 - 切换、选择项目

/**
 * 是否启用触觉反馈（可以添加用户设置）
 */
let hapticsEnabled = true;

/**
 * 设置触觉反馈开关
 */
export const setHapticsEnabled = (enabled: boolean) => {
  hapticsEnabled = enabled;
};

/**
 * 获取触觉反馈状态
 */
export const isHapticsEnabled = (): boolean => hapticsEnabled;

/**
 * 统一的触觉反馈函数
 * @param type 反馈类型
 */
export const haptic = async (type: HapticType = 'light'): Promise<void> => {
  if (!hapticsEnabled) return;
  
  // Android 低版本可能不支持，静默失败
  try {
    switch (type) {
      case 'light':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
        
      case 'medium':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
        
      case 'heavy':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
        
      case 'success':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
        
      case 'warning':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
        
      case 'error':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
        
      case 'selection':
        await Haptics.selectionAsync();
        break;
        
      default:
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch (error) {
    // 静默失败，不影响用户操作
    console.debug('[Haptics] 触觉反馈失败:', error);
  }
};

/**
 * 便捷方法
 */
export const hapticLight = () => haptic('light');
export const hapticMedium = () => haptic('medium');
export const hapticHeavy = () => haptic('heavy');
export const hapticSuccess = () => haptic('success');
export const hapticWarning = () => haptic('warning');
export const hapticError = () => haptic('error');
export const hapticSelection = () => haptic('selection');

/**
 * 触觉反馈使用指南：
 * 
 * light - 普通按钮点击、导航、切换页面
 * medium - 重要操作确认、提交表单、长按触发
 * heavy - 删除操作、警告确认、拖拽开始
 * success - 保存成功、任务完成、操作成功
 * warning - 需要注意的提示、验证警告
 * error - 操作失败、验证错误
 * selection - 选择项目、切换开关、滑动选择
 */

/**
 * 预设的交互触觉配置
 */
export const HAPTIC_PRESETS = {
  // 按钮
  buttonPress: 'light' as HapticType,
  buttonPressImportant: 'medium' as HapticType,
  
  // 导航
  navigate: 'light' as HapticType,
  goBack: 'light' as HapticType,
  
  // 列表操作
  itemSelect: 'selection' as HapticType,
  itemDelete: 'heavy' as HapticType,
  
  // 拖拽
  dragStart: 'heavy' as HapticType,
  dragMove: 'selection' as HapticType,
  dragEnd: 'medium' as HapticType,
  
  // 表单
  formSubmit: 'medium' as HapticType,
  formError: 'error' as HapticType,
  
  // 开关
  toggleOn: 'selection' as HapticType,
  toggleOff: 'selection' as HapticType,
  
  // 通知
  notifySuccess: 'success' as HapticType,
  notifyError: 'error' as HapticType,
  notifyWarning: 'warning' as HapticType,
  
  // 刷新
  pullToRefresh: 'medium' as HapticType,
  
  // 长按
  longPress: 'heavy' as HapticType,
  
  // 模态框
  modalOpen: 'light' as HapticType,
  modalClose: 'light' as HapticType,
};
