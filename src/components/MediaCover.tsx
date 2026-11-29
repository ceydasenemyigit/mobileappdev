import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { PixelFont } from '@/theme';
import type { MediaType } from '@/types';

const COVER_PALETTES = [
  { bg: '#2C3E2B', accent: '#A3C99A', text: '#E8ECE8' }, // Deep Pine
  { bg: '#4E734D', accent: '#E0B973', text: '#FFFFFF' }, // Forest Moss
  { bg: '#2D4150', accent: '#9FC5D8', text: '#E8ECE8' }, // Brook Night
  { bg: '#4A3644', accent: '#DCA5C4', text: '#F2ECF0' }, // Woodland Berry
  { bg: '#574631', accent: '#E0B973', text: '#F5EFE6' }, // Acorn Bark
  { bg: '#294741', accent: '#9AD4C2', text: '#E8ECE8' }, // Fern Mist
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

export function MediaCover({ coverUri, title, creator, type, height = 172 }: MediaCoverProps) {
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
      <View style={[styles.spineLine, { backgroundColor: '#111611' }]} />
      <View style={[styles.innerFrame, { borderColor: palette.accent }]}>
        <Text style={[styles.badgeLabel, { color: palette.accent, fontFamily: PixelFont }]}>
          {badgeText}
        </Text>
        <View style={styles.titleBlock}>
          <Text
            numberOfLines={3}
            style={[styles.coverTitle, { color: palette.text, fontFamily: PixelFont }]}
          >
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
    borderRadius: 4,
  },
  placeholder: {
    width: '100%',
    borderRadius: 4,
    padding: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  spineLine: {
    position: 'absolute',
    left: 10,
    top: 0,
    bottom: 0,
    width: 2,
    opacity: 0.45,
  },
  innerFrame: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 3,
    padding: 8,
    paddingLeft: 12,
    justifyContent: 'space-between',
  },
  badgeLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  titleBlock: {
    gap: 5,
  },
  coverTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  rule: {
    width: 20,
    height: 2,
  },
  coverCreator: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
  },
});
