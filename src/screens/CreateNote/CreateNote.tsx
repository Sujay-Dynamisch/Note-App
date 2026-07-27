import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
  PermissionsAndroid,
  Modal,
  FlatList,
  StyleSheet,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNoteStore } from '../../store/useNoteStore';
import { useLabelStore } from '../../store/useLabelStore';
import { Note, ChecklistItem } from '../../models/Note';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useColorScheme } from 'nativewind';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import Voice from '@react-native-voice/voice';
import { renderRichText } from '../../utils/textFormatter';

type CreateNoteRouteProp = RouteProp<RootStackParamList, 'CreateNote'>;
type CreateNoteNavigationProp = StackNavigationProp<RootStackParamList, 'CreateNote'>;

interface EditHistoryState {
  title: string;
  content: string;
  checklist: ChecklistItem[];
}

const NOTE_COLORS = ['purple', 'green', 'blue', 'orange', 'slate'];

const FONT_OPTIONS = [
  { label: 'Poppins', value: 'Poppins-Regular' },
  { label: 'Poppins Medium', value: 'Poppins-Medium' },
  { label: 'Poppins SemiBold', value: 'Poppins-SemiBold' },
  { label: 'Poppins Bold', value: 'Poppins-Bold' },
  { label: 'Poppins Light', value: 'Poppins-Light' },
  { label: 'System', value: undefined },
  { label: 'Monospace', value: 'monospace' },
  { label: 'Serif', value: 'serif' },
];

