/**
 * Confirm Dialog Hook
 * 用于显示确认对话框
 */

import { useState, useCallback } from 'react';

export type DialogType = 'default' | 'danger' | 'warning';

interface ConfirmDialogState {
  visible: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  type: DialogType;
  onConfirm: () => void;
  onCancel: () => void;
}

export const useConfirmDialog = () => {
  const [dialog, setDialog] = useState<ConfirmDialogState>({
    visible: false,
    title: '',
    message: '',
    confirmText: '确定',
    cancelText: '取消',
    type: 'default',
    onConfirm: () => {},
    onCancel: () => {},
  });

  const showConfirm = useCallback(
    (options: {
      title: string;
      message: string;
      confirmText?: string;
      cancelText?: string;
      type?: DialogType;
      onConfirm: () => void;
      onCancel?: () => void;
    }) => {
      setDialog({
        visible: true,
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || '确定',
        cancelText: options.cancelText || '取消',
        type: options.type || 'default',
        onConfirm: () => {
          options.onConfirm();
          hideDialog();
        },
        onCancel: () => {
          options.onCancel?.();
          hideDialog();
        },
      });
    },
    []
  );

  const hideDialog = useCallback(() => {
    setDialog((prev) => ({
      ...prev,
      visible: false,
    }));
  }, []);

  return {
    dialog,
    showConfirm,
    hideDialog,
  };
};
