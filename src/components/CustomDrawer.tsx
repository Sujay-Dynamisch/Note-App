import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useColorScheme } from 'nativewind';

import { useThemeStore } from '../store/useThemeStore';

interface DrawerItemProps {
  label: string;
  iconName: string;
  focused: boolean;
  onPress: () => void;
  badge?: string | number;
}

const DrawerItem: React.FC<DrawerItemProps> = ({ label, iconName, focused, onPress, badge }) => {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <TouchableOpacity
      className={`flex-row items-center justify-between py-3 px-4 rounded-xl mb-1 relative overflow-hidden ${
        focused ? (isDark ? 'bg-[#FB923C]/10' : 'bg-[#EA580C]/8') : ''
      }`}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {/* Left indicator bar */}
      {focused && (
        <View 
          className={`absolute left-0 top-3 bottom-3 w-[4px] rounded-r-md ${
            isDark ? 'bg-[#FB923C]' : 'bg-[#EA580C]'
          }`} 
        />
      )}
      <View className="flex-row items-center pl-1">
        <Icon
          name={iconName}
          size={22}
          color={focused ? (isDark ? '#FB923C' : '#EA580C') : (isDark ? '#94A3B8' : '#64748B')}
          className="mr-3.5"
         />
        <Text
          className={`text-[13.5px] font-poppins-medium ${
            focused
              ? (isDark ? 'text-[#FB923C] font-poppins-semibold' : 'text-[#EA580C] font-poppins-semibold')
              : (isDark ? 'text-[#94A3B8]' : 'text-[#475569]')
          }`}
        >
          {label}
        </Text>
      </View>
      {badge !== undefined && (
        <View className="bg-[#7C2D12] dark:bg-[#7C2D12] rounded-full px-2 py-0.5">
          <Text className="text-[#FFEDD5] text-[10px] font-poppins-bold">{badge}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// Helper to traverse navigation state to find the current active leaf route and its params
const getActiveRouteInfo = (state: any): { name: string; params: any } => {
  if (!state || state.index === undefined) {
    return { name: '', params: null };
  }
  let route = state.routes[state.index];
  while (route.state) {
    route = route.state.routes[route.state.index];
  }
  return { name: route.name, params: route.params };
};

export const CustomDrawer: React.FC<DrawerContentComponentProps> = ({ state, navigation }) => {
  const { colorScheme, setColorScheme } = useColorScheme();
  const { themeMode, setThemeMode } = useThemeStore();
  const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark');

  const { name: activeTabName, params: activeTabParams } = getActiveRouteInfo(state);
  const filter = activeTabParams?.filter || 'active';

  const handleNavigation = (tabName: string, screenName?: string, params?: any) => {
    if (screenName) {
      navigation.navigate(tabName, { screen: screenName, params });
    } else {
      navigation.navigate(tabName);
    }
  };

  const toggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    setThemeMode(nextTheme);
    setColorScheme(nextTheme);
  };

  return (
    <View className="flex-1 bg-[#FFFFF0] dark:bg-[#090D16] pt-[50px]">
      {/* Header Profile Section */}
      <View className="px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800/40 mb-4">
        <View className="flex-row items-center justify-between">
          <View className="p-1 rounded-xl">
            <Image
              source={isDark ? require('../assets/images/white-logo.png') : require('../assets/images/logo.png')}
              style={{ width: 95, height: 55 }}
              resizeMode="contain"
            />
          </View>
          <TouchableOpacity
            onPress={toggleTheme}
            className="p-2.5 rounded-full bg-slate-100 dark:bg-[#1E293B] border border-slate-200/20 dark:border-transparent"
            activeOpacity={0.7}
          >
            <Icon
              name={isDark ? 'weather-sunny' : 'weather-night'}
              size={18}
              color={isDark ? '#F8FAFC' : '#0F172A'}
            />
          </TouchableOpacity>
        </View>
        <Text className="text-slate-400 dark:text-slate-500 text-[11px] font-poppins-light mt-3 tracking-wide">Your ideas, beautifully organized.</Text>
      </View>

      {/* Navigation Items List */}
      <View style={{ flex: 1, paddingTop: 10, paddingHorizontal: 12 }}>
        {/* Workspace Section */}
        <Text className="text-[10px] font-poppins-semibold tracking-[1.5px] text-slate-400 dark:text-slate-500 mb-2 pl-3 mt-2 uppercase">Workspace</Text>
        <DrawerItem
          label="Notes"
          iconName="file-document-outline"
          focused={activeTabName === 'HomeTab' && filter === 'active'}
          onPress={() => handleNavigation('NotesTab', 'HomeTab', { filter: 'active' })}
        />
        <DrawerItem
          label="Reminders"
          iconName="bell-outline"
          focused={activeTabName === 'ReminderTab'}
          onPress={() => handleNavigation('NotesTab', 'ReminderTab')}
        />

        {/* Collections Section */}
        <Text className="text-[10px] font-poppins-semibold tracking-[1.5px] text-slate-400 dark:text-slate-500 mb-2 pl-3 mt-4 uppercase">Collections</Text>
        <DrawerItem
          label="Labels"
          iconName="tag-outline"
          focused={activeTabName === 'LabelsTab'}
          onPress={() => handleNavigation('NotesTab', 'LabelsTab', { filter: 'active', labelId: null })}
        />
        <DrawerItem
          label="Favourites"
          iconName="heart-outline"
          focused={activeTabName === 'HomeTab' && filter === 'favorite'}
          onPress={() => handleNavigation('NotesTab', 'HomeTab', { filter: 'favorite' })}
        />

        {/* Storage Section */}
        {/* <Text className="text-[10px] font-poppins-semibold tracking-[1.5px] text-slate-400 dark:text-slate-500 mb-2 pl-3 mt-4 uppercase">Storage</Text>
        <DrawerItem
          label="Archive"
          iconName="archive-outline"
          focused={activeTabName === 'HomeTab' && filter === 'archived'}
          onPress={() => handleNavigation('NotesTab', 'HomeTab', { filter: 'archived' })}
        />r
        <DrawerItem
          label="Trash"
          iconName="delete-outline"
          focused={activeTabName === 'HomeTab' && filter === 'trash'}
          onPress={() => handleNavigation('NotesTab', 'HomeTab', { filter: 'trash' })}
        /> */}
      </View>

      {/* Footer */}
      <View className="px-6 py-5 border-t border-slate-100 dark:border-slate-800/40 bg-slate-50/50 dark:bg-slate-950/20">
        <Text style={{ fontSize: 12, color: isDark ? '#64748B' : '#475569', fontFamily: 'Poppins-Bold', letterSpacing: 0.5 }}>JOTJOY v1.0</Text>
        <Text style={{ fontSize: 10, color: isDark ? '#475569' : '#94A3B8', fontFamily: 'Poppins-Regular', marginTop: 2 }}>Made for thinkers & creators.</Text>
      </View>
    </View>
  );
};
