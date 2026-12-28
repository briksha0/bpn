import React, { useState, useEffect, useCallback } from 'react';
import Login from './components/Login';
import Navbar from './components/Navbar';
import SummaryCards from './components/SummaryCards';
import SalesForm from './components/SalesForm';
import SalesTable from './components/SalesTable';
import ConfirmModal from './components/ConfirmModal';
import Toast from './components/Toast';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sales_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [entries, setEntries] = useState([]);
  const [editingEntry, setEditingEntry] = useState(null);
  const [entryToDelete, setEntryToDelete] = useState(null);
  const [toast, setToast] = useState(null);

  const storageKey = user ? `sales_entries_${user.email}` : null;

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (storageKey) {
      try {
        const savedEntries = localStorage.getItem(storageKey);
        setEntries(savedEntries ? JSON.parse(savedEntries) : []);
      } catch {
        setEntries([]);
      }
    }
  }, [storageKey]);

  const persistEntries = (updated) => {
    setEntries(updated);
    if (storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('sales_current_user', JSON.stringify(userData));
    showToast(userData.isDemo ? 'Signed in with Demo account' : 'Signed in successfully');
  };

  const handleLogout = () => {
    setUser(null);
    setEntries([]);
    setEditingEntry(null);
    setEntryToDelete(null);
    localStorage.removeItem('sales_current_user');
  };

  const handleSaveEntry = (entry) => {
    const exists = entries.some((e) => e.id === entry.id);
    const updated = exists
      ? entries.map((e) => (e.id === entry.id ? entry : e))
      : [entry, ...entries];

    persistEntries(updated);
    setEditingEntry(null);
    showToast(exists ? 'Sales entry updated' : 'Sales entry added');
  };

  const handleStartEdit = (entry) => {
    setEditingEntry(entry);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmDelete = (id) => {
    persistEntries(entries.filter((e) => e.id !== id));
    if (editingEntry?.id === id) setEditingEntry(null);
    setEntryToDelete(null);
    showToast('Sales entry deleted');
  };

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
      <Navbar user={user} onLogout={handleLogout} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <SummaryCards entries={entries} />
        <SalesForm
          onSave={handleSaveEntry}
          editingEntry={editingEntry}
          onCancelEdit={() => setEditingEntry(null)}
        />
        <SalesTable
          entries={entries}
          editingId={editingEntry?.id}
          onEdit={handleStartEdit}
          onDeleteRequest={setEntryToDelete}
          onNotify={(msg) => showToast(msg)}
        />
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