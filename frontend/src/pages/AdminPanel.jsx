import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProfileSection from '../components/ProfileSection';
import { useAuth } from '../context/AuthContext';
import { STATUS_COLOR_MAP, formatDateTime } from '../utils/parcelHelpers';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [monitoring, setMonitoring] = useState(null);
  const [cacheProbe, setCacheProbe] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Filters
  const [parcelFilter, setParcelFilter] = useState('All');
  const [parcelSearch, setParcelSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Create hub form state
  const [hubName, setHubName] = useState('');
  const [hubCity, setHubCity] = useState('');
  const [hubPincode, setHubPincode] = useState('');
  const [hubOperational, setHubOperational] = useState(true);
  const [creatingHub, setCreatingHub] = useState(false);

  // Create delivery agent form state
  const [agentName, setAgentName] = useState('');
  const [agentEmail, setAgentEmail] = useState('');
  const [agentPassword, setAgentPassword] = useState('');
  const [agentPhone, setAgentPhone] = useState('');
  const [creatingAgent, setCreatingAgent] = useState(false);

  const { token, customer: currentAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [statsRes, usersRes, hubsRes, parcelsRes, monRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/admin/stats`, { headers }),
        fetch(`${API_URL}/api/v1/admin/users`, { headers }),
        fetch(`${API_URL}/api/v1/hubs`),
        fetch(`${API_URL}/api/v1/parcels`, { headers }),
        fetch(`${API_URL}/api/v1/admin/monitoring`, { headers }),
      ]);

      if ([statsRes, usersRes, parcelsRes, monRes].some((r) => r.status === 401)) {
        logout();
        navigate('/');
        return;
      }

      const [statsData, usersData, hubsData, parcelsData, monData] = await Promise.all([
        statsRes.json(),
        usersRes.json(),
        hubsRes.json(),
        parcelsRes.json(),
        monRes.json(),
      ]);

      if (!statsRes.ok || !usersRes.ok || !parcelsRes.ok || !monRes.ok) {
        throw new Error(statsData.message || usersData.message || 'Failed to load admin data');
      }

      setStats(statsData.stats);
      setUsers(Array.isArray(usersData.users) ? usersData.users : []);
      setHubs(Array.isArray(hubsData.hubs) ? hubsData.hubs : []);
      setParcels(Array.isArray(parcelsData.parcels) ? parcelsData.parcels : []);
      setMonitoring(monData.monitoring || null);
    } catch (err) {
      setError(err.message || 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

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

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    setCreatingAgent(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/agents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: agentName,
          email: agentEmail,
          password: agentPassword,
          phone: agentPhone,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to create delivery agent');
        return;
      }

      setUsers((prev) => [data.agent, ...prev]);
      setStats((prev) => (prev ? { ...prev, totalUsers: prev.totalUsers + 1 } : prev));
      setAgentName('');
      setAgentEmail('');
      setAgentPassword('');
      setAgentPhone('');
      setSuccessMsg(`Created Delivery Agent "${data.agent.name}" (${data.agent.email}).`);
    } catch {
      setError('Network error while creating delivery agent.');
    } finally {
      setCreatingAgent(false);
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
        headers: { Authorization: `Bearer ${token}` },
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

  const handleProbeHubCache = async () => {
    const start = performance.now();
    const res = await fetch(`${API_URL}/api/v1/hubs`);
    await res.json();
    const elapsedMs = (performance.now() - start).toFixed(2);
    setCacheProbe({
      xCache: res.headers.get('x-cache') || 'UNKNOWN',
      elapsedMs,
      timestamp: new Date().toLocaleTimeString(),
    });
    loadAdminData();
  };

  const customerList = users.filter((u) => {
    const isCustomer = u.role === 'customer';
    const q = userSearch.trim().toLowerCase();
    return (
      isCustomer &&
      (!q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q))
    );
  });

  const agentList = users.filter((u) => {
    const isAgent = u.role === 'agent';
    const q = userSearch.trim().toLowerCase();
    return (
      isAgent &&
      (!q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q))
    );
  });

  const filteredParcels = parcels.filter((p) => {
    const matchesStatus = parcelFilter === 'All' || p.status === parcelFilter;
    const q = parcelSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.trackingId?.toLowerCase().includes(q) ||
      p.destinationCity?.toLowerCase().includes(q) ||
      p.customerId?.name?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 style={{ margin: 0 }}>Admin Control Dashboard</h1>
          <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.92rem' }}>
            Signed in as <strong>{currentAdmin?.email}</strong> — manage customers, delivery
            agents, hubs, parcels, and system monitoring.
          </p>
        </div>
      </div>

      <div className="subnav-tabs">
        {[
          { id: 'dashboard', label: 'Admin Dashboard' },
          { id: 'customers', label: `Customers (${users.filter((u) => u.role === 'customer').length})` },
          { id: 'agents', label: `Agents (${users.filter((u) => u.role === 'agent').length})` },
          { id: 'hubs', label: `Hubs (${hubs.length})` },
          { id: 'parcels', label: `Parcels (${parcels.length})` },
          { id: 'monitoring', label: 'System Monitoring' },
          { id: 'profile', label: 'Admin Profile' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab.id);
              setError('');
              setSuccessMsg('');
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {loading && <div className="card">Loading admin dashboard...</div>}

      {!loading && activeTab === 'dashboard' && stats && (
        <>
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <div className="stat-label">Total Customers</div>
              <div className="stat-value">
                {users.filter((u) => u.role === 'customer').length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Delivery Agents</div>
              <div className="stat-value">{users.filter((u) => u.role === 'agent').length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Operational Hubs</div>
              <div className="stat-value">
                {stats.operationalHubs} / {stats.totalHubs}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Parcels</div>
              <div className="stat-value">{stats.totalParcels}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Delivered</div>
              <div className="stat-value">{stats.statusCounts.delivered}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Net Revenue</div>
              <div className="stat-value">₹{stats.totalRevenue}</div>
            </div>
          </div>

          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Parcel Pipeline Breakdown</h2>
            <div className="stats-grid">
              {Object.entries(stats.statusCounts).map(([statusKey, count]) => (
                <div key={statusKey} className="stat-card" style={{ backgroundColor: '#f8fafc' }}>
                  <span
                    className="status-pill"
                    style={STATUS_COLOR_MAP[statusKey] || STATUS_COLOR_MAP.cancelled}
                  >
                    {statusKey}
                  </span>
                  <div className="stat-value" style={{ marginTop: '0.5rem' }}>
                    {count}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {!loading && activeTab === 'customers' && (
        <section className="card">
          <div className="page-header" style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Customer Management — View All Customers ({customerList.length})
            </h2>
            <input
              type="text"
              className="form-control"
              style={{ width: '240px' }}
              placeholder="Search customer name/email..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Joined</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {customerList.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.phone || '—'}</td>
                    <td>{formatDateTime(u.createdAt)}</td>
                    <td>
                      <select
                        className="form-control"
                        style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.85rem' }}
                        value={u.role}
                        disabled={busyId === u._id}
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
      )}

      {!loading && activeTab === 'agents' && (
        <>
          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Create Delivery Agent</h2>
            <form onSubmit={handleCreateAgent} className="hub-form-grid">
              <input
                type="text"
                className="form-control"
                placeholder="Agent Name"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                required
              />
              <input
                type="email"
                className="form-control"
                placeholder="Agent Email"
                value={agentEmail}
                onChange={(e) => setAgentEmail(e.target.value)}
                required
              />
              <input
                type="password"
                className="form-control"
                placeholder="Password (min 6 chars)"
                minLength={6}
                value={agentPassword}
                onChange={(e) => setAgentPassword(e.target.value)}
                required
              />
              <input
                type="tel"
                className="form-control"
                placeholder="Phone"
                value={agentPhone}
                onChange={(e) => setAgentPhone(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={creatingAgent}>
                {creatingAgent ? 'Creating...' : 'Create Agent'}
              </button>
            </form>
          </section>

          <section className="card">
            <div className="page-header" style={{ marginBottom: '0.75rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                Agent Management — View All Agents ({agentList.length})
              </h2>
              <input
                type="text"
                className="form-control"
                style={{ width: '240px' }}
                placeholder="Search agent name/email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Joined</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {agentList.map((u) => (
                    <tr key={u._id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.phone || '—'}</td>
                      <td>{formatDateTime(u.createdAt)}</td>
                      <td>
                        <select
                          className="form-control"
                          style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.85rem' }}
                          value={u.role}
                          disabled={busyId === u._id}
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
        </>
      )}

      {!loading && activeTab === 'hubs' && (
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Hub Management</h2>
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
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}>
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

      {!loading && activeTab === 'parcels' && (
        <section className="card">
          <div className="page-header" style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Parcel Management — View All Parcels ({filteredParcels.length})
            </h2>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="form-control"
                style={{ width: '210px' }}
                placeholder="Search tracking ID / city..."
                value={parcelSearch}
                onChange={(e) => setParcelSearch(e.target.value)}
              />
              <select
                aria-label="Filter all parcels by status"
                className="form-control"
                style={{ width: 'auto' }}
                value={parcelFilter}
                onChange={(e) => setParcelFilter(e.target.value)}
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
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {filteredParcels.map((p) => (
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
                    <td>{formatDateTime(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {!loading && activeTab === 'monitoring' && monitoring && (
        <>
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <div className="stat-label">MongoDB Status</div>
              <div className="stat-value" style={{ fontSize: '1.15rem', color: '#15803d' }}>
                {monitoring.mongoState.toUpperCase()}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Server Uptime</div>
              <div className="stat-value">{monitoring.uptimeSeconds}s</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Heap Used</div>
              <div className="stat-value">{monitoring.memoryMB.heapUsed} MB</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Cache Hits</div>
              <div className="stat-value">{monitoring.cacheStats.hits}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Cache Misses</div>
              <div className="stat-value">{monitoring.cacheStats.misses}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Node Version</div>
              <div className="stat-value" style={{ fontSize: '1.15rem' }}>
                {monitoring.nodeVersion}
              </div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="page-header" style={{ marginBottom: '0.75rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>In-Memory Hub Cache Probe</h2>
              <button type="button" className="btn btn-primary" onClick={handleProbeHubCache}>
                Probe GET /api/v1/hubs
              </button>
            </div>
            <p style={{ margin: 0, color: '#475569' }}>
              Active Cache Keys:{' '}
              <code>
                {monitoring.cacheKeys.length > 0 ? monitoring.cacheKeys.join(', ') : 'None (empty)'}
              </code>
            </p>
            {cacheProbe && (
              <div className="alert alert-success" style={{ marginTop: '0.9rem', marginBottom: 0 }}>
                Probe at {cacheProbe.timestamp}: <strong>X-Cache: {cacheProbe.xCache}</strong> in{' '}
                <strong>{cacheProbe.elapsedMs} ms</strong>
              </div>
            )}
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Recent Booking Activity</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Route</th>
                    <th>Status</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {monitoring.recentParcels.map((p) => (
                    <tr key={p._id}>
                      <td className="tracking-id">{p.trackingId}</td>
                      <td>{p.customerId?.name || 'Customer'}</td>
                      <td>
                        {p.originHubId?.city || 'Hub'} &rarr; {p.destinationCity}
                      </td>
                      <td>
                        <span
                          className="status-pill"
                          style={STATUS_COLOR_MAP[p.status] || STATUS_COLOR_MAP.cancelled}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td>{formatDateTime(p.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {!loading && activeTab === 'profile' && <ProfileSection title="Admin Profile" />}
    </div>
  );
}
