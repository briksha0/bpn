import React, { useState, useMemo } from 'react';
import { formatRupee, exportToCSV, toGrams } from '../utils/formatters';

export default function SalesTable({ entries, onEdit, onDelete }) {
  const [filterDate, setFilterDate] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const filteredAndSorted = useMemo(() => {
    const filtered = filterDate
      ? entries.filter((e) => e.date.includes(filterDate))
      : entries;

    return [...filtered].sort((a, b) => {
      const aVal =
        sortConfig.key === 'quantity'
          ? toGrams(a.quantity, a.unit || 'kg')
          : a[sortConfig.key];
      const bVal =
        sortConfig.key === 'quantity'
          ? toGrams(b.quantity, b.unit || 'kg')
          : b[sortConfig.key];

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [entries, filterDate, sortConfig]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-800">Sales Records</h2>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {filterDate && (
            <button
              onClick={() => setFilterDate('')}
              className="text-xs text-slate-500 hover:text-slate-700"
            >
              Clear
            </button>
          )}
          <button
            onClick={() => exportToCSV(filteredAndSorted)}
            disabled={!filteredAndSorted.length}
            className="px-3 py-1.5 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg transition"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 text-slate-600 text-sm">
            <tr>
              <th
                onClick={() => handleSort('date')}
                className="px-6 py-3 font-medium cursor-pointer hover:text-indigo-600"
              >
                Date {sortConfig.key === 'date' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
              </th>
              <th
                onClick={() => handleSort('quantity')}
                className="px-6 py-3 font-medium cursor-pointer hover:text-indigo-600"
              >
                Quantity {sortConfig.key === 'quantity' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
              </th>
              <th
                onClick={() => handleSort('rupee')}
                className="px-6 py-3 font-medium cursor-pointer hover:text-indigo-600"
              >
                Rupee (₹) {sortConfig.key === 'rupee' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
              </th>
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200 text-sm">
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-8 text-center text-slate-400">
                  No sales entries found.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 text-slate-800">{entry.date}</td>
                  <td className="px-6 py-3 text-slate-800">
                    {entry.quantity} {entry.unit || 'kg'}
                  </td>
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {formatRupee(entry.rupee)}
                  </td>
                  <td className="px-6 py-3 text-right space-x-3">
                    <button
                      onClick={() => onEdit(entry)}
                      className="text-indigo-600 hover:underline font-medium"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDelete(entry.id)}
                      className="text-red-600 hover:underline font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}