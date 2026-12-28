import React from 'react';
import { formatRupee, formatTotalWeight, toGrams } from '../utils/formatters';

export default function SummaryCards({ entries }) {
  const totalEntries = entries.length;
  const totalGrams = entries.reduce(
    (sum, item) => sum + toGrams(item.quantity, item.unit || 'kg'),
    0
  );
  const totalRupee = entries.reduce((sum, item) => sum + (parseFloat(item.rupee) || 0), 0);
  const avgRatePerKg = totalGrams > 0 ? (totalRupee / totalGrams) * 1000 : 0;

  const cards = [
    {
      label: 'Total Entries',
      value: totalEntries.toLocaleString('en-IN'),
      sub: totalEntries === 1 ? '1 recorded transaction' : `${totalEntries} recorded transactions`,
      badgeClass: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
    },
    {
      label: 'Total Quantity',
      value: formatTotalWeight(entries),
      sub: totalGrams > 0 ? `${Math.round(totalGrams).toLocaleString('en-IN')} g combined` : 'No weight recorded yet',
      badgeClass: 'bg-amber-50 text-amber-600 border-amber-100',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"
          />
        </svg>
      ),
    },
    {
      label: 'Total Revenue',
      value: formatRupee(totalRupee),
      sub: avgRatePerKg > 0 ? `Avg ${formatRupee(avgRatePerKg)} / kg` : 'Add entries to see avg rate',
      badgeClass: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M9 8h6m-5 0a3 3 0 110 6H9l3 3m-3-6h6m6 1a9 9 0 11-18 0 9 9 0 0118 0z"
  />
</svg>
      ),
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-slate-300/80 p-5 transition-all"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {card.label}
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 tabular-nums truncate">
                {card.value}
              </p>
            </div>
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${card.badgeClass}`}>
              {card.icon}
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-3 tabular-nums">{card.sub}</p>
        </div>
      ))}
    </section>
  );
}