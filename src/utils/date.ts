/**
 * 日期工具函数
 * Date Utilities
 */

import { format as dateFnsFormat } from 'date-fns';

/**
 * 格式化日期
 */
export function formatDate(date: Date | number, formatStr: string = 'yyyy-MM-dd'): string {
  return dateFnsFormat(date, formatStr);
}

/**
 * 格式化时间
 */
export function formatTime(date: Date | number): string {
  return dateFnsFormat(date, 'HH:mm');
}

/**
 * 格式化日期时间
 */
export function formatDateTime(date: Date | number): string {
  return dateFnsFormat(date, 'yyyy-MM-dd HH:mm');
}

/**
 * 获取相对时间描述
 */
export function getRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  const month = 30 * day;

  if (diff < minute) {
    return '刚刚';
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`;
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`;
  } else if (diff < week) {
    return `${Math.floor(diff / day)}天前`;
  } else if (diff < month) {
    return `${Math.floor(diff / week)}周前`;
  } else {
    return formatDate(timestamp);
  }
}

/**
 * 判断是否为今天
 */
export function isToday(timestamp: number): boolean {
  const today = new Date();
  const date = new Date(timestamp);
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

/**
 * 判断是否为本周
 */
export function isThisWeek(timestamp: number): boolean {
  const now = Date.now();
  const diff = now - timestamp;
  return diff < 7 * 24 * 60 * 60 * 1000;
}
