import {
  Car,
  Ellipsis,
  Film,
  GraduationCap,
  HeartPulse,
  Receipt,
  ShoppingBag,
  Sparkles,
  Tag,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  'graduation-cap': GraduationCap,
  film: Film,
  'heart-pulse': HeartPulse,
  receipt: Receipt,
  sparkles: Sparkles,
  ellipsis: Ellipsis,
  tag: Tag,
};

export function CategoryIconBadge({
  icon = 'tag',
  color = '#14452F',
  size = 'md',
}: {
  icon?: string;
  color?: string;
  size?: 'sm' | 'md';
}) {
  const Icon = iconMap[icon] ?? Tag;
  const dims = size === 'sm' ? 'h-9 w-9 rounded-full' : 'h-11 w-11 rounded-full';
  const iconDims = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div
      className={`${dims} flex items-center justify-center shrink-0 border border-[#E6ECE8] shadow-2xs`}
      style={{ backgroundColor: `${color}15`, color }}
    >
      <Icon className={iconDims} />
    </div>
  );
}
