/**
 * 富文本编辑器组件（通用）
 * Rich Text Editor Component (Common)
 */

import React, { useRef } from 'react';
import { View, ScrollView } from 'react-native';
import { RichEditor, RichToolbar, actions } from 'react-native-pell-rich-editor';
import { styled } from 'nativewind';
import { COLORS, SPACING, FONT_SIZES } from '../../constants/theme';

const TWRichEditor = styled(RichEditor);
const TWRichToolbar = styled(RichToolbar);

interface RichTextEditorProps {
  content: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  content,
  onChangeText,
  placeholder = '输入内容...',
}) => {
  const richText = useRef<RichEditor>(null);

  return (
    <View className="rounded-md border border-glass-border bg-glass-surface overflow-hidden">
      <TWRichEditor
        ref={richText}
        initialContentHTML={content}
        onChange={onChangeText}
        placeholder={placeholder}
        className="min-h-[200] bg-bg-primary"
        useContainer={false}
        scrollEnabled={false}
        editorStyle={{
          backgroundColor: COLORS.background.primary,
          color: COLORS.text.primary,
          placeholderColor: COLORS.text.tertiary,
          contentCSSText: `
            font-size: ${FONT_SIZES.md}px;
            line-height: ${FONT_SIZES.md * 1.6}px;
            color: ${COLORS.text.primary};
            padding: ${SPACING.sm}px;
          `,
          cssText: `
            code {
              background-color: #000000;
              color: ${COLORS.neon.red};
              border: 1px solid ${COLORS.glass.border};
              border-radius: 4px;
              padding: 2px 6px;
              font-family: 'Courier New', Courier, monospace;
              font-size: ${FONT_SIZES.sm}px;
            }
            pre {
              background-color: #000000;
              border: 1px solid ${COLORS.glass.border};
              border-radius: 8px;
              padding: ${SPACING.md}px;
              overflow-x: auto;
              margin: ${SPACING.sm}px 0;
            }
            pre code {
              background-color: transparent;
              border: none;
              padding: 0;
              color: ${COLORS.text.primary};
              font-size: ${FONT_SIZES.sm}px;
              line-height: 1.5;
            }
            blockquote {
              border-left: 4px solid ${COLORS.neon.red};
              padding-left: ${SPACING.md}px;
              margin: ${SPACING.sm}px 0;
              color: ${COLORS.text.secondary};
              font-style: italic;
            }
          `,
        }}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="bg-bg-secondary border-t border-glass-hairline max-h-[50]"
        contentContainerStyle={{ paddingHorizontal: SPACING.xs }}
      >
        <TWRichToolbar
          editor={richText}
          actions={[
            actions.setBold,
            actions.setItalic,
            actions.setUnderline,
            actions.setStrikethrough,
            actions.heading1,
            actions.heading2,
            actions.insertBulletsList,
            actions.insertOrderedList,
            actions.checkboxList,
            actions.alignLeft,
            actions.alignCenter,
            actions.alignRight,
            actions.code,
            actions.blockquote,
            actions.undo,
            actions.redo,
          ]}
          iconTint={COLORS.text.primary}
          selectedIconTint={COLORS.neon.red}
          disabledIconTint={COLORS.text.disabled}
          style={{
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            minWidth: 'auto',
          }}
        />
      </ScrollView>
    </View>
  );
};

