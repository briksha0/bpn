export const DEFAULT_FILTERS = {
  datePreset: 'all', // 'all' | 'today' | 'yesterday' | 'last7' | 'thisMonth' | 'lastMonth' | 'custom'
  fromDate: '',
  toDate: '',
  status: 'all', // 'all' | 'online' | 'cash' | 'pending'
  customerSearch: '',
  onlyUnnamed: false,
  unit: 'all', // 'all' | 'kg' | 'g'
  minRupee: '',
  maxRupee: '',
};

export const formatRupee = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

export const toGrams = (quantity, unit = 'kg') => {
  const value = parseFloat(quantity) || 0;
  return unit === 'kg' ? value * 1000 : value;
};

export const getRatePerKg = (quantity, unit = 'kg', rupee = 0) => {
  const grams = toGrams(quantity, unit);
  const amount = parseFloat(rupee);
  if (grams <= 0 || isNaN(amount) || amount < 0) return null;
  return (amount / grams) * 1000;
};

export const getPendingAmount = (entry) => {
  const rupee = parseFloat(entry?.rupee) || 0;
  const rawPending =
    entry?.pendingAmount !== undefined && entry?.pendingAmount !== null
      ? parseFloat(entry.pendingAmount)
      : entry?.paymentStatus === 'pending'
        ? rupee
        : 0;

  if (isNaN(rawPending) || rawPending <= 0) return 0;
  return Math.min(Number(rawPending.toFixed(2)), Number(rupee.toFixed(2)));
};

export const getPaidAmount = (entry) => {
  const rupee = parseFloat(entry?.rupee) || 0;
  const pending = getPendingAmount(entry);
  return Math.max(0, Number((rupee - pending).toFixed(2)));
};

export const getPendingByCustomer = (entries) => {
  const grouped = new Map();

  entries.forEach((item) => {
    const pending = getPendingAmount(item);
    if (pending <= 0) return;

    const cleanName = (item?.customerName || '').trim().replace(/\s+/g, ' ');
    const isUnnamed = !cleanName;
    const key = isUnnamed ? '__unnamed__' : cleanName.toLowerCase();

    const existing = grouped.get(key);
    if (existing) {
      existing.totalPending = Number((existing.totalPending + pending).toFixed(2));
      existing.count += 1;
    } else {
      grouped.set(key, {
        key,
        name: isUnnamed ? 'Unnamed Customer' : cleanName,
        isUnnamed,
        totalPending: pending,
        count: 1,
      });
    }
  });

  return Array.from(grouped.values()).sort((a, b) => {
    if (b.totalPending !== a.totalPending) return b.totalPending - a.totalPending;
    if (a.isUnnamed !== b.isUnnamed) return a.isUnnamed ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
};

export const formatPaymentStatusLabel = (entry) => {
  const pending = getPendingAmount(entry);
  const rupee = parseFloat(entry?.rupee) || 0;
  const status = entry?.paymentStatus || 'cash';

  if (pending >= rupee && rupee > 0) return 'Pending';
  if (status === 'online') return pending > 0 ? 'Online (Partial)' : 'Online';
  if (status === 'cash') return pending > 0 ? 'Cash (Partial)' : 'Cash';
  return pending > 0 ? 'Pending (Partial)' : 'Pending';
};

export const formatTotalWeight = (entries) => {
  const totalGrams = entries.reduce(
    (sum, item) => sum + toGrams(item.quantity, item.unit || 'kg'),
    0
  );

  if (totalGrams >= 1000) {
    const kg = parseFloat((totalGrams / 1000).toFixed(3));
    return `${kg.toLocaleString('en-IN')} kg`;
  }

  const g = parseFloat(totalGrams.toFixed(2));
  return `${g.toLocaleString('en-IN')} g`;
};

const formatLocalDate = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getTodayDate = () => formatLocalDate(new Date());

export const getDatePresetRange = (preset) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case 'today': {
      const d = formatLocalDate(today);
      return { fromDate: d, toDate: d };
    }
    case 'yesterday': {
      const y = new Date(today);
      y.setDate(today.getDate() - 1);
      const d = formatLocalDate(y);
      return { fromDate: d, toDate: d };
    }
    case 'last7': {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      return { fromDate: formatLocalDate(start), toDate: formatLocalDate(today) };
    }
    case 'thisMonth': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { fromDate: formatLocalDate(start), toDate: formatLocalDate(today) };
    }
    case 'lastMonth': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { fromDate: formatLocalDate(start), toDate: formatLocalDate(end) };
    }
    case 'all':
    default:
      return { fromDate: '', toDate: '' };
  }
};

export const matchesSaleFilters = (entry, filters, { ignoreStatus = false } = {}) => {
  const f = filters || DEFAULT_FILTERS;

  // Date range check (safe lexicographical comparison on YYYY-MM-DD)
  if (f.fromDate && entry.date < f.fromDate) return false;
  if (f.toDate && entry.date > f.toDate) return false;

  // Customer check
  const cleanName = (entry.customerName || '').trim();
  const query = (f.customerSearch || '').trim().toLowerCase();
  if (f.onlyUnnamed && cleanName) return false;
  if (!f.onlyUnnamed && query && !cleanName.toLowerCase().includes(query)) return false;

  // Unit check
  const unit = entry.unit || 'kg';
  if (f.unit && f.unit !== 'all' && unit !== f.unit) return false;

  // Rupee amount range check
  const amount = parseFloat(entry.rupee) || 0;
  if (f.minRupee !== '' && f.minRupee !== null && f.minRupee !== undefined) {
    const min = parseFloat(f.minRupee);
    if (!isNaN(min) && amount < min) return false;
  }
  if (f.maxRupee !== '' && f.maxRupee !== null && f.maxRupee !== undefined) {
    const max = parseFloat(f.maxRupee);
    if (!isNaN(max) && amount > max) return false;
  }

  // Payment status check
  if (!ignoreStatus && f.status && f.status !== 'all') {
    const status = entry.paymentStatus || 'cash';
    const paid = getPaidAmount(entry);
    const pending = getPendingAmount(entry);

    if (f.status === 'online') return status === 'online' && paid > 0;
    if (f.status === 'cash') return status === 'cash' && paid > 0;
    if (f.status === 'pending') return pending > 0 || status === 'pending';
  }

  return true;
};

export const hasActiveFilters = (filters) => {
  const f = filters || DEFAULT_FILTERS;
  return Boolean(
    f.fromDate ||
      f.toDate ||
      (f.status && f.status !== 'all') ||
      (f.customerSearch && f.customerSearch.trim()) ||
      f.onlyUnnamed ||
      (f.unit && f.unit !== 'all') ||
      f.minRupee !== '' ||
      f.maxRupee !== ''
  );
};

export const formatDisplayDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatWeekday = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', { weekday: 'short' });
};

export const exportToCSV = (entries) => {
  if (!entries.length) return false;

  const headers = ['Date', 'Customer', 'Quantity', 'Unit', 'Rupee', 'Status', 'Paid', 'Pending'];
  const rows = entries.map((e) => [
    e.date,
    e.customerName || '',
    e.quantity,
    e.unit || 'kg',
    e.rupee,
    formatPaymentStatusLabel(e),
    getPaidAmount(e),
    getPendingAmount(e),
  ]);

  const csvString = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sales_entries_${getTodayDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
};