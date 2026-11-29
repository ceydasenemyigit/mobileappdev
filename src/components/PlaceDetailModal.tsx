import React from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, MapPin, Pencil, Star, Trash2, X } from 'lucide-react-native';

import { formatDisplayDate } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { PlaceItem } from '@/types';

interface PlaceDetailModalProps {
  place: PlaceItem | null;
  onClose: () => void;
  onEdit: (place: PlaceItem) => void;
  onDelete: (id: number) => Promise<void>;
}

export function PlaceDetailModal({ place, onClose, onEdit, onDelete }: PlaceDetailModalProps) {
  const { colors, fontPixel } = useAppTheme();

  if (!place) {
    return null;
  }

  const handleDelete = () => {
    Alert.alert('Remove Place', `Delete "${place.name}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await onDelete(place.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal
      visible={Boolean(place)}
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

          <View
            style={[
              styles.typePill,
              { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
            ]}
          >
            <MapPin size={13} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={[styles.kicker, { color: '#FFFFFF', fontFamily: fontPixel }]}>PLACE</Text>
          </View>

          <Pressable
            onPress={() => {
              onClose();
              onEdit(place);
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
          <View
            style={[
              styles.photoFrame,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            {place.photo_uri ? (
              <Image
                source={{ uri: place.photo_uri }}
                style={styles.heroPhoto}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.photoPlaceholder, { backgroundColor: colors.surfaceElevated }]}>
                <MapPin size={36} color={colors.accent} strokeWidth={1.8} />
                <Text
                  style={[
                    styles.placeholderCity,
                    { color: colors.surfaceLight, fontFamily: fontPixel },
                  ]}
                >
                  {place.location}
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.title, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
            {place.name}
          </Text>

          <View style={styles.locationRow}>
            <MapPin size={14} color={colors.accent} />
            <Text style={[styles.locationText, { color: colors.textSecondary }]}>
              {place.location}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={17}
                  color={n <= place.rating ? colors.accentGold : colors.surfaceElevated}
                  fill={n <= place.rating ? colors.accentGold : 'transparent'}
                />
              ))}
            </View>
            <View style={styles.dateRow}>
              <Calendar size={13} color={colors.accent} />
              <Text style={[styles.dateText, { color: colors.textPrimary, fontFamily: fontPixel }]}>
                {formatDisplayDate(place.visit_date)}
              </Text>
            </View>
          </View>

          {place.notes ? (
            <View
              style={[
                styles.notesCard,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <Text
                style={[styles.notesLabel, { color: colors.textMutedOnLight, fontFamily: fontPixel }]}
              >
                MEMORIES
              </Text>
              <Text style={[styles.notesBody, { color: colors.textOnLight }]}>{place.notes}</Text>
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
              Remove Place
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
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    borderWidth: 2,
  },
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4 },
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
  photoFrame: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 6,
    marginBottom: 16,
  },
  heroPhoto: { width: '100%', height: 220, borderRadius: 4 },
  photoPlaceholder: {
    width: '100%',
    height: 180,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  placeholderCity: { fontSize: 14, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 5,
    marginBottom: 14,
  },
  locationText: { fontSize: 14, fontWeight: '500' },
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
  notesCard: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 15,
    marginBottom: 20,
  },
  notesLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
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
