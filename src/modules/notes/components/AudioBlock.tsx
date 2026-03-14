/**
 * 音频块组件（录音和播放）
 * Audio Block Component with Recording and Playback
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AudioService } from '../../../services/media';
import { Toast } from '../../../components/common';
import { useToast } from '../../../hooks';
import { styled } from 'nativewind';
import { COLORS, SPACING, FONT_SIZES, SHADOWS } from '../../../constants/theme';
import { AudioData } from '../types';

const AView = styled(Animated.View);
const TWLinearGradient = styled(LinearGradient);

interface AudioBlockProps {
  audioData?: AudioData;
  onSave: (audioData: AudioData) => void;
  onDelete?: () => void;
}

export const AudioBlock: React.FC<AudioBlockProps> = ({
  audioData,
  onSave,
  onDelete,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [caption, setCaption] = useState(audioData?.caption || '');

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const waveAnim = useRef(new Animated.Value(0)).current;
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  const { toast, error, hide: hideToast } = useToast();

  useEffect(() => {
    return () => {
      // 清理定时器
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current);
      }
      // 停止播放和录音
      AudioService.stopAudio();
      AudioService.cancelRecording();
    };
  }, []);

  // 录音动画
  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();

      Animated.loop(
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: false,
        })
      ).start();
    } else {
      pulseAnim.setValue(1);
      waveAnim.setValue(0);
    }
  }, [isRecording]);

  // 开始录音
  const handleStartRecording = async () => {
    try {
      await AudioService.startRecording();
      setIsRecording(true);
      setRecordingDuration(0);

      // 启动计时器
      recordingTimerRef.current = setInterval(async () => {
        const status = await AudioService.getRecordingStatus();
        setRecordingDuration(Math.floor(status.duration / 1000));
      }, 100);
    } catch (err) {
      error('无法开始录音，请检查权限设置');
    }
  };

  // 停止录音
  const handleStopRecording = async () => {
    try {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }

      const result = await AudioService.stopRecording();
      setIsRecording(false);

      const newAudioData: AudioData = {
        uri: result.uri,
        duration: result.duration,
        size: result.size,
        recordedAt: Date.now(),
        caption: caption || undefined,
      };

      onSave(newAudioData);
    } catch (err) {
      error('无法保存录音');
      setIsRecording(false);
    }
  };

  // 取消录音
  const handleCancelRecording = async () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    await AudioService.cancelRecording();
    setIsRecording(false);
    setRecordingDuration(0);
  };

  // 播放/暂停
  const handleTogglePlayback = async () => {
    if (!audioData?.uri) return;

    try {
      if (isPlaying) {
        await AudioService.pauseAudio();
        if (playbackTimerRef.current) {
          clearInterval(playbackTimerRef.current);
          playbackTimerRef.current = null;
        }
        setIsPlaying(false);
      } else {
        await AudioService.playAudio(audioData.uri);
        setIsPlaying(true);

        // 启动播放进度更新
        playbackTimerRef.current = setInterval(async () => {
          const status = await AudioService.getPlaybackStatus();
          setPlaybackPosition(Math.floor(status.position / 1000));
          
          if (!status.isPlaying) {
            setIsPlaying(false);
            setPlaybackPosition(0);
            if (playbackTimerRef.current) {
              clearInterval(playbackTimerRef.current);
              playbackTimerRef.current = null;
            }
          }
        }, 100);
      }
    } catch (err) {
      error('无法播放音频');
      setIsPlaying(false);
    }
  };

  // 格式化时间
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 渲染录音界面
  if (!audioData && isRecording) {
    return (
      <View className="my-xs">
        <View className="flex-row items-center p-md bg-glass-surface rounded-md border border-neon-red" style={SHADOWS.glow}>
          <AView className="mr-md" style={{ transform: [{ scale: pulseAnim }] }}>
            <View className="w-4 h-4 rounded-full bg-neon-red" />
          </AView>

          <View className="flex-1">
            <Text className="text-sm text-text-primary mb-[2]">正在录音...</Text>
            <Text className="text-xl font-bold text-neon-red" style={{ fontVariant: ['tabular-nums'] }}>
              {formatTime(recordingDuration)}
            </Text>
          </View>

          <View className="flex-row gap-sm">
            <Pressable onPress={handleCancelRecording} className="w-12 h-12 rounded-full bg-glass-surfaceHover border border-glass-border items-center justify-center">
              <Ionicons name="close" size={24} color={COLORS.text.primary} />
            </Pressable>

            <Pressable onPress={handleStopRecording}>
              <TWLinearGradient
                colors={[COLORS.neon.red, COLORS.neon.redLight]}
                className="w-12 h-12 rounded-full items-center justify-center"
                style={SHADOWS.md}
              >
                <Ionicons name="stop" size={24} color={COLORS.text.primary} />
              </TWLinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  // 渲染空状态（准备录音）
  if (!audioData) {
    return (
      <View className="my-xs">
        <View className="relative">
          <Pressable onPress={handleStartRecording} className="flex-row items-center p-md bg-glass-surface rounded-md border border-glass-border border-dashed">
            <View className="mr-sm">
              <Ionicons name="mic" size={32} color={COLORS.neon.red} />
            </View>
            <Text className="text-sm text-text-secondary">点击开始录音</Text>
          </Pressable>
          {onDelete && (
            <Pressable onPress={onDelete} className="absolute top-sm right-sm p-xs">
              <Ionicons name="close-circle" size={20} color={COLORS.text.tertiary} />
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  // 渲染已保存的音频
  return (
    <View className="my-xs">
      <View className="flex-row items-center p-md bg-glass-surface rounded-md border border-glass-border gap-sm">
        <Pressable onPress={handleTogglePlayback} className="rounded-md overflow-hidden">
          <TWLinearGradient
            colors={isPlaying ? [COLORS.neon.orange, COLORS.neon.red] : [COLORS.neon.red, COLORS.neon.redLight]}
            className="w-12 h-12 rounded-md items-center justify-center"
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={24}
              color={COLORS.text.primary}
            />
          </TWLinearGradient>
        </Pressable>

        <View className="flex-1">
          <View className="flex-row items-center h-8 gap-[2] mb-xs">
            <View className="flex-1 h-[60%] bg-neon-red rounded-sm opacity-60" />
            <View className="flex-1 h-[60%] bg-neon-red rounded-sm opacity-60" />
            <View className="flex-1 h-[60%] bg-neon-red rounded-sm opacity-60" />
            <View className="flex-1 h-[60%] bg-neon-red rounded-sm opacity-60" />
            <View className="flex-1 h-[60%] bg-neon-red rounded-sm opacity-60" />
          </View>

          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-text-primary" style={{ fontVariant: ['tabular-nums'] }}>
              {isPlaying ? formatTime(playbackPosition) : formatTime(Math.floor(audioData.duration / 1000))}
            </Text>
            {!isPlaying && (
              <Text className="text-xs text-text-tertiary">
                {(audioData.size / 1024).toFixed(1)} KB
              </Text>
            )}
          </View>
        </View>

        {onDelete && (
          <Pressable onPress={onDelete} className="p-sm">
            <Ionicons name="trash-outline" size={20} color={COLORS.text.tertiary} />
          </Pressable>
        )}
      </View>

      {/* Toast */}
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />
    </View>
  );
};
