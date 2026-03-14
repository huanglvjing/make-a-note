/**
 * 记账模块状态管理
 * Finance Module State Management with Zustand
 */

import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import {
  Account,
  AccountType,
  Transaction,
  TransactionType,
  Category,
  SavingsGoal,
  SavingsRecord,
  SavingsGoalStatus,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  StatsData,
  StatsPeriod,
} from '../types';
import { AsyncStorageService } from '../../../services/storage';
import { STORAGE_KEYS } from '../../../constants';

/**
 * 记账状态接口
 */
interface FinanceState {
  // 数据
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  savingsGoals: SavingsGoal[];
  savingsRecords: SavingsRecord[];
  isLoading: boolean;
  error: string | null;

  // 加载方法
  loadAllData: () => Promise<void>;

  // 账户操作
  createAccount: (data: Omit<Account, 'id' | 'sortOrder' | 'createdAt' | 'updatedAt'>) => Promise<Account>;
  updateAccount: (id: string, updates: Partial<Account>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  reorderAccounts: (accounts: Account[]) => Promise<void>;
  getAccountById: (id: string) => Account | undefined;
  getTotalBalance: () => number;

  // 交易操作
  createTransaction: (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Transaction>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  getTransactionById: (id: string) => Transaction | undefined;
  getTransactionsByDateRange: (start: number, end: number) => Transaction[];
  getRecentTransactions: (limit: number) => Transaction[];

  // 分类操作
  getCategoryById: (id: string) => Category | undefined;
  getCategoriesByType: (type: 'income' | 'expense') => Category[];

  // 存钱目标操作
  createSavingsGoal: (data: Omit<SavingsGoal, 'id' | 'currentAmount' | 'status' | 'createdAt' | 'updatedAt'>) => Promise<SavingsGoal>;
  updateSavingsGoal: (id: string, updates: Partial<SavingsGoal>) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  depositToGoal: (goalId: string, amount: number, accountId: string, note?: string) => Promise<void>;
  withdrawFromGoal: (goalId: string, amount: number, note?: string) => Promise<void>;
  getSavingsGoalById: (id: string) => SavingsGoal | undefined;
  getSavingsRecordsByGoalId: (goalId: string) => SavingsRecord[];

  // 统计方法
  getStats: (period: StatsPeriod) => StatsData;
  getMonthlyIncome: () => number;
  getMonthlyExpense: () => number;
  getMonthlyBalance: () => number;
}

/**
 * 保存账户到存储
 */
const saveAccounts = async (accounts: Account[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.ACCOUNTS, accounts);
  } catch (error) {
    console.error('Failed to save accounts:', error);
  }
};

/**
 * 保存交易到存储
 */
const saveTransactions = async (transactions: Transaction[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.TRANSACTIONS, transactions);
  } catch (error) {
    console.error('Failed to save transactions:', error);
  }
};

/**
 * 保存分类到存储
 */
const saveCategories = async (categories: Category[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.CATEGORIES, categories);
  } catch (error) {
    console.error('Failed to save categories:', error);
  }
};

/**
 * 保存存钱目标到存储
 */
const saveSavingsGoals = async (goals: SavingsGoal[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.SAVINGS_GOALS, goals);
  } catch (error) {
    console.error('Failed to save savings goals:', error);
  }
};

/**
 * 保存存钱记录到存储
 */
const saveSavingsRecords = async (records: SavingsRecord[]) => {
  try {
    await AsyncStorageService.setItem(STORAGE_KEYS.SAVINGS_RECORDS, records);
  } catch (error) {
    console.error('Failed to save savings records:', error);
  }
};

/**
 * 获取时间范围
 */
const getDateRange = (period: StatsPeriod): { start: number; end: number } => {
  const now = new Date();
  const end = now.getTime();
  let start: number;

  switch (period) {
    case 'week':
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime();
      break;
    case 'month':
      start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      break;
    case 'year':
      start = new Date(now.getFullYear(), 0, 1).getTime();
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }

  return { start, end };
};

/**
 * 记账 Store
 */
