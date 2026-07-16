import React, { useEffect } from 'react';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
} from 'react-native-reanimated';

interface Props {
  children: React.ReactNode;
  style?: any;
}

export const FadeTransitionWrapper: React.FC<Props> = ({ children, style }) => {
  const isFocused = useIsFocused();
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(isFocused ? 1 : 0, { duration: 350 });
  }, [isFocused, opacity]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [
        {
          translateY: interpolate(opacity.value, [0, 1], [15, 0]),
        },
      ],
    };
  });

  return (
    <Animated.View style={[{ flex: 1 }, style, animatedStyle]}>
      {children}
    </Animated.View>
  );
};
