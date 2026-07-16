import React, { useEffect } from 'react';
import { createStackNavigator, CardStyleInterpolators } from '@react-navigation/stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { View, TouchableOpacity, Text, Dimensions, DeviceEventEmitter } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useColorScheme } from 'nativewind';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withSpring,
  interpolate,
} from 'react-native-reanimated';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Screens
import Home from '../screens/Home/Home';
import CreateNote from '../screens/CreateNote/CreateNote';
import NoteDetails from '../screens/NoteDetails/NoteDetails';
import ReminderScreen from '../screens/Reminder/Reminder';
import SplashScreen from '../screens/Splash/SplashScreen';
import Labels from '../screens/Labels/Labels';
import { CustomDrawer } from '../components/CustomDrawer';

// Navigation Param Lists
export type RootStackParamList = {
  Splash: undefined;
  MainDrawer: undefined;
  CreateNote: { noteId?: string };
  NoteDetails: { noteId: string };
};

export type DrawerParamList = {
  NotesTab: { screen: string; params: any } | undefined;
  RemindersStack: undefined;
  LabelsStack: undefined;
  FavoritesStack: undefined;
  ArchiveStack: undefined;
  TrashStack: undefined;
};

export type TabParamList = {
  HomeTab: { filter?: 'active' | 'favorite' | 'archived' | 'trash'; labelId?: string | null };
  ReminderTab: undefined;
  CreateNoteDummy: undefined; // Floating FAB action placeholder
  LabelsTab: { filter?: 'active' | 'favorite' | 'archived' | 'trash'; labelId?: string | null };
  MoreTab: undefined; // Drawer toggle action placeholder
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const Drawer = createDrawerNavigator<DrawerParamList>();

// Custom Bottom Tab Bar Floating Button Component
const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors: _descriptors, navigation }) => {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const screenWidth = Dimensions.get('window').width;
  const barWidth = screenWidth - 32; // 16px horizontal margins
  const barHeight = 68;

  // Check if reminder tab is open
  const isReminderOpen = state.routes[state.index].name === 'ReminderTab';

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withSpring(isReminderOpen ? 1 : 0, {
      damping: 18,
      stiffness: 90,
    });
  }, [isReminderOpen, progress]);

  const xCenter1 = barWidth / 2 - 42;
  const xCenter2 = barWidth / 2 - 28;
  const xCenter3 = barWidth / 2 - 26;
  const xCenter4 = barWidth / 2;
  const xCenter5 = barWidth / 2 + 26;
  const xCenter6 = barWidth / 2 + 28;
  const xCenter7 = barWidth / 2 + 42;

  const animatedProps = useAnimatedProps(() => {
    // Notch depth interpolates from 32 (default center notched) to 0 (flat)
    const yVal = interpolate(progress.value, [0, 1], [32, 0]);
    return {
      d: `M 0,24 A 24,24 0 0 1 24,0 L ${xCenter1},0 C ${xCenter2},0 ${xCenter3},${yVal} ${xCenter4},${yVal} C ${xCenter5},${yVal} ${xCenter6},0 ${xCenter7},0 L ${barWidth - 24},0 A 24,24 0 0 1 ${barWidth},24 L ${barWidth},${barHeight - 24} A 24,24 0 0 1 ${barWidth - 24},${barHeight} L 24,${barHeight} A 24,24 0 0 1 0,${barHeight - 24} Z`
    };
  });

  const fabAnimatedStyle = useAnimatedStyle(() => {
    const left = interpolate(
      progress.value,
      [0, 1],
      [barWidth / 2 - 26, barWidth - 52 - 16]
    );
    const top = interpolate(
      progress.value,
      [0, 1],
      [-26, -88]
    );
    return {
      left,
      top,
    };
  });

  const onPressFab = () => {
    if (isReminderOpen) {
      DeviceEventEmitter.emit('onReminderFabPress');
    } else {
      navigation.navigate('CreateNote', {});
    }
  };

  return (
    <View
      style={{
        position: 'absolute',
        bottom: 12,
        left: 16,
        right: 16,
        height: barHeight,
        width: barWidth,
        backgroundColor: 'transparent',
      }}
    >
      {/* Curved background SVG */}
      <Svg
        width={barWidth}
        height={barHeight}
        viewBox={`0 0 ${barWidth} ${barHeight}`}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.25 : 0.08,
          shadowRadius: 10,
          elevation: 15,
        }}
      >
        <AnimatedPath
          animatedProps={animatedProps}
          fill={isDark ? 'rgba(20, 20, 24, 0.96)' : 'rgba(255, 255, 255, 0.96)'}
          stroke={isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'}
          strokeWidth={1}
        />
      </Svg>

      {/* Navigation Buttons */}
      <View
        style={{
          flexDirection: 'row',
          height: barHeight,
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 8,
        }}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          // Center FAB button mapping (render empty placeholder)
          if (route.name === 'CreateNoteDummy') {
            if (isReminderOpen) {
              return null;
            }
            return (
              <View
                key={route.key}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              />
            );
          }

          // Left/Right route icon mappings
          let iconName = 'file-document-outline';
          let label = 'Notes';

          if (route.name === 'HomeTab') {
            iconName = isFocused ? 'file-document' : 'file-document-outline';
            label = 'Notes';
          } else if (route.name === 'ReminderTab') {
            iconName = isFocused ? 'bell' : 'bell-outline';
            label = 'Reminders';
          } else if (route.name === 'LabelsTab') {
            iconName = isFocused ? 'tag' : 'tag-outline';
            label = 'Labels';
          } else if (route.name === 'MoreTab') {
            iconName = 'menu';
            label = 'More';
          }

          const activeColor = isDark ? '#FB923C' : '#EA580C';
          const inactiveColor = isDark ? '#64748B' : '#94A3B8';

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.7}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
              }}
            >
              <Icon name={iconName} size={22} color={isFocused ? activeColor : inactiveColor} />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: isFocused ? '700' : '500',
                  marginTop: 3,
                  color: isDark ? (isFocused ? activeColor : inactiveColor) : '#000000',
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Floating Action Button (FAB) absolute positioned outside the route list mapping */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: isDark ? '#FB923C' : '#EA580C',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: isDark ? '#FB923C' : '#EA580C',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.35,
            shadowRadius: 6,
            elevation: 8,
          },
          fabAnimatedStyle,
        ]}
      >
        <TouchableOpacity
          onPress={onPressFab}
          activeOpacity={0.85}
          style={{
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 26,
          }}
        >
          <Icon name="plus" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

