import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { MediaType } from '@/types';

/**
 * Monochromatic Cozy Coffee & Caramel typographic cover palettes
 */
const COVER_PALETTES = [
  { bg: '#6B4E3D', accent: '#D4B494', text: '#FFFDF9' }, // Deep Espresso
  { bg: '#D4B494', accent: '#6B4E3D', text: '#4B3427' }, // Warm Caramel
  { bg: '#8C7262', accent: '#F7EBDD', text: '#FFFDF9' }, // Roasted Mocha
  { bg: '#543D30', accent: '#E6D5C3', text: '#FFFDF9' }, // Dark Roast
  { bg: '#B99674', accent: '#FFFDF9', text: '#3F2B20' }, // Oat Latte
  { bg: '#7A5B47', accent: '#E6D5C3', text: '#FFFDF9' }, // Cinnamon Cocoa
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

export function MediaCover({ coverUri, title, creator, type, height = 178 }: MediaCoverProps) {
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
      <View
        style={[
          styles.spineLine,
          { backgroundColor: palette.accent, opacity: type === 'book' ? 0.45 : 0.22 },
        ]}
      />
      <View style={[styles.innerFrame, { borderColor: `${palette.accent}66` }]}>
        <Text style={[styles.badgeLabel, { color: palette.accent }]}>{badgeText}</Text>
        <View style={styles.titleBlock}>
          <Text numberOfLines={3} style={[styles.coverTitle, { color: palette.text }]}>
            {title}
          </Text>
          <View style={[styles.rule, { backgroundColor: palette.accent }]} />
          <Text numberOfLines={2} style={[styles.coverCreator, { color: palette.text }]}>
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
    borderRadius: 14,
  },
  placeholder: {
    width: '100%',
    borderRadius: 14,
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
    borderRadius: 9,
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
    opacity: 0.75,
  },
  coverCreator: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
    opacity: 0.85,
  },
});
