/**
 * 验证工具函数
 * Validation Utilities
 */

/**
 * 验证邮箱
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * 验证手机号（中国）
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^1[3-9]\d{9}$/;
  return phoneRegex.test(phone);
}

/**
 * 验证数字
 */
export function isValidNumber(value: string): boolean {
  return !isNaN(Number(value)) && value.trim() !== '';
}

/**
 * 验证金额
 */
export function isValidAmount(value: string): boolean {
  const amountRegex = /^\d+(\.\d{1,2})?$/;
  return amountRegex.test(value);
}

/**
 * 验证非空字符串
 */
export function isNotEmpty(value: string): boolean {
  return value.trim().length > 0;
}

/**
 * 验证字符串长度范围
 */
export function isLengthInRange(value: string, min: number, max: number): boolean {
  const length = value.trim().length;
  return length >= min && length <= max;
}
