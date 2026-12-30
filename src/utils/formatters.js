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

export const getTodayDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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