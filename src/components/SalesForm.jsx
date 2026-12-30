import React, { useState, useEffect, useMemo } from 'react';
import { getTodayDate, getRatePerKg, formatRupee } from '../utils/formatters';

const STATUS_OPTIONS = [
  {
    value: 'cash',
    label: 'Cash',
    activeClass: 'bg-emerald-600 text-white shadow-xs',
  },
  {
    value: 'online',
    label: 'Online',
    activeClass: 'bg-sky-600 text-white shadow-xs',
  },
  {
    value: 'pending',
    label: 'Pending',
    activeClass: 'bg-rose-600 text-white shadow-xs',
  },
];

export default function SalesForm({
  onSave,
  editingEntry,
  onCancelEdit,
  isSaving,
  customerSuggestions = [],
}) {
  const [date, setDate] = useState(getTodayDate());
  const [customerName, setCustomerName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [rupee, setRupee] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('cash');
  const [pendingAmount, setPendingAmount] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (editingEntry) {
      setDate(editingEntry.date);
      setCustomerName(editingEntry.customerName || '');
      setQuantity(String(editingEntry.quantity));
      setUnit(editingEntry.unit || 'kg');
      setRupee(String(editingEntry.rupee));
      setPaymentStatus(editingEntry.paymentStatus || 'cash');
      setPendingAmount(String(editingEntry.pendingAmount ?? 0));
    } else {
      setDate(getTodayDate());
      setCustomerName('');
      setQuantity('');
      setUnit('kg');
      setRupee('');
      setPaymentStatus('cash');
      setPendingAmount('0');
    }
  }, [editingEntry]);

  const liveRatePerKg = useMemo(
    () => getRatePerKg(quantity, unit, rupee),
    [quantity, unit, rupee]
  );

  const livePaymentPreview = useMemo(() => {
    const r = parseFloat(rupee);
    if (isNaN(r) || r <= 0) return null;
    const p =
      pendingAmount.trim() === ''
        ? paymentStatus === 'pending'
          ? r
          : 0
        : parseFloat(pendingAmount);
    if (isNaN(p) || p < 0 || p > r) return null;
    return {
      paid: Math.max(0, Number((r - p).toFixed(2))),
      pending: Number(p.toFixed(2)),
    };
  }, [rupee, paymentStatus, pendingAmount]);

  const handleRupeeChange = (val) => {
    const prevRupee = rupee;
    setRupee(val);
    if (paymentStatus === 'pending' && (pendingAmount === '' || pendingAmount === prevRupee)) {
      setPendingAmount(val);
    }
  };

  const handleStatusChange = (nextStatus) => {
    setPaymentStatus(nextStatus);
    setError('');

    if (nextStatus === 'pending') {
      const r = parseFloat(rupee);
      setPendingAmount(!isNaN(r) && r > 0 ? String(r) : '');
    } else {
      setPendingAmount('0');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanCustomerName = customerName.trim().replace(/\s+/g, ' ');
    const parsedQty = parseFloat(quantity);
    const parsedRupee = parseFloat(rupee);

    if (!date) {
      setError('Please select a date.');
      return;
    }
    if (cleanCustomerName.length > 120) {
      setError('Customer name must be 120 characters or fewer.');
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

    const parsedPending =
      pendingAmount.trim() === ''
        ? paymentStatus === 'pending'
          ? parsedRupee
          : 0
        : parseFloat(pendingAmount);

    if (isNaN(parsedPending) || parsedPending < 0) {
      setError('Pending amount cannot be negative.');
      return;
    }
    if (parsedPending > parsedRupee) {
      setError('Pending amount cannot be greater than the rupee amount.');
      return;
    }

    const saved = await onSave({
      date,
      customerName: cleanCustomerName,
      quantity: parsedQty,
      unit,
      rupee: parsedRupee,
      paymentStatus,
      pendingAmount: parsedPending,
    });

    if (saved && !editingEntry) {
      setDate(getTodayDate());
      setCustomerName('');
      setQuantity('');
      setUnit('kg');
      setRupee('');
      setPaymentStatus('cash');
      setPendingAmount('0');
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
                ? 'Update sale, customer, or payment details below.'
                : 'Add an optional customer name to track who owes each pending amount.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {liveRatePerKg !== null && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-semibold tabular-nums">
              <span>Rate:</span>
              <span>{formatRupee(liveRatePerKg)} / kg</span>
            </div>
          )}
          {livePaymentPreview && livePaymentPreview.pending > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-semibold tabular-nums">
              <span>Paid {formatRupee(livePaymentPreview.paid)}</span>
              <span className="text-rose-300">|</span>
              <span>Pending {formatRupee(livePaymentPreview.pending)}</span>
            </div>
          )}
        </div>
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

      <div className="space-y-4">
        {/* Row 1: Date, Quantity, Total Rupee */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4">
            <label
              htmlFor="sales-date"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
            >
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

          <div className="md:col-span-4">
            <label
              htmlFor="sales-qty"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
            >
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

          <div className="md:col-span-4">
            <label
              htmlFor="sales-rupee"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
            >
              Total Rupee (₹)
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
                onChange={(e) => handleRupeeChange(e.target.value)}
                placeholder="e.g. 500.00"
                className="w-full pl-8 pr-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Row 2: Customer Name, Payment Status, Pending Amount */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="sales-customer"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
            >
              <span>Customer Name</span>
              <span className="normal-case font-normal text-slate-400">(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </span>
              <input
                id="sales-customer"
                type="text"
                list="customer-suggestions"
                maxLength={120}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                autoComplete="off"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />
              {customerSuggestions.length > 0 && (
                <datalist id="customer-suggestions">
                  {customerSuggestions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              )}
            </div>
          </div>

          <div className="md:col-span-4">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Payment Status
            </span>
            <div
              role="group"
              aria-label="Payment status"
              className="grid grid-cols-3 p-1 bg-slate-100 rounded-xl gap-1"
            >
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleStatusChange(option.value)}
                  aria-pressed={paymentStatus === option.value}
                  className={`py-2 text-xs font-semibold rounded-lg transition ${
                    paymentStatus === option.value
                      ? option.activeClass
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="sales-pending"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
            >
              Pending Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 font-semibold text-sm pointer-events-none">
                ₹
              </span>
              <input
                id="sales-pending"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={pendingAmount}
                onChange={(e) => setPendingAmount(e.target.value)}
                placeholder={paymentStatus === 'pending' && rupee ? rupee : '0'}
                className="w-full pl-8 pr-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Row 3: Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-400">
            {paymentStatus === 'pending' && !customerName.trim()
              ? 'Tip: Add a customer name so this pending balance appears under their name.'
              : 'Leave Pending Amount at 0 when paid in full.'}
          </p>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {editingEntry && (
              <button
                type="button"
                disabled={isSaving}
                onClick={onCancelEdit}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 sm:flex-none sm:min-w-[140px] py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] text-white text-sm font-semibold rounded-xl shadow-sm shadow-indigo-600/20 transition whitespace-nowrap"
            >
              {isSaving ? 'Saving...' : editingEntry ? 'Update Entry' : 'Add Entry'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}