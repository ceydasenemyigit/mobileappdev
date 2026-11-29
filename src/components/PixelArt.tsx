import React from 'react';
import Svg, { Rect } from 'react-native-svg';

import { useAppTheme } from '@/theme';
import type { CompanionAvatar } from '@/types';

export { PixelPartyHat } from '@/components/PixelPartyHat';

interface PixelCompanionProps {
  avatar?: CompanionAvatar;
  variant?: 'sitting' | 'badge';
  size?: number;
}

/**
 * Renders one of the 5 selectable pixel-art woodland companions:
 * `cat`, `rabbit`, `frog`, `dog`, `lion`.
 */
export function PixelCompanion({
  avatar = 'cat',
  variant = 'sitting',
  size = 44,
}: PixelCompanionProps) {
  if (variant === 'badge') {
    return <PixelCompanionBadge avatar={avatar} size={size} />;
  }
  return <PixelCompanionSitting avatar={avatar} size={size} />;
}

function PixelCompanionBadge({ avatar, size }: { avatar: CompanionAvatar; size: number }) {
  const { colors } = useAppTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14">
      {/* Outer pixel frame */}
      <Rect x="0" y="0" width="14" height="14" fill={colors.pixelBorder} />
      <Rect x="1" y="1" width="12" height="12" fill={colors.surfaceLight} />

      {avatar === 'cat' ? (
        <>
          <Rect x="2" y="2" width="2" height="2" fill="#111611" />
          <Rect x="10" y="2" width="2" height="2" fill="#111611" />
          <Rect x="3" y="3" width="1" height="1" fill="#D98B7C" />
          <Rect x="10" y="3" width="1" height="1" fill="#D98B7C" />
          <Rect x="2" y="4" width="10" height="7" fill="#111611" />
          <Rect x="3" y="4" width="8" height="6" fill="#C9A27A" />
          <Rect x="6" y="4" width="2" height="1" fill="#7B5839" />
          <Rect x="4" y="6" width="1" height="2" fill="#111611" />
          <Rect x="9" y="6" width="1" height="2" fill="#111611" />
          <Rect x="4" y="6" width="1" height="1" fill="#FFFFFF" />
          <Rect x="9" y="6" width="1" height="1" fill="#FFFFFF" />
          <Rect x="6" y="8" width="2" height="1" fill="#D98B7C" />
          <Rect x="4" y="9" width="6" height="1" fill="#F2DEC6" />
          <Rect x="3" y="11" width="8" height="1" fill="#111611" />
        </>
      ) : null}

      {avatar === 'rabbit' ? (
        <>
          {/* Tall bunny ears */}
          <Rect x="3" y="1" width="2" height="4" fill="#111611" />
          <Rect x="9" y="1" width="2" height="4" fill="#111611" />
          <Rect x="4" y="2" width="1" height="3" fill="#F5C3C0" />
          <Rect x="9" y="2" width="1" height="3" fill="#F5C3C0" />
          {/* Fluffy white head */}
          <Rect x="2" y="5" width="10" height="6" fill="#111611" />
          <Rect x="3" y="5" width="8" height="5" fill="#FFFDF9" />
          {/* Eyes */}
          <Rect x="4" y="7" width="1" height="2" fill="#111611" />
          <Rect x="9" y="7" width="1" height="2" fill="#111611" />
          <Rect x="4" y="7" width="1" height="1" fill="#FFFFFF" />
          <Rect x="9" y="7" width="1" height="1" fill="#FFFFFF" />
          {/* Rosy cheeks & pink nose */}
          <Rect x="3" y="9" width="1" height="1" fill="#F2B1AD" />
          <Rect x="10" y="9" width="1" height="1" fill="#F2B1AD" />
          <Rect x="6" y="8" width="2" height="1" fill="#E38E8A" />
          <Rect x="3" y="11" width="8" height="1" fill="#111611" />
        </>
      ) : null}

      {avatar === 'frog' ? (
        <>
          {/* Big frog eye bumps */}
          <Rect x="2" y="2" width="4" height="4" fill="#111611" />
          <Rect x="8" y="2" width="4" height="4" fill="#111611" />
          <Rect x="3" y="3" width="2" height="2" fill="#FFFFFF" />
          <Rect x="9" y="3" width="2" height="2" fill="#FFFFFF" />
          <Rect x="4" y="4" width="1" height="1" fill="#111611" />
          <Rect x="9" y="4" width="1" height="1" fill="#111611" />
          {/* Wide mossy frog face */}
          <Rect x="2" y="5" width="10" height="6" fill="#111611" />
          <Rect x="3" y="5" width="8" height="5" fill="#76A373" />
          <Rect x="4" y="9" width="6" height="1" fill="#C7E3B8" />
          {/* Cheeks & smile */}
          <Rect x="3" y="7" width="1" height="1" fill="#E5988B" />
          <Rect x="10" y="7" width="1" height="1" fill="#E5988B" />
          <Rect x="5" y="8" width="4" height="1" fill="#111611" />
          <Rect x="3" y="11" width="8" height="1" fill="#111611" />
        </>
      ) : null}

      {avatar === 'dog' ? (
        <>
          {/* Floppy puppy ears */}
          <Rect x="1" y="4" width="2" height="6" fill="#111611" />
          <Rect x="11" y="4" width="2" height="6" fill="#111611" />
          <Rect x="2" y="5" width="1" height="4" fill="#7B5035" />
          <Rect x="11" y="5" width="1" height="4" fill="#7B5035" />
          {/* Head */}
          <Rect x="3" y="3" width="8" height="8" fill="#111611" />
          <Rect x="3" y="4" width="8" height="6" fill="#D9A86C" />
          {/* Cream muzzle */}
          <Rect x="4" y="7" width="6" height="3" fill="#F6E5C8" />
          {/* Eyes & shiny nose */}
          <Rect x="4" y="5" width="1" height="2" fill="#111611" />
          <Rect x="9" y="5" width="1" height="2" fill="#111611" />
          <Rect x="6" y="7" width="2" height="1" fill="#111611" />
          {/* Cute pink tongue */}
          <Rect x="6" y="9" width="2" height="1" fill="#E38E8A" />
          <Rect x="3" y="11" width="8" height="1" fill="#111611" />
        </>
      ) : null}

      {avatar === 'lion' ? (
        <>
          {/* Fluffy pixel mane */}
          <Rect x="2" y="2" width="10" height="10" fill="#111611" />
          <Rect x="2" y="3" width="10" height="8" fill="#B56534" />
          <Rect x="3" y="2" width="8" height="10" fill="#B56534" />
          {/* Round ears */}
          <Rect x="3" y="3" width="2" height="2" fill="#E3B363" />
          <Rect x="9" y="3" width="2" height="2" fill="#E3B363" />
          {/* Golden face */}
          <Rect x="4" y="4" width="6" height="6" fill="#E3B363" />
          {/* Eyes & nose */}
          <Rect x="5" y="6" width="1" height="1" fill="#111611" />
          <Rect x="8" y="6" width="1" height="1" fill="#111611" />
          <Rect x="6" y="7" width="2" height="1" fill="#6E3B1E" />
          <Rect x="5" y="8" width="4" height="1" fill="#F6E5C8" />
        </>
      ) : null}

      {avatar === 'dinosaur' ? (
        <>
          {/* Cute golden dorsal head spikes */}
          <Rect x="7" y="1" width="2" height="2" fill="#111611" />
          <Rect x="10" y="2" width="2" height="2" fill="#111611" />
          <Rect x="11" y="5" width="2" height="2" fill="#111611" />
          <Rect x="8" y="2" width="1" height="1" fill="#E0B973" />
          <Rect x="10" y="3" width="1" height="1" fill="#E0B973" />
          <Rect x="11" y="6" width="1" height="1" fill="#E0B973" />
          {/* Friendly Dino snout & head outline */}
          <Rect x="2" y="3" width="9" height="8" fill="#111611" />
          <Rect x="1" y="5" width="2" height="4" fill="#111611" />
          {/* Teal-green Dino fill */}
          <Rect x="3" y="4" width="7" height="6" fill="#3E9C7B" />
          <Rect x="2" y="6" width="2" height="3" fill="#3E9C7B" />
          {/* Soft mint jaw/chin */}
          <Rect x="3" y="9" width="6" height="1" fill="#BCE8CE" />
          {/* Bright pixel eye + white glint */}
          <Rect x="5" y="5" width="2" height="2" fill="#111611" />
          <Rect x="5" y="5" width="1" height="1" fill="#FFFFFF" />
          {/* Nostril & rosy cheek */}
          <Rect x="2" y="6" width="1" height="1" fill="#111611" />
          <Rect x="7" y="7" width="1" height="1" fill="#E5988B" />
          {/* Cute smile */}
          <Rect x="3" y="8" width="3" height="1" fill="#111611" />
          <Rect x="3" y="11" width="8" height="1" fill="#111611" />
        </>
      ) : null}
    </Svg>
  );
}

