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
  const { isDark, colors } = useAppTheme();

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
        {/* Top Bar */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={[styles.roundBtn, { backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Close detail"
          >
            <X size={18} color={colors.textPrimary} />
          </Pressable>

          <Text style={[styles.kicker, { color: colors.terracotta }]}>{typeBadge}</Text>

          <Pressable
            onPress={() => {
              onClose();
              onEdit(item);
            }}
            style={[styles.editPill, { backgroundColor: colors.sageSoft }]}
          >
            <Pencil size={13} color={colors.sage} strokeWidth={2.2} />
            <Text style={[styles.editText, { color: colors.sage }]}>Edit</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Centered Cover Showcase */}
          <View style={styles.coverShowcase}>
            <View style={styles.coverFrame}>
              <MediaCover
                coverUri={item.cover_uri}
                title={item.title}
                creator={item.creator}
                type={item.type}
                height={260}
              />
            </View>
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
          <Text style={[styles.creator, { color: colors.textSecondary }]}>{item.creator}</Text>

          {/* Rating & Completion Date */}
          <View style={styles.metaRow}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={17}
                  color={n <= item.rating ? colors.gold : colors.border}
                  fill={n <= item.rating ? colors.gold : 'transparent'}
                />
              ))}
            </View>
            <View style={[styles.metaDot, { backgroundColor: colors.border }]} />
            <View style={styles.dateRow}>
              <Calendar size={14} color={colors.textMuted} />
              <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                {formatDisplayDate(item.completed_date)}
              </Text>
            </View>
          </View>

          {/* Favorite Quote Card */}
          {item.favorite_quote ? (
            <View
              style={[
                styles.quoteCard,
                {
                  backgroundColor: isDark ? colors.surface : '#F6F2EA',
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={[styles.quoteAccent, { backgroundColor: colors.terracotta }]} />
              <View style={styles.quoteContent}>
                <View style={styles.quoteHeader}>
                  <Quote size={13} color={colors.terracotta} strokeWidth={2.2} />
                  <Text style={[styles.quoteLabel, { color: colors.terracotta }]}>
                    FAVORITE QUOTE
                  </Text>
                </View>
                <Text style={[styles.quoteBody, { color: colors.textPrimary }]}>
                  “{item.favorite_quote}”
                </Text>
              </View>
            </View>
          ) : null}

          {/* Personal Notes */}
          {item.notes ? (
            <View
              style={[
                styles.notesCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.notesLabel, { color: colors.textMuted }]}>REFLECTIONS</Text>
              <Text style={[styles.notesBody, { color: colors.textSecondary }]}>{item.notes}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleDelete}
            style={({ pressed }) => [
              styles.deleteButton,
              {
                backgroundColor: pressed ? colors.dangerSoft : 'transparent',
                borderColor: colors.border,
              },
            ]}
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteText, { color: colors.danger }]}>Remove from Shelf</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  roundBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  editText: {
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  coverShowcase: {
    alignItems: 'center',
    marginBottom: 20,
  },
  coverFrame: {
    width: 176,
  },
  title: {
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  creator: {
    fontSize: 15,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  metaDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '500',
  },
  quoteCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  quoteAccent: {
    width: 4,
  },
  quoteContent: {
    flex: 1,
    padding: 16,
  },
  quoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  quoteLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  quoteBody: {
    fontSize: 15,
    lineHeight: 23,
    fontStyle: 'italic',
  },
  notesCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  notesBody: {
    fontSize: 15,
    lineHeight: 23,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
  },
  deleteText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