// Tab Navigator
const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={Home}
        initialParams={{ filter: 'active' }}
      />
      <Tab.Screen
        name="ReminderTab"
        component={ReminderScreen}
      />
      <Tab.Screen
        name="CreateNoteDummy"
        component={CreateNote}
      />
      <Tab.Screen
        name="LabelsTab"
        component={Labels}
        initialParams={{ filter: 'active', labelId: null }}
      />
      <Tab.Screen
        name="MoreTab"
        component={View} // Dummy component since it toggles drawer
        listeners={({ navigation }: { navigation: any }) => ({
          tabPress: (e: any) => {
            e.preventDefault();
            navigation.openDrawer();
          },
        })}
      />
    </Tab.Navigator>
  );
};

// Drawer Navigator Wrapping Bottom Tab
const DrawerNavigator = () => {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawer {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: {
          width: 280,
          backgroundColor: isDark ? '#090D16' : '#FFFFF0',
        },
        sceneStyle: {
          backgroundColor: isDark ? '#090D16' : '#FFFFF0',
        },
      }}
    >
      <Drawer.Screen name="NotesTab" component={BottomTabNavigator} />
    </Drawer.Navigator>
  );
};

// Main Stack Navigator
export const AppNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
        gestureEnabled: true,
        gestureDirection: 'horizontal',
      }}
      initialRouteName="Splash"
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="MainDrawer" component={DrawerNavigator} />
      <Stack.Screen name="CreateNote" component={CreateNote} />
      <Stack.Screen name="NoteDetails" component={NoteDetails} />
    </Stack.Navigator>
  );
};