function PixelCompanionSitting({ avatar, size }: { avatar: CompanionAvatar; size: number }) {
  const height = Math.round((size * 14) / 18);

  return (
    <Svg width={size} height={height} viewBox="0 0 18 14">
      {avatar === 'cat' ? (
        <>
          <Rect x="3" y="1" width="2" height="2" fill="#111611" />
          <Rect x="9" y="1" width="2" height="2" fill="#111611" />
          <Rect x="4" y="2" width="1" height="1" fill="#E39B8D" />
          <Rect x="9" y="2" width="1" height="1" fill="#E39B8D" />
          <Rect x="2" y="3" width="10" height="5" fill="#111611" />
          <Rect x="3" y="3" width="8" height="4" fill="#D8B68E" />
          <Rect x="6" y="3" width="2" height="1" fill="#8C633E" />
          <Rect x="4" y="5" width="1" height="1" fill="#111611" />
          <Rect x="9" y="5" width="1" height="1" fill="#111611" />
          <Rect x="6" y="6" width="2" height="1" fill="#E39B8D" />
          <Rect x="3" y="8" width="9" height="5" fill="#111611" />
          <Rect x="4" y="8" width="7" height="4" fill="#D8B68E" />
          <Rect x="5" y="9" width="4" height="3" fill="#F5E9D6" />
          <Rect x="10" y="9" width="1" height="2" fill="#8C633E" />
          <Rect x="12" y="11" width="3" height="2" fill="#111611" />
          <Rect x="14" y="8" width="2" height="4" fill="#111611" />
          <Rect x="13" y="7" width="2" height="2" fill="#111611" />
          <Rect x="12" y="11" width="2" height="1" fill="#D8B68E" />
          <Rect x="14" y="9" width="1" height="2" fill="#D8B68E" />
          <Rect x="14" y="8" width="1" height="1" fill="#F5E9D6" />
          <Rect x="4" y="12" width="2" height="2" fill="#111611" />
          <Rect x="8" y="12" width="2" height="2" fill="#111611" />
          <Rect x="4" y="12" width="2" height="1" fill="#F5E9D6" />
          <Rect x="8" y="12" width="2" height="1" fill="#F5E9D6" />
        </>
      ) : null}

      {avatar === 'rabbit' ? (
        <>
          {/* Tall bunny ears */}
          <Rect x="4" y="0" width="2" height="4" fill="#111611" />
          <Rect x="8" y="0" width="2" height="4" fill="#111611" />
          <Rect x="5" y="1" width="1" height="3" fill="#F5C3C0" />
          <Rect x="8" y="1" width="1" height="3" fill="#F5C3C0" />
          {/* Head */}
          <Rect x="3" y="4" width="8" height="4" fill="#111611" />
          <Rect x="4" y="4" width="6" height="3" fill="#FFFDF9" />
          <Rect x="5" y="5" width="1" height="1" fill="#111611" />
          <Rect x="8" y="5" width="1" height="1" fill="#111611" />
          <Rect x="6" y="6" width="2" height="1" fill="#E39B8D" />
          {/* Plump sitting body */}
          <Rect x="3" y="8" width="9" height="5" fill="#111611" />
          <Rect x="4" y="8" width="7" height="4" fill="#FFFDF9" />
          <Rect x="5" y="9" width="4" height="3" fill="#F2ECE4" />
          {/* Fluffy cotton tail */}
          <Rect x="12" y="10" width="3" height="3" fill="#111611" />
          <Rect x="12" y="11" width="2" height="1" fill="#FFFDF9" />
          {/* Paws */}
          <Rect x="4" y="12" width="2" height="2" fill="#111611" />
          <Rect x="8" y="12" width="2" height="2" fill="#111611" />
          <Rect x="4" y="12" width="2" height="1" fill="#F5C3C0" />
          <Rect x="8" y="12" width="2" height="1" fill="#F5C3C0" />
        </>
      ) : null}

      {avatar === 'frog' ? (
        <>
          {/* Eye bumps */}
          <Rect x="3" y="2" width="4" height="3" fill="#111611" />
          <Rect x="9" y="2" width="4" height="3" fill="#111611" />
          <Rect x="4" y="3" width="2" height="2" fill="#FFFFFF" />
          <Rect x="10" y="3" width="2" height="2" fill="#FFFFFF" />
          <Rect x="5" y="4" width="1" height="1" fill="#111611" />
          <Rect x="10" y="4" width="1" height="1" fill="#111611" />
          {/* Frog head & body */}
          <Rect x="2" y="5" width="12" height="7" fill="#111611" />
          <Rect x="3" y="5" width="10" height="6" fill="#76A373" />
          <Rect x="5" y="8" width="6" height="3" fill="#C7E3B8" />
          {/* Rosy cheeks & smile */}
          <Rect x="3" y="6" width="1" height="1" fill="#E5988B" />
          <Rect x="12" y="6" width="1" height="1" fill="#E5988B" />
          <Rect x="6" y="7" width="4" height="1" fill="#111611" />
          {/* Frog feet */}
          <Rect x="2" y="12" width="4" height="2" fill="#111611" />
          <Rect x="10" y="12" width="4" height="2" fill="#111611" />
          <Rect x="3" y="12" width="2" height="1" fill="#4E734D" />
          <Rect x="11" y="12" width="2" height="1" fill="#4E734D" />
        </>
      ) : null}

      {avatar === 'dog' ? (
        <>
          {/* Floppy ears */}
          <Rect x="2" y="3" width="2" height="5" fill="#111611" />
          <Rect x="10" y="3" width="2" height="5" fill="#111611" />
          <Rect x="2" y="4" width="1" height="3" fill="#7B5035" />
          <Rect x="11" y="4" width="1" height="3" fill="#7B5035" />
          {/* Head */}
          <Rect x="4" y="2" width="6" height="6" fill="#111611" />
          <Rect x="4" y="3" width="6" height="4" fill="#D9A86C" />
          <Rect x="5" y="4" width="1" height="1" fill="#111611" />
          <Rect x="8" y="4" width="1" height="1" fill="#111611" />
          <Rect x="6" y="5" width="2" height="1" fill="#111611" />
          <Rect x="6" y="6" width="2" height="1" fill="#E38E8A" />
          {/* Sitting pup body */}
          <Rect x="3" y="8" width="9" height="5" fill="#111611" />
          <Rect x="4" y="8" width="7" height="4" fill="#D9A86C" />
          <Rect x="5" y="9" width="4" height="3" fill="#F6E5C8" />
          {/* Wagging tail */}
          <Rect x="12" y="9" width="3" height="2" fill="#111611" />
          <Rect x="14" y="7" width="2" height="3" fill="#111611" />
          <Rect x="13" y="9" width="2" height="1" fill="#D9A86C" />
          {/* Paws */}
          <Rect x="4" y="12" width="2" height="2" fill="#111611" />
          <Rect x="8" y="12" width="2" height="2" fill="#111611" />
          <Rect x="4" y="12" width="2" height="1" fill="#F6E5C8" />
          <Rect x="8" y="12" width="2" height="1" fill="#F6E5C8" />
        </>
      ) : null}

      {avatar === 'lion' ? (
        <>
          {/* Fluffy pixel mane */}
          <Rect x="2" y="1" width="10" height="7" fill="#111611" />
          <Rect x="3" y="2" width="8" height="5" fill="#B56534" />
          {/* Round ears */}
          <Rect x="3" y="2" width="2" height="1" fill="#E3B363" />
          <Rect x="9" y="2" width="2" height="1" fill="#E3B363" />
          {/* Golden face */}
          <Rect x="4" y="3" width="6" height="4" fill="#E3B363" />
          <Rect x="5" y="4" width="1" height="1" fill="#111611" />
          <Rect x="8" y="4" width="1" height="1" fill="#111611" />
          <Rect x="6" y="5" width="2" height="1" fill="#6E3B1E" />
          {/* Cub body */}
          <Rect x="3" y="8" width="9" height="5" fill="#111611" />
          <Rect x="4" y="8" width="7" height="4" fill="#E3B363" />
          <Rect x="5" y="9" width="4" height="3" fill="#F6E5C8" />
          {/* Tufted lion tail */}
          <Rect x="12" y="10" width="3" height="2" fill="#111611" />
          <Rect x="14" y="7" width="3" height="4" fill="#111611" />
          <Rect x="12" y="10" width="2" height="1" fill="#E3B363" />
          <Rect x="15" y="8" width="1" height="2" fill="#B56534" />
          {/* Paws */}
          <Rect x="4" y="12" width="2" height="2" fill="#111611" />
          <Rect x="8" y="12" width="2" height="2" fill="#111611" />
          <Rect x="4" y="12" width="2" height="1" fill="#F6E5C8" />
          <Rect x="8" y="12" width="2" height="1" fill="#F6E5C8" />
        </>
      ) : null}

      {avatar === 'dinosaur' ? (
        <>
          {/* Dorsal spikes along head & back */}
          <Rect x="8" y="1" width="2" height="2" fill="#111611" />
          <Rect x="11" y="3" width="2" height="2" fill="#111611" />
          <Rect x="12" y="6" width="2" height="2" fill="#111611" />
          <Rect x="13" y="9" width="2" height="2" fill="#111611" />
          <Rect x="9" y="2" width="1" height="1" fill="#E0B973" />
          <Rect x="11" y="4" width="1" height="1" fill="#E0B973" />
          <Rect x="12" y="7" width="1" height="1" fill="#E0B973" />
          <Rect x="13" y="9" width="1" height="1" fill="#E0B973" />

          {/* Friendly Dino head */}
          <Rect x="2" y="2" width="9" height="5" fill="#111611" />
          <Rect x="3" y="3" width="7" height="3" fill="#3E9C7B" />
          {/* Cute eye & smile */}
          <Rect x="5" y="3" width="1" height="2" fill="#111611" />
          <Rect x="5" y="3" width="1" height="1" fill="#FFFFFF" />
          <Rect x="3" y="4" width="1" height="1" fill="#111611" />
          <Rect x="7" y="5" width="1" height="1" fill="#E5988B" />

          {/* Sitting Dino body & tiny arm */}
          <Rect x="4" y="7" width="8" height="6" fill="#111611" />
          <Rect x="3" y="8" width="2" height="2" fill="#111611" />
          <Rect x="5" y="7" width="6" height="5" fill="#3E9C7B" />
          {/* Soft mint belly */}
          <Rect x="5" y="8" width="3" height="4" fill="#BCE8CE" />
          <Rect x="4" y="9" width="1" height="1" fill="#3E9C7B" />

          {/* Dino tail extending right */}
          <Rect x="12" y="10" width="4" height="3" fill="#111611" />
          <Rect x="15" y="9" width="2" height="2" fill="#111611" />
          <Rect x="12" y="11" width="3" height="1" fill="#3E9C7B" />
          <Rect x="15" y="10" width="1" height="1" fill="#3E9C7B" />

          {/* Cute Dino feet resting on journal ledge */}
          <Rect x="4" y="12" width="3" height="2" fill="#111611" />
          <Rect x="9" y="12" width="3" height="2" fill="#111611" />
          <Rect x="5" y="12" width="2" height="1" fill="#BCE8CE" />
          <Rect x="9" y="12" width="2" height="1" fill="#BCE8CE" />
        </>
      ) : null}
    </Svg>
  );
}

