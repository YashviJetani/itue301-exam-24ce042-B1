const STATUS_COLOR_MAP = {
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

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <article className="parcel-card">
      <div>
        <div className="parcel-card-header">
          <span className="tracking-id">{trackingId}</span>
          <span className="status-pill" style={badgeStyle}>
            {status}
          </span>
        </div>

        <div style={{ marginTop: '0.5rem', minHeight: '1.5rem' }}>
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
        </div>

        <div className="parcel-meta" style={{ marginTop: '0.75rem' }}>
          <div>
            Destination: <strong>{destinationCity}</strong>
          </div>
          <div>
            Weight: <strong>{weightKg} kg</strong>
          </div>
          <div>
            Service: <strong style={{ textTransform: 'capitalize' }}>{serviceType}</strong>
          </div>
          <div>
            Charge: <strong>₹{charge}</strong>
          </div>
        </div>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </article>
  );
}
