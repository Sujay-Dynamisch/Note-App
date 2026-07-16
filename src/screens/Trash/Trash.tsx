import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useNoteStore } from '../../store/useNoteStore';
import { useColorScheme } from 'nativewind';
import { useThemeStore } from '../../store/useThemeStore';
import { NoteWithDetails } from '../../models/Note';
import LottieView from 'lottie-react-native';
import { FadeTransitionWrapper } from '../../components/FadeTransitionWrapper';

const Trash: React.FC = () => {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { colorScheme } = useColorScheme();
  const { themeMode } = useThemeStore();
  const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark');

  const { trashedNotes, loadNotes, restoreNote, deleteNotePermanently } = useNoteStore();

  useEffect(() => { loadNotes(); }, [loadNotes]);

  const bg = isDark ? '#090D16' : '#FFFFF0';
  const cardBg = isDark ? '#121824' : '#FFFFFF';
  const border = isDark ? '#1E293B' : '#E2E8F0';
  const text = isDark ? '#F8FAFC' : '#0F172A';
  const subText = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? '#FB923C' : '#EA580C';

  const handleRestore = (note: NoteWithDetails) => {
    Alert.alert('Restore Note', `Move "${note.title || 'Untitled'}" back to notes?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restore', onPress: () => restoreNote(note.id) },
    ]);
  };

  const handleDeletePermanently = (note: NoteWithDetails) => {
    Alert.alert('Delete Forever', `Permanently delete "${note.title || 'Untitled'}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteNotePermanently(note.id) },
    ]);
  };

  const handleEmptyTrash = () => {
    if (trashedNotes.length === 0) return;
    Alert.alert('Empty Trash', `Permanently delete all ${trashedNotes.length} note${trashedNotes.length !== 1 ? 's' : ''}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Empty Trash', style: 'destructive', onPress: () => trashedNotes.forEach(n => deleteNotePermanently(n.id)) },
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
          <Text style={[styles.headerTitle, { color: text }]}>Trash</Text>
          {trashedNotes.length > 0 ? (
            <TouchableOpacity onPress={handleEmptyTrash} style={styles.headerBtn}>
              <Icon name="delete-sweep-outline" size={24} color="#EF4444" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 32 }} />
          )}
        </View>

        {trashedNotes.length > 0 && (
          <View style={[styles.warningBanner, { backgroundColor: isDark ? '#2D1515' : '#FEF2F2', borderColor: isDark ? '#7F1D1D' : '#FECACA' }]}>
            <Icon name="information-outline" size={15} color="#EF4444" />
            <Text style={styles.warningText}>Notes in trash will be deleted after 30 days</Text>
          </View>
        )}

        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, paddingTop: 8 }}>
          {trashedNotes.length === 0 ? (
            <View style={styles.emptyContainer}>
              <LottieView
                source={require('../../assets/lottie/nothing.json')}
                autoPlay
                loop
                style={{ width: 200, height: 200 }}
              />
              <Text style={[styles.emptyText, { color: subText }]}>Trash is empty</Text>
              <Text style={[styles.emptySubText, { color: subText }]}>Deleted notes appear here</Text>
            </View>
          ) : (
            <>
              <Text style={[styles.sectionTitle, { color: subText }]}>{trashedNotes.length} deleted note{trashedNotes.length !== 1 ? 's' : ''}</Text>
              {trashedNotes.map(note => (
                <View
                  key={note.id}
                  style={[styles.noteCard, { backgroundColor: cardBg, borderColor: border }]}
                >
                  <Text style={[styles.noteTitle, { color: isDark ? '#94A3B8' : '#64748B' }]} numberOfLines={1}>
                    {note.title || 'Untitled'}
                  </Text>
                  {!!note.content && (
                    <Text style={[styles.noteContent, { color: isDark ? '#475569' : '#CBD5E1' }]} numberOfLines={2}>
                      {note.content}
                    </Text>
                  )}
                  <Text style={[styles.noteDate, { color: isDark ? '#334155' : '#E2E8F0' }]}>
                    Deleted: {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </Text>
                  <View style={[styles.actionRow, { borderTopColor: border }]}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { borderColor: accent }]}
                      onPress={() => handleRestore(note)}
                    >
                      <Icon name="restore" size={16} color={accent} />
                      <Text style={[styles.actionBtnText, { color: accent }]}>Restore</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, { borderColor: '#EF4444' }]}
                      onPress={() => handleDeletePermanently(note)}
                    >
                      <Icon name="delete-forever-outline" size={16} color="#EF4444" />
                      <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>Delete Forever</Text>
                    </TouchableOpacity>
                  </View>
                </View>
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
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  warningText: { fontSize: 12, color: '#EF4444', flex: 1, fontFamily: 'Poppins-Medium' },
  sectionTitle: { fontSize: 12, fontFamily: 'Poppins-SemiBold', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginTop: 4 },
  noteCard: {
    padding: 16,
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 1,
    opacity: 0.85,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  noteTitle: { fontSize: 15, fontFamily: 'Poppins-SemiBold', marginBottom: 4 },
  noteContent: { fontSize: 13, fontFamily: 'Poppins-Regular', lineHeight: 20, marginBottom: 6 },
  noteDate: { fontSize: 11, fontFamily: 'Poppins-Regular', marginBottom: 10 },
  actionRow: { flexDirection: 'row', gap: 8, borderTopWidth: 1, paddingTop: 10 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 8, paddingVertical: 7, gap: 5 },
  actionBtnText: { fontSize: 13, fontFamily: 'Poppins-SemiBold' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { fontSize: 18, fontFamily: 'Poppins-Bold', marginTop: 8 },
  emptySubText: { fontSize: 13, fontFamily: 'Poppins-Regular', marginTop: 4, textAlign: 'center' },
});

export default Trash;