/**
 * Convenience alias preserved for backward compatibility.
 */
export function PixelCat({ variant = 'sitting', size = 44 }: { variant?: 'sitting' | 'badge'; size?: number }) {
  return <PixelCompanion avatar="cat" variant={variant} size={size} />;
}

/**
 * Tiny 12x12 pixel sprout/leaf accent for Weekly Notes & Forest headers.
 */
export function PixelLeaf({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12">
      <Rect x="5" y="1" width="5" height="1" fill="#111611" />
      <Rect x="3" y="2" width="8" height="2" fill="#111611" />
      <Rect x="2" y="4" width="8" height="3" fill="#111611" />
      <Rect x="2" y="7" width="6" height="2" fill="#111611" />
      <Rect x="1" y="9" width="3" height="2" fill="#111611" />
      <Rect x="5" y="2" width="4" height="2" fill="#A3C99A" />
      <Rect x="3" y="4" width="6" height="2" fill="#76A373" />
      <Rect x="3" y="6" width="4" height="2" fill="#4E734D" />
      <Rect x="6" y="3" width="2" height="1" fill="#E8ECE8" />
      <Rect x="2" y="9" width="1" height="1" fill="#4E734D" />
    </Svg>
  );
}

/**
 * Subtle pixel pine-tree silhouette bar for the Welcome / Lock Screen horizon.
 */
