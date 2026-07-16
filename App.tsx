/**
 * JotJoy App Entry
 * 
 * Sets up global Safe Area Provider, Navigation Containers, and Themes.
 */

import React, { useEffect } from 'react';
import { StatusBar, LogBox, Text, TextInput } from 'react-native';
import { NavigationContainer, DefaultTheme as NavDefaultTheme, DarkTheme as NavDarkTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AppLightTheme, AppDarkTheme } from './src/theme';
import { useThemeStore } from './src/store/useThemeStore';
import { useColorScheme } from 'nativewind';
import './global.css';
import { registerNotifeeHandlers } from './src/store/useReminderStore';

LogBox.ignoreAllLogs();

// Set Poppins-Regular as the global default font for Text and TextInput
const setGlobalFont = () => {
  // @ts-ignore
  if (Text.defaultProps == null) {
    // @ts-ignore
    Text.defaultProps = {};
  }
  // @ts-ignore
  if (Text.defaultProps.style == null) {
    // @ts-ignore
    Text.defaultProps.style = {};
  }
  // @ts-ignore
  Text.defaultProps.style = {
    // @ts-ignore
    ...Text.defaultProps.style,
    fontFamily: 'Poppins-Regular',
  };

  // @ts-ignore
  if (TextInput.defaultProps == null) {
    // @ts-ignore
    TextInput.defaultProps = {};
  }
  // @ts-ignore
  if (TextInput.defaultProps.style == null) {
    // @ts-ignore
    TextInput.defaultProps.style = {};
  }
  // @ts-ignore
  TextInput.defaultProps.style = {
    // @ts-ignore
    ...TextInput.defaultProps.style,
    fontFamily: 'Poppins-Regular',
  };
};

setGlobalFont();

const lightNavTheme = {
  ...NavDefaultTheme,
  colors: {
    ...NavDefaultTheme.colors,
    background: '#FFFFF0',
  },
};

const darkNavTheme = {
  ...NavDarkTheme,
  colors: {
    ...NavDarkTheme.colors,
    background: '#090D16',
  },
};

function App() {
  const { themeMode } = useThemeStore();
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    // Register Notifee foreground event handler (snooze action)
    registerNotifeeHandlers();

    if (themeMode === 'system') {
      setColorScheme('system');
    } else {
      setColorScheme(themeMode);
    }
  }, [themeMode, setColorScheme]);

  // Determine current active theme for react-native-paper
  const isDark = colorScheme === 'dark';
  const paperTheme = isDark ? AppDarkTheme : AppLightTheme;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={paperTheme}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={isDark ? '#090D16' : '#FFFFF0'}
        />
        <NavigationContainer theme={isDark ? darkNavTheme : lightNavTheme}>
          <AppNavigator />
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

export default App;
