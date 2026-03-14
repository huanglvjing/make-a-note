/**
 * 赛博朋克电影级空间背景 - 终极优化版
 * Cinematic Cyberpunk Background - Ultimate Edition
 */

import React, { useEffect, useRef, useMemo } from 'react';
import { View, Animated, Dimensions, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { styled } from 'nativewind';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Path } from 'react-native-svg';

const TWLinearGradient = styled(LinearGradient);
const TWView = styled(View);
const TWAnimatedView = styled(Animated.View);

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CyberBackgroundProps {
  children: React.ReactNode;
}

// 优化的漂浮粒子组件
const FloatingParticle = React.memo<{ 
  delay: number; 
  duration: number; 
  x: number;
  size: number;
  color: string;
}>(({ delay, duration, x, size, color }) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = () => {
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: -SCREEN_HEIGHT - 100,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.5,
              duration: duration * 0.2,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: duration * 0.8,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]).start(() => {
        translateY.setValue(0);
        opacity.setValue(0);
        animate();
      });
    };
    animate();
  }, [delay, duration, translateY, opacity]);

  return (
    <TWAnimatedView
      style={{
        position: 'absolute',
        left: x,
        bottom: -50,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: opacity,
        transform: [{ translateY }],
      }}
      pointerEvents="none"
    />
  );
});

