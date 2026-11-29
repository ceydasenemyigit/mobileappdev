import React from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, Pencil, Quote, Star, Trash2, X } from 'lucide-react-native';

import { MediaCover } from '@/components/MediaCover';
import { formatDisplayDate } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { MediaItem } from '@/types';

interface MediaDetailModalProps {
  item: MediaItem | null;
  onClose: () => void;
  onEdit: (item: MediaItem) => void;
  onDelete: (id: number) => Promise<void>;
}

export function MediaDetailModal({ item, onClose, onEdit, onDelete }: MediaDetailModalProps) {
  const { colors, fontPixel } = useAppTheme();

  if (!item) {
    return null;
  }

  const typeBadge =
    item.type === 'book' ? 'BOOK' : item.type === 'series' ? 'SERIES' : 'MOVIE';

  const handleDelete = () => {
    Alert.alert('Remove from Shelf', `Delete "${item.title}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await onDelete(item.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal
      visible={Boolean(item)}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surface, borderBottomColor: colors.pixelBorder },
          ]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={[
              styles.squareBtn,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
            ]}
          >
            <X size={18} color={colors.textPrimary} />
          </Pressable>

          <Text style={[styles.kicker, { color: colors.accent, fontFamily: fontPixel }]}>
            {typeBadge}
          </Text>

          <Pressable
            onPress={() => {
              onClose();
              onEdit(item);
            }}
            style={[
              styles.editBtn,
              { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
            ]}
          >
            <Pencil size={13} color={colors.textOnLight} strokeWidth={2.2} />
            <Text style={[styles.editText, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              Edit
            </Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.coverShowcase}>
            <View
              style={[
                styles.coverFrame,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <MediaCover
                coverUri={item.cover_uri}
                title={item.title}
                creator={item.creator}
                type={item.type}
                height={240}
              />
            </View>
          </View>

          <Text style={[styles.title, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
            {item.title}
          </Text>
          <Text style={[styles.creator, { color: colors.textSecondary }]}>{item.creator}</Text>

          <View style={styles.metaRow}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={17}
                  color={n <= item.rating ? colors.accentGold : colors.surfaceElevated}
                  fill={n <= item.rating ? colors.accentGold : 'transparent'}
                />
              ))}
            </View>
            <View style={styles.dateRow}>
              <Calendar size={13} color={colors.accent} />
              <Text style={[styles.dateText, { color: colors.textPrimary, fontFamily: fontPixel }]}>
                {formatDisplayDate(item.completed_date)}
              </Text>
            </View>
          </View>

          {item.favorite_quote ? (
            <View
              style={[
                styles.quoteCard,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <View style={styles.quoteHeader}>
                <Quote size={13} color={colors.textOnLight} strokeWidth={2.2} />
                <Text
                  style={[styles.quoteLabel, { color: colors.textOnLight, fontFamily: fontPixel }]}
                >
                  FAVORITE QUOTE
                </Text>
              </View>
              <Text style={[styles.quoteBody, { color: colors.textOnLight }]}>
                “{item.favorite_quote}”
              </Text>
            </View>
          ) : null}

          {item.notes ? (
            <View
              style={[
                styles.notesCard,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Text
                style={[styles.notesLabel, { color: colors.accent, fontFamily: fontPixel }]}
              >
                NOTES
              </Text>
              <Text style={[styles.notesBody, { color: colors.textPrimary }]}>{item.notes}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleDelete}
            style={[
              styles.deleteButton,
              { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
            ]}
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteText, { color: colors.danger, fontFamily: fontPixel }]}>
              Remove from Shelf
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 3,
  },
  squareBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
  },
  editText: { fontSize: 12, fontWeight: '700' },
  content: { padding: 18, paddingBottom: 40 },
  coverShowcase: { alignItems: 'center', marginBottom: 18 },
  coverFrame: {
    width: 184,
    padding: 8,
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
  },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  creator: { fontSize: 14, textAlign: 'center', marginTop: 4, marginBottom: 14 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  starsRow: { flexDirection: 'row', gap: 3 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dateText: { fontSize: 11, fontWeight: '700' },
  quoteCard: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 15,
    marginBottom: 14,
  },
  quoteHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  quoteLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.1 },
  quoteBody: { fontSize: 15, lineHeight: 23, fontStyle: 'italic' },
  notesCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 15,
    marginBottom: 20,
  },
  notesLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  notesBody: { fontSize: 14, lineHeight: 22 },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingVertical: 12,
  },
  deleteText: { fontSize: 13, fontWeight: '700' },
});
