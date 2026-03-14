/**
 * Toast Hook
 * 用于显示 Toast 提示
 */

import { useState, useCallback } from 'react';
import { ToastType } from '../components/common/Toast';

interface ToastState {
  visible: boolean;
  message: string;
  type: ToastType;
}

export const useToast = () => {
  const [toast, setToast] = useState<ToastState>({
    visible: false,
    message: '',
    type: 'info',
  });

  const show = useCallback((message: string, type: ToastType = 'info') => {
    setToast({
      visible: true,
      message,
      type,
    });
  }, []);

  const hide = useCallback(() => {
    setToast((prev) => ({
      ...prev,
      visible: false,
    }));
  }, []);

  const success = useCallback((message: string) => {
    show(message, 'success');
  }, [show]);

  const error = useCallback((message: string) => {
    show(message, 'error');
  }, [show]);

  const warning = useCallback((message: string) => {
    show(message, 'warning');
  }, [show]);

  const info = useCallback((message: string) => {
    show(message, 'info');
  }, [show]);

  return {
    toast,
    show,
    hide,
    success,
    error,
    warning,
    info,
  };
};
