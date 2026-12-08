export default function AgentPanel() {
  return (
    <div className="container">
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Agent Operations Panel</h1>
        <p style={{ color: '#475569' }}>
          Authorized Delivery Agent workspace for managing parcel transit stages and hub
          operational availability.
        </p>
        <div
          style={{
            marginTop: '1.25rem',
            padding: '1.25rem',
            borderRadius: '0.5rem',
            backgroundColor: '#f8fafc',
            border: '1px dashed #cbd5e1',
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
            Parcel Status Updates Placeholder
          </h2>
          <p style={{ marginBottom: 0, color: '#64748b' }}>
            Status progression flow: <strong>booked</strong> &rarr;{' '}
            <strong>in-transit</strong> &rarr; <strong>out-for-delivery</strong> &rarr;{' '}
            <strong>delivered</strong>. Use{' '}
            <code>PATCH /api/v1/parcels/:id/status</code> and{' '}
            <code>PATCH /api/v1/hubs/:id</code> to update live records.
          </p>
        </div>
      </div>
    </div>
  );
}