export function PixelForestSilhouette({
  width = 280,
  height = 42,
}: {
  width?: number;
  height?: number;
}) {
  const { colors } = useAppTheme();
  return (
    <Svg width={width} height={height} viewBox="0 0 70 12">
      <Rect x="0" y="11" width="70" height="1" fill={colors.pixelBorder} />
      <Rect x="0" y="10" width="70" height="1" fill={colors.surface} />
      <Rect x="7" y="2" width="2" height="2" fill={colors.surfaceElevated} />
      <Rect x="5" y="4" width="6" height="2" fill={colors.surfaceElevated} />
      <Rect x="3" y="6" width="10" height="2" fill={colors.surface} />
      <Rect x="2" y="8" width="12" height="2" fill={colors.surface} />
      <Rect x="18" y="5" width="2" height="2" fill={colors.surfaceElevated} />
      <Rect x="16" y="7" width="6" height="3" fill={colors.surface} />
      <Rect x="54" y="1" width="2" height="2" fill={colors.surfaceElevated} />
      <Rect x="52" y="3" width="6" height="2" fill={colors.surfaceElevated} />
      <Rect x="50" y="5" width="10" height="2" fill={colors.surfaceElevated} />
      <Rect x="48" y="7" width="14" height="3" fill={colors.surface} />
      <Rect x="63" y="5" width="2" height="2" fill={colors.surfaceElevated} />
      <Rect x="61" y="7" width="6" height="3" fill={colors.surface} />
    </Svg>
  );
}
