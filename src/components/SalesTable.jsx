import React, { useState, useMemo, useEffect } from 'react';
import {
  formatRupee,
  formatTotalWeight,
  formatDisplayDate,
  formatWeekday,
  getRatePerKg,
  getTodayDate,
  getPaidAmount,
  getPendingAmount,
  getDatePresetRange,
  matchesSaleFilters,
  hasActiveFilters,
  exportToCSV,
  toGrams,
} from '../utils/formatters';

const DATE_PRESETS = [
  { key: 'all', label: 'All Dates' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7', label: '7 Days' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: 'custom', label: 'Custom' },
];

function SortIcon({ active, direction }) {
  return (
    <span
      className={`inline-flex flex-col ml-1.5 leading-none ${
        active ? 'text-indigo-600' : 'text-slate-300'
      }`}
    >
      <svg
        className={`w-2.5 h-2.5 -mb-0.5 ${
          active && direction === 'asc' ? 'text-indigo-600' : 'text-slate-300'
        }`}
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path d="M10 4l6 8H4l6-8z" />
      </svg>
      <svg
        className={`w-2.5 h-2.5 -mt-0.5 ${
          active && direction === 'desc' ? 'text-indigo-600' : 'text-slate-300'
        }`}
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path d="M10 16l-6-8h12l-6 8z" />
      </svg>
    </span>
  );
}

function StatusBadge({ entry }) {
  const rupee = parseFloat(entry.rupee) || 0;
  const pending = getPendingAmount(entry);
  const paid = getPaidAmount(entry);
  const status = entry.paymentStatus || 'cash';

  if (pending >= rupee && rupee > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Pending
      </span>
    );
  }

  if (status === 'online') {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/80">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          Online
        </span>
        {pending > 0 && (
          <span className="text-[11px] font-medium text-rose-600">Partial</span>
        )}
      </div>
    );
  }

  if (status === 'cash') {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Cash
        </span>
        {pending > 0 && (
          <span className="text-[11px] font-medium text-rose-600">Partial</span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Pending
      </span>
      {paid > 0 && (
        <span className="text-[11px] font-medium text-slate-500 tabular-nums">
          Paid {formatRupee(paid)}
        </span>
      )}
    </div>
  );
}

export default function SalesTable({
  entries,
  editingId,
  onEdit,
  onDeleteRequest,
  onMarkPaid,
  settlingId,
  onNotify,
  filters,
  onFilterChange,
  onResetFilters,
  customerSuggestions = [],
}) {
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
  const [settlingRowId, setSettlingRowId] = useState(null);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const today = getTodayDate();

  useEffect(() => {
    setSettlingRowId(null);
  }, [filters]);

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleDatePreset = (presetKey) => {
    if (presetKey === 'custom') {
      onFilterChange({ datePreset: 'custom' });
      return;
    }
    const range = getDatePresetRange(presetKey);
    onFilterChange({
      datePreset: presetKey,
      fromDate: range.fromDate,
      toDate: range.toDate,
    });
  };

  const handleCustomerDropdown = (value) => {
    if (value === '__all__') {
      onFilterChange({ customerSearch: '', onlyUnnamed: false });
    } else if (value === '__unnamed__') {
      onFilterChange({ customerSearch: '', onlyUnnamed: true });
    } else {
      onFilterChange({ customerSearch: value, onlyUnnamed: false });
    }
  };

  const dropdownValue = useMemo(() => {
    if (filters.onlyUnnamed) return '__unnamed__';
    const trimmed = (filters.customerSearch || '').trim();
    if (!trimmed) return '__all__';
    const exactMatch = customerSuggestions.find(
      (name) => name.toLowerCase() === trimmed.toLowerCase()
    );
    return exactMatch || '__custom__';
  }, [filters.onlyUnnamed, filters.customerSearch, customerSuggestions]);

  // Live counts for status chips (respecting all non-status filters)
  const statusCounts = useMemo(() => {
    const counts = { all: 0, online: 0, cash: 0, pending: 0 };
    entries.forEach((e) => {
      if (!matchesSaleFilters(e, filters, { ignoreStatus: true })) return;
      counts.all += 1;
      const status = e.paymentStatus || 'cash';
      const paid = getPaidAmount(e);
      const pending = getPendingAmount(e);
      if (status === 'online' && paid > 0) counts.online += 1;
      if (status === 'cash' && paid > 0) counts.cash += 1;
      if (pending > 0 || status === 'pending') counts.pending += 1;
    });
    return counts;
  }, [entries, filters]);

  const filteredAndSorted = useMemo(() => {
    const filtered = entries.filter((e) => matchesSaleFilters(e, filters));

    return [...filtered].sort((a, b) => {
      if (sortConfig.key === 'customerName') {
        const aName = (a.customerName || '').trim().toLowerCase();
        const bName = (b.customerName || '').trim().toLowerCase();
        if (!aName && !bName) return b.id - a.id;
        if (!aName) return 1;
        if (!bName) return -1;
        const cmp = aName.localeCompare(bName);
        if (cmp !== 0) return sortConfig.direction === 'asc' ? cmp : -cmp;
        return b.id - a.id;
      }

      let aVal;
      let bVal;

      if (sortConfig.key === 'quantity') {
        aVal = toGrams(a.quantity, a.unit || 'kg');
        bVal = toGrams(b.quantity, b.unit || 'kg');
      } else if (sortConfig.key === 'pendingAmount') {
        aVal = getPendingAmount(a);
        bVal = getPendingAmount(b);
      } else {
        aVal = a[sortConfig.key];
        bVal = b[sortConfig.key];
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return b.id - a.id;
    });
  }, [entries, filters, sortConfig]);

  const footerTotals = useMemo(() => {
    const names = new Set();

    const totals = filteredAndSorted.reduce(
      (acc, item) => {
        const status = item.paymentStatus || 'cash';
        const paid = getPaidAmount(item);
        const pending = getPendingAmount(item);
        const cleanName = (item.customerName || '').trim().toLowerCase();
        if (cleanName) names.add(cleanName);

        acc.revenue += parseFloat(item.rupee) || 0;
        acc.pending += pending;
        if (status === 'online') acc.online += paid;
        if (status === 'cash') acc.cash += paid;
        return acc;
      },
      { revenue: 0, pending: 0, online: 0, cash: 0 }
    );

    return { ...totals, customerCount: names.size };
  }, [filteredAndSorted]);

  const isInvalidDateRange = Boolean(
    filters.fromDate && filters.toDate && filters.fromDate > filters.toDate
  );

  const isInvalidAmountRange = Boolean(
    filters.minRupee !== '' &&
      filters.maxRupee !== '' &&
      !isNaN(parseFloat(filters.minRupee)) &&
      !isNaN(parseFloat(filters.maxRupee)) &&
      parseFloat(filters.minRupee) > parseFloat(filters.maxRupee)
  );

  const advancedFilterCount =
    (filters.unit !== 'all' ? 1 : 0) +
    (filters.minRupee !== '' || filters.maxRupee !== '' ? 1 : 0);

  const isFiltered = hasActiveFilters(filters);

  const activeChips = useMemo(() => {
    const chips = [];

    if (filters.fromDate || filters.toDate) {
      let label = '';
      if (filters.datePreset === 'today') label = 'Date: Today';
      else if (filters.datePreset === 'yesterday') label = 'Date: Yesterday';
      else if (filters.datePreset === 'last7') label = 'Date: Last 7 Days';
      else if (filters.datePreset === 'thisMonth') label = 'Date: This Month';
      else if (filters.datePreset === 'lastMonth') label = 'Date: Last Month';
      else if (filters.fromDate && filters.toDate) {
        label =
          filters.fromDate === filters.toDate
            ? `Date: ${formatDisplayDate(filters.fromDate)}`
            : `Date: ${formatDisplayDate(filters.fromDate)} – ${formatDisplayDate(filters.toDate)}`;
      } else if (filters.fromDate) {
        label = `From: ${formatDisplayDate(filters.fromDate)}`;
      } else {
        label = `Until: ${formatDisplayDate(filters.toDate)}`;
      }
      chips.push({
        key: 'date',
        label,
        onRemove: () => onFilterChange({ datePreset: 'all', fromDate: '', toDate: '' }),
      });
    }

    if (filters.status !== 'all') {
      const cap = filters.status.charAt(0).toUpperCase() + filters.status.slice(1);
      chips.push({
        key: 'status',
        label: `Status: ${cap}`,
        onRemove: () => onFilterChange({ status: 'all' }),
      });
    }

    if (filters.onlyUnnamed) {
      chips.push({
        key: 'customer',
        label: 'Customer: Unnamed only',
        onRemove: () => onFilterChange({ onlyUnnamed: false }),
      });
    } else if ((filters.customerSearch || '').trim()) {
      chips.push({
        key: 'customer',
        label: `Customer: ${filters.customerSearch.trim()}`,
        onRemove: () => onFilterChange({ customerSearch: '' }),
      });
    }

    if (filters.unit !== 'all') {
      chips.push({
        key: 'unit',
        label: `Unit: ${filters.unit}`,
        onRemove: () => onFilterChange({ unit: 'all' }),
      });
    }

    if (filters.minRupee !== '' || filters.maxRupee !== '') {
      let label = '';
      if (filters.minRupee !== '' && filters.maxRupee !== '') {
        label = `Amount: ${formatRupee(filters.minRupee)} – ${formatRupee(filters.maxRupee)}`;
      } else if (filters.minRupee !== '') {
        label = `Min Amount: ${formatRupee(filters.minRupee)}`;
      } else {
        label = `Max Amount: ${formatRupee(filters.maxRupee)}`;
      }
      chips.push({
        key: 'amount',
        label,
        onRemove: () => onFilterChange({ minRupee: '', maxRupee: '' }),
      });
    }

    return chips;
  }, [filters, onFilterChange]);

  const handleExport = () => {
    if (exportToCSV(filteredAndSorted)) {
      onNotify?.(`Exported ${filteredAndSorted.length} record(s) to CSV`);
    }
  };

  const handleSettleClick = async (entry, method) => {
    await onMarkPaid?.(entry, method);
    setSettlingRowId(null);
  };

  const statusTabs = [
    { key: 'all', label: 'All', count: statusCounts.all },
    { key: 'online', label: 'Online', count: statusCounts.online },
    { key: 'cash', label: 'Cash', count: statusCounts.cash },
    { key: 'pending', label: 'Pending', count: statusCounts.pending },
  ];

  return (
    <section
      id="sales-records"
      className="scroll-mt-20 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
    >
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-200/80 space-y-3.5">
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold text-slate-900">Sales Records</h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 tabular-nums">
              {isFiltered
                ? `${filteredAndSorted.length} of ${entries.length}`
                : entries.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMoreFilters((prev) => !prev)}
              aria-expanded={showMoreFilters}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-xl transition ${
                showMoreFilters || advancedFilterCount > 0
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              <span>More Filters</span>
              {advancedFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                  {advancedFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={!filteredAndSorted.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white rounded-xl shadow-xs transition"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4"
                />
              </svg>
              Export CSV{isFiltered && filteredAndSorted.length > 0 ? ` (${filteredAndSorted.length})` : ''}
            </button>
          </div>
        </div>

        {/* Row 1: Payment Status Chips + Customer Search/Select */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="inline-flex flex-wrap p-0.5 bg-slate-100 rounded-xl gap-0.5 w-fit">
            {statusTabs.map((tab) => {
              const active = filters.status === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onFilterChange({ status: tab.key })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      active
                        ? tab.key === 'pending'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-slate-100 text-slate-700'
                        : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Customer Search */}
            <div className="relative flex-1 sm:flex-none">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                  />
                </svg>
              </span>
              <input
                type="text"
                value={filters.customerSearch}
                onChange={(e) =>
                  onFilterChange({ customerSearch: e.target.value, onlyUnnamed: false })
                }
                placeholder="Search customer..."
                aria-label="Search by customer name"
                className="w-full sm:w-48 pl-8 pr-7 py-1.5 text-xs font-medium bg-slate-50/70 border border-slate-200 rounded-xl text-slate-700 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />
              {filters.customerSearch && (
                <button
                  type="button"
                  onClick={() => onFilterChange({ customerSearch: '' })}
                  aria-label="Clear customer search"
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-700"
                >
                  ×
                </button>
              )}
            </div>

            {/* Customer Dropdown */}
            <select
              value={dropdownValue}
              onChange={(e) => handleCustomerDropdown(e.target.value)}
              aria-label="Select customer filter"
              className="px-3 py-1.5 text-xs font-medium bg-slate-50/70 border border-slate-200 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition max-w-[180px]"
            >
              <option value="__all__">All Customers</option>
              <option value="__unnamed__">Unnamed only</option>
              {dropdownValue === '__custom__' && (
                <option value="__custom__">Search: {filters.customerSearch}</option>
              )}
              {customerSuggestions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Date Presets & From/To Range */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-100 rounded-xl w-fit">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => handleDatePreset(preset.key)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  filters.datePreset === preset.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor="filter-from-date" className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                From
              </label>
              <input
                id="filter-from-date"
                type="date"
                value={filters.fromDate}
                onChange={(e) =>
                  onFilterChange({ datePreset: 'custom', fromDate: e.target.value })
                }
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50/70 border border-slate-200 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="filter-to-date" className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                To
              </label>
              <input
                id="filter-to-date"
                type="date"
                value={filters.toDate}
                onChange={(e) =>
                  onFilterChange({ datePreset: 'custom', toDate: e.target.value })
                }
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50/70 border border-slate-200 rounded-xl text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />
            </div>
          </div>
        </div>

        {/* Collapsible Advanced Filters (Unit & Amount Range) */}
        {showMoreFilters && (
          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
            <div className="sm:col-span-4">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Quantity Unit
              </span>
              <div className="grid grid-cols-3 p-0.5 bg-slate-200/70 rounded-xl gap-0.5">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'kg', label: 'kg' },
                  { key: 'g', label: 'g' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onFilterChange({ unit: opt.key })}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                      filters.unit === opt.key
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="filter-min-rupee"
                className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5"
              >
                Min Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-xs font-semibold pointer-events-none">
                  ₹
                </span>
                <input
                  id="filter-min-rupee"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={filters.minRupee}
                  onChange={(e) => onFilterChange({ minRupee: e.target.value })}
                  placeholder="0"
                  className="w-full pl-7 pr-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="filter-max-rupee"
                className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5"
              >
                Max Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-xs font-semibold pointer-events-none">
                  ₹
                </span>
                <input
                  id="filter-max-rupee"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={filters.maxRupee}
                  onChange={(e) => onFilterChange({ maxRupee: e.target.value })}
                  placeholder="Any"
                  className="w-full pl-7 pr-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {/* Inline Validation Warnings for Ranges */}
        {isInvalidDateRange && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <span>From date is after To date, so no rows match.</span>
            <button
              type="button"
              onClick={() =>
                onFilterChange({
                  datePreset: 'custom',
                  fromDate: filters.toDate,
                  toDate: filters.fromDate,
                })
              }
              className="font-semibold underline hover:text-amber-950"
            >
              Swap dates
            </button>
          </div>
        )}

        {isInvalidAmountRange && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <span>Minimum amount is greater than Maximum amount.</span>
            <button
              type="button"
              onClick={() =>
                onFilterChange({
                  minRupee: filters.maxRupee,
                  maxRupee: filters.minRupee,
                })
              }
              className="font-semibold underline hover:text-amber-950"
            >
              Swap amounts
            </button>
          </div>
        )}

        {/* Active Filter Pills + Live Filtered Totals Strip */}
        {isFiltered && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 hover:bg-indigo-100 transition"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
              <button
                type="button"
                onClick={onResetFilters}
                className="px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 transition"
              >
                Clear all
              </button>
            </div>

            {filteredAndSorted.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                <span className="font-semibold text-slate-700">
                  {formatTotalWeight(filteredAndSorted)}
                </span>
                <span className="font-semibold text-emerald-700">
                  Rev: {formatRupee(footerTotals.revenue)}
                </span>
                {footerTotals.pending > 0 && (
                  <span className="font-semibold text-rose-600">
                    Pending: {formatRupee(footerTotals.pending)}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th
                onClick={() => handleSort('date')}
                className="px-5 py-3.5 cursor-pointer select-none hover:text-slate-800 transition whitespace-nowrap"
              >
                <span className="inline-flex items-center">
                  Date
                  <SortIcon active={sortConfig.key === 'date'} direction={sortConfig.direction} />
                </span>
              </th>
              <th
                onClick={() => handleSort('customerName')}
                className="px-5 py-3.5 cursor-pointer select-none hover:text-slate-800 transition whitespace-nowrap"
              >
                <span className="inline-flex items-center">
                  Customer
                  <SortIcon
                    active={sortConfig.key === 'customerName'}
                    direction={sortConfig.direction}
                  />
                </span>
              </th>
              <th
                onClick={() => handleSort('quantity')}
                className="px-5 py-3.5 cursor-pointer select-none hover:text-slate-800 transition whitespace-nowrap"
              >
                <span className="inline-flex items-center">
                  Quantity
                  <SortIcon active={sortConfig.key === 'quantity'} direction={sortConfig.direction} />
                </span>
              </th>
              <th
                onClick={() => handleSort('rupee')}
                className="px-5 py-3.5 cursor-pointer select-none hover:text-slate-800 transition whitespace-nowrap"
              >
                <span className="inline-flex items-center">
                  Rupee (₹)
                  <SortIcon active={sortConfig.key === 'rupee'} direction={sortConfig.direction} />
                </span>
              </th>
              <th className="px-5 py-3.5 whitespace-nowrap">Status</th>
              <th
                onClick={() => handleSort('pendingAmount')}
                className="px-5 py-3.5 cursor-pointer select-none hover:text-slate-800 transition whitespace-nowrap"
              >
                <span className="inline-flex items-center">
                  Pending (₹)
                  <SortIcon
                    active={sortConfig.key === 'pendingAmount'}
                    direction={sortConfig.direction}
                  />
                </span>
              </th>
              <th className="px-5 py-3.5 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-sm">
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-slate-700 mt-3">
                    {isFiltered ? 'No sales records match your filters' : 'No sales entries yet'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {isFiltered
                      ? 'Adjust or reset your active filters to see more entries.'
                      : 'Add your first entry using the form above.'}
                  </p>
                  {isFiltered && (
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="mt-4 inline-flex items-center px-4 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition"
                    >
                      Reset All Filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((entry) => {
                const unit = entry.unit || 'kg';
                const isEditing = editingId === entry.id;
                const ratePerKg = getRatePerKg(entry.quantity, unit, entry.rupee);
                const pending = getPendingAmount(entry);
                const paid = getPaidAmount(entry);
                const isSettlingThis = settlingId === entry.id;
                const cleanName = (entry.customerName || '').trim();

                return (
                  <tr
                    key={entry.id}
                    className={`transition-colors ${
                      isEditing ? 'bg-indigo-50/70' : 'hover:bg-slate-50/90'
                    }`}
                  >
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-medium text-slate-900">{formatDisplayDate(entry.date)}</p>
                      <p className="text-xs text-slate-400">
                        {entry.date === today ? 'Today' : formatWeekday(entry.date)}
                      </p>
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {cleanName ? (
                        <button
                          type="button"
                          onClick={() =>
                            onFilterChange({ customerSearch: cleanName, onlyUnnamed: false })
                          }
                          title={`Filter by ${cleanName}`}
                          className="flex items-center gap-2 max-w-[190px] text-left hover:text-indigo-700 transition"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                            {cleanName.charAt(0).toUpperCase()}
                          </span>
                          <span className="font-medium text-slate-800 truncate">{cleanName}</span>
                        </button>
                      ) : (
                        <span className="text-slate-300 text-xs" title="No customer name">
                          —
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 tabular-nums">
                        <span className="font-semibold text-slate-800">{entry.quantity}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            unit === 'kg'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200/70'
                              : 'bg-amber-50 text-amber-700 border-amber-200/70'
                          }`}
                        >
                          {unit}
                        </span>
                      </span>
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap tabular-nums">
                      <p className="font-semibold text-slate-900">{formatRupee(entry.rupee)}</p>
                      {ratePerKg !== null && (
                        <p className="text-xs text-slate-400">{formatRupee(ratePerKg)} / kg</p>
                      )}
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <StatusBadge entry={entry} />
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap tabular-nums">
                      {pending > 0 ? (
                        <div>
                          <p className="font-semibold text-rose-600">{formatRupee(pending)}</p>
                          {paid > 0 && (
                            <p className="text-xs text-slate-400">Paid {formatRupee(paid)}</p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-700">
                          ₹0 (Settled)
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {pending > 0 &&
                          (settlingRowId === entry.id ? (
                            <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg mr-1">
                              <button
                                type="button"
                                disabled={isSettlingThis}
                                onClick={() => handleSettleClick(entry, 'cash')}
                                className="px-2 py-1 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md transition"
                              >
                                Cash
                              </button>
                              <button
                                type="button"
                                disabled={isSettlingThis}
                                onClick={() => handleSettleClick(entry, 'online')}
                                className="px-2 py-1 text-[11px] font-semibold bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-md transition"
                              >
                                Online
                              </button>
                              <button
                                type="button"
                                disabled={isSettlingThis}
                                onClick={() => setSettlingRowId(null)}
                                aria-label="Cancel settle"
                                className="px-1.5 py-1 text-slate-500 hover:text-slate-800 rounded-md"
                              >
                                ×
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSettlingRowId(entry.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition"
                            >
                              Settle
                            </button>
                          ))}

                        <button
                          type="button"
                          onClick={() => onEdit(entry)}
                          title="Edit entry"
                          aria-label="Edit entry"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                          <span className="hidden sm:inline">Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteRequest(entry)}
                          title="Delete entry"
                          aria-label="Delete entry"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M4 7h16"
                            />
                          </svg>
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          {/* Totals Footer */}
          {filteredAndSorted.length > 0 && (
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 text-sm">
                <td className="px-5 py-3.5 font-semibold text-slate-600 whitespace-nowrap">
                  {isFiltered ? 'Filtered Total' : 'Grand Total'}
                </td>
                <td className="px-5 py-3.5 text-xs font-medium text-slate-500 whitespace-nowrap">
                  {footerTotals.customerCount > 0
                    ? `${footerTotals.customerCount} ${footerTotals.customerCount === 1 ? 'customer' : 'customers'}`
                    : '—'}
                </td>
                <td className="px-5 py-3.5 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                  {formatTotalWeight(filteredAndSorted)}
                </td>
                <td className="px-5 py-3.5 font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                  {formatRupee(footerTotals.revenue)}
                </td>
                <td className="px-5 py-3.5 text-xs tabular-nums whitespace-nowrap">
                  <p className="text-sky-700 font-semibold">
                    Online: {formatRupee(footerTotals.online)}
                  </p>
                  <p className="text-emerald-700 font-semibold">
                    Cash: {formatRupee(footerTotals.cash)}
                  </p>
                </td>
                <td
                  className={`px-5 py-3.5 font-bold tabular-nums whitespace-nowrap ${
                    footerTotals.pending > 0 ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  {formatRupee(footerTotals.pending)}
                </td>
                <td className="px-5 py-3.5 text-right text-xs text-slate-400 whitespace-nowrap">
                  {filteredAndSorted.length} {filteredAndSorted.length === 1 ? 'row' : 'rows'}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}