const CreateNote: React.FC = () => {
  const navigation = useNavigation<CreateNoteNavigationProp>();
  const route = useRoute<CreateNoteRouteProp>();
  const { noteId } = route.params || {};
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const { notes, addNote, updateNote, deleteNotePermanently } = useNoteStore();
  const { labels, addLabel } = useLabelStore();

  const isEditing = !!noteId;

  // Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedColor, setSelectedColor] = useState('purple');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newChecklistItemText, setNewChecklistItemText] = useState('');

  // Undo / Redo Stacks
  const [undoStack, setUndoStack] = useState<EditHistoryState[]>([]);
  const [redoStack, setRedoStack] = useState<EditHistoryState[]>([]);

  // Track if initial load is complete
  const isLoaded = useRef(false);

  // Recording animation & speech state
  const [isRecording, setIsRecording] = useState(false);
  const [speechPartialText, setSpeechPartialText] = useState('');

  // Cursor Selection State
  const [selection, setSelection] = useState({ start: 0, end: 0 });

  // Font picker state
  const [selectedFont, setSelectedFont] = useState<string | undefined>('Poppins-Regular');
  const [showFontPicker, setShowFontPicker] = useState(false);

  // Preview mode toggle
  const [previewMode, setPreviewMode] = useState(false);

  // Voice recognition setup
  useEffect(() => {
    Voice.onSpeechStart = () => {
      setIsRecording(true);
    };
    Voice.onSpeechResults = (e: any) => {
      if (e.value && e.value.length > 0) {
        const transcript = e.value[0];
        pushToHistory(title, content, checklist);
        setContent(prev => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + transcript);
        setSpeechPartialText('');
      }
    };
    Voice.onSpeechPartialResults = (e: any) => {
      if (e.value && e.value.length > 0) {
        setSpeechPartialText(e.value[0]);
      }
    };
    Voice.onSpeechEnd = () => {
      setIsRecording(false);
      setSpeechPartialText('');
    };
    Voice.onSpeechError = (e: any) => {
      setIsRecording(false);
      setSpeechPartialText('');
      console.warn('Voice error:', e);
      const errMsg = e.error?.message || 'Speech recognition failed. Please ensure speech service is enabled.';
      Alert.alert('Voice Recognition', errMsg);
    };
    return () => {
      try {
        Voice.destroy().then(() => Voice.removeAllListeners()).catch(() => {
          Voice.removeAllListeners();
        });
      } catch (err) {
        // ignore
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Runtime Android Permission Helper
  const checkAndroidPermission = async (
    permission: any,
    titleText: string,
    messageText: string
  ): Promise<boolean> => {
    if (Platform.OS !== 'android') return true;
    try {
      const hasPermission = await PermissionsAndroid.check(permission);
      if (hasPermission) return true;

      const status = await PermissionsAndroid.request(permission, {
        title: titleText,
        message: messageText,
        buttonPositive: 'Grant',
        buttonNegative: 'Deny',
      });
      return status === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  // Image Picker - Real Gallery
  const handlePickCoverImageWithPermission = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1200,
        maxHeight: 800,
      });
      if (result.assets && result.assets.length > 0 && result.assets[0].uri) {
        setImageUri(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Image picker error:', err);
    }
  };

  // Camera - Real Camera Capture
  const handleCameraCaptureWithPermission = async () => {
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1200,
        maxHeight: 800,
        saveToPhotos: true,
      });
      if (result.assets && result.assets.length > 0 && result.assets[0].uri) {
        setImageUri(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Camera error:', err);
    }
  };

  // Rich Formatting Helpers
  const applyFormatting = (prefix: string, suffix: string) => {
    pushToHistory(title, content, checklist);
    const start = selection.start;
    const end = selection.end;
    
    let newContent = '';
    if (start !== end) {
      const selectedText = content.substring(start, end);
      newContent = content.substring(0, start) + prefix + selectedText + suffix + content.substring(end);
      setContent(newContent);
    } else {
      newContent = content.substring(0, start) + prefix + suffix + content.substring(start);
      setContent(newContent);
    }
  };

  const handleInsertBulletListLine = () => {
    pushToHistory(title, content, checklist);
    const start = selection.start;
    const lastNewLine = content.lastIndexOf('\n', start - 1);
    const lineStart = lastNewLine === -1 ? 0 : lastNewLine + 1;
    const newContent = content.substring(0, lineStart) + '• ' + content.substring(lineStart);
    setContent(newContent);
  };

  const handleInsertNumberedListLine = () => {
    pushToHistory(title, content, checklist);
    const start = selection.start;
    const lastNewLine = content.lastIndexOf('\n', start - 1);
    const lineStart = lastNewLine === -1 ? 0 : lastNewLine + 1;
    const newContent = content.substring(0, lineStart) + '1. ' + content.substring(lineStart);
    setContent(newContent);
  };

  const handleClearLineFormatting = () => {
    pushToHistory(title, content, checklist);
    const start = selection.start;
    const lastNewLine = content.lastIndexOf('\n', start - 1);
    const lineStart = lastNewLine === -1 ? 0 : lastNewLine + 1;
    const nextNewLine = content.indexOf('\n', start);
    const lineEnd = nextNewLine === -1 ? content.length : nextNewLine;
    
    let line = content.substring(lineStart, lineEnd);
    line = line.replace(/^(• |\d+\.\s+)/, '');
    
    const newContent = content.substring(0, lineStart) + line + content.substring(lineEnd);
    setContent(newContent);
  };

  // List Insertion Helper
  const handleInsertList = () => {
    pushToHistory(title, content, checklist);
    setContent(prev => prev + (prev.endsWith('\n') || prev === '' ? '• ' : '\n• '));
  };

  // Direct Checklist Adding Helper
  const handleAddChecklistDirect = () => {
    Alert.prompt('New Checklist Task', 'Enter task text:', (text) => {
      if (text && text.trim().length > 0) {
        pushToHistory(title, content, checklist);
        const newItem: ChecklistItem = {
          id: Math.random().toString(36).substring(2, 11),
          noteId: noteId || '',
          text: text.trim(),
          completed: false,
        };
        setChecklist(prev => [...prev, newItem]);
      }
    });
  };

  // Rich AI Templates Helper
  const handleAIHelp = () => {
    Alert.alert('AI Structured Templates', 'Inject template format into note content:', [
      {
        text: '📅 Meeting Notes',
        onPress: () => {
          pushToHistory(title, content, checklist);
          setContent(prev => prev + '\n\n📝 **Meeting Minutes**\n- **Date:** ' + new Date().toLocaleDateString() + '\n- **Objective:** \n- **Key Discussion Points:** \n  1. \n  2. \n- **Decisions Made:** \n');
          setChecklist(prev => [
            ...prev,
            { id: Math.random().toString(36).substring(2, 11), noteId: noteId || '', text: 'Finalize meeting deliverables', completed: false },
            { id: Math.random().toString(36).substring(2, 11), noteId: noteId || '', text: 'Share minutes with stakeholders', completed: false }
          ]);
        }
      },
      {
        text: '☀️ Daily Planner',
        onPress: () => {
          pushToHistory(title, content, checklist);
          setContent(prev => prev + '\n\n🎯 **Daily Schedule Planner**\n- **Main Goal:** \n- **Tasks to Complete:** \n- **Notes/Thoughts:** \n');
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  // Voice Recognition - Real Speech-to-Text
  const handleVoiceRecording = async () => {
    if (isRecording) {
      try {
        await Voice.stop();
      } catch (err) {
        console.warn('Voice stop error:', err);
      }
      setIsRecording(false);
      return;
    }

    const granted = await checkAndroidPermission(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      'Microphone Permission Required',
      'JotJoy requires microphone access to dictate and record voice notes.'
    );

    if (!granted) {
      Alert.alert('Permission Denied', 'Microphone permission was denied. You can enable it in Android app settings.');
      return;
    }

    try {
      // Ensure any previous speech session is stopped/destroyed before starting a new one
      try {
        await Voice.stop();
        await Voice.destroy();
      } catch (e) {
        // Ignore cleanup errors
      }

      setIsRecording(true);
      await Voice.start('en-US');
    } catch (err: any) {
      setIsRecording(false);
      console.warn('Voice start error:', err);
      Alert.alert(
        'Voice Error',
        err?.message || 'Unable to start speech recognition. Please ensure Google Speech Recognition service is enabled on your device.'
      );
    }
  };

  // Obsolete local renderMarkdownPreview helper replaced by global renderRichText

  useEffect(() => {
    if (isEditing && !isLoaded.current) {
      const existing = notes.find(n => n.id === noteId);
      if (existing) {
        setTitle(existing.title);
        setContent(existing.content);
        setSelectedColor(existing.color);
        setImageUri(existing.imageUri || null);
        setSelectedLabels(existing.labels.map(l => l.id));
        setChecklist(existing.checklist);
        if (existing.fontFamily) {
          setSelectedFont(existing.fontFamily);
        }
      }
      isLoaded.current = true;
    }
  }, [noteId, notes, isEditing]);

  // Capture history state for Undo/Redo
  const pushToHistory = (_newTitle: string, _newContent: string, _newChecklist: ChecklistItem[]) => {
    if (!isLoaded.current) return;
    setUndoStack(prev => [...prev, { title, content, checklist }]);
    setRedoStack([]); // Clear redo stack on new action
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev, { title, content, checklist }]);

    // Apply previous state
    setTitle(previous.title);
    setContent(previous.content);
    setChecklist(previous.checklist);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));
    setUndoStack(prev => [...prev, { title, content, checklist }]);

    // Apply next state
    setTitle(next.title);
    setContent(next.content);
    setChecklist(next.checklist);
  };

  const handleSave = async () => {
    if (!title.trim() && !content.trim() && checklist.length === 0) {
      navigation.goBack();
      return;
    }

    const noteData: Note = {
      id: noteId || Math.random().toString(36).substring(2, 11),
      title: title.trim(),
      content: content.trim(),
      color: selectedColor,
      pinned: isEditing ? (notes.find(n => n.id === noteId)?.pinned || false) : false,
      favorite: isEditing ? (notes.find(n => n.id === noteId)?.favorite || false) : false,
      archived: isEditing ? (notes.find(n => n.id === noteId)?.archived || false) : false,
      trash: isEditing ? (notes.find(n => n.id === noteId)?.trash || false) : false,
      createdAt: isEditing ? (notes.find(n => n.id === noteId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      reminderAt: isEditing ? (notes.find(n => n.id === noteId)?.reminderAt || null) : null,
      imageUri: imageUri || null,
      fontFamily: selectedFont,
    };

    if (isEditing) {
      await updateNote(noteData, selectedLabels, checklist);
    } else {
      await addNote(noteData, selectedLabels, checklist);
    }

    navigation.goBack();
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabels(prev =>
      prev.includes(labelId) ? prev.filter(id => id !== labelId) : [...prev, labelId]
    );
  };

  const handleAddLabel = () => {
    Alert.prompt('New Tag', 'Enter label name (e.g. #personal):', async (text) => {
      if (text && text.trim().length > 0) {
        const added = await addLabel(text.trim());
        if (added) {
          setSelectedLabels(prev => [...prev, added.id]);
        }
      }
    });
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItemText.trim()) return;
    
    pushToHistory(title, content, checklist);
    
    const newItem: ChecklistItem = {
      id: Math.random().toString(36).substring(2, 11),
      noteId: noteId || '',
      text: newChecklistItemText.trim(),
      completed: false,
    };
    setChecklist(prev => [...prev, newItem]);
    setNewChecklistItemText('');
  };

  const toggleChecklistItem = (itemId: string) => {
    pushToHistory(title, content, checklist);
    setChecklist(prev =>
      prev.map(item => (item.id === itemId ? { ...item, completed: !item.completed } : item))
    );
  };

  const deleteChecklistItem = (itemId: string) => {
    pushToHistory(title, content, checklist);
    setChecklist(prev => prev.filter(item => item.id !== itemId));
  };

  const handleDeleteNote = () => {
    if (!noteId) return;
    Alert.alert('Permanently Delete', 'Are you sure you want to permanently delete this note? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNotePermanently(noteId);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-[#FFFFF0] dark:bg-[#090D16]"
    >
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-[50px] pb-[15px] border-b border-slate-200 dark:border-[#1E293B]">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
          <Text className="text-slate-900 dark:text-[#F8FAFC] text-lg font-bold ml-3">
            {isEditing ? 'Edit Note' : 'Create Note'}
          </Text>
        </View>
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={handleUndo}
            disabled={undoStack.length === 0}
            className={`p-1.5 mr-2 ${undoStack.length === 0 ? 'opacity-30' : ''}`}
          >
            <Icon name="undo" size={22} color={undoStack.length === 0 ? (isDark ? '#475569' : '#CBD5E1') : (isDark ? '#F8FAFC' : '#0F172A')} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleRedo}
            disabled={redoStack.length === 0}
            className={`p-1.5 mr-2 ${redoStack.length === 0 ? 'opacity-30' : ''}`}
          >
            <Icon name="redo" size={22} color={redoStack.length === 0 ? (isDark ? '#475569' : '#CBD5E1') : (isDark ? '#F8FAFC' : '#0F172A')} />
          </TouchableOpacity>
          {isEditing && (
            <TouchableOpacity onPress={handleDeleteNote} className="p-1.5 mr-2">
              <Icon name="trash-can-outline" size={22} color="#EF4444" />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleSave} className="bg-[#EA580C] dark:bg-[#FB923C] rounded-lg p-1.5">
            <Icon name="check" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1">
      {/* Fixed Cover Photo - Stays pinned when keypad/keyboard opens */}
      {imageUri && (
        <View className="w-full h-[160px] px-4 pt-3 pb-1">
          <View className="w-full h-full rounded-xl overflow-hidden relative shadow-sm">
            <Image source={{ uri: imageUri }} className="w-full h-full" resizeMode="cover" />
            <TouchableOpacity className="absolute top-2.5 right-2.5 bg-black/60 rounded-full p-[6px]" onPress={() => setImageUri(null)}>
              <Icon name="close" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}
      

      {/* Scrollable Content Area Below Cover Photo */}
      <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        {/* Note Title Input */}
        <TextInput
          className="text-[24px] font-poppins-bold text-slate-900 dark:text-[#F8FAFC] mb-4 p-0 tracking-tight"
          placeholder="Title"
          placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
          value={title}
          onChangeText={(text) => {
            pushToHistory(text, content, checklist);
            setTitle(text);
          }}
        />

        {/* Tags Selection Stripe */}
        <View className="mb-5">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
            {labels.map((l) => {
              const active = selectedLabels.includes(l.id);
              return (
                <TouchableOpacity
                  key={l.id}
                  className={`px-3 py-1.5 rounded-full mr-2 ${
                    active
                      ? 'bg-orange-50 border border-orange-500 dark:bg-[#7C2D12] dark:border-[#FB923C]'
                      : 'bg-slate-200/50 dark:bg-[#1E293B]'
                  }`}
                  onPress={() => toggleLabel(l.id)}
                >
                  <Text className={`text-xs font-semibold ${active ? 'text-orange-600 dark:text-[#F8FAFC]' : 'text-slate-500 dark:text-[#94A3B8]'}`}>
                    {l.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity className="w-8 h-8 rounded-full bg-[#EA580C]/10 dark:bg-[#FB923C]/10 justify-center items-center" onPress={handleAddLabel}>
              <Icon name="plus" size={16} color={isDark ? '#FB923C' : '#EA580C'} />
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Color Palette Selector */}
        <View className="flex-row items-center mb-5">
          <Text className="text-slate-500 dark:text-[#94A3B8] text-[13px] font-semibold mr-2.5">Color Theme:</Text>
          <View className="flex-row">
            {NOTE_COLORS.map(color => (
              <TouchableOpacity
                key={color}
                className={`w-6 h-6 rounded-full mr-2 border-[1.5px] ${
                  selectedColor === color
                    ? (isDark ? 'border-white scale-[1.15]' : 'border-slate-800 scale-[1.15]')
                    : 'border-transparent'
                }`}
                style={{
                  backgroundColor:
                    color === 'purple' ? '#4F46E5' :
                    color === 'green' ? '#10B981' :
                    color === 'blue' ? '#0EA5E9' :
                    color === 'orange' ? '#F59E0B' : '#64748B'
                }}
                onPress={() => setSelectedColor(color)}
              />
            ))}
          </View>
        </View>

        {/* Note Body - Edit Mode or Full Preview Mode */}
        {previewMode ? (
          <View style={{ minHeight: 180, marginBottom: 20, paddingTop: 4 }}>
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-xs font-semibold text-orange-600 dark:text-[#FB923C] uppercase tracking-wider">
                Full Preview Mode
              </Text>
            </View>
            {content ? renderRichText(content, { hideMarkers: true, isDark, selectedFont }) : (
              <Text style={{ color: isDark ? '#64748B' : '#94A3B8', fontSize: 15, fontFamily: selectedFont }}>Nothing to preview yet...</Text>
            )}
          </View>
        ) : (
          <View className="mb-4">
            <TextInput
              style={{ fontSize: 15, color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 22, minHeight: 150, padding: 0, marginBottom: 10, fontFamily: selectedFont }}
              placeholder="What's on your mind today..."
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              multiline
              textAlignVertical="top"
              value={content}
              onChangeText={(text) => {
                pushToHistory(title, text, checklist);
                setContent(text);
              }}
              onSelectionChange={(event) => setSelection(event.nativeEvent.selection)}
            />

            {/* Live Formatted Result Card (Renders formatted text directly in Edit Mode) */}
            {content.trim().length > 0 && (
              <View className="p-3.5 rounded-xl bg-slate-100/90 dark:bg-[#121824] border border-slate-200 dark:border-[#1E293B] mt-1 mb-2">
                <View className="flex-row items-center justify-between mb-2 pb-1 border-b border-slate-200/60 dark:border-[#1E293B]">
                  <Text className="text-[11px] font-bold text-orange-600 dark:text-[#FB923C] uppercase tracking-wider">
                    ✨ Formatted Preview
                  </Text>
                </View>
                {renderRichText(content, { hideMarkers: true, isDark, selectedFont })}
              </View>
            )}
          </View>
        )}

        {/* Rich Formatting Toolbar - Below content */}
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? '#121824' : '#F1F5F9', borderRadius: 12, padding: 6, marginBottom: 20 }}>
          <TouchableOpacity style={cnStyles.toolBtn} onPress={() => applyFormatting('**', '**')}><Text style={[cnStyles.toolBtnText, { color: isDark ? '#94A3B8' : '#475569', fontWeight: 'bold' }]}>B</Text></TouchableOpacity>
          <TouchableOpacity style={cnStyles.toolBtn} onPress={() => applyFormatting('*', '*')}><Text style={[cnStyles.toolBtnText, { color: isDark ? '#94A3B8' : '#475569', fontStyle: 'italic', fontWeight: 'bold' }]}>I</Text></TouchableOpacity>
          <TouchableOpacity style={cnStyles.toolBtn} onPress={() => applyFormatting('__', '__')}><Text style={[cnStyles.toolBtnText, { color: isDark ? '#94A3B8' : '#475569', fontWeight: 'bold', textDecorationLine: 'underline' }]}>U</Text></TouchableOpacity>
          <View style={{ width: 1, height: 20, backgroundColor: isDark ? '#1E293B' : '#CBD5E1', marginHorizontal: 6 }} />
          <TouchableOpacity style={cnStyles.toolBtn} onPress={handleInsertBulletListLine}><Icon name="format-list-bulleted" size={18} color={isDark ? '#94A3B8' : '#64748B'} /></TouchableOpacity>
          <TouchableOpacity style={cnStyles.toolBtn} onPress={handleInsertNumberedListLine}><Icon name="format-list-numbered" size={18} color={isDark ? '#94A3B8' : '#64748B'} /></TouchableOpacity>
          <TouchableOpacity style={cnStyles.toolBtn} onPress={handleClearLineFormatting}><Icon name="format-align-left" size={18} color={isDark ? '#94A3B8' : '#64748B'} /></TouchableOpacity>
          <View style={{ width: 1, height: 20, backgroundColor: isDark ? '#1E293B' : '#CBD5E1', marginHorizontal: 6 }} />
          <TouchableOpacity style={cnStyles.toolBtn} onPress={() => setShowFontPicker(true)}><Text style={{ color: isDark ? '#FB923C' : '#EA580C', fontWeight: '700', fontSize: 14 }}>Aa</Text></TouchableOpacity>
          <TouchableOpacity style={cnStyles.toolBtn} onPress={() => setPreviewMode(!previewMode)}><Icon name={previewMode ? 'pencil' : 'eye'} size={18} color={previewMode ? '#FB923C' : (isDark ? '#94A3B8' : '#64748B')} /></TouchableOpacity>
        </View>

        {/* Checklist Section with High-Contrast Visible Checkboxes */}
        <View className="border-t border-slate-200 dark:border-[#1E293B] pt-[18px]">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-base font-poppins-bold text-slate-900 dark:text-[#F8FAFC]">Checklist</Text>
            {checklist.length > 0 && (
              <Text className="text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                {checklist.filter(i => i.completed).length} / {checklist.length} completed
              </Text>
            )}
          </View>
          
          {checklist.map((item) => (
            <View key={item.id} className="flex-row items-center justify-between py-2.5 px-3 mb-2 rounded-xl bg-slate-100/70 dark:bg-[#121824] border border-slate-200/60 dark:border-[#1E293B]">
              <TouchableOpacity onPress={() => toggleChecklistItem(item.id)} className="mr-2">
                <Icon
                  name={item.completed ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={24}
                  color={item.completed ? (isDark ? '#FB923C' : '#EA580C') : (isDark ? '#FB923C' : '#EA580C')}
                />
              </TouchableOpacity>
              <Text className={`flex-1 text-slate-900 dark:text-[#F8FAFC] text-sm font-medium ml-1 mr-2 ${item.completed ? 'line-through text-slate-400 dark:text-[#64748B]' : ''}`}>
                {item.text}
              </Text>
              <TouchableOpacity onPress={() => deleteChecklistItem(item.id)}>
                <Icon name="trash-can-outline" size={20} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}

          {/* Add Checklist Item Row with Visible Checkbox Icon */}
          <View className="flex-row items-center mt-2.5 px-3 py-1.5 bg-slate-100 dark:bg-[#121824] rounded-xl border border-dashed border-slate-300 dark:border-[#334155]">
            <Icon name="checkbox-blank-outline" size={22} color={isDark ? '#FB923C' : '#EA580C'} />
            <TextInput
              className="flex-1 h-10 text-slate-900 dark:text-[#F8FAFC] text-sm ml-2.5"
              placeholder="Add checklist item..."
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              value={newChecklistItemText}
              onChangeText={setNewChecklistItemText}
              onSubmitEditing={handleAddChecklistItem}
            />
            <TouchableOpacity className="ml-2.5 p-1.5 bg-[#EA580C] dark:bg-[#FB923C] rounded-lg" onPress={handleAddChecklistItem}>
              <Icon name="plus" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      </View>

      {/* Editor Bottom Bar - Capsule Design */}
      <View
        style={{
          position: 'absolute',
          bottom: 16,
          left: 16,
          right: 16,
          height: 54,
          borderRadius: 27,
          backgroundColor: isDark ? 'rgba(20, 20, 24, 0.95)' : 'rgba(240, 242, 245, 0.95)',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
          flexDirection: 'row',
          justifyContent: 'space-around',
          alignItems: 'center',
          paddingHorizontal: 8,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.3 : 0.08,
          shadowRadius: 8,
          elevation: 10,
        }}
      >
        <TouchableOpacity className="px-3 py-1.5" onPress={handlePickCoverImageWithPermission}>
          <Icon name="image" size={24} color={imageUri ? '#FB923C' : (isDark ? '#94A3B8' : '#64748B')} />
        </TouchableOpacity>
        <TouchableOpacity className="px-3 py-1.5" onPress={handleCameraCaptureWithPermission}>
          <Icon name="camera" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
        </TouchableOpacity>
        <TouchableOpacity className="px-3 py-1.5" onPress={handleInsertList}>
          <Icon name="format-list-bulleted" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
        </TouchableOpacity>
        {/* <TouchableOpacity className="px-3 py-1.5" onPress={handleAddChecklistDirect}>
          <Icon name="checkbox-marked-outline" size={24} color={checklist.length > 0 ? '#FB923C' : (isDark ? '#94A3B8' : '#64748B')} />
        </TouchableOpacity> */}
        <TouchableOpacity className="px-3 py-1.5" onPress={handleAIHelp}>
          <Icon name="creation" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
        </TouchableOpacity>
        <TouchableOpacity className="px-3 py-1.5" onPress={handleVoiceRecording}>
          <Icon name={isRecording ? 'microphone' : 'microphone-outline'} size={24} color={isRecording ? '#EF4444' : (isDark ? '#94A3B8' : '#64748B')} />
        </TouchableOpacity>
      </View>

      {/* Recording Indicator */}
      {isRecording && (
        <View style={{
          position: 'absolute',
          top: 90,
          left: 20,
          right: 20,
          alignItems: 'center',
          zIndex: 100,
        }}>
          <View style={{
            flexDirection: 'column',
            alignItems: 'center',
            backgroundColor: isDark ? '#1E293B' : '#0F172A',
            paddingHorizontal: 18,
            paddingVertical: 12,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: '#EF4444',
            shadowColor: '#EF4444',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 10,
            elevation: 10,
            width: '100%',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#EF4444', marginRight: 8 }} />
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>Listening to your voice...</Text>
              </View>
              <TouchableOpacity onPress={handleVoiceRecording} style={{ backgroundColor: '#EF4444', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 }}>
                <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>Done</Text>
              </TouchableOpacity>
            </View>
            {speechPartialText !== '' && (
              <Text style={{ color: '#94A3B8', fontSize: 13, fontStyle: 'italic', marginTop: 6, textAlign: 'left', width: '100%' }}>
                "{speechPartialText}"
              </Text>
            )}
          </View>
        </View>
      )}

      {/* Font Picker Modal */}
      <Modal
        visible={showFontPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFontPicker(false)}
      >
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}
          activeOpacity={1}
          onPress={() => setShowFontPicker(false)}
        >
          <View style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            paddingTop: 16,
            paddingBottom: 40,
            paddingHorizontal: 20,
            maxHeight: 400,
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ color: isDark ? '#F8FAFC' : '#0F172A', fontSize: 18, fontWeight: '700' }}>Select Font</Text>
              <TouchableOpacity onPress={() => setShowFontPicker(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={FONT_OPTIONS}
              keyExtractor={(item) => item.label}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    marginBottom: 6,
                    backgroundColor: selectedFont === item.value
                      ? (isDark ? '#1E293B' : '#FFF7ED')
                      : 'transparent',
                    borderWidth: selectedFont === item.value ? 1 : 0,
                    borderColor: isDark ? '#FB923C' : '#EA580C',
                  }}
                  onPress={() => {
                    setSelectedFont(item.value);
                    setShowFontPicker(false);
                  }}
                >
                  <Text style={{
                    fontFamily: item.value,
                    fontSize: 16,
                    color: selectedFont === item.value
                      ? (isDark ? '#FB923C' : '#EA580C')
                      : (isDark ? '#CBD5E1' : '#334155'),
                  }}>
                    {item.label}
                  </Text>
                  <Text style={{
                    fontFamily: item.value,
                    fontSize: 13,
                    color: isDark ? '#64748B' : '#94A3B8',
                    marginTop: 2,
                  }}>
                    The quick brown fox jumps over the lazy dog
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
};

export default CreateNote;

const cnStyles = StyleSheet.create({
  toolBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  toolBtnText: {
    fontSize: 16,
  },
});
