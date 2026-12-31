import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api, getToken, setToken, clearToken } from './api/client';
import { DEFAULT_FILTERS } from './utils/formatters';
import Login from './components/Login';
import Navbar from './components/Navbar';
import SummaryCards from './components/SummaryCards';
import SalesForm from './components/SalesForm';
import SalesTable from './components/SalesTable';
import ConfirmModal from './components/ConfirmModal';
import Toast from './components/Toast';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [entries, setEntries] = useState([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [settlingId, setSettlingId] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [entryToDelete, setEntryToDelete] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const handleFilterChange = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleLogout = useCallback(
    (message) => {
      clearToken();
      setUser(null);
      setEntries([]);
      setEditingEntry(null);
      setEntryToDelete(null);
      setFilters(DEFAULT_FILTERS);
      if (message) {
        showToast(message, 'error');
      }
    },
    [showToast]
  );

  // Unique customer suggestions for form autocomplete & filter dropdown
  const customerSuggestions = useMemo(() => {
    const seen = new Map();
    entries.forEach((item) => {
      const cleanName = (item.customerName || '').trim().replace(/\s+/g, ' ');
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      if (!seen.has(key)) seen.set(key, cleanName);
    });
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  }, [entries]);

  // Restore session from stored JWT on page load
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => clearToken())
      .finally(() => setCheckingAuth(false));
  }, []);

  // Fetch sales entries whenever user signs in
  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoadingEntries(true);

    api
      .getSales()
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          handleLogout('Session expired. Please sign in again.');
        } else {
          showToast(err.message || 'Failed to load sales entries.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingEntries(false);
      });

    return () => {
      active = false;
    };
  }, [user, handleLogout, showToast]);

  const handleLogin = ({ token, user: userData }) => {
    setToken(token);
    setUser(userData);
    showToast(userData.isDemo ? 'Signed in with Demo account' : 'Signed in successfully');
  };

  const handleSaveEntry = async (payload) => {
    setIsSaving(true);
    try {
      if (editingEntry) {
        const updated = await api.updateSale(editingEntry.id, payload);
        setEntries((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setEditingEntry(null);
        showToast('Sales entry updated');
      } else {
        const created = await api.createSale(payload);
        setEntries((prev) => [created, ...prev]);
        showToast('Sales entry added');
      }
      return true;
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Session expired. Please sign in again.');
      } else {
        showToast(err.message || 'Could not save sales entry.', 'error');
      }
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkPaid = async (entry, method) => {
    setSettlingId(entry.id);
    try {
      const updated = await api.updateSale(entry.id, {
        date: entry.date,
        customerName: entry.customerName || '',
        quantity: entry.quantity,
        unit: entry.unit || 'kg',
        rupee: entry.rupee,
        paymentStatus: method,
        pendingAmount: 0,
      });
      setEntries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      if (editingEntry?.id === updated.id) setEditingEntry(null);
      showToast(`Marked paid via ${method === 'online' ? 'Online' : 'Cash'}`);
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Session expired. Please sign in again.');
      } else {
        showToast(err.message || 'Could not settle pending payment.', 'error');
      }
    } finally {
      setSettlingId(null);
    }
  };

  // Clears conflicting date/unit/amount filters so older pending balances appear cleanly
  const handleSelectPendingCustomer = (customer) => {
    setFilters({
      ...DEFAULT_FILTERS,
      status: 'pending',
      customerSearch: customer.isUnnamed ? '' : customer.name,
      onlyUnnamed: Boolean(customer.isUnnamed),
    });
    document.getElementById('sales-records')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleStartEdit = (entry) => {
    setEditingEntry(entry);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmDelete = async (id) => {
    try {
      await api.deleteSale(id);
      setEntries((prev) => prev.filter((item) => item.id !== id));
      if (editingEntry?.id === id) setEditingEntry(null);
      setEntryToDelete(null);
      showToast('Sales entry deleted');
    } catch (err) {
      if (err.status === 401) {
        handleLogout('Session expired. Please sign in again.');
      } else {
        showToast(err.message || 'Could not delete sales entry.', 'error');
      }
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <span className="h-5 w-5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          Checking session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar user={user} onLogout={() => handleLogout()} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <SummaryCards
          entries={entries}
          onSelectCustomer={handleSelectPendingCustomer}
        />
        <SalesForm
          onSave={handleSaveEntry}
          editingEntry={editingEntry}
          onCancelEdit={() => setEditingEntry(null)}
          isSaving={isSaving}
          customerSuggestions={customerSuggestions}
        />

        {loadingEntries ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-10 flex items-center justify-center gap-3 text-sm text-slate-500">
            <span className="h-5 w-5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
            Loading sales records...
          </div>
        ) : (
          <SalesTable
            entries={entries}
            editingId={editingEntry?.id}
            onEdit={handleStartEdit}
            onDeleteRequest={setEntryToDelete}
            onMarkPaid={handleMarkPaid}
            settlingId={settlingId}
            onNotify={(msg) => showToast(msg)}
            filters={filters}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
            customerSuggestions={customerSuggestions}
          />
        )}
      </main>

      <ConfirmModal
        entry={entryToDelete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setEntryToDelete(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}