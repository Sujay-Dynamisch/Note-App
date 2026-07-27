import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Share,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNoteStore } from '../../store/useNoteStore';
import { NoteWithDetails } from '../../models/Note';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useColorScheme } from 'nativewind';
import { renderRichText } from '../../utils/textFormatter';

type NoteDetailsRouteProp = RouteProp<RootStackParamList, 'NoteDetails'>;
type NoteDetailsNavigationProp = StackNavigationProp<RootStackParamList, 'NoteDetails'>;

const NoteDetails: React.FC = () => {
  const navigation = useNavigation<NoteDetailsNavigationProp>();
  const route = useRoute<NoteDetailsRouteProp>();
  const { noteId } = route.params;
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const { notes, loadNotes, updateNote, deleteNotePermanently, toggleFavorite } = useNoteStore();
  const [note, setNote] = useState<NoteWithDetails | null>(null);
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

  useEffect(() => {
    const found = notes.find(n => n.id === noteId);
    if (found) {
      setNote(found);
    } else {
      // If not in active, check archived
      const { archivedNotes, trashedNotes } = useNoteStore.getState();
      const archived = archivedNotes.find(n => n.id === noteId);
      const trashed = trashedNotes.find(n => n.id === noteId);
      setNote(archived || trashed || null);
    }
  }, [noteId, notes]);

  if (!note) {
    return (
      <View className="flex-1 bg-[#FFFFF0] dark:bg-[#090D16] justify-center items-center">
        <Text className="text-slate-500 dark:text-[#94A3B8] text-base mb-5">Note not found.</Text>
        <TouchableOpacity className="bg-[#EA580C] dark:bg-[#FB923C] px-5 py-2.5 rounded-lg" onPress={() => navigation.goBack()}>
          <Text className="text-white font-semibold">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleShare = async () => {
    try {
      const shareContent = `${note.title}\n\n${note.content}\n\n${note.checklist
        .map(item => `[${item.completed ? 'x' : ' '}] ${item.text}`)
        .join('\n')}`;
      await Share.share({ message: shareContent });
    } catch (error) {
      console.error('Error sharing note', error);
    }
  };

  const handleTrash = () => {
    Alert.alert('Permanently Delete', 'Are you sure you want to permanently delete this note? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNotePermanently(note.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const handleToggleChecklist = async (itemId: string) => {
    if (!note) return;
    const updatedChecklist = note.checklist.map(item =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );

    // Update locally and in DB
    const updatedNote = { ...note, checklist: updatedChecklist, updatedAt: new Date().toISOString() };
    setNote(updatedNote);
    await updateNote(updatedNote, note.labels.map(l => l.id), updatedChecklist);
  };

  return (
    <View className="flex-1 bg-[#FFFFF0] dark:bg-[#090D16]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#EA580C']}
            tintColor={isDark ? '#FB923C' : '#EA580C'}
          />
        }
      >
        {/* Cover Photo Backdrop */}
        {note.imageUri ? (
          <View className="w-full h-[250px] relative">
            <Image source={{ uri: note.imageUri }} className="w-full h-full" />
            <View className="absolute top-0 left-0 right-0 bottom-0 bg-[#090D16]/40" />
          </View>
        ) : (
          <View className="h-[60px]" />
        )}

        {/* Floating Headers */}
        <View className="absolute top-[50px] left-4 right-4 flex-row justify-between items-center z-10">
          <TouchableOpacity className="w-10 h-10 rounded-full bg-white/80 dark:bg-slate-900/75 justify-center items-center ml-2 border border-slate-200/50 dark:border-transparent" onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={22} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
          <View className="flex-row">
            <TouchableOpacity className="w-10 h-10 rounded-full bg-white/80 dark:bg-slate-900/75 justify-center items-center ml-2 border border-slate-200/50 dark:border-transparent" onPress={() => toggleFavorite(note.id)}>
              <Icon name={note.favorite ? 'heart' : 'heart-outline'} size={22} color={note.favorite ? '#EC4899' : (isDark ? '#F8FAFC' : '#0F172A')} />
            </TouchableOpacity>
            <TouchableOpacity className="w-10 h-10 rounded-full bg-white/80 dark:bg-slate-900/75 justify-center items-center ml-2 border border-slate-200/50 dark:border-transparent" onPress={handleShare}>
              <Icon name="share-variant-outline" size={22} color={isDark ? '#F8FAFC' : '#0F172A'} />
            </TouchableOpacity>
            <TouchableOpacity className="w-10 h-10 rounded-full bg-white/80 dark:bg-slate-900/75 justify-center items-center ml-2 border border-slate-200/50 dark:border-transparent" onPress={handleTrash}>
              <Icon name="trash-can-outline" size={22} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Body Content */}
        <View className="px-5 pt-5">
          <View className="flex-row flex-wrap mb-2.5">
            {note.labels.map(l => (
              <View key={l.id} className="bg-[#EA580C]/15 dark:bg-[#FB923C]/15 rounded-md px-2.5 py-1 mr-1.5 mb-1.5">
                <Text className="text-[#EA580C] dark:text-[#FB923C] text-xs font-semibold">{l.name}</Text>
              </View>
            ))}
          </View>

          <Text className="text-slate-900 dark:text-[#F8FAFC] text-[28px] font-poppins-bold leading-9 mb-2 tracking-tight">{note.title || 'Untitled'}</Text>
          <Text className="text-slate-400 dark:text-[#64748B] text-xs mb-5">
            Last edited: {new Date(note.updatedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </Text>

          {note.content ? (
            <View style={{ marginBottom: 30 }}>
              {renderRichText(note.content, {
                hideMarkers: true,
                isDark,
                selectedFont: note.fontFamily,
                defaultColor: isDark ? '#94A3B8' : '#334155',
              })}
            </View>
          ) : null}

          {/* Checklist Segment */}
          {note.checklist && note.checklist.length > 0 ? (
            <View className="border-t border-slate-200 dark:border-[#1E293B] pt-5">
              <Text className="text-slate-900 dark:text-[#F8FAFC] text-base font-poppins-bold mb-3.75">Task Progress</Text>
              {note.checklist.map(item => (
                <TouchableOpacity
                  key={item.id}
                  className="flex-row items-center py-2.5 border-b border-slate-100 dark:border-[#121824]"
                  onPress={() => handleToggleChecklist(item.id)}
                  activeOpacity={0.7}
                >
                  <Icon
                    name={item.completed ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                    size={22}
                    color={item.completed ? (isDark ? '#FB923C' : '#EA580C') : (isDark ? '#64748B' : '#94A3B8')}
                  />
                  <Text className={`text-slate-700 dark:text-[#94A3B8] text-sm ml-3 flex-1 font-poppins-medium ${item.completed ? 'line-through text-slate-300 dark:text-[#475569]' : ''}`}>
                    {item.text}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Floating Action Edit Note button */}
      <View className="absolute bottom-[30px] left-0 right-0 items-center z-10">
        <TouchableOpacity
          className="flex-row bg-[#EA580C] dark:bg-[#FB923C] px-[22px] py-3 rounded-full shadow-lg shadow-[#EA580C]/40 dark:shadow-[#FB923C]/40 elevation-8 items-center"
          onPress={() => navigation.navigate('CreateNote', { noteId: note.id })}
        >
          <Icon name="pencil" size={20} color="#FFFFFF" className="mr-2" />
          <Text className="text-white font-poppins-bold text-sm">Edit Note</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default NoteDetails;
