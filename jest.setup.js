/* eslint-env jest */
// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const mockReanimated = {
    useSharedValue: (v: any) => ({ value: v }),
    useAnimatedStyle: (fn: any) => ({}),
    withSpring: (v: any) => v,
    withTiming: (v: any) => v,
    withDelay: (d: any, v: any) => v,
    withSequence: (...args: any[]) => args[0],
    cancelAnimation: jest.fn(),
    runOnJS: (fn: any) => fn,
    runOnUI: (fn: any) => fn,
    createAnimatedComponent: jest.fn().mockImplementation((component) => component),
  };
  return {
    ...mockReanimated,
    default: {
      View: View,
      ...mockReanimated,
    },
  };
});

// Mock react-native-worklets
jest.mock('react-native-worklets', () => ({
  Worklets: {
    createRunInJS: (fn) => fn,
    createRunInWorklet: (fn) => fn,
  },
}));

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

// Mock op-sqlite
jest.mock('@op-engineering/op-sqlite', () => ({
  open: jest.fn(() => ({
    execute: jest.fn(),
    transaction: jest.fn(),
  })),
}));

// Mock react-native-voice
jest.mock('@react-native-voice/voice', () => ({
  onSpeechStart: jest.fn(),
  onSpeechRecognized: jest.fn(),
  onSpeechEnd: jest.fn(),
  onSpeechError: jest.fn(),
  onSpeechResults: jest.fn(),
  start: jest.fn(),
  stop: jest.fn(),
  destroy: jest.fn(() => Promise.resolve()),
  removeAllListeners: jest.fn(),
}));

// Mock react-native-image-picker
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
}));

// Mock notifee
jest.mock('@notifee/react-native', () => ({
  displayNotification: jest.fn(),
  createChannel: jest.fn(),
  requestPermission: jest.fn(),
  onForegroundEvent: jest.fn(),
  onBackgroundEvent: jest.fn(),
  EventType: {
    APP_BLOCKED: 0,
    CLOSE: 1,
    DELIVERED: 2,
    DISMISSED: 3,
    PRESS: 4,
    ACTION_PRESS: 5,
  },
}));

// Mock react-native-mmkv
jest.mock('react-native-mmkv', () => {
  const mockStorage = {
    set: jest.fn(),
    getString: jest.fn(),
    getNumber: jest.fn(),
    getBoolean: jest.fn(),
    delete: jest.fn(),
    clearAll: jest.fn(),
    remove: jest.fn(),
  };
  return {
    createMMKV: jest.fn().mockReturnValue(mockStorage),
    MMKV: jest.fn().mockImplementation(() => mockStorage),
  };
});

// Mock nativewind
jest.mock('nativewind', () => ({
  useColorScheme: () => ({
    colorScheme: 'light',
    setColorScheme: jest.fn(),
    toggleColorScheme: jest.fn(),
  }),
}));
