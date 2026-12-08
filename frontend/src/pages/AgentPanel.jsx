import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProfileSection from '../components/ProfileSection';
import { useAuth } from '../context/AuthContext';
import {
  STATUS_COLOR_MAP,
  STATUS_FLOW,
  formatDateTime,
} from '../utils/parcelHelpers';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AgentPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [selectedParcel, setSelectedParcel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState(null);

  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const loadAgentData = async () => {
      setLoading(true);
      setError('');
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/api/v1/hubs`),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const parcelsData = await parcelsRes.json();
        const hubsData = await hubsRes.json();

        if (!parcelsRes.ok) {
          throw new Error(parcelsData.message || 'Failed to load parcels');
        }

        if (active) {
          setParcels(Array.isArray(parcelsData.parcels) ? parcelsData.parcels : []);
          setHubs(Array.isArray(hubsData.hubs) ? hubsData.hubs : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load agent operations data.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAgentData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const getNextStatus = (currentStatus) => {
    const idx = STATUS_FLOW.indexOf(currentStatus);
    if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
    return STATUS_FLOW[idx + 1];
  };

  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = getNextStatus(parcel.status);
    if (!nextStatus) return;

    setBusyId(parcel._id);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update parcel status');
        return;
      }

      const updated = { ...data.parcel, customerId: parcel.customerId };
      setParcels((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      if (selectedParcel && selectedParcel._id === updated._id) {
        setSelectedParcel(updated);
      }
    } catch {
      setError('Network error while updating parcel status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleHub = async (hubId) => {
    setBusyId(hubId);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to toggle hub status');
        return;
      }

      setHubs((prev) =>
        prev.map((hub) => (hub._id === data.hub._id ? data.hub : hub))
      );
    } catch {
      setError('Network error while toggling hub.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredParcels = parcels.filter((p) => {
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.trackingId?.toLowerCase().includes(q) ||
      p.destinationCity?.toLowerCase().includes(q) ||
      p.customerId?.name?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const inTransitCount = parcels.filter((p) => p.status === 'in-transit').length;
  const outForDeliveryCount = parcels.filter((p) => p.status === 'out-for-delivery').length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;
  const operationalHubsCount = hubs.filter((h) => h.isOperational).length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 style={{ margin: 0 }}>Agent Operations Dashboard</h1>
          <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.92rem' }}>
            Signed in as <strong>{customer?.name}</strong> — manage parcel status progression and
            hub availability.
          </p>
        </div>
      </div>

      <div className="subnav-tabs">
        {[
          { id: 'dashboard', label: 'Agent Dashboard & Parcels' },
          { id: 'hubs', label: 'Hub Management' },
          { id: 'profile', label: 'Agent Profile' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="card">Loading agent operations...</div>}

      {!loading && activeTab === 'dashboard' && (
        <>
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <div className="stat-label">Total Parcels</div>
              <div className="stat-value">{parcels.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Booked</div>
              <div className="stat-value">{bookedCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">In-Transit</div>
              <div className="stat-value">{inTransitCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Out for Delivery</div>
              <div className="stat-value">{outForDeliveryCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Delivered</div>
              <div className="stat-value">{deliveredCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Operational Hubs</div>
              <div className="stat-value">
                {operationalHubsCount} / {hubs.length}
              </div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="page-header" style={{ marginBottom: '0.85rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                View All Parcels &amp; Update Status ({filteredParcels.length})
              </h2>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="form-control"
                  style={{ width: '210px' }}
                  placeholder="Search tracking ID / city..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <select
                  aria-label="Filter parcels by status"
                  className="form-control"
                  style={{ width: 'auto' }}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  {['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {filteredParcels.length === 0 ? (
              <p style={{ color: '#64748b', margin: 0 }}>No parcels matching your criteria.</p>
            ) : (
              <div className="parcel-grid">
                {filteredParcels.map((parcel) => {
                  const nextStatus = getNextStatus(parcel.status);
                  const badgeStyle = STATUS_COLOR_MAP[parcel.status] || STATUS_COLOR_MAP.cancelled;

                  return (
                    <article key={parcel._id} className="parcel-card">
                      <div>
                        <div className="parcel-card-header">
                          <span className="tracking-id">{parcel.trackingId}</span>
                          <span className="status-pill" style={badgeStyle}>
                            {parcel.status}
                          </span>
                        </div>

                        <div style={{ marginTop: '0.4rem', minHeight: '1.4rem' }}>
                          {parcel.serviceType === 'express' && (
                            <span className="express-tag">EXPRESS</span>
                          )}
                        </div>

                        <div className="parcel-meta" style={{ marginTop: '0.6rem' }}>
                          <div>
                            Customer: <strong>{parcel.customerId?.name || 'Customer'}</strong>
                          </div>
                          <div>
                            Origin: <strong>{parcel.originHubId?.city || 'Hub'}</strong>
                          </div>
                          <div>
                            Destination: <strong>{parcel.destinationCity}</strong>
                          </div>
                          <div>
                            Weight: <strong>{parcel.weightKg} kg</strong>
                          </div>
                          <div>
                            Service:{' '}
                            <strong style={{ textTransform: 'capitalize' }}>
                              {parcel.serviceType}
                            </strong>
                          </div>
                          <div>
                            Charge: <strong>₹{parcel.charge}</strong>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline-dark"
                          style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}
                          onClick={() => setSelectedParcel(parcel)}
                        >
                          Details
                        </button>
                        {nextStatus ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ flex: 1, padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}
                            disabled={busyId === parcel._id}
                            onClick={() => handleAdvanceStatus(parcel)}
                          >
                            {busyId === parcel._id ? 'Updating...' : `Advance to ${nextStatus}`}
                          </button>
                        ) : (
                          <span
                            style={{
                              alignSelf: 'center',
                              fontSize: '0.8rem',
                              color: '#64748b',
                              fontWeight: 600,
                            }}
                          >
                            {parcel.status === 'delivered' ? 'Delivered' : 'Cancelled'}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {selectedParcel && (
            <section className="card" style={{ borderColor: '#0284c7' }}>
              <div className="page-header" style={{ marginBottom: '0.75rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                  Parcel Details — <span className="tracking-id">{selectedParcel.trackingId}</span>
                </h2>
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  style={{ padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                  onClick={() => setSelectedParcel(null)}
                >
                  Close
                </button>
              </div>
              <div className="parcel-meta" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                <div>
                  Customer Name: <strong>{selectedParcel.customerId?.name || '—'}</strong>
                </div>
                <div>
                  Customer Email: <strong>{selectedParcel.customerId?.email || '—'}</strong>
                </div>
                <div>
                  Customer Phone: <strong>{selectedParcel.customerId?.phone || '—'}</strong>
                </div>
                <div>
                  Origin Hub:{' '}
                  <strong>
                    {selectedParcel.originHubId?.name} ({selectedParcel.originHubId?.city})
                  </strong>
                </div>
                <div>
                  Destination City: <strong>{selectedParcel.destinationCity}</strong>
                </div>
                <div>
                  Weight / Service:{' '}
                  <strong>
                    {selectedParcel.weightKg} kg ({selectedParcel.serviceType})
                  </strong>
                </div>
                <div>
                  Charge: <strong>₹{selectedParcel.charge}</strong>
                </div>
                <div>
                  Booked At: <strong>{formatDateTime(selectedParcel.createdAt)}</strong>
                </div>
                <div>
                  Last Updated: <strong>{formatDateTime(selectedParcel.updatedAt)}</strong>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {!loading && activeTab === 'hubs' && (
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
            Hub Management &amp; Operational Status
          </h2>
          <p style={{ color: '#64748b', marginTop: 0, fontSize: '0.9rem' }}>
            Toggle hub operational status; updates automatically invalidate the backend hub cache.
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hub Name</th>
                  <th>City</th>
                  <th>Pincode</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {hubs.map((hub) => (
                  <tr key={hub._id}>
                    <td>{hub.name}</td>
                    <td>{hub.city}</td>
                    <td>{hub.pincode}</td>
                    <td>
                      <span
                        className="status-pill"
                        style={
                          hub.isOperational
                            ? STATUS_COLOR_MAP.delivered
                            : STATUS_COLOR_MAP.cancelled
                        }
                      >
                        {hub.isOperational ? 'Operational' : 'Offline'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                        disabled={busyId === hub._id}
                        onClick={() => handleToggleHub(hub._id)}
                      >
                        {busyId === hub._id
                          ? 'Updating...'
                          : hub.isOperational
                          ? 'Set Offline'
                          : 'Set Operational'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {!loading && activeTab === 'profile' && <ProfileSection title="Agent Profile" />}
    </div>
  );
}
