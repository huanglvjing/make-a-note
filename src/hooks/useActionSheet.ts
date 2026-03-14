/**
 * ActionSheet Hook
 * 用于管理操作表的显示和交互
 */

import { useState, useCallback } from 'react';
import { ActionSheetOption } from '../components/common';

interface ActionSheetState {
  visible: boolean;
  title?: string;
  message?: string;
  options: ActionSheetOption[];
}

export const useActionSheet = () => {
  const [state, setState] = useState<ActionSheetState>({
    visible: false,
    title: undefined,
    message: undefined,
    options: [],
  });

  const show = useCallback(
    (params: {
      title?: string;
      message?: string;
      options: ActionSheetOption[];
    }) => {
      setState({
        visible: true,
        title: params.title,
        message: params.message,
        options: params.options,
      });
    },
    []
  );

  const hide = useCallback(() => {
    setState((prev) => ({
      ...prev,
      visible: false,
    }));
  }, []);

  return {
    actionSheet: state,
    showActionSheet: show,
    hideActionSheet: hide,
  };
};
