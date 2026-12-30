import React, { useEffect } from 'react';
import { formatDisplayDate, formatRupee, getPendingAmount } from '../utils/formatters';

export default function ConfirmModal({ entry, onConfirm, onCancel }) {
  useEffect(() => {
    if (!entry) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [entry, onCancel]);

  if (!entry) return null;

  const pending = getPendingAmount(entry);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M4 7h16"
              />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 id="delete-modal-title" className="text-base font-semibold text-slate-900">
              Delete sales entry?
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              This action cannot be undone. The following record will be permanently removed:
            </p>
            <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-sm flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-slate-800">{formatDisplayDate(entry.date)}</p>
                {entry.customerName && (
                  <p className="text-xs font-medium text-slate-600 truncate mt-0.5">
                    {entry.customerName}
                  </p>
                )}
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {entry.quantity} {entry.unit || 'kg'}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-semibold text-slate-900 tabular-nums">
                  {formatRupee(entry.rupee)}
                </p>
                {pending > 0 && (
                  <p className="text-xs font-medium text-rose-600 tabular-nums mt-0.5">
                    Pending {formatRupee(pending)}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(entry.id)}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-xs transition"
          >
            Delete Entry
          </button>
        </div>
      </div>
    </div>
  );
}