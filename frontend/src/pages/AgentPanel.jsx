import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_COLOR_MAP = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8', borderColor: '#93c5fd' },
  'in-transit': { backgroundColor: '#ffedd5', color: '#c2410c', borderColor: '#fdba74' },
  'out-for-delivery': { backgroundColor: '#f3e8ff', color: '#7e22ce', borderColor: '#d8b4fe' },
  delivered: { backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#86efac' },
  cancelled: { backgroundColor: '#f3f4f6', color: '#4b5563', borderColor: '#d1d5db' },
};

export default function AgentPanel() {
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [busyId, setBusyId] = useState(null);

  const { token, logout } = useAuth();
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
    const idx = FLOW.indexOf(currentStatus);
    if (idx === -1 || idx >= FLOW.length - 1) return null;
    return FLOW[idx + 1];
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

      setParcels((prev) =>
        prev.map((item) =>
          item._id === data.parcel._id
            ? { ...data.parcel, customerId: item.customerId }
            : item
        )
      );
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
        headers: {
          Authorization: `Bearer ${token}`,
        },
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

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((p) => p.status === statusFilter);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 style={{ margin: 0 }}>Agent Operations Panel</h1>
          <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.92rem' }}>
            Advance parcel delivery stages (booked &rarr; in-transit &rarr; out-for-delivery &rarr;
            delivered) and manage hub operational status.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="card">Loading agent operations...</div>}

      {!loading && (
        <>
          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="page-header" style={{ marginBottom: '0.75rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                Parcel Status Updates ({filteredParcels.length})
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label htmlFor="agentStatusFilter" className="form-label" style={{ margin: 0 }}>
                  Filter:
                </label>
                <select
                  id="agentStatusFilter"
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
              <p style={{ color: '#64748b', margin: 0 }}>No parcels matching this filter.</p>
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
                            Service: <strong style={{ textTransform: 'capitalize' }}>{parcel.serviceType}</strong>
                          </div>
                          <div>
                            Charge: <strong>₹{parcel.charge}</strong>
                          </div>
                        </div>
                      </div>

                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={busyId === parcel._id}
                          onClick={() => handleAdvanceStatus(parcel)}
                        >
                          {busyId === parcel._id ? 'Updating...' : `Advance to ${nextStatus}`}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                          {parcel.status === 'delivered'
                            ? 'Delivery completed'
                            : 'Cancelled — no further updates'}
                        </span>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Hub Availability Controls</h2>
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
        </>
      )}
    </div>
  );
}
