import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNoteStore } from '../../store/useNoteStore';
import { useColorScheme } from 'nativewind';
import { useThemeStore } from '../../store/useThemeStore';
import { NoteWithDetails } from '../../models/Note';
import { RootStackParamList } from '../../navigation/AppNavigator';
import LottieView from 'lottie-react-native';
import { FadeTransitionWrapper } from '../../components/FadeTransitionWrapper';

type NavProp = DrawerNavigationProp<any> & StackNavigationProp<RootStackParamList>;

const NOTE_COLOR_MAP: Record<string, string> = {
  purple: '#4F46E5',
  green: '#10B981',
  blue: '#0EA5E9',
  orange: '#F59E0B',
  slate: '#64748B',
};

const Favourites: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { colorScheme } = useColorScheme();
  const { themeMode } = useThemeStore();
  const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark');

  const { notes, loadNotes, toggleFavorite } = useNoteStore();

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadNotes();
    }, [loadNotes])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotes();
    setRefreshing(false);
  };

  useEffect(() => { loadNotes(); }, [loadNotes]);

  const favoriteNotes = notes.filter(n => n.favorite && !n.trash && !n.archived);

  const bg = isDark ? '#090D16' : '#FFFFF0';
  const cardBg = isDark ? '#121824' : '#FFFFFF';
  const border = isDark ? '#1E293B' : '#E2E8F0';
  const text = isDark ? '#F8FAFC' : '#0F172A';
  const subText = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? '#FB923C' : '#EA580C';

  const handleUnfavorite = (note: NoteWithDetails) => {
    Alert.alert('Remove from Favourites', `Remove "${note.title || 'Untitled'}" from favourites?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', onPress: () => toggleFavorite(note.id) },
    ]);
  };

  return (
    <FadeTransitionWrapper style={{ flex: 1 }}>
      <View style={[styles.container, { backgroundColor: bg }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: border }]}>
          <TouchableOpacity onPress={() => navigation.openDrawer()} style={styles.headerBtn}>
            <Icon name="menu" size={24} color={text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: text }]}>Favourites</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#EA580C']}
              tintColor={isDark ? '#FB923C' : '#EA580C'}
            />
          }
        >
          {favoriteNotes.length === 0 ? (
            <View style={styles.emptyContainer}>
              <LottieView
                source={require('../../assets/lottie/nothing.json')}
                autoPlay
                loop
                style={{ width: 200, height: 200 }}
              />
              <Text style={[styles.emptyText, { color: subText }]}>No favourites yet</Text>
              <Text style={[styles.emptySubText, { color: subText }]}>Tap the ♡ on any note to add it here</Text>
            </View>
          ) : (
            <>
              <Text style={[styles.sectionTitle, { color: subText }]}>{favoriteNotes.length} favourite{favoriteNotes.length !== 1 ? 's' : ''}</Text>
              {favoriteNotes.map(note => {
                const accentColor = NOTE_COLOR_MAP[note.color] || accent;
                return (
                  <TouchableOpacity
                    key={note.id}
                    style={[styles.noteCard, { backgroundColor: cardBg, borderColor: border, borderLeftColor: accentColor }]}
                    activeOpacity={0.75}
                    onPress={() => navigation.navigate('NoteDetails', { noteId: note.id })}
                  >
                    <View style={styles.noteCardTop}>
                      <Text style={[styles.noteTitle, { color: text }]} numberOfLines={1}>
                        {note.title || 'Untitled'}
                      </Text>
                      <TouchableOpacity onPress={() => handleUnfavorite(note)} hitSlop={8}>
                        <Icon name="heart" size={20} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                    {!!note.content && (
                      <Text style={[styles.noteContent, { color: subText }]} numberOfLines={3}>
                        {note.content}
                      </Text>
                    )}
                    <Text style={[styles.noteDate, { color: isDark ? '#475569' : '#CBD5E1' }]}>
                      {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </>
          )}
        </ScrollView>
      </View>
    </FadeTransitionWrapper>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontFamily: 'Poppins-Bold', letterSpacing: 0.3 },
  sectionTitle: { fontSize: 12, fontFamily: 'Poppins-SemiBold', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginTop: 4 },
  noteCard: {
    padding: 16,
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  noteCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  noteTitle: { fontSize: 15, fontFamily: 'Poppins-SemiBold', flex: 1, marginRight: 8 },
  noteContent: { fontSize: 13, fontFamily: 'Poppins-Regular', lineHeight: 20, marginBottom: 8 },
  noteDate: { fontSize: 11, fontFamily: 'Poppins-Regular' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { fontSize: 18, fontFamily: 'Poppins-Bold', marginTop: 8 },
  emptySubText: { fontSize: 13, fontFamily: 'Poppins-Regular', marginTop: 4, textAlign: 'center' },
});

export default Favourites;
