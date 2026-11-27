import React from 'react';
import {
  Activity,
  Book,
  BookOpen,
  Brain,
  CheckCircle2,
  Code,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Leaf,
  Moon,
  Music,
  PenLine,
  Sparkles,
  Sun,
  type LucideProps,
} from 'lucide-react-native';

export const HABIT_ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Book,
  Dumbbell,
  Droplets,
  Brain,
  Moon,
  Code,
  Heart,
  Footprints,
  Sun,
  PenLine,
  Leaf,
  Coffee,
  Music,
  Flame,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Activity,
};

/**
 * Curated icons presented in the Habit Creation / Edit modal.
 */
export const HABIT_ICON_PICKER_LIST = [
  'Book',
  'Dumbbell',
  'Droplets',
  'Brain',
  'Moon',
  'Code',
  'Heart',
  'Footprints',
  'Sun',
  'PenLine',
  'Leaf',
  'Coffee',
  'Music',
  'Flame',
  'Sparkles',
  'CheckCircle2',
] as const;

interface HabitIconProps {
  name: string;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export function HabitIcon({ name, size = 18, color, strokeWidth = 2 }: HabitIconProps) {
  const IconComponent = HABIT_ICON_MAP[name] ?? CheckCircle2;
  return <IconComponent size={size} color={color} strokeWidth={strokeWidth} />;
}
