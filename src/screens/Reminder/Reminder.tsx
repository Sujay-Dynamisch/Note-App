import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  StyleSheet,
  Animated,
  Alert,
  Platform,
  KeyboardAvoidingView,
  DeviceEventEmitter,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useReminderStore } from '../../store/useReminderStore';
import { useNoteStore } from '../../store/useNoteStore';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useColorScheme } from 'nativewind';
import { useThemeStore } from '../../store/useThemeStore';
import LottieView from 'lottie-react-native';
import { Reminder } from '../../models/Note';
import { FadeTransitionWrapper } from '../../components/FadeTransitionWrapper';

// ─── Types ───────────────────────────────────────────────────────────────────
interface DayStripe {
  dayName: string;
  dayNum: number;
  dateStr: string;
  rawDate: Date;
}

const SNOOZE_OPTIONS = [5, 10, 15, 30];

// ─── Component ───────────────────────────────────────────────────────────────
const ReminderScreen: React.FC = () => {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { colorScheme } = useColorScheme();
  const { themeMode } = useThemeStore();
  const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark');

  const { reminders, loadReminders, addReminder, toggleReminderComplete, deleteReminder } =
    useReminderStore();
  const { notes, loadNotes } = useNoteStore();

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadReminders();
      loadNotes();
    }, [loadReminders, loadNotes])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadReminders(), loadNotes()]);
    setRefreshing(false);
  };

  // ── calendar stripe ──
  const [selectedDateStr, setSelectedDateStr] = useState('');
  const [weeklyStripe, setWeeklyStripe] = useState<DayStripe[]>([]);

  // ── modal ──
  const [modalVisible, setModalVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(600)).current;

  // ── form state ──
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDesc, setReminderDesc] = useState('');
  const [alarmDate, setAlarmDate] = useState(new Date());
  const [showAlarmPicker, setShowAlarmPicker] = useState(false);
  const [alarmPickerMode, setAlarmPickerMode] = useState<'date' | 'time'>('date');
  const [deadlineEnabled, setDeadlineEnabled] = useState(false);
  const [deadlineDate, setDeadlineDate] = useState(new Date());
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [deadlinePickerMode, setDeadlinePickerMode] = useState<'date' | 'time'>('date');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrateEnabled, setVibrateEnabled] = useState(true);
  const [snoozeMinutes, setSnoozeMinutes] = useState(10);

  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    loadReminders();
    loadNotes();
    generateWeeklyStripe();

    const sub = DeviceEventEmitter.addListener('onReminderFabPress', () => {
      openModal();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes]);

  const handleAlarmChange = (event: any, selectedDate?: Date) => {
    setShowAlarmPicker(false);
    if (event.type === 'dismissed') {
      return;
    }
    if (selectedDate) {
      const newDate = new Date(alarmDate);
      if (alarmPickerMode === 'date') {
        newDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      } else {
        newDate.setHours(selectedDate.getHours());
        newDate.setMinutes(selectedDate.getMinutes());
      }
      setAlarmDate(newDate);
    }
  };

  const handleDeadlineChange = (event: any, selectedDate?: Date) => {
    setShowDeadlinePicker(false);
    if (event.type === 'dismissed') {
      return;
    }
    if (selectedDate) {
      const newDate = new Date(deadlineDate);
      if (deadlinePickerMode === 'date') {
        newDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      } else {
        newDate.setHours(selectedDate.getHours());
        newDate.setMinutes(selectedDate.getMinutes());
      }
      setDeadlineDate(newDate);
    }
  };

  const openAndroidAlarmPicker = (mode: 'date' | 'time') => {
    DateTimePickerAndroid.open({
      value: alarmDate,
      onChange: (event: any, selectedDate?: Date) => {
        if (event.type === 'set' && selectedDate) {
          const newDate = new Date(alarmDate);
          if (mode === 'date') {
            newDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
          } else {
            newDate.setHours(selectedDate.getHours());
            newDate.setMinutes(selectedDate.getMinutes());
          }
          setAlarmDate(newDate);
        }
      },
      mode: mode,
      is24Hour: false,
    });
  };

  const openAndroidDeadlinePicker = (mode: 'date' | 'time') => {
    DateTimePickerAndroid.open({
      value: deadlineDate,
      onChange: (event: any, selectedDate?: Date) => {
        if (event.type === 'set' && selectedDate) {
          const newDate = new Date(deadlineDate);
          if (mode === 'date') {
            newDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
          } else {
            newDate.setHours(selectedDate.getHours());
            newDate.setMinutes(selectedDate.getMinutes());
          }
          setDeadlineDate(newDate);
        }
      },
      mode: mode,
      is24Hour: false,
    });
  };

  const generateWeeklyStripe = () => {
    const today = new Date();
    const stripe: DayStripe[] = [];
    const currentDay = today.getDay();
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 0; i < 7; i++) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      stripe.push({ dayName: days[date.getDay()], dayNum: date.getDate(), dateStr, rawDate: date });
    }
    setWeeklyStripe(stripe);
    const todayStr = today.toISOString().split('T')[0];
    const exists = stripe.find(d => d.dateStr === todayStr);
    setSelectedDateStr(exists ? todayStr : stripe[0].dateStr);
  };

  const filteredReminders = reminders.filter(r => {
    const rDate = new Date(r.time).toISOString().split('T')[0];
    return rDate === selectedDateStr;
  });

  // ─── Modal open/close ────────────────────────────────────────────────────
  const openModal = () => {
    // reset form
    setSelectedNoteId(notes.length > 0 ? notes[0].id : null);
    const d = new Date();
    d.setMinutes(d.getMinutes() + 5);
    setAlarmDate(d);
    setReminderTitle('');
    setReminderDesc('');
    setDeadlineEnabled(false);
    setDeadlineDate(new Date());
    setSoundEnabled(true);
    setVibrateEnabled(true);
    setSnoozeMinutes(10);
    setModalVisible(true);
  };

  const closeModal = () => {
    Animated.timing(slideAnim, { toValue: 600, duration: 250, useNativeDriver: true }).start(() =>
      setModalVisible(false),
    );
  };

  // ─── Save reminder ───────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!selectedNoteId) {
      Alert.alert('No Note Selected', 'Please select a note to attach this reminder to.');
      return;
    }
    const title = reminderTitle.trim() || (notes.find(n => n.id === selectedNoteId)?.title ?? 'Reminder');

    try {
      await addReminder({
        noteId: selectedNoteId,
        title,
        description: reminderDesc.trim(),
        time: alarmDate.toISOString(),
        deadline: deadlineEnabled ? deadlineDate.toISOString() : null,
        sound: soundEnabled,
        vibrate: vibrateEnabled,
        snoozeMinutes,
      });
      closeModal();
      Alert.alert(
        '✅ Reminder Set',
        `"${title}" scheduled for ${alarmDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${alarmDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}`,
      );
    } catch (err: any) {
      console.error(err);
      Alert.alert(
        'Reminder Error',
        'Unable to set reminder. If you recently updated the app, please perform a full reload (restart Metro or rebuild the app) to apply database schema updates.\n\nDetails: ' + (err?.message || err)
      );
    }
  };

  // ─── Long press delete ───────────────────────────────────────────────────
  const handleLongPress = (id: string) => {
    Alert.alert('Delete Reminder', 'Remove this reminder?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteReminder(id) },
    ]);
  };

  // ─── Theme colours ───────────────────────────────────────────────────────
  const bg = isDark ? '#090D16' : '#FFFFF0';
  const surface = isDark ? '#121824' : '#FFFFFF';
  const border = isDark ? '#1E293B' : '#E2E8F0';
  const text = isDark ? '#F8FAFC' : '#0F172A';
  const subText = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? '#FB923C' : '#EA580C';
  const inputBg = isDark ? '#1E293B' : '#F1F5F9';

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <FadeTransitionWrapper style={{ flex: 1 }}>
      <View style={[s.container, { backgroundColor: bg }]}>
        {/* ── Header ── */}
        <View style={[s.header, { borderBottomColor: border }]}>
          <TouchableOpacity onPress={() => navigation.openDrawer()} style={s.iconBtn}>
            <Icon name="menu" size={24} color={text} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: text }]}>Reminders</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* ── Weekly Stripe ── */}
        <View style={s.stripeRow}>
          {weeklyStripe.map(day => {
            const sel = day.dateStr === selectedDateStr;
            return (
              <TouchableOpacity
                key={day.dateStr}
                style={[s.dayChip, { backgroundColor: sel ? accent : (isDark ? '#1E293B' : '#E2E8F0') }]}
                onPress={() => setSelectedDateStr(day.dateStr)}
              >
                <Text style={[s.dayName, { color: sel ? '#FFFFFF' : subText }]}>{day.dayName}</Text>
                <Text style={[s.dayNum, { color: sel ? '#FFFFFF' : text }]}>{day.dayNum}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Reminder List ── */}
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#EA580C']}
              tintColor={isDark ? '#FB923C' : '#EA580C'}
            />
          }
        >
          {filteredReminders.length === 0 ? (
            <View style={s.emptyBox}>
              <LottieView
                source={require('../../assets/lottie/nothing.json')}
                autoPlay
                loop
                style={{ width: 300, height: 320 }}
              />
              <Text style={[s.emptyText, { color: subText }]}>No reminders for this day</Text>
            </View>
          ) : (
            filteredReminders.map(reminder => <ReminderCard key={reminder.id} reminder={reminder} isDark={isDark} accent={accent} surface={surface} border={border} text={text} subText={subText} onToggle={toggleReminderComplete} onLongPress={handleLongPress} />)
          )}
        </ScrollView>

        {/* ── FAB hidden (handled by CustomTabBar) ── */}

        {/* ── Add Reminder Modal ── */}
        <Modal
          visible={modalVisible}
          transparent
          animationType="none"
          onRequestClose={closeModal}
          onShow={() => {
            slideAnim.setValue(600);
            Animated.spring(slideAnim, {
              toValue: 0,
              useNativeDriver: true,
              tension: 50,
              friction: 10,
            }).start();
          }}
        >
          {Platform.OS === 'ios' && showAlarmPicker && (
            <DateTimePicker
              value={alarmDate}
              mode={alarmPickerMode}
              is24Hour={false}
              display="default"
              onChange={handleAlarmChange}
            />
          )}
          {Platform.OS === 'ios' && showDeadlinePicker && (
            <DateTimePicker
              value={deadlineDate}
              mode={deadlinePickerMode}
              is24Hour={false}
              display="default"
              onChange={handleDeadlineChange}
            />
          )}
          <View style={s.modalContainer}>
            <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={closeModal} />
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ width: '100%', justifyContent: 'flex-end' }}
            >
              <Animated.View style={[s.sheet, { backgroundColor: surface, transform: [{ translateY: slideAnim }] }]}>
                {/* Modal Header */}
                <View style={[s.sheetHeader, { borderBottomColor: border }]}>
                  <Text style={[s.sheetTitle, { color: text }]}>New Reminder</Text>
                  <TouchableOpacity onPress={closeModal} hitSlop={10}>
                    <Icon name="close" size={22} color={subText} />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 50 }}>
                  {/* ── Note Picker ── */}
                  <Text style={[s.sectionLabel, { color: subText }]}>ATTACH TO NOTE</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
                    {notes.map(note => (
                      <TouchableOpacity
                        key={note.id}
                        style={[s.noteChip, {
                          backgroundColor: selectedNoteId === note.id ? accent : inputBg,
                          borderColor: selectedNoteId === note.id ? accent : border,
                        }]}
                        onPress={() => {
                          setSelectedNoteId(note.id);
                          if (!reminderTitle) setReminderTitle(note.title || '');
                        }}
                      >
                        <Icon name="file-document-outline" size={14} color={selectedNoteId === note.id ? '#FFFFFF' : subText} />
                        <Text style={[s.noteChipText, { color: selectedNoteId === note.id ? '#FFFFFF' : text }]} numberOfLines={1}>
                          {note.title || 'Untitled'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {/* ── Title ── */}
                  <Text style={[s.sectionLabel, { color: subText }]}>TITLE</Text>
                  <TextInput
                    style={[s.input, { backgroundColor: inputBg, color: text, borderColor: border }]}
                    placeholder="Reminder title…"
                    placeholderTextColor={subText}
                    value={reminderTitle}
                    onChangeText={setReminderTitle}
                  />

                  {/* ── Description ── */}
                  <Text style={[s.sectionLabel, { color: subText }]}>DESCRIPTION (optional)</Text>
                  <TextInput
                    style={[s.input, s.inputMulti, { backgroundColor: inputBg, color: text, borderColor: border }]}
                    placeholder="Add details…"
                    placeholderTextColor={subText}
                    value={reminderDesc}
                    onChangeText={setReminderDesc}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />

                  {/* ── Alarm Date/Time ── */}
                  <Text style={[s.sectionLabel, { color: subText }]}>ALARM DATE & TIME</Text>
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                    <TouchableOpacity
                      style={[s.dateRow, { flex: 1, backgroundColor: inputBg, borderColor: border, marginBottom: 0 }]}
                      onPress={() => {
                        if (Platform.OS === 'android') {
                          openAndroidAlarmPicker('date');
                        } else {
                          setAlarmPickerMode('date');
                          setShowAlarmPicker(true);
                        }
                      }}
                    >
                      <Icon name="calendar" size={18} color={accent} />
                      <Text style={[s.dateText, { color: text }]} numberOfLines={1}>
                        {alarmDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[s.dateRow, { flex: 1, backgroundColor: inputBg, borderColor: border, marginBottom: 0 }]}
                      onPress={() => {
                        if (Platform.OS === 'android') {
                          openAndroidAlarmPicker('time');
                        } else {
                          setAlarmPickerMode('time');
                          setShowAlarmPicker(true);
                        }
                      }}
                    >
                      <Icon name="clock-outline" size={18} color={accent} />
                      <Text style={[s.dateText, { color: text }]} numberOfLines={1}>
                        {alarmDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* ── Event Deadline ── */}
                  <View style={s.toggleRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Icon name="flag-outline" size={20} color={accent} />
                      <Text style={[s.toggleLabel, { color: text }]}>Event Deadline</Text>
                    </View>
                    <Switch
                      value={deadlineEnabled}
                      onValueChange={setDeadlineEnabled}
                      trackColor={{ false: border, true: accent }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                  {deadlineEnabled && (
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: -4, marginBottom: 16 }}>
                      <TouchableOpacity
                        style={[s.dateRow, { flex: 1, backgroundColor: inputBg, borderColor: border, marginBottom: 0 }]}
                        onPress={() => {
                          if (Platform.OS === 'android') {
                            openAndroidDeadlinePicker('date');
                          } else {
                            setDeadlinePickerMode('date');
                            setShowDeadlinePicker(true);
                          }
                        }}
                      >
                        <Icon name="calendar" size={18} color="#EF4444" />
                        <Text style={[s.dateText, { color: '#EF4444' }]} numberOfLines={1}>
                          {deadlineDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[s.dateRow, { flex: 1, backgroundColor: inputBg, borderColor: border, marginBottom: 0 }]}
                        onPress={() => {
                          if (Platform.OS === 'android') {
                            openAndroidDeadlinePicker('time');
                          } else {
                            setDeadlinePickerMode('time');
                            setShowDeadlinePicker(true);
                          }
                        }}
                      >
                        <Icon name="clock-outline" size={18} color="#EF4444" />
                        <Text style={[s.dateText, { color: '#EF4444' }]} numberOfLines={1}>
                          {deadlineDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* ── Sound ── */}
                  <View style={[s.toggleRow, { borderTopWidth: 1, borderTopColor: border }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Icon name={soundEnabled ? 'volume-high' : 'volume-off'} size={20} color={accent} />
                      <Text style={[s.toggleLabel, { color: text }]}>Sound</Text>
                    </View>
                    <Switch
                      value={soundEnabled}
                      onValueChange={setSoundEnabled}
                      trackColor={{ false: border, true: accent }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  {/* ── Vibration ── */}
                  <View style={s.toggleRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Icon name="vibrate" size={20} color={accent} />
                      <Text style={[s.toggleLabel, { color: text }]}>Vibration</Text>
                    </View>
                    <Switch
                      value={vibrateEnabled}
                      onValueChange={setVibrateEnabled}
                      trackColor={{ false: border, true: accent }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  {/* ── Snooze ── */}
                  <Text style={[s.sectionLabel, { color: subText }]}>SNOOZE DURATION</Text>
                  <View style={s.snoozeRow}>
                    {SNOOZE_OPTIONS.map(min => (
                      <TouchableOpacity
                        key={min}
                        style={[s.snoozeChip, {
                          backgroundColor: snoozeMinutes === min ? accent : inputBg,
                          borderColor: snoozeMinutes === min ? accent : border,
                        }]}
                        onPress={() => setSnoozeMinutes(min)}
                      >
                        <Text style={[s.snoozeText, { color: snoozeMinutes === min ? '#FFFFFF' : subText }]}>
                          {min}m
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* ── Save ── */}
                  <TouchableOpacity style={[s.saveBtn, { backgroundColor: accent }]} onPress={handleSave} activeOpacity={0.85}>
                    <Icon name="bell-plus-outline" size={20} color="#FFFFFF" />
                    <Text style={s.saveBtnText}>Set Reminder</Text>
                  </TouchableOpacity>
                </ScrollView>
              </Animated.View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </View>
    </FadeTransitionWrapper>
  );
};

// ─── Reminder Card ───────────────────────────────────────────────────────────
const ReminderCard: React.FC<{
  reminder: Reminder;
  isDark: boolean;
  accent: string;
  surface: string;
  border: string;
  text: string;
  subText: string;
  onToggle: (id: string) => void;
  onLongPress: (id: string) => void;
}> = ({ reminder, isDark, accent, surface, border, text, subText, onToggle, onLongPress }) => {
  const time = new Date(reminder.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = new Date(reminder.time).toLocaleDateString([], { month: 'short', day: 'numeric' });

  return (
    <TouchableOpacity
      style={[s.card, { backgroundColor: surface, borderColor: border, opacity: reminder.completed ? 0.55 : 1 }]}
      onLongPress={() => onLongPress(reminder.id)}
      activeOpacity={0.8}
    >
      {/* Left time badge */}
      <View style={[s.timeBadge, { backgroundColor: reminder.completed ? (isDark ? '#1E293B' : '#F1F5F9') : (isDark ? '#1E1A3C' : '#EEF2FF') }]}>
        <Text style={[s.timeBadgeTime, { color: reminder.completed ? subText : accent }]}>{time}</Text>
        <Text style={[s.timeBadgeDate, { color: subText }]}>{dateStr}</Text>
      </View>

      {/* Content */}
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={[s.cardTitle, { color: text, textDecorationLine: reminder.completed ? 'line-through' : 'none' }]} numberOfLines={1}>
          {reminder.title}
        </Text>
        {!!reminder.description && (
          <Text style={[s.cardDesc, { color: subText }]} numberOfLines={2}>
            {reminder.description}
          </Text>
        )}
        {/* chips row */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
          {reminder.sound && <Chip icon="volume-high" label="Sound" accent={accent} isDark={isDark} />}
          {reminder.vibrate && <Chip icon="vibrate" label="Vibrate" accent={accent} isDark={isDark} />}
          <Chip icon="alarm-snooze" label={`Snooze ${reminder.snoozeMinutes}m`} accent={accent} isDark={isDark} />
          {reminder.deadline && (
            <Chip icon="flag" label={new Date(reminder.deadline).toLocaleDateString([], { month: 'short', day: 'numeric' })} accent="#EF4444" isDark={isDark} red />
          )}
        </View>
      </View>

      {/* Toggle button */}
      <TouchableOpacity onPress={() => onToggle(reminder.id)} style={s.toggleBtn} hitSlop={8}>
        <Icon
          name={reminder.completed ? 'bell-off-outline' : 'bell-ring-outline'}
          size={22}
          color={reminder.completed ? subText : '#F59E0B'}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const Chip: React.FC<{ icon: string; label: string; accent: string; isDark: boolean; red?: boolean }> = ({ icon, label, accent, isDark, red }) => (
  <View style={[s.chip, { backgroundColor: red ? '#EF444420' : (isDark ? '#1E293B' : '#F1F5F9') }]}>
    <Icon name={icon} size={10} color={red ? '#EF4444' : accent} />
    <Text style={[s.chipText, { color: red ? '#EF4444' : accent }]}>{label}</Text>
  </View>
);

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 14, borderBottomWidth: 1 },
  iconBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontFamily: 'Poppins-Bold', letterSpacing: 0.3 },
  stripeRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 10, paddingVertical: 14 },
  dayChip: { alignItems: 'center', paddingVertical: 10, paddingHorizontal: 10, borderRadius: 14, minWidth: 44 },
  dayName: { fontSize: 10, fontFamily: 'Poppins-SemiBold', marginBottom: 3 },
  dayNum: { fontSize: 16, fontFamily: 'Poppins-Bold' },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingTop: 20 },
  emptyText: { fontSize: 14, fontFamily: 'Poppins-Medium', marginTop: 4 },
  fab: { position: 'absolute', bottom: 90, right: 20, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', elevation: 8 },
  // Card
  card: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    padding: 16, 
    borderRadius: 20, 
    marginBottom: 12, 
    borderWidth: 1, 
    shadowColor: '#000000', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.04, 
    shadowRadius: 8, 
    elevation: 3 
  },
  timeBadge: { width: 64, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  timeBadgeTime: { fontSize: 15, fontFamily: 'Poppins-Bold' },
  timeBadgeDate: { fontSize: 10, marginTop: 2, fontFamily: 'Poppins-Medium' },
  cardTitle: { fontSize: 15, fontFamily: 'Poppins-Bold' },
  cardDesc: { fontSize: 12, lineHeight: 18, marginTop: 3, fontFamily: 'Poppins-Regular' },
  toggleBtn: { padding: 4, marginLeft: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, gap: 3 },
  chipText: { fontSize: 10, fontFamily: 'Poppins-SemiBold' },
  // Modal / Sheet
  modalContainer: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 20, maxHeight: '88%' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 14, borderBottomWidth: 1, marginBottom: 16 },
  sheetTitle: { fontSize: 18, fontFamily: 'Poppins-Bold' },
  sectionLabel: { fontSize: 11, fontFamily: 'Poppins-Bold', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8, marginTop: 4 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, marginBottom: 16, fontFamily: 'Poppins-Regular' },
  inputMulti: { height: 80, paddingTop: 10, fontFamily: 'Poppins-Regular' },
  dateRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 16, gap: 10 },
  dateText: { flex: 1, fontSize: 15, fontFamily: 'Poppins-Medium' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, marginBottom: 4 },
  toggleLabel: { fontSize: 15, fontFamily: 'Poppins-Medium' },
  snoozeRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  snoozeChip: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  snoozeText: { fontSize: 14, fontFamily: 'Poppins-Bold' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingVertical: 15, gap: 8, marginTop: 6 },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontFamily: 'Poppins-Bold' },
  noteChip: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, gap: 5, maxWidth: 150 },
  noteChipText: { fontSize: 13, fontFamily: 'Poppins-Medium' },
});

export default ReminderScreen;
