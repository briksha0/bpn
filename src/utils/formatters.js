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

  const headers = ['Date', 'Quantity', 'Unit', 'Rupee'];
  const rows = entries.map((e) => [
    e.date,
    e.quantity,
    e.unit || 'kg',
    e.rupee,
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