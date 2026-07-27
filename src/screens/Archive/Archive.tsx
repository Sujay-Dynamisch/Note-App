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

const Archive: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { colorScheme } = useColorScheme();
  const { themeMode } = useThemeStore();
  const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark');

  const { archivedNotes, loadNotes, archiveNote } = useNoteStore();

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

  const bg = isDark ? '#090D16' : '#FFFFF0';
  const cardBg = isDark ? '#121824' : '#FFFFFF';
  const border = isDark ? '#1E293B' : '#E2E8F0';
  const text = isDark ? '#F8FAFC' : '#0F172A';
  const subText = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? '#FB923C' : '#EA580C';

  const handleUnarchive = (note: NoteWithDetails) => {
    Alert.alert('Unarchive Note', `Move "${note.title || 'Untitled'}" back to notes?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unarchive', onPress: () => archiveNote(note.id, false) },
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
          <Text style={[styles.headerTitle, { color: text }]}>Archive</Text>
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
          {archivedNotes.length === 0 ? (
            <View style={styles.emptyContainer}>
              <LottieView
                source={require('../../assets/lottie/Books stack.json')}
                autoPlay
                loop
                style={{ width: 200, height: 200 }}
              />
              <Text style={[styles.emptyText, { color: subText }]}>Archive is empty</Text>
              <Text style={[styles.emptySubText, { color: subText }]}>Archived notes will appear here</Text>
            </View>
          ) : (
            <>
              <Text style={[styles.sectionTitle, { color: subText }]}>{archivedNotes.length} archived note{archivedNotes.length !== 1 ? 's' : ''}</Text>
              {archivedNotes.map(note => (
                <TouchableOpacity
                  key={note.id}
                  style={[styles.noteCard, { backgroundColor: cardBg, borderColor: border }]}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate('NoteDetails', { noteId: note.id })}
                >
                  <View style={styles.noteCardTop}>
                    <View style={[styles.archiveChip, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}>
                      <Icon name="archive-outline" size={12} color={subText} />
                      <Text style={[styles.archiveChipText, { color: subText }]}>Archived</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleUnarchive(note)} hitSlop={8} style={[styles.unarchiveBtn, { borderColor: accent }]}>
                      <Icon name="archive-arrow-up-outline" size={14} color={accent} />
                      <Text style={[styles.unarchiveBtnText, { color: accent }]}>Restore</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.noteTitle, { color: text }]} numberOfLines={1}>
                    {note.title || 'Untitled'}
                  </Text>
                  {!!note.content && (
                    <Text style={[styles.noteContent, { color: subText }]} numberOfLines={2}>
                      {note.content}
                    </Text>
                  )}
                  <Text style={[styles.noteDate, { color: isDark ? '#475569' : '#CBD5E1' }]}>
                    {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </Text>
                </TouchableOpacity>
              ))}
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  noteCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  archiveChip: { flexDirection: 'row', alignItems: 'center', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, gap: 4 },
  archiveChipText: { fontSize: 11, fontFamily: 'Poppins-Medium' },
  unarchiveBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, gap: 4 },
  unarchiveBtnText: { fontSize: 12, fontFamily: 'Poppins-SemiBold' },
  noteTitle: { fontSize: 15, fontFamily: 'Poppins-SemiBold', marginBottom: 4 },
  noteContent: { fontSize: 13, fontFamily: 'Poppins-Regular', lineHeight: 20, marginBottom: 8 },
  noteDate: { fontSize: 11, fontFamily: 'Poppins-Regular' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { fontSize: 18, fontFamily: 'Poppins-Bold', marginTop: 8 },
  emptySubText: { fontSize: 13, fontFamily: 'Poppins-Regular', marginTop: 4, textAlign: 'center' },
});

export default Archive;
