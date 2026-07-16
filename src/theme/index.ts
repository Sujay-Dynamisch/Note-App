import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { lightColors, darkColors, ThemeColors } from './colors';
import { typography, Typography } from './typography';

// Declare standard type overrides for ReactNativePaper to support custom tokens
declare global {
  namespace ReactNativePaper {
    interface MD3Theme {
      typography: typeof typography;
      colors: typeof lightColors & typeof MD3LightTheme.colors;
    }
  }
}

// 1. Light Theme Definition
export const AppLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...lightColors,
  },
  typography,
};

// 2. Dark Theme Definition
export const AppDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...darkColors,
  },
  typography,
};

export type AppTheme = typeof AppLightTheme;

export { typography };
export type { Typography, ThemeColors };
