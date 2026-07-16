import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useSharedValue, withTiming, withDelay } from 'react-native-reanimated';
import { LogoSvg } from '../../components/common/LogoSvg';

const SplashScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const fadeAnim = useSharedValue(0);
  const scaleAnim = useSharedValue(0.9);

  useEffect(() => {
    // Fade in text branding groups after the vector animation draws
    fadeAnim.value = withDelay(800, withTiming(1, { duration: 800 }));
    scaleAnim.value = withDelay(800, withTiming(1, { duration: 800 }));

    // Seamless navigation transition to Home screen
    const timer = setTimeout(() => {
      navigation.replace('MainDrawer');
    }, 3200);

    return () => clearTimeout(timer);
  }, [navigation, fadeAnim, scaleAnim]);

  return (
    <View className="flex-1 bg-[#FFFFF0] justify-center items-center">
      <View className="items-center justify-center">
        {/* Modern Vector-Animated Logo */}
        <LogoSvg size={260} animate={true} />
      </View>
    </View>
  );
};

export default SplashScreen;
