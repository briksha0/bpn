import React, { useState, useEffect, useMemo } from 'react';
import { getTodayDate, getRatePerKg, formatRupee } from '../utils/formatters';

export default function SalesForm({ onSave, editingEntry, onCancelEdit }) {
  const [date, setDate] = useState(getTodayDate());
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [rupee, setRupee] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (editingEntry) {
      setDate(editingEntry.date);
      setQuantity(String(editingEntry.quantity));
      setUnit(editingEntry.unit || 'kg');
      setRupee(String(editingEntry.rupee));
    } else {
      setDate(getTodayDate());
      setQuantity('');
      setUnit('kg');
      setRupee('');
    }
  }, [editingEntry]);

  const liveRatePerKg = useMemo(
    () => getRatePerKg(quantity, unit, rupee),
    [quantity, unit, rupee]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const parsedQty = parseFloat(quantity);
    const parsedRupee = parseFloat(rupee);

    if (!date) {
      setError('Please select a date.');
      return;
    }
    if (isNaN(parsedQty) || parsedQty <= 0) {
      setError('Quantity must be greater than 0.');
      return;
    }
    if (isNaN(parsedRupee) || parsedRupee < 0) {
      setError('Rupee amount cannot be negative.');
      return;
    }

    onSave({
      id: editingEntry ? editingEntry.id : Date.now(),
      date,
      quantity: parsedQty,
      unit,
      rupee: parsedRupee,
    });

    if (!editingEntry) {
      setDate(getTodayDate());
      setQuantity('');
      setUnit('kg');
      setRupee('');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`bg-white rounded-2xl border shadow-xs p-5 sm:p-6 transition-all ${
        editingEntry
          ? 'border-indigo-300 ring-4 ring-indigo-500/10'
          : 'border-slate-200/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              editingEntry ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {editingEntry ? (
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            )}
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {editingEntry ? 'Edit Sales Entry' : 'Add Sales Entry'}
            </h2>
            <p className="text-xs text-slate-500">
              {editingEntry
                ? 'Update the details below and save your changes.'
                : 'Decimals allowed for both quantity and rupee amount.'}
            </p>
          </div>
        </div>

        {liveRatePerKg !== null && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-semibold tabular-nums">
            <span>Rate:</span>
            <span>{formatRupee(liveRatePerKg)} / kg</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200/80 text-red-700 text-sm">
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        {/* Date */}
        <div className="md:col-span-3">
          <label htmlFor="sales-date" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
            Date
          </label>
          <input
            id="sales-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
          />
        </div>

        {/* Quantity + kg/g segmented toggle */}
        <div className="md:col-span-4">
          <label htmlFor="sales-qty" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
            Quantity
          </label>
          <div className="flex items-stretch rounded-xl border border-slate-200 bg-slate-50/70 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/30 focus-within:border-indigo-500 transition overflow-hidden">
            <input
              id="sales-qty"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={unit === 'kg' ? 'e.g. 1.5' : 'e.g. 250'}
              className="w-full px-3.5 py-2.5 text-sm bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
            />
            <div
              role="group"
              aria-label="Quantity unit"
              className="flex items-center p-1 bg-slate-100/90 border-l border-slate-200 shrink-0 gap-0.5"
            >
              {['kg', 'g'].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setUnit(option)}
                  aria-pressed={unit === option}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    unit === option
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Rupee */}
        <div className="md:col-span-3">
          <label htmlFor="sales-rupee" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
            Rupee (₹)
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 font-semibold text-sm pointer-events-none">
              ₹
            </span>
            <input
              id="sales-rupee"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={rupee}
              onChange={(e) => setRupee(e.target.value)}
              placeholder="e.g. 250.50"
              className="w-full pl-8 pr-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition tabular-nums"
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="md:col-span-2 flex gap-2">
          <button
            type="submit"
            className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-sm font-semibold rounded-xl shadow-sm shadow-indigo-600/20 transition whitespace-nowrap"
          >
            {editingEntry ? 'Update' : 'Add Entry'}
          </button>
          {editingEntry && (
            <button
              type="button"
              onClick={onCancelEdit}
              title="Cancel editing"
              className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </form>
  );
}