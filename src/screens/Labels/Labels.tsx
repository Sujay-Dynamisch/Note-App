import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useLabelStore } from '../../store/useLabelStore';
import { useNoteStore } from '../../store/useNoteStore';
import { useColorScheme } from 'nativewind';
import { useThemeStore } from '../../store/useThemeStore';
import LottieView from 'lottie-react-native';
import { FadeTransitionWrapper } from '../../components/FadeTransitionWrapper';

const Labels: React.FC = () => {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { colorScheme } = useColorScheme();
  const { themeMode } = useThemeStore();
  const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark');

  const { labels, loadLabels, addLabel, deleteLabel } = useLabelStore();
  const { notes, loadNotes } = useNoteStore();

  const [newLabelText, setNewLabelText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadLabels();
      loadNotes();
    }, [loadLabels, loadNotes])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadLabels(), loadNotes()]);
    setRefreshing(false);
  };

  useEffect(() => {
    loadLabels();
    loadNotes();
  }, [loadLabels, loadNotes]);



  const handleAddLabel = async () => {
    const trimmed = newLabelText.trim();
    if (!trimmed) return;
    await addLabel(trimmed);
    setNewLabelText('');
    setIsAdding(false);
  };

  const handleDeleteLabel = (id: string, name: string) => {
    Alert.alert('Delete Label', `Remove label "${name}"? Notes will keep their content.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteLabel(id) },
    ]);
  };

  const bg = isDark ? '#090D16' : '#FFFFF0';
  const cardBg = isDark ? '#121824' : '#FFFFFF';
  const border = isDark ? '#1E293B' : '#E2E8F0';
  const text = isDark ? '#F8FAFC' : '#0F172A';
  const subText = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? '#FB923C' : '#EA580C';

  return (
    <FadeTransitionWrapper style={{ flex: 1 }}>
      <View style={[styles.container, { backgroundColor: bg }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: border }]}>
          <TouchableOpacity onPress={() => navigation.openDrawer()} style={styles.headerBtn}>
            <Icon name="menu" size={24} color={text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: text }]}>Labels</Text>
          <TouchableOpacity onPress={() => setIsAdding(true)} style={styles.headerBtn}>
            <Icon name="plus" size={24} color={accent} />
          </TouchableOpacity>
        </View>

        {/* Add Label Input */}
        {isAdding && (
          <View style={[styles.addBox, { backgroundColor: cardBg, borderColor: accent }]}>
            <Icon name="tag-outline" size={18} color={accent} />
            <TextInput
              style={[styles.addInput, { color: text }]}
              placeholder="Label name (e.g. #work)"
              placeholderTextColor={subText}
              value={newLabelText}
              onChangeText={setNewLabelText}
              autoFocus
              onSubmitEditing={handleAddLabel}
            />
            <TouchableOpacity onPress={handleAddLabel} style={[styles.addConfirmBtn, { backgroundColor: accent }]}>
              <Icon name="check" size={16} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setIsAdding(false); setNewLabelText(''); }} style={styles.addCancelBtn}>
              <Icon name="close" size={16} color={subText} />
            </TouchableOpacity>
          </View>
        )}

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#EA580C']}
              tintColor={isDark ? '#FB923C' : '#EA580C'}
            />
          }
        >
          {labels.length === 0 ? (
            <View style={styles.emptyContainer}>
              <LottieView
                source={require('../../assets/lottie/nothing.json')}
                autoPlay
                loop
                style={{ width: 220, height: 220 }}
              />
              <Text style={[styles.emptyText, { color: text }]}>No labels created</Text>
              <Text style={[styles.emptySubText, { color: subText }]}>Organize your notes using labels.</Text>
            </View>
          ) : (
            <>
              <Text style={[styles.sectionTitle, { color: subText }]}>All Labels ({labels.length})</Text>
              {labels.map(label => {
                const noteCount = notes.filter(n => n.labelId === label.id && !n.trash && !n.archived).length;
                return (
                  <TouchableOpacity
                    key={label.id}
                    style={[styles.labelCard, { backgroundColor: cardBg, borderColor: border }]}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('NotesTab', { screen: 'HomeTab', params: { labelId: label.id } })}
                  >
                    <View style={[styles.labelIconWrap, { backgroundColor: isDark ? '#7C2D12' : '#FFEDD5' }]}>
                      <Icon name="tag" size={20} color={accent} />
                    </View>
                    <View style={styles.labelInfo}>
                      <Text style={[styles.labelName, { color: text }]}>{label.name}</Text>
                      <Text style={[styles.labelCount, { color: subText }]}>
                        {noteCount} note{noteCount !== 1 ? 's' : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteLabel(label.id, label.name)}
                      hitSlop={10}
                      style={styles.deleteBtn}
                    >
                      <Icon name="delete-outline" size={20} color={isDark ? '#475569' : '#CBD5E1'} />
                    </TouchableOpacity>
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
  addBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  addInput: { flex: 1, fontSize: 15, fontFamily: 'Poppins-Regular', paddingVertical: 4 },
  addConfirmBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  addCancelBtn: { padding: 4 },
  sectionTitle: { fontSize: 12, fontFamily: 'Poppins-SemiBold', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginTop: 4 },
  labelCard: {
    flexDirection: 'row',
    alignItems: 'center',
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
  labelIconWrap: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  labelInfo: { flex: 1 },
  labelName: { fontSize: 15, fontFamily: 'Poppins-SemiBold' },
  labelCount: { fontSize: 12, marginTop: 2, fontFamily: 'Poppins-Regular' },
  deleteBtn: { padding: 4 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { fontSize: 18, fontFamily: 'Poppins-Bold', marginTop: 8 },
  emptySubText: { fontSize: 13, fontFamily: 'Poppins-Regular', marginTop: 4 },
});

export default Labels;
