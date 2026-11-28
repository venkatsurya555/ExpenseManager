interface StatusBadgeProps {
  status: string;
}

const styleMap: Record<string, string> = {
  ACTIVE: 'bg-[#E5F7DC] text-[#14452F] border-[#7ED957]/60',
  RESOLVED: 'bg-[#E5F7DC] text-[#14452F] border-[#7ED957]/60',
  SUSPENDED: 'bg-[#FCE9E5] text-[#E94F37] border-[#E94F37]/30',
  MAINTENANCE: 'bg-[#FCE9E5] text-[#E94F37] border-[#E94F37]/30',
  DEACTIVATED: 'bg-[#F4F7F5] text-[#5A6A62] border-[#DCE5DF]',
  INACTIVE: 'bg-[#F4F7F5] text-[#5A6A62] border-[#DCE5DF]',
  CLOSED: 'bg-[#F4F7F5] text-[#5A6A62] border-[#DCE5DF]',
  OPEN: 'bg-[#FDF0ED] text-[#E94F37] border-[#E94F37]/35',
  IN_PROGRESS: 'bg-[#0F1412] text-[#7ED957] border-[#0F1412]',
  ANNOUNCEMENT: 'bg-[#14452F] text-white border-[#14452F]',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const cls =
    styleMap[status] ?? 'bg-[#EDF3EF] text-[#14452F] border-[#DCE5DF]';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cls}`}
    >
      {status}
    </span>
  );
}