export const useFinanceStore = create<FinanceState>((set, get) => ({
  // 初始状态
  accounts: [],
  transactions: [],
  categories: [],
  savingsGoals: [],
  savingsRecords: [],
  isLoading: false,
  error: null,

  /**
   * 加载所有数据
   */
  loadAllData: async () => {
    set({ isLoading: true, error: null });
    try {
      const [accounts, transactions, categories, savingsGoals, savingsRecords] = await Promise.all([
        AsyncStorageService.getItem<Account[]>(STORAGE_KEYS.ACCOUNTS),
        AsyncStorageService.getItem<Transaction[]>(STORAGE_KEYS.TRANSACTIONS),
        AsyncStorageService.getItem<Category[]>(STORAGE_KEYS.CATEGORIES),
        AsyncStorageService.getItem<SavingsGoal[]>(STORAGE_KEYS.SAVINGS_GOALS),
        AsyncStorageService.getItem<SavingsRecord[]>(STORAGE_KEYS.SAVINGS_RECORDS),
      ]);

      // 初始化默认分类
      let loadedCategories = categories || [];
      if (loadedCategories.length === 0) {
        loadedCategories = [
          ...DEFAULT_EXPENSE_CATEGORIES.map((c, i) => ({ ...c, id: uuidv4() })),
          ...DEFAULT_INCOME_CATEGORIES.map((c, i) => ({ ...c, id: uuidv4() })),
        ];
        await saveCategories(loadedCategories);
      }

      set({
        accounts: accounts || [],
        transactions: transactions || [],
        categories: loadedCategories,
        savingsGoals: savingsGoals || [],
        savingsRecords: savingsRecords || [],
        isLoading: false,
      });
    } catch (error) {
      set({ error: 'Failed to load finance data', isLoading: false });
    }
  },

  // ==================== 账户操作 ====================

  createAccount: async (data) => {
    const now = Date.now();
    const accounts = get().accounts;
    const newAccount: Account = {
      ...data,
      id: uuidv4(),
      sortOrder: accounts.length,
      createdAt: now,
      updatedAt: now,
    };

    const updatedAccounts = [...accounts, newAccount];
    set({ accounts: updatedAccounts });
    await saveAccounts(updatedAccounts);
    return newAccount;
  },

  updateAccount: async (id, updates) => {
    const accounts = get().accounts.map((account) =>
      account.id === id
        ? { ...account, ...updates, updatedAt: Date.now() }
        : account
    );
    set({ accounts });
    await saveAccounts(accounts);
  },

  deleteAccount: async (id) => {
    const accounts = get().accounts.filter((account) => account.id !== id);
    set({ accounts });
    await saveAccounts(accounts);
  },

  reorderAccounts: async (accounts) => {
    const reorderedAccounts = accounts.map((account, index) => ({
      ...account,
      sortOrder: index,
    }));
    set({ accounts: reorderedAccounts });
    await saveAccounts(reorderedAccounts);
  },

  getAccountById: (id) => {
    return get().accounts.find((account) => account.id === id);
  },

  getTotalBalance: () => {
    return get().accounts.reduce((total, account) => total + account.balance, 0);
  },

  // ==================== 交易操作 ====================

  createTransaction: async (data) => {
    const now = Date.now();
    const newTransaction: Transaction = {
      ...data,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    };

    const transactions = [...get().transactions, newTransaction];
    set({ transactions });
    await saveTransactions(transactions);

    // 更新账户余额
    const { accounts } = get();
    const updatedAccounts = accounts.map((account) => {
      if (account.id === data.accountId) {
        if (data.type === 'income') {
          return { ...account, balance: account.balance + data.amount, updatedAt: now };
        } else if (data.type === 'expense') {
          return { ...account, balance: account.balance - data.amount, updatedAt: now };
        } else if (data.type === 'transfer') {
          return { ...account, balance: account.balance - data.amount, updatedAt: now };
        }
      }
      if (data.type === 'transfer' && data.targetAccountId && account.id === data.targetAccountId) {
        return { ...account, balance: account.balance + data.amount, updatedAt: now };
      }
      return account;
    });
    set({ accounts: updatedAccounts });
    await saveAccounts(updatedAccounts);

    return newTransaction;
  },

  updateTransaction: async (id, updates) => {
    const transactions = get().transactions.map((transaction) =>
      transaction.id === id
        ? { ...transaction, ...updates, updatedAt: Date.now() }
        : transaction
    );
    set({ transactions });
    await saveTransactions(transactions);
  },

  deleteTransaction: async (id) => {
    const transaction = get().transactions.find((t) => t.id === id);
    if (!transaction) return;

    // 恢复账户余额
    const now = Date.now();
    const { accounts } = get();
    const updatedAccounts = accounts.map((account) => {
      if (account.id === transaction.accountId) {
        if (transaction.type === 'income') {
          return { ...account, balance: account.balance - transaction.amount, updatedAt: now };
        } else if (transaction.type === 'expense') {
          return { ...account, balance: account.balance + transaction.amount, updatedAt: now };
        } else if (transaction.type === 'transfer') {
          return { ...account, balance: account.balance + transaction.amount, updatedAt: now };
        }
      }
      if (transaction.type === 'transfer' && transaction.targetAccountId && account.id === transaction.targetAccountId) {
        return { ...account, balance: account.balance - transaction.amount, updatedAt: now };
      }
      return account;
    });
    set({ accounts: updatedAccounts });
    await saveAccounts(updatedAccounts);

    const transactions = get().transactions.filter((t) => t.id !== id);
    set({ transactions });
    await saveTransactions(transactions);
  },

  getTransactionById: (id) => {
    return get().transactions.find((t) => t.id === id);
  },

  getTransactionsByDateRange: (start, end) => {
    return get().transactions.filter((t) => t.date >= start && t.date <= end);
  },

  getRecentTransactions: (limit) => {
    return [...get().transactions]
      .sort((a, b) => b.date - a.date)
      .slice(0, limit);
  },

  // ==================== 分类操作 ====================

  getCategoryById: (id) => {
    return get().categories.find((c) => c.id === id);
  },

  getCategoriesByType: (type) => {
    return get().categories
      .filter((c) => c.type === type)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  // ==================== 存钱目标操作 ====================

  createSavingsGoal: async (data) => {
    const now = Date.now();
    const newGoal: SavingsGoal = {
      ...data,
      id: uuidv4(),
      currentAmount: 0,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    const goals = [...get().savingsGoals, newGoal];
    set({ savingsGoals: goals });
    await saveSavingsGoals(goals);
    return newGoal;
  },

  updateSavingsGoal: async (id, updates) => {
    const goals = get().savingsGoals.map((goal) =>
      goal.id === id
        ? { ...goal, ...updates, updatedAt: Date.now() }
        : goal
    );
    set({ savingsGoals: goals });
    await saveSavingsGoals(goals);
  },

  deleteSavingsGoal: async (id) => {
    const goals = get().savingsGoals.filter((goal) => goal.id !== id);
    const records = get().savingsRecords.filter((record) => record.goalId !== id);
    set({ savingsGoals: goals, savingsRecords: records });
    await saveSavingsGoals(goals);
    await saveSavingsRecords(records);
  },

  depositToGoal: async (goalId, amount, accountId, note) => {
    const goal = get().savingsGoals.find((g) => g.id === goalId);
    if (!goal) return;

    const now = Date.now();
    
    // 创建存钱记录
    const newRecord: SavingsRecord = {
      id: uuidv4(),
      goalId,
      amount,
      accountId,
      note,
      createdAt: now,
    };
    const records = [...get().savingsRecords, newRecord];
    set({ savingsRecords: records });
    await saveSavingsRecords(records);

    // 更新目标金额
    const newCurrentAmount = goal.currentAmount + amount;
    const newStatus: SavingsGoalStatus = newCurrentAmount >= goal.targetAmount ? 'completed' : 'active';
    
    const goals = get().savingsGoals.map((g) =>
      g.id === goalId
        ? { ...g, currentAmount: newCurrentAmount, status: newStatus, updatedAt: now }
        : g
    );
    set({ savingsGoals: goals });
    await saveSavingsGoals(goals);

    // 从账户扣除金额
    const accounts = get().accounts.map((account) =>
      account.id === accountId
        ? { ...account, balance: account.balance - amount, updatedAt: now }
        : account
    );
    set({ accounts });
    await saveAccounts(accounts);
  },

  withdrawFromGoal: async (goalId, amount, note) => {
    const goal = get().savingsGoals.find((g) => g.id === goalId);
    if (!goal) return;

    const now = Date.now();
    
    // 创建提取记录（负数）
    const newRecord: SavingsRecord = {
      id: uuidv4(),
      goalId,
      amount: -amount,
      accountId: goal.accountId,
      note,
      createdAt: now,
    };
    const records = [...get().savingsRecords, newRecord];
    set({ savingsRecords: records });
    await saveSavingsRecords(records);

    // 更新目标金额
    const newCurrentAmount = Math.max(0, goal.currentAmount - amount);
    
    const goals = get().savingsGoals.map((g) =>
      g.id === goalId
        ? { ...g, currentAmount: newCurrentAmount, status: 'active', updatedAt: now }
        : g
    );
    set({ savingsGoals: goals });
    await saveSavingsGoals(goals);

    // 返还到账户
    const accounts = get().accounts.map((account) =>
      account.id === goal.accountId
        ? { ...account, balance: account.balance + amount, updatedAt: now }
        : account
    );
    set({ accounts });
    await saveAccounts(accounts);
  },

  getSavingsGoalById: (id) => {
    return get().savingsGoals.find((goal) => goal.id === id);
  },

  getSavingsRecordsByGoalId: (goalId) => {
    return get().savingsRecords
      .filter((record) => record.goalId === goalId)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  // ==================== 统计方法 ====================

  getStats: (period) => {
    const { start, end } = getDateRange(period);
    const transactions = get().getTransactionsByDateRange(start, end);
    const categories = get().categories;

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryAmounts: Record<string, number> = {};

    transactions.forEach((t) => {
      if (t.type === 'income') {
        totalIncome += t.amount;
      } else if (t.type === 'expense') {
        totalExpense += t.amount;
        if (t.categoryId) {
          categoryAmounts[t.categoryId] = (categoryAmounts[t.categoryId] || 0) + t.amount;
        }
      }
    });

    // 分类占比
    const categoryBreakdown = Object.entries(categoryAmounts)
      .map(([categoryId, amount]) => {
        const category = categories.find((c) => c.id === categoryId);
        return {
          categoryId,
          categoryName: category?.name || '未知',
          amount,
          percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
          icon: category?.icon || 'help-circle',
        };
      })
      .sort((a, b) => b.amount - a.amount);

    // 趋势数据
    const trendData: { date: string; income: number; expense: number }[] = [];
    const dayMs = 24 * 60 * 60 * 1000;
    const days = period === 'week' ? 7 : period === 'month' ? 30 : 12;
    
    for (let i = 0; i < days; i++) {
      const dayStart = period === 'year'
        ? new Date(new Date().getFullYear(), i, 1).getTime()
        : end - (days - 1 - i) * dayMs;
      const dayEnd = period === 'year'
        ? new Date(new Date().getFullYear(), i + 1, 0).getTime()
        : dayStart + dayMs;
      
      const dayTransactions = transactions.filter((t) => t.date >= dayStart && t.date < dayEnd);
      const dayIncome = dayTransactions.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const dayExpense = dayTransactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      
      const dateLabel = period === 'year'
        ? `${i + 1}月`
        : new Date(dayStart).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
      
      trendData.push({
        date: dateLabel,
        income: dayIncome,
        expense: dayExpense,
      });
    }

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      categoryBreakdown,
      trendData,
    };
  },

  getMonthlyIncome: () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const end = now.getTime();
    return get().transactions
      .filter((t) => t.type === 'income' && t.date >= start && t.date <= end)
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getMonthlyExpense: () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const end = now.getTime();
    return get().transactions
      .filter((t) => t.type === 'expense' && t.date >= start && t.date <= end)
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getMonthlyBalance: () => {
    return get().getMonthlyIncome() - get().getMonthlyExpense();
  },
}));
