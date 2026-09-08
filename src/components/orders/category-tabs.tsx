'use client';

export function CategoryTabs({
  categories,
  active,
  onChange,
  allLabel,
  allCount,
}: {
  categories: Array<{ name: string; count: number }>;
  active: string;
  onChange: (category: string) => void;
  allLabel: string;
  allCount: number;
}) {
  const items = [{ name: 'All', label: `${allLabel} (${allCount})` }, ...categories.map((c) => ({ name: c.name, label: `${c.name} (${c.count})` }))];
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar py-2">
      {items.map((item) => (
        <button
          key={item.name}
          onClick={() => onChange(item.name)}
          className={`whitespace-nowrap px-6 py-2 rounded-full font-label-md text-label-md transition-all active:scale-95 ${
            active === item.name
              ? 'bg-on-surface text-surface'
              : 'bg-surface-card border border-border-subtle text-on-surface-variant'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
