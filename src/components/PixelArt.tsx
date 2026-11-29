import React from 'react';
import Svg, { Rect } from 'react-native-svg';

interface PixelCatProps {
  variant?: 'sitting' | 'badge';
  size?: number;
}

/**
 * Crisp 16x16 / 16x14 retro pixel-art forest cat companion rendered with SVG rectangles.
 * - `sitting`: Full cozy pixel cat resting on top of the Journal card or Welcome banner.
 * - `badge`: Compact pixel cat head badge for headers.
 */
export function PixelCat({ variant = 'sitting', size = 44 }: PixelCatProps) {
  if (variant === 'badge') {
    return (
      <Svg width={size} height={size} viewBox="0 0 14 14">
        {/* Background badge tile */}
        <Rect x="0" y="0" width="14" height="14" fill="#111611" />
        <Rect x="1" y="1" width="12" height="12" fill="#E8ECE8" />
        {/* Ears */}
        <Rect x="2" y="2" width="2" height="2" fill="#111611" />
        <Rect x="10" y="2" width="2" height="2" fill="#111611" />
        <Rect x="3" y="3" width="1" height="1" fill="#D98B7C" />
        <Rect x="10" y="3" width="1" height="1" fill="#D98B7C" />
        {/* Head fill */}
        <Rect x="2" y="4" width="10" height="7" fill="#111611" />
        <Rect x="3" y="4" width="8" height="6" fill="#C9A27A" />
        {/* Forehead stripes */}
        <Rect x="6" y="4" width="2" height="1" fill="#7B5839" />
        {/* Eyes */}
        <Rect x="4" y="6" width="1" height="2" fill="#111611" />
        <Rect x="9" y="6" width="1" height="2" fill="#111611" />
        <Rect x="4" y="6" width="1" height="1" fill="#FFFFFF" />
        <Rect x="9" y="6" width="1" height="1" fill="#FFFFFF" />
        {/* Nose & cheeks */}
        <Rect x="6" y="8" width="2" height="1" fill="#D98B7C" />
        <Rect x="4" y="9" width="6" height="1" fill="#F2DEC6" />
        {/* Bottom outline */}
        <Rect x="3" y="11" width="8" height="1" fill="#111611" />
      </Svg>
    );
  }

  // Sitting pixel cat (18x14 grid) — designed to perch right on top of the journal edge!
  const height = Math.round((size * 14) / 18);
  return (
    <Svg width={size} height={height} viewBox="0 0 18 14">
      {/* Ears outline */}
      <Rect x="3" y="1" width="2" height="2" fill="#111611" />
      <Rect x="9" y="1" width="2" height="2" fill="#111611" />
      <Rect x="4" y="2" width="1" height="1" fill="#E39B8D" />
      <Rect x="9" y="2" width="1" height="1" fill="#E39B8D" />

      {/* Head outline & fill */}
      <Rect x="2" y="3" width="10" height="5" fill="#111611" />
      <Rect x="3" y="3" width="8" height="4" fill="#D8B68E" />
      {/* Tabby forehead mark */}
      <Rect x="6" y="3" width="2" height="1" fill="#8C633E" />

      {/* Cute pixel eyes */}
      <Rect x="4" y="5" width="1" height="1" fill="#111611" />
      <Rect x="9" y="5" width="1" height="1" fill="#111611" />
      {/* Pink nose */}
      <Rect x="6" y="6" width="2" height="1" fill="#E39B8D" />

      {/* Body outline & fill */}
      <Rect x="3" y="8" width="9" height="5" fill="#111611" />
      <Rect x="4" y="8" width="7" height="4" fill="#D8B68E" />
      {/* Cream belly patch */}
      <Rect x="5" y="9" width="4" height="3" fill="#F5E9D6" />
      {/* Back stripe */}
      <Rect x="10" y="9" width="1" height="2" fill="#8C633E" />

      {/* Curled tail on the right */}
      <Rect x="12" y="11" width="3" height="2" fill="#111611" />
      <Rect x="14" y="8" width="2" height="4" fill="#111611" />
      <Rect x="13" y="7" width="2" height="2" fill="#111611" />
      <Rect x="12" y="11" width="2" height="1" fill="#D8B68E" />
      <Rect x="14" y="9" width="1" height="2" fill="#D8B68E" />
      <Rect x="14" y="8" width="1" height="1" fill="#F5E9D6" />

      {/* Paws sitting on the card ledge */}
      <Rect x="4" y="12" width="2" height="2" fill="#111611" />
      <Rect x="8" y="12" width="2" height="2" fill="#111611" />
      <Rect x="4" y="12" width="2" height="1" fill="#F5E9D6" />
      <Rect x="8" y="12" width="2" height="1" fill="#F5E9D6" />
    </Svg>
  );
}

/**
 * Tiny 12x12 pixel sprout/leaf accent for Weekly Notes & Forest headers.
 */
export function PixelLeaf({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12">
      {/* Outline */}
      <Rect x="5" y="1" width="5" height="1" fill="#111611" />
      <Rect x="3" y="2" width="8" height="2" fill="#111611" />
      <Rect x="2" y="4" width="8" height="3" fill="#111611" />
      <Rect x="2" y="7" width="6" height="2" fill="#111611" />
      <Rect x="1" y="9" width="3" height="2" fill="#111611" />
      {/* Leaf fill */}
      <Rect x="5" y="2" width="4" height="2" fill="#A3C99A" />
      <Rect x="3" y="4" width="6" height="2" fill="#76A373" />
      <Rect x="3" y="6" width="4" height="2" fill="#4E734D" />
      {/* Highlight vein */}
      <Rect x="6" y="3" width="2" height="1" fill="#E8ECE8" />
      <Rect x="2" y="9" width="1" height="1" fill="#4E734D" />
    </Svg>
  );
}

/**
 * Subtle pixel pine-tree silhouette bar for the Welcome / Lock Screen horizon.
 */
export function PixelForestSilhouette({ width = 280, height = 42 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 70 12">
      {/* Ground line */}
      <Rect x="0" y="11" width="70" height="1" fill="#111611" />
      <Rect x="0" y="10" width="70" height="1" fill="#1E2B1E" />

      {/* Left pine */}
      <Rect x="7" y="2" width="2" height="2" fill="#2C3E2B" />
      <Rect x="5" y="4" width="6" height="2" fill="#2C3E2B" />
      <Rect x="3" y="6" width="10" height="2" fill="#1E2B1E" />
      <Rect x="2" y="8" width="12" height="2" fill="#1E2B1E" />

      {/* Small tree */}
      <Rect x="18" y="5" width="2" height="2" fill="#2C3E2B" />
      <Rect x="16" y="7" width="6" height="3" fill="#1E2B1E" />

      {/* Right tall pine */}
      <Rect x="54" y="1" width="2" height="2" fill="#2C3E2B" />
      <Rect x="52" y="3" width="6" height="2" fill="#2C3E2B" />
      <Rect x="50" y="5" width="10" height="2" fill="#2C3E2B" />
      <Rect x="48" y="7" width="14" height="3" fill="#1E2B1E" />

      {/* Far right tree */}
      <Rect x="63" y="5" width="2" height="2" fill="#2C3E2B" />
      <Rect x="61" y="7" width="6" height="3" fill="#1E2B1E" />
    </Svg>
  );
}
