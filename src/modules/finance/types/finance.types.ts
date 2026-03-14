/**
 * 记账模块类型定义
 * Finance Module Type Definitions
 */

/**
 * 账户类型
 */
export type AccountType = 
  | 'cash'          // 现金
  | 'bank'          // 银行卡
  | 'alipay'        // 支付宝
  | 'wechat'        // 微信
  | 'credit'        // 信用卡
  | 'custom';       // 自定义

/**
 * 交易类型
 */
export type TransactionType = 
  | 'income'        // 收入
  | 'expense'       // 支出
  | 'transfer';     // 转账

/**
 * 存钱目标状态
 */
export type SavingsGoalStatus = 
  | 'active'        // 进行中
  | 'completed'     // 已完成
  | 'cancelled';    // 已取消

/**
 * 账户接口
 */
export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  sortOrder: number;
  icon?: string;
  color?: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * 分类接口
 */
export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color?: string;
  sortOrder: number;
}

/**
 * 交易记录接口
 */
export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  targetAccountId?: string;    // 转账目标账户
  categoryId?: string;
  note?: string;
  attachment?: string;
  date: number;
  createdAt: number;
  updatedAt: number;
}

/**
 * 存钱目标接口
 */
export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  accountId: string;           // 关联账户
  deadline?: number;
  status: SavingsGoalStatus;
  icon?: string;
  color?: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * 存钱记录接口
 */
export interface SavingsRecord {
  id: string;
  goalId: string;
  amount: number;
  accountId: string;
  note?: string;
  createdAt: number;
}

/**
 * 默认支出分类
 */
export const DEFAULT_EXPENSE_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: '餐饮', type: 'expense', icon: 'restaurant', sortOrder: 0 },
  { name: '购物', type: 'expense', icon: 'cart', sortOrder: 1 },
  { name: '交通', type: 'expense', icon: 'car', sortOrder: 2 },
  { name: '娱乐', type: 'expense', icon: 'game-controller', sortOrder: 3 },
  { name: '居住', type: 'expense', icon: 'home', sortOrder: 4 },
  { name: '医疗', type: 'expense', icon: 'medical', sortOrder: 5 },
  { name: '教育', type: 'expense', icon: 'school', sortOrder: 6 },
  { name: '通讯', type: 'expense', icon: 'call', sortOrder: 7 },
  { name: '服饰', type: 'expense', icon: 'shirt', sortOrder: 8 },
  { name: '其他', type: 'expense', icon: 'ellipsis-horizontal', sortOrder: 9 },
];

/**
 * 默认收入分类
 */
export const DEFAULT_INCOME_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: '工资', type: 'income', icon: 'briefcase', sortOrder: 0 },
  { name: '奖金', type: 'income', icon: 'trophy', sortOrder: 1 },
  { name: '理财', type: 'income', icon: 'trending-up', sortOrder: 2 },
  { name: '兼职', type: 'income', icon: 'time', sortOrder: 3 },
  { name: '红包', type: 'income', icon: 'gift', sortOrder: 4 },
  { name: '其他', type: 'income', icon: 'ellipsis-horizontal', sortOrder: 5 },
];

/**
 * 账户类型显示配置
 */
export const ACCOUNT_TYPE_CONFIG: Record<AccountType, { label: string; icon: string; color: string }> = {
  cash: { label: '现金', icon: 'cash', color: '#4CAF50' },
  bank: { label: '银行卡', icon: 'card', color: '#2196F3' },
  alipay: { label: '支付宝', icon: 'logo-alipay', color: '#1677FF' },
  wechat: { label: '微信', icon: 'chatbubbles', color: '#07C160' },
  credit: { label: '信用卡', icon: 'card', color: '#FF9800' },
  custom: { label: '自定义', icon: 'wallet', color: '#9C27B0' },
};

/**
 * 统计时间范围
 */
export type StatsPeriod = 'week' | 'month' | 'year';

/**
 * 统计数据
 */
export interface StatsData {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  categoryBreakdown: {
    categoryId: string;
    categoryName: string;
    amount: number;
    percentage: number;
    icon: string;
  }[];
  trendData: {
    date: string;
    income: number;
    expense: number;
  }[];
}
