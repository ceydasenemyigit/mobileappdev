import React from 'react';
import Svg, { Rect } from 'react-native-svg';

interface PixelPartyHatProps {
  size?: number;
  width?: number;
  height?: number;
}

const OUTLINE = '#111611';
const PURPLE = '#6B3FA0';
const PURPLE_LIGHT = '#8A5BC4';
const YELLOW = '#FFD21F';
const YELLOW_BRIGHT = '#FFF2A6';
const CONFETTI_PINK = '#FF6BA9';
const CONFETTI_CYAN = '#3DE0FF';
const CONFETTI_PURPLE = '#A56EFF';

/**
 * Crisp 16x16 retro pixel-art party hat with:
 * - #111611 black pixel outline
 * - Alternating diagonal purple (#6B3FA0) & bright yellow (#FFD21F) stripes + tiny sparkles
 * - Yellow pom-pom on top with 3 tiny pink, cyan & purple confetti streamers
 */
export function PixelPartyHat({ size = 20, width, height }: PixelPartyHatProps) {
  const resolvedWidth = width ?? size;
  const resolvedHeight = height ?? size;
  return (
    <Svg width={resolvedWidth} height={resolvedHeight} viewBox="0 0 16 16">
      {/* 3 Tiny Confetti Streamers popping from the top pom-pom */}
      {/* Pink streamer (upper-left) */}
      <Rect x="2" y="1" width="1" height="1" fill={CONFETTI_PINK} />
      <Rect x="3" y="2" width="1" height="1" fill={CONFETTI_PINK} />
      <Rect x="4" y="1" width="1" height="1" fill={CONFETTI_PINK} />

      {/* Cyan streamer (top center) */}
      <Rect x="7" y="0" width="1" height="1" fill={CONFETTI_CYAN} />
      <Rect x="8" y="0" width="1" height="1" fill={CONFETTI_CYAN} />
      <Rect x="8" y="1" width="1" height="1" fill={CONFETTI_CYAN} />

      {/* Purple streamer (upper-right) */}
      <Rect x="12" y="1" width="1" height="1" fill={CONFETTI_PURPLE} />
      <Rect x="11" y="2" width="1" height="1" fill={CONFETTI_PURPLE} />
      <Rect x="13" y="2" width="1" height="1" fill={CONFETTI_PURPLE} />

      {/* Yellow Pom-Pom Outline & Fill */}
      <Rect x="6" y="2" width="4" height="3" fill={OUTLINE} />
      <Rect x="5" y="3" width="6" height="1" fill={OUTLINE} />
      <Rect x="6" y="3" width="4" height="1" fill={YELLOW} />
      <Rect x="7" y="2" width="2" height="2" fill={YELLOW} />
      <Rect x="7" y="2" width="1" height="1" fill={YELLOW_BRIGHT} />

      {/* Cone Black Pixel Outline */}
      <Rect x="6" y="5" width="4" height="2" fill={OUTLINE} />
      <Rect x="5" y="6" width="6" height="2" fill={OUTLINE} />
      <Rect x="4" y="8" width="8" height="2" fill={OUTLINE} />
      <Rect x="3" y="10" width="10" height="2" fill={OUTLINE} />
      <Rect x="2" y="12" width="12" height="2" fill={OUTLINE} />
      <Rect x="1" y="14" width="14" height="2" fill={OUTLINE} />

      {/* Cone Interior — Alternating Diagonal Purple (#6B3FA0) & Yellow (#FFD21F) Stripes */}
      {/* Row y=5 */}
      <Rect x="7" y="5" width="2" height="1" fill={PURPLE} />

      {/* Row y=6 */}
      <Rect x="6" y="6" width="2" height="1" fill={PURPLE} />
      <Rect x="8" y="6" width="2" height="1" fill={YELLOW} />

      {/* Row y=7 */}
      <Rect x="6" y="7" width="1" height="1" fill={PURPLE} />
      <Rect x="7" y="7" width="2" height="1" fill={YELLOW} />
      <Rect x="9" y="7" width="1" height="1" fill={PURPLE} />

      {/* Row y=8 */}
      <Rect x="5" y="8" width="1" height="1" fill={YELLOW} />
      <Rect x="6" y="8" width="2" height="1" fill={YELLOW} />
      <Rect x="8" y="8" width="3" height="1" fill={PURPLE} />

      {/* Row y=9 */}
      <Rect x="5" y="9" width="2" height="1" fill={YELLOW} />
      <Rect x="7" y="9" width="3" height="1" fill={PURPLE} />
      <Rect x="10" y="9" width="1" height="1" fill={YELLOW} />

      {/* Row y=10 */}
      <Rect x="4" y="10" width="2" height="1" fill={YELLOW} />
      <Rect x="6" y="10" width="3" height="1" fill={PURPLE} />
      <Rect x="9" y="10" width="3" height="1" fill={YELLOW} />

      {/* Row y=11 */}
      <Rect x="4" y="11" width="1" height="1" fill={PURPLE} />
      <Rect x="5" y="11" width="3" height="1" fill={PURPLE} />
      <Rect x="8" y="11" width="3" height="1" fill={YELLOW} />
      <Rect x="11" y="11" width="1" height="1" fill={PURPLE} />

      {/* Row y=12 */}
      <Rect x="3" y="12" width="4" height="1" fill={PURPLE} />
      <Rect x="7" y="12" width="3" height="1" fill={YELLOW} />
      <Rect x="10" y="12" width="3" height="1" fill={PURPLE} />

      {/* Row y=13 */}
      <Rect x="3" y="13" width="3" height="1" fill={PURPLE} />
      <Rect x="6" y="13" width="3" height="1" fill={YELLOW} />
      <Rect x="9" y="13" width="4" height="1" fill={PURPLE} />

      {/* Tiny Pixel Star / Sparkle Dots Inside Stripes */}
      <Rect x="7" y="6" width="1" height="1" fill={PURPLE_LIGHT} />
      <Rect x="8" y="9" width="1" height="1" fill={YELLOW_BRIGHT} />
      <Rect x="5" y="12" width="1" height="1" fill="#FFFFFF" />
      <Rect x="11" y="12" width="1" height="1" fill={YELLOW_BRIGHT} />
      <Rect x="7" y="11" width="1" height="1" fill={PURPLE_LIGHT} />

      {/* Festive Yellow Scalloped Bottom Brim (Row y=14) */}
      <Rect x="2" y="14" width="12" height="1" fill={YELLOW} />
      <Rect x="4" y="14" width="1" height="1" fill={YELLOW_BRIGHT} />
      <Rect x="8" y="14" width="1" height="1" fill={YELLOW_BRIGHT} />
      <Rect x="11" y="14" width="1" height="1" fill={YELLOW_BRIGHT} />
    </Svg>
  );
}
