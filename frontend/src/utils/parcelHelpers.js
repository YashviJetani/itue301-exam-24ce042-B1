export const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export const STATUS_COLOR_MAP = {
  booked: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    borderColor: '#93c5fd',
  },
  'in-transit': {
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    borderColor: '#fdba74',
  },
  'out-for-delivery': {
    backgroundColor: '#f3e8ff',
    color: '#7e22ce',
    borderColor: '#d8b4fe',
  },
  delivered: {
    backgroundColor: '#dcfce7',
    color: '#15803d',
    borderColor: '#86efac',
  },
  cancelled: {
    backgroundColor: '#f3f4f6',
    color: '#4b5563',
    borderColor: '#d1d5db',
  },
};

export function calculateParcelCharge(weightKg, serviceType) {
  const numericWeight = parseFloat(weightKg);
  if (Number.isNaN(numericWeight) || numericWeight <= 0) {
    return 0;
  }
  const base = 50 + 20 * numericWeight;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}
