'use client';

export function RevenueBarChart({
  data,
  title,
}: {
  data: Array<{ label: string; amount: number }>;
  title: string;
}) {
  const max = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div className="lg:col-span-2 bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-loose">{title}</h3>
      <div className="h-64 flex justify-between gap-2 pt-8">
        {data.map((d) => (
          <div key={d.label} className="flex-1 h-full flex flex-col justify-end items-center group">
            <div
              className="w-full bg-primary/30 hover:bg-primary/50 rounded-t-lg transition-all"
              style={{ height: `${(d.amount / max) * 100}%`, minHeight: '2px' }}
            />
            <p className="text-[10px] mt-2 font-bold text-text-muted">{d.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
