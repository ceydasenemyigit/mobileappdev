import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { MediaType } from '@/types';

const COVER_PALETTES = [
  { bg: '#3B5249', accent: '#A4C3B2', text: '#F6F4F0' }, // Deep Sage
  { bg: '#8F4F3E', accent: '#E8B4A0', text: '#FAF6F2' }, // Baked Terracotta
  { bg: '#3D4F63', accent: '#A8BDD1', text: '#F4F6F8' }, // Editorial Slate
  { bg: '#5C4B51', accent: '#D8B4C0', text: '#FAF5F7' }, // Muted Plum
  { bg: '#6E5A3E', accent: '#E0C08B', text: '#FAF7F0' }, // Warm Ochre
  { bg: '#475955', accent: '#B2CCC5', text: '#F4F7F6' }, // Eucalyptus
] as const;

function pickPalette(seed: string) {
  const hash = seed.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
  return COVER_PALETTES[Math.abs(hash) % COVER_PALETTES.length];
}

interface MediaCoverProps {
  coverUri: string | null;
  title: string;
  creator: string;
  type: MediaType;
  height?: number;
}

export function MediaCover({ coverUri, title, creator, type, height = 195 }: MediaCoverProps) {
  if (coverUri) {
    return (
      <Image
        source={{ uri: coverUri }}
        style={[styles.coverImage, { height }]}
        resizeMode="cover"
      />
    );
  }

  const palette = pickPalette(`${title}-${creator}`);
  const badgeText = type === 'book' ? 'BOOK' : type === 'series' ? 'SERIES' : 'FILM';

  return (
    <View style={[styles.placeholder, { height, backgroundColor: palette.bg }]}>
      {/* Subtle book spine / poster frame line */}
      <View
        style={[
          styles.spineLine,
          { backgroundColor: palette.accent, opacity: type === 'book' ? 0.35 : 0.18 },
        ]}
      />
      <View style={[styles.innerFrame, { borderColor: `${palette.accent}55` }]}>
        <Text style={[styles.badgeLabel, { color: palette.accent }]}>{badgeText}</Text>
        <View style={styles.titleBlock}>
          <Text numberOfLines={3} style={[styles.coverTitle, { color: palette.text }]}>
            {title}
          </Text>
          <View style={[styles.rule, { backgroundColor: palette.accent }]} />
          <Text numberOfLines={2} style={[styles.coverCreator, { color: palette.accent }]}>
            {creator}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  coverImage: {
    width: '100%',
    borderRadius: 12,
  },
  placeholder: {
    width: '100%',
    borderRadius: 12,
    padding: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  spineLine: {
    position: 'absolute',
    left: 12,
    top: 0,
    bottom: 0,
    width: 2,
  },
  innerFrame: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    paddingLeft: 14,
    justifyContent: 'space-between',
  },
  badgeLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  titleBlock: {
    gap: 6,
  },
  coverTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  rule: {
    width: 22,
    height: 1.5,
    opacity: 0.7,
  },
  coverCreator: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
  },
});
