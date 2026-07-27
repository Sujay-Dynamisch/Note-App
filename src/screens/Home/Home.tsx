import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Image,
  ImageBackground,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNoteStore } from '../../store/useNoteStore';
import { useLabelStore } from '../../store/useLabelStore';
import { NoteWithDetails } from '../../models/Note';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, TabParamList } from '../../navigation/AppNavigator';
import { useColorScheme } from 'nativewind';
import { useThemeStore } from '../../store/useThemeStore';
import { renderRichText } from '../../utils/textFormatter';
import LottieView from 'lottie-react-native';
import { FadeTransitionWrapper } from '../../components/FadeTransitionWrapper';


type HomeScreenNavigationProp = DrawerNavigationProp<any> & StackNavigationProp<RootStackParamList>;

const { width } = Dimensions.get('window');

const Home: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const route = useRoute<RouteProp<TabParamList, 'HomeTab'>>();
  const filter = route.params?.filter || 'active';
  const labelIdParam = route.params?.labelId;
  const { colorScheme } = useColorScheme();
  const { themeMode } = useThemeStore();
  const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark');

  const {
    notes,
    archivedNotes,
    trashedNotes,
    searchQuery,
    setSearchQuery,
    loadNotes,
    togglePin,
    deleteNotePermanently,
  } = useNoteStore();

  const { labels, loadLabels } = useLabelStore();

  const [isSearching, setIsSearching] = useState(false);
  const [isGridView, setIsGridView] = useState(true);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(labelIdParam || null);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) {
      return 'Good Morning';
    } else if (hour < 17) {
      return 'Good Afternoon';
    } else if (hour < 21) {
      return 'Good Evening';
    } else {
      return 'Good Night';
    }
  };

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadNotes();
      loadLabels();
    }, [loadNotes, loadLabels])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadNotes(), loadLabels()]);
    setRefreshing(false);
  };

  useEffect(() => {
    loadNotes();
    loadLabels();
  }, [loadNotes, loadLabels]);

  useEffect(() => {
    if (labelIdParam !== undefined) {
      setSelectedLabel(labelIdParam);
    }
  }, [labelIdParam]);

  // Determine which notes to display
  let sourceNotes: NoteWithDetails[] = [];
  if (filter === 'favorite') {
    sourceNotes = notes.filter(n => n.favorite);
  } else if (filter === 'archived') {
    sourceNotes = archivedNotes;
  } else if (filter === 'trash') {
    sourceNotes = trashedNotes;
  } else {
    sourceNotes = notes;
  }

  // Filter by label if selected
  if (selectedLabel) {
    sourceNotes = sourceNotes.filter(note =>
      note.labels.some(l => l.id === selectedLabel)
    );
  }

  // Filter by search query
  if (searchQuery.trim().length > 0) {
    const q = searchQuery.toLowerCase();
    sourceNotes = sourceNotes.filter(
      note =>
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q)
    );
  }

  const pinnedNotes = sourceNotes.filter(n => n.pinned && !n.trash);
  const otherNotes = sourceNotes.filter(n => !n.pinned || n.trash);

  const getNoteCardStyle = (color: string) => {
    if (isDark) {
      switch (color) {
        case 'purple': return { bg: '#1E1A3C', border: '#6D28D9', text: '#DDD6FE', accent: '#818CF8' };
        case 'green':  return { bg: '#0D2419', border: '#059669', text: '#A7F3D0', accent: '#34D399' };
        case 'blue':   return { bg: '#0C1F35', border: '#0284C7', text: '#BAE6FD', accent: '#38BDF8' };
        case 'orange': return { bg: '#271900', border: '#D97706', text: '#FDE68A', accent: '#FBBF24' };
        case 'pink':   return { bg: '#2D0A1E', border: '#DB2777', text: '#FBCFE8', accent: '#F472B6' };
        case 'red':    return { bg: '#2D0A0A', border: '#DC2626', text: '#FECACA', accent: '#F87171' };
        case 'teal':   return { bg: '#092323', border: '#0D9488', text: '#99F6E4', accent: '#2DD4BF' };
        default:       return { bg: '#121824', border: '#1E293B', text: '#F8FAFC', accent: '#FB923C' };
      }
    } else {
      switch (color) {
        case 'purple': return { bg: '#EDE9FE', border: '#A78BFA', text: '#4C1D95', accent: '#7C3AED' };
        case 'green':  return { bg: '#D1FAE5', border: '#6EE7B7', text: '#064E3B', accent: '#059669' };
        case 'blue':   return { bg: '#DBEAFE', border: '#93C5FD', text: '#1E3A5F', accent: '#2563EB' };
        case 'orange': return { bg: '#FEF3C7', border: '#FCD34D', text: '#78350F', accent: '#D97706' };
        case 'pink':   return { bg: '#FCE7F3', border: '#F9A8D4', text: '#831843', accent: '#DB2777' };
        case 'red':    return { bg: '#FEE2E2', border: '#FCA5A5', text: '#7F1D1D', accent: '#DC2626' };
        case 'teal':   return { bg: '#CCFBF1', border: '#5EEAD4', text: '#134E4A', accent: '#0D9488' };
        default:       return { bg: '#FFFFFF', border: '#E2E8F0', text: '#0F172A', accent: '#EA580C' };
      }
    }
  };

  const renderNoteCard = (note: NoteWithDetails, index: number, isPinnedCard: boolean = false) => {
    const theme = getNoteCardStyle(note.color);
    const hasImage = !!note.imageUri;

    const cardStyle = [
      ncs.card,
      { borderColor: hasImage ? 'transparent' : theme.border, padding: hasImage ? 0 : 14 },
      isPinnedCard ? { width: width * 0.65, marginRight: 12 } : undefined,
    ];

    const cardContent = (
      <>
        {hasImage && <View style={ncs.imgOverlay} />}
        <View style={ncs.cardRow}>
          <Text
            style={[
              ncs.cardTitle,
              { color: hasImage ? '#FFFFFF' : theme.text },
              isPinnedCard && { fontSize: 14 },
            ]}
            numberOfLines={1}
          >
            {note.title || 'Untitled'}
          </Text>
          {!note.trash && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity onPress={() => togglePin(note.id)} hitSlop={8}>
                <Icon
                  name={note.pinned ? 'pin' : 'pin-outline'}
                  size={18}
                  color={note.pinned ? (hasImage ? '#FFFFFF' : theme.accent) : (hasImage ? 'rgba(255,255,255,0.6)' : (isDark ? '#64748B' : '#94A3B8'))}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  Alert.alert('Permanently Delete', `Are you sure you want to permanently delete "${note.title || 'Untitled'}"? This cannot be undone.`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => deleteNotePermanently(note.id) },
                  ]);
                }}
                hitSlop={8}
              >
                <Icon
                  name="trash-can-outline"
                  size={18}
                  color={hasImage ? 'rgba(255,255,255,0.7)' : (isDark ? '#64748B' : '#94A3B8')}
                />
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={{ height: 88, overflow: 'hidden', marginBottom: 10 }}>
          {renderRichText(note.content, {
            hideMarkers: true,
            isDark,
            selectedFont: note.fontFamily,
            defaultColor: hasImage ? 'rgba(255,255,255,0.85)' : (isDark ? '#94A3B8' : '#64748B'),
          })}
        </View>

        {note.checklist && note.checklist.length > 0 && (
          <View style={{ marginBottom: 10 }}>
            {note.checklist.slice(0, 2).map(item => (
              <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Icon
                  name={item.completed ? 'checkbox-marked-circle-outline' : 'checkbox-blank-circle-outline'}
                  size={14}
                  color={hasImage ? (item.completed ? '#A5B4FC' : 'rgba(255,255,255,0.6)') : (item.completed ? theme.accent : (isDark ? '#64748B' : '#94A3B8'))}
                />
                <Text
                  style={[
                    ncs.checkText,
                    { color: hasImage ? 'rgba(255,255,255,0.8)' : (isDark ? '#94A3B8' : '#64748B') },
                    item.completed && { textDecorationLine: 'line-through', opacity: 0.6 },
                  ]}
                  numberOfLines={1}
                >
                  {item.text}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={[ncs.cardFooter, { borderTopColor: hasImage ? 'rgba(255,255,255,0.15)' : (isDark ? '#94A3B8' : '#E2E8F0') + '20' }]}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', flex: 1 }}>
            {note.labels.map(l => (
              <Text
                key={l.id}
                style={[
                  ncs.labelChip,
                  {
                    color: hasImage ? '#E0E7FF' : theme.accent,
                    backgroundColor: hasImage ? 'rgba(99,102,241,0.35)' : (theme.accent + '18'),
                  },
                ]}
              >
                {l.name}
              </Text>
            ))}
          </View>
          <Text style={[ncs.dateText, { color: hasImage ? 'rgba(255,255,255,0.55)' : (isDark ? '#475569' : '#CBD5E1') }]}>
            {new Date(note.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
          </Text>
        </View>
      </>
    );

    if (hasImage) {
      return (
        <TouchableOpacity
          key={note.id}
          style={[cardStyle, { overflow: 'hidden', backgroundColor: theme.bg }]}
          onPress={() => { if (!note.trash) navigation.navigate('NoteDetails', { noteId: note.id }); }}
          activeOpacity={0.85}
        >
          <ImageBackground
            source={{ uri: note.imageUri! }}
            style={ncs.imageBg}
            imageStyle={{ borderRadius: 14 }}
            blurRadius={4}
          >
            <View style={ncs.imgContentWrap}>
              {cardContent}
            </View>
          </ImageBackground>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={note.id}
        style={[cardStyle, { backgroundColor: theme.bg }]}
        onPress={() => { if (!note.trash) navigation.navigate('NoteDetails', { noteId: note.id }); }}
        activeOpacity={0.8}
      >
        {cardContent}
      </TouchableOpacity>
    );
  };

  const ncs = StyleSheet.create({
    card: {
      borderRadius: 18,
      borderWidth: 1,
      padding: 16,
      marginBottom: 14,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.35 : 0.04,
      shadowRadius: 10,
      elevation: 4,
      width: '100%'
    },
    imgOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 18 },
    imageBg: { width: '100%', borderRadius: 18, overflow: 'hidden' },
    imgContentWrap: { padding: 16, borderRadius: 18, position: 'relative' },
    cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    cardTitle: { fontSize: 15, fontFamily: 'Poppins-Bold', flex: 1, marginRight: 8 },
    cardContent: { fontSize: 13, lineHeight: 20, marginBottom: 10, fontFamily: 'Poppins-Regular' },
    checkText: { fontSize: 12, marginLeft: 6, flex: 1, fontFamily: 'Poppins-Medium' },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingTop: 10, marginTop: 4 },
    labelChip: { fontSize: 10, fontFamily: 'Poppins-SemiBold', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginRight: 4, marginBottom: 2 },
    dateText: { fontSize: 11, fontFamily: 'Poppins-Medium' },
  });

  return (
    <FadeTransitionWrapper style={{ flex: 1 }}>
      <View className="flex-1 bg-[#FFFFF0] dark:bg-[#090D16]">
        {/* Header Panel */}
      <View className="flex-row items-center justify-between px-4 pt-[50px] pb-[15px]">
        {isSearching ? (
          <>
            <TouchableOpacity className="p-1.5" onPress={() => navigation.openDrawer()}>
              <Icon name="menu" size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
            </TouchableOpacity>
            <TextInput
              className="flex-1 h-10 bg-slate-200/50 dark:bg-[#1E293B] rounded-full text-slate-900 dark:text-[#F8FAFC] px-4 mx-3"
              placeholder="Search notes..."
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
              onBlur={() => {
                if (searchQuery === '') setIsSearching(false);
              }}
            />
          </>
        ) : (
          <View className="flex-row items-center">
            <TouchableOpacity className="p-1.5 ml-1" onPress={() => navigation.openDrawer()}>
              <Icon name="menu" size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
            </TouchableOpacity>

            <Image
              source={isDark ? require('../../assets/images/white-logo.png') : require('../../assets/images/logo.png')}
              style={{ width: 120, height: 50 }}
              resizeMode="contain"
            />
            
          </View>
        )}

        <View className="flex-row items-center">
          <TouchableOpacity
            className="p-1.5"
            onPress={() => setIsSearching(!isSearching)}
          >
            <Icon name={isSearching ? 'close' : 'magnify'} size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Greeting Banner */}
      <View className="px-5 py-5">
        <Text className="text-slate-900 dark:text-[#F8FAFC] text-3xl tracking-tight font-poppins-bold">{getGreeting()}👋</Text>
        <Text className="text-slate-500 dark:text-[#94A3B8] text-sm font-poppins mt-1">What's on your mind today?</Text>
      </View>

        {/* Labels Horizontal Slider */}
        <View className="my-2.5">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
            <TouchableOpacity
              className={`px-3.5 py-2 rounded-full mr-2 border ${
                selectedLabel === null
                  ? (isDark ? 'bg-[#7C2D12] border-[#EA580C]' : 'bg-[#EA580C] border-[#EA580C]')
                  : (isDark ? 'bg-[#1E293B] border-transparent' : 'bg-slate-200/50 border-transparent')
              }`}
              onPress={() => setSelectedLabel(null)}
            >
              <Text className={`text-[13px] font-semibold ${selectedLabel === null ? 'text-white' : (isDark ? 'text-[#94A3B8]' : 'text-[#64748B]')}`}>
                All
              </Text>
            </TouchableOpacity>
            {labels.map((l) => (
              <TouchableOpacity
                key={l.id}
                className={`px-3.5 py-2 rounded-full mr-2 border ${
                  selectedLabel === l.id
                    ? (isDark ? 'bg-[#7C2D12] border-[#EA580C]' : 'bg-[#EA580C] border-[#EA580C]')
                    : (isDark ? 'bg-[#1E293B] border-transparent' : 'bg-slate-200/50 border-transparent')
                }`}
                onPress={() => setSelectedLabel(l.id)}
              >
                <Text className={`text-[13px] font-semibold ${selectedLabel === l.id ? 'text-white' : (isDark ? 'text-[#94A3B8]' : 'text-[#64748B]')}`}>
                  {l.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Scrollable Notes List */}
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#EA580C']}
              tintColor={isDark ? '#FB923C' : '#EA580C'}
            />
          }
        >

      {/* Pinned Notes Section */}
      {pinnedNotes.length > 0 && (
        <View className="my-[15px]">
          <View className="flex-row items-center justify-between px-5 mb-3">
            <Text className="text-slate-900 dark:text-[#F8FAFC] text-base font-bold">Pinned Notes</Text>
            <TouchableOpacity>
              <Text className="text-[#EA580C] dark:text-[#FB923C] text-[13px] font-semibold">View all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingLeft: 20, paddingRight: 10 }}
          >
            {pinnedNotes.map((note, index) => renderNoteCard(note, index, true))}
          </ScrollView>
        </View>
      )}

      {/* All Notes / Rest of Notes Section */}
      <View className="mt-[15px]">
        <View className="flex-row items-center justify-between px-5 mb-3">
          <Text className="text-slate-900 dark:text-[#F8FAFC] text-base font-bold">
            {filter === 'favorite' ? 'Favorites' : filter === 'archived' ? 'Archive' : filter === 'trash' ? 'Trash' : 'All Notes'}
          </Text>
          <View className="flex-row items-center bg-slate-200/50 dark:bg-[#1E293B] rounded-lg p-0.5">
            <TouchableOpacity
              className={`p-1.5 rounded-md ${!isGridView ? 'bg-white dark:bg-[#0F172A]' : ''}`}
              onPress={() => setIsGridView(false)}
            >
              <Icon name="format-list-bulleted" size={20} color={!isGridView ? (isDark ? '#FB923C' : '#EA580C') : '#64748B'} />
            </TouchableOpacity>
            <TouchableOpacity
              className={`p-1.5 rounded-md ${isGridView ? 'bg-white dark:bg-[#0F172A]' : ''}`}
              onPress={() => setIsGridView(true)}
            >
              <Icon name="view-grid-outline" size={20} color={isGridView ? (isDark ? '#FB923C' : '#EA580C') : '#64748B'} />
            </TouchableOpacity>
          </View>
        </View>

        {otherNotes.length === 0 ? (
          <View className="items-center justify-center py-[30px]">
            <LottieView
              source={require('../../assets/lottie/Books stack.json')}
              autoPlay
              loop
              style={{ width: 220, height: 220 }}
            />
            <Text className="text-slate-400 dark:text-[#64748B] text-sm mt-1 font-medium">No notes yet — tap + to create one!</Text>
          </View>
        ) : isGridView ? (
          <View className="flex-row px-4 justify-between">
            <View className="w-[48.5%]">
              {otherNotes.filter((_, i) => i % 2 === 0).map((note, idx) => renderNoteCard(note, idx))}
            </View>
            <View className="w-[48.5%]">
              {otherNotes.filter((_, i) => i % 2 !== 0).map((note, idx) => renderNoteCard(note, idx))}
            </View>
          </View>
        ) : (
          <View className="px-4">
            {otherNotes.map((note, idx) => renderNoteCard(note, idx))}
          </View>
        )}
      </View>
      </ScrollView>
      </View>
    </FadeTransitionWrapper>
  );
};

export default Home;
