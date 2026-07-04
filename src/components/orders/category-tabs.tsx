'use client';

export function CategoryTabs({
  categories,
  active,
  onChange,
}: {
  categories: string[];
  active: string;
  onChange: (category: string) => void;
}) {
  return (
    <div className="flex gap-stack-default overflow-x-auto no-scrollbar py-2">
      {['All', ...categories].map((cat) => (
        <button
          key={cat}
          onClick={() => onChange(cat)}
          className={`whitespace-nowrap px-6 py-2 rounded-full font-label-md text-label-md transition-all active:scale-95 ${
            active === cat
              ? 'bg-primary text-on-primary'
              : 'bg-surface-card text-on-surface-variant border border-border-subtle'
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}
