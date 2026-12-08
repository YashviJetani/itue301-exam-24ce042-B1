import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_COLOR_MAP = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8', borderColor: '#93c5fd' },
  'in-transit': { backgroundColor: '#ffedd5', color: '#c2410c', borderColor: '#fdba74' },
  'out-for-delivery': { backgroundColor: '#f3e8ff', color: '#7e22ce', borderColor: '#d8b4fe' },
  delivered: { backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#86efac' },
  cancelled: { backgroundColor: '#f3f4f6', color: '#4b5563', borderColor: '#d1d5db' },
};

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Create hub form state
  const [hubName, setHubName] = useState('');
  const [hubCity, setHubCity] = useState('');
  const [hubPincode, setHubPincode] = useState('');
  const [hubOperational, setHubOperational] = useState(true);
  const [creatingHub, setCreatingHub] = useState(false);

  const { token, customer: currentAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const loadAdminData = async () => {
      setLoading(true);
      setError('');
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [statsRes, usersRes, hubsRes, parcelsRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/admin/stats`, { headers }),
          fetch(`${API_URL}/api/v1/admin/users`, { headers }),
          fetch(`${API_URL}/api/v1/hubs`),
          fetch(`${API_URL}/api/v1/parcels`, { headers }),
        ]);

        if ([statsRes, usersRes, parcelsRes].some((r) => r.status === 401)) {
          logout();
          navigate('/');
          return;
        }

        const [statsData, usersData, hubsData, parcelsData] = await Promise.all([
          statsRes.json(),
          usersRes.json(),
          hubsRes.json(),
          parcelsRes.json(),
        ]);

        if (!statsRes.ok || !usersRes.ok || !parcelsRes.ok) {
          throw new Error(statsData.message || usersData.message || 'Failed to load admin data');
        }

        if (active) {
          setStats(statsData.stats);
          setUsers(Array.isArray(usersData.users) ? usersData.users : []);
          setHubs(Array.isArray(hubsData.hubs) ? hubsData.hubs : []);
          setParcels(Array.isArray(parcelsData.parcels) ? parcelsData.parcels : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load admin dashboard.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAdminData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleRoleChange = async (userId, nextRole) => {
    setBusyId(userId);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: nextRole }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update user role');
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u._id === data.user._id ? { ...u, role: data.user.role } : u))
      );
      setSuccessMsg(`Updated ${data.user.name}'s role to ${data.user.role}.`);
    } catch {
      setError('Network error while updating role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateHub = async (e) => {
    e.preventDefault();
    setCreatingHub(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: hubName,
          city: hubCity,
          pincode: hubPincode,
          isOperational: hubOperational,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to create hub');
        return;
      }

      setHubs((prev) => [...prev, data.hub]);
      setStats((prev) =>
        prev
          ? {
              ...prev,
              totalHubs: prev.totalHubs + 1,
              operationalHubs: prev.operationalHubs + (data.hub.isOperational ? 1 : 0),
            }
          : prev
      );
      setHubName('');
      setHubCity('');
      setHubPincode('');
      setHubOperational(true);
      setSuccessMsg(`Hub "${data.hub.name}" created and hubs cache invalidated.`);
    } catch {
      setError('Network error while creating hub.');
    } finally {
      setCreatingHub(false);
    }
  };

  const handleToggleHub = async (hubId) => {
    setBusyId(hubId);
    setError('');
    setSuccessMsg('');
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
        setError(data.message || 'Failed to toggle hub');
        return;
      }

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setStats((prev) =>
        prev
          ? {
              ...prev,
              operationalHubs: prev.operationalHubs + (data.hub.isOperational ? 1 : -1),
            }
          : prev
      );
      setSuccessMsg(
        `Hub "${data.hub.name}" is now ${data.hub.isOperational ? 'Operational' : 'Offline'}.`
      );
    } catch {
      setError('Network error while toggling hub.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 style={{ margin: 0 }}>Admin Control Panel</h1>
          <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.92rem' }}>
            Signed in as <strong>{currentAdmin?.email}</strong> — manage hubs, delivery agents,
            users, and platform metrics.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {loading && <div className="card">Loading admin dashboard...</div>}

      {!loading && stats && (
        <>
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <div className="stat-label">Total Parcels</div>
              <div className="stat-value">{stats.totalParcels}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active / Booked</div>
              <div className="stat-value">
                {stats.statusCounts.booked +
                  stats.statusCounts['in-transit'] +
                  stats.statusCounts['out-for-delivery']}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Delivered</div>
              <div className="stat-value">{stats.statusCounts.delivered}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Operational Hubs</div>
              <div className="stat-value">
                {stats.operationalHubs} / {stats.totalHubs}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Users</div>
              <div className="stat-value">{stats.totalUsers}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Net Revenue</div>
              <div className="stat-value">₹{stats.totalRevenue}</div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Add New Courier Hub</h2>
            <form onSubmit={handleCreateHub} className="hub-form-grid">
              <input
                type="text"
                className="form-control"
                placeholder="Hub Name (e.g. Gandhinagar Hub)"
                value={hubName}
                onChange={(e) => setHubName(e.target.value)}
                required
              />
              <input
                type="text"
                className="form-control"
                placeholder="City (e.g. Gandhinagar)"
                value={hubCity}
                onChange={(e) => setHubCity(e.target.value)}
                required
              />
              <input
                type="text"
                className="form-control"
                placeholder="6-digit Pincode"
                pattern="\d{6}"
                title="Enter a 6-digit pincode"
                value={hubPincode}
                onChange={(e) => setHubPincode(e.target.value)}
                required
              />
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.9rem',
                }}
              >
                <input
                  type="checkbox"
                  checked={hubOperational}
                  onChange={(e) => setHubOperational(e.target.checked)}
                />
                Operational
              </label>
              <button type="submit" className="btn btn-primary" disabled={creatingHub}>
                {creatingHub ? 'Adding...' : 'Add Hub'}
              </button>
            </form>

            <div className="table-wrap" style={{ marginTop: '1rem' }}>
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
                            ? 'Disable'
                            : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
              User &amp; Delivery Agent Role Management ({users.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.phone || '—'}</td>
                      <td>
                        <select
                          className="form-control"
                          style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.85rem' }}
                          value={u.role}
                          disabled={busyId === u._id || u.email === currentAdmin?.email}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        >
                          <option value="customer">customer</option>
                          <option value="agent">agent</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
              All Shipments Overview ({parcels.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Origin &rarr; Destination</th>
                    <th>Weight</th>
                    <th>Service</th>
                    <th>Charge</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((p) => (
                    <tr key={p._id}>
                      <td className="tracking-id">{p.trackingId}</td>
                      <td>{p.customerId?.name || p.customerId?.email || 'Customer'}</td>
                      <td>
                        {p.originHubId?.city || 'Hub'} &rarr; {p.destinationCity}
                      </td>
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