export const CyberBackground: React.FC<CyberBackgroundProps> = ({ children }) => {
  // 核心动画
  const atmosphereAnim = useRef(new Animated.Value(0)).current;
  const depthAnim = useRef(new Animated.Value(0)).current;
  const beamAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(atmosphereAnim, {
          toValue: 1,
          duration: 12000,
          useNativeDriver: true,
        }),
        Animated.timing(atmosphereAnim, {
          toValue: 0,
          duration: 12000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(depthAnim, {
          toValue: 1,
          duration: 18000,
          useNativeDriver: true,
        }),
        Animated.timing(depthAnim, {
          toValue: 0,
          duration: 18000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.timing(beamAnim, {
        toValue: 1,
        duration: 25000,
        useNativeDriver: true,
      })
    ).start();
  }, [atmosphereAnim, depthAnim, beamAnim]);

  const atmosphereOpacity = atmosphereAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.1, 0.18, 0.1],
  });

  const depthOpacity = depthAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.06, 0.12, 0.06],
  });

  const beamTranslate = beamAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_HEIGHT * 0.2, SCREEN_HEIGHT * 0.3],
  });

  const beamOpacity = beamAnim.interpolate({
    inputRange: [0, 0.3, 0.7, 1],
    outputRange: [0.06, 0.14, 0.12, 0.06],
  });

  const particles = useMemo(() => [
    ...Array.from({ length: 6 }, (_, i) => ({
      key: `large-${i}`,
      delay: i * 3000,
      duration: 22000,
      x: (SCREEN_WIDTH / 7) * (i + 0.5),
      size: 2.5,
      color: '#FF003360',
    })),
    ...Array.from({ length: 8 }, (_, i) => ({
      key: `medium-${i}`,
      delay: i * 2500,
      duration: 20000,
      x: (SCREEN_WIDTH / 9) * (i + 0.5),
      size: 1.8,
      color: '#CC002850',
    })),
    ...Array.from({ length: 6 }, (_, i) => ({
      key: `small-${i}`,
      delay: i * 2000,
      duration: 18000,
      x: (SCREEN_WIDTH / 7) * (i + 1),
      size: 1.2,
      color: '#8B002035',
    })),
  ], []);

  return (
    <TWView style={styles.container}>
      {/* 纯黑底色 */}
      <TWView style={styles.blackBase} pointerEvents="none" />

      {/* 基础深色渐变 */}
      <TWLinearGradient
        colors={['#000000', '#0D0406', '#060204', '#000000']}
        locations={[0, 0.35, 0.65, 1]}
        start={{ x: 0.5, y: 0.25 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.absolute}
        pointerEvents="none"
      />

      {/* 深度雾层 */}
      <TWAnimatedView
        pointerEvents="none"
        style={[
          styles.absolute,
          { opacity: depthOpacity },
        ]}
      >
        <TWLinearGradient
          colors={[
            'rgba(0,0,0,0)',
            'rgba(22,6,10,0.3)',
            'rgba(14,4,6,0.22)',
            'rgba(0,0,0,0)',
          ]}
          locations={[0, 0.3, 0.7, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.absolute}
        />
      </TWAnimatedView>

      {/* 大气层 */}
      <TWAnimatedView
        pointerEvents="none"
        style={[
          styles.absolute,
          { opacity: atmosphereOpacity },
        ]}
      >
        <TWLinearGradient
          colors={[
            'rgba(28,8,12,0.18)',
            'rgba(0,0,0,0)',
            'rgba(18,5,8,0.14)',
            'rgba(0,0,0,0)',
          ]}
          locations={[0, 0.3, 0.7, 1]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={styles.absolute}
        />
      </TWAnimatedView>

      {/* 主光束 */}
      <TWAnimatedView
        pointerEvents="none"
        style={[
          styles.beam,
          {
            opacity: beamOpacity,
            transform: [{ translateY: beamTranslate }],
          },
        ]}
      >
        <TWLinearGradient
          colors={[
            'rgba(45,12,18,0.22)',
            'rgba(32,9,14,0.16)',
            'rgba(18,5,8,0.09)',
            'rgba(0,0,0,0)',
          ]}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={styles.absolute}
        />
      </TWAnimatedView>

      {/* 顶部光晕 */}
      <TWLinearGradient
        colors={[
          'rgba(35,10,15,0.2)',
          'rgba(20,6,9,0.12)',
          'rgba(12,3,6,0.06)',
          'rgba(0,0,0,0)',
        ]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topGlow}
        pointerEvents="none"
      />

      {/* 底部光晕 */}
      <TWLinearGradient
        colors={[
          'rgba(0,0,0,0)',
          'rgba(14,4,6,0.08)',
          'rgba(26,7,11,0.16)',
          'rgba(38,11,16,0.2)',
        ]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.bottomGlow}
        pointerEvents="none"
      />

      {/* 中心焦点光 */}
      <TWView pointerEvents="none" style={styles.centerFocus}>
        <TWLinearGradient
          colors={[
            'rgba(55,15,22,0.14)',
            'rgba(35,10,15,0.09)',
            'rgba(20,6,9,0.04)',
            'rgba(0,0,0,0)',
          ]}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
          style={styles.centerFocusGradient}
        />
      </TWView>

      {/* 边缘柔光 */}
      <TWLinearGradient
        colors={[
          'rgba(22,6,10,0.16)',
          'rgba(0,0,0,0)',
          'rgba(0,0,0,0)',
          'rgba(22,6,10,0.16)',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.edgeGlow}
        pointerEvents="none"
      />

      {/* 精细噪点 */}
      <TWView pointerEvents="none" style={styles.noise}>
        <TWLinearGradient
          colors={[
            'rgba(255,255,255,0.01)',
            'rgba(0,0,0,0.018)',
            'rgba(255,255,255,0.008)',
            'rgba(0,0,0,0.015)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.absolute}
        />
      </TWView>

      {/* 电影暗角 */}
      <TWLinearGradient
        colors={[
          'rgba(0,0,0,0.5)',
          'rgba(0,0,0,0.22)',
          'rgba(0,0,0,0)',
          'rgba(0,0,0,0.18)',
          'rgba(0,0,0,0.4)',
        ]}
        locations={[0, 0.15, 0.5, 0.85, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.absolute}
        pointerEvents="none"
      />

      {/* 粒子系统 */}
      {particles.map((particle) => (
        <FloatingParticle
          key={particle.key}
          delay={particle.delay}
          duration={particle.duration}
          x={particle.x}
          size={particle.size}
          color={particle.color}
        />
      ))}

      {children}
    </TWView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  absolute: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  blackBase: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#000000',
  },
  beam: {
    position: 'absolute',
    top: -SCREEN_HEIGHT * 0.3,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT * 1.2,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT * 0.35,
  },
  bottomGlow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT * 0.4,
  },
  centerFocus: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.32,
    left: SCREEN_WIDTH * 0.35,
    width: SCREEN_WIDTH * 0.3,
    height: SCREEN_HEIGHT * 0.2,
  },
  centerFocusGradient: {
    flex: 1,
    borderRadius: SCREEN_WIDTH * 0.15,
  },
  edgeGlow: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  noise: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.1,
  },
});