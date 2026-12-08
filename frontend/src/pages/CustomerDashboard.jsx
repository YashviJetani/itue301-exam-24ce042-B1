import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProfileSection from '../components/ProfileSection';
import { useAuth } from '../context/AuthContext';
import {
  STATUS_COLOR_MAP,
  calculateParcelCharge,
  formatDateTime,
} from '../utils/parcelHelpers';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function CustomerDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Standalone Charge Calculator inputs
  const [calcWeight, setCalcWeight] = useState('2');
  const [calcService, setCalcService] = useState('express');

  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const estimatedCharge = calculateParcelCharge(calcWeight, calcService);

  useEffect(() => {
    let active = true;
    const loadParcels = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load dashboard');
        }
        if (active) {
          setParcels(Array.isArray(data.parcels) ? data.parcels : []);
        }
      } catch {
        if (active) setError('Unable to load your parcel overview.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const activeCount = parcels.filter((p) =>
    ['booked', 'in-transit', 'out-for-delivery'].includes(p.status)
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;
  const cancelledCount = parcels.filter((p) => p.status === 'cancelled').length;
  const totalSpent = parcels
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + (p.charge || 0), 0);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 style={{ margin: 0 }}>Customer Dashboard</h1>
          <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.92rem' }}>
            Welcome back, <strong>{customer?.name}</strong> — book, calculate, track, and review
            your shipments.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/book" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            + Book Parcel
          </Link>
          <Link to="/track" className="btn btn-outline-dark" style={{ textDecoration: 'none' }}>
            Track Parcel
          </Link>
        </div>
      </div>

      <div className="subnav-tabs">
        {[
          { id: 'overview', label: 'Overview & Calculator' },
          { id: 'history', label: 'Parcel History' },
          { id: 'profile', label: 'Customer Profile' },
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

      {activeTab === 'overview' && (
        <>
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <div className="stat-label">Total Parcels</div>
              <div className="stat-value">{loading ? '…' : parcels.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active Shipments</div>
              <div className="stat-value">{loading ? '…' : activeCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Delivered</div>
              <div className="stat-value">{loading ? '…' : deliveredCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Cancelled</div>
              <div className="stat-value">{loading ? '…' : cancelledCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Spent</div>
              <div className="stat-value">{loading ? '…' : `₹${totalSpent}`}</div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Delivery Charge Calculator</h2>
            <p style={{ marginTop: 0, color: '#64748b', fontSize: '0.9rem' }}>
              Formula: ₹50 base + ₹20 &times; weight (kg); 1.5&times; for Express delivery.
            </p>
            <div className="calc-grid">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="calcWeight">
                  Weight (kg)
                </label>
                <input
                  id="calcWeight"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  className="form-control"
                  value={calcWeight}
                  onChange={(e) => setCalcWeight(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="calcService">
                  Service Type
                </label>
                <select
                  id="calcService"
                  className="form-control"
                  value={calcService}
                  onChange={(e) => setCalcService(e.target.value)}
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express (1.5x)</option>
                </select>
              </div>
              <div className="estimate-box" style={{ margin: 0 }}>
                Estimated charge: ₹{estimatedCharge}
              </div>
            </div>
          </section>

          <section className="card">
            <div className="page-header" style={{ marginBottom: '0.75rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Recent Parcels</h2>
              <Link to="/my-parcels" style={{ color: '#0284c7', fontWeight: 600 }}>
                Manage &amp; Cancel Parcels &rarr;
              </Link>
            </div>
            {loading ? (
              <p style={{ color: '#64748b' }}>Loading recent shipments...</p>
            ) : parcels.length === 0 ? (
              <p style={{ color: '#64748b', margin: 0 }}>
                No parcels booked yet. <Link to="/book">Book your first parcel</Link>.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Destination</th>
                      <th>Service</th>
                      <th>Charge</th>
                      <th>Status</th>
                      <th>Track</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.slice(0, 5).map((p) => (
                      <tr key={p._id}>
                        <td className="tracking-id">{p.trackingId}</td>
                        <td>{p.destinationCity}</td>
                        <td style={{ textTransform: 'capitalize' }}>{p.serviceType}</td>
                        <td>₹{p.charge}</td>
                        <td>
                          <span
                            className="status-pill"
                            style={STATUS_COLOR_MAP[p.status] || STATUS_COLOR_MAP.cancelled}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <Link
                            to={`/track?id=${encodeURIComponent(p.trackingId)}`}
                            style={{ color: '#0284c7', fontWeight: 600 }}
                          >
                            Track
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {activeTab === 'history' && (
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
            Complete Parcel History ({parcels.length})
          </h2>
          {loading ? (
            <p style={{ color: '#64748b' }}>Loading parcel history...</p>
          ) : parcels.length === 0 ? (
            <p style={{ color: '#64748b', margin: 0 }}>No parcel history available.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Origin Hub</th>
                    <th>Destination</th>
                    <th>Weight</th>
                    <th>Service</th>
                    <th>Charge</th>
                    <th>Status</th>
                    <th>Booked At</th>
                    <th>Last Updated</th>
                    <th>Track</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((p) => (
                    <tr key={p._id}>
                      <td className="tracking-id">{p.trackingId}</td>
                      <td>{p.originHubId?.name || p.originHubId?.city || 'Hub'}</td>
                      <td>{p.destinationCity}</td>
                      <td>{p.weightKg} kg</td>
                      <td style={{ textTransform: 'capitalize' }}>{p.serviceType}</td>
                      <td>₹{p.charge}</td>
                      <td>
                        <span
                          className="status-pill"
                          style={STATUS_COLOR_MAP[p.status] || STATUS_COLOR_MAP.cancelled}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td>{formatDateTime(p.createdAt)}</td>
                      <td>{formatDateTime(p.updatedAt)}</td>
                      <td>
                        <Link
                          to={`/track?id=${encodeURIComponent(p.trackingId)}`}
                          style={{ color: '#0284c7', fontWeight: 600 }}
                        >
                          Track
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'profile' && <ProfileSection title="Customer Profile" />}
    </div>
  );
}
