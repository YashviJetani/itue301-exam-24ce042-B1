import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/parcelHelpers';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ProfileSection({ title = 'My Profile' }) {
  const { customer, token, updateCustomer, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [role, setRole] = useState(customer?.role || '');
  const [createdAt, setCreatedAt] = useState(customer?.createdAt || '');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const data = await res.json();
        if (active && res.ok && data.customer) {
          setName(data.customer.name || '');
          setPhone(data.customer.phone || '');
          setEmail(data.customer.email || '');
          setRole(data.customer.role || '');
          setCreatedAt(data.customer.createdAt || '');
        }
      } catch {
        if (active) setError('Unable to load profile details.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProfile();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, phone }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update profile');
        return;
      }

      updateCustomer(data.customer);
      setSuccessMsg('Profile updated successfully.');
    } catch {
      setError('Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card" style={{ maxWidth: '560px' }}>
      <div className="parcel-card-header" style={{ marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{title}</h2>
        <span
          className="status-pill"
          style={{ backgroundColor: '#e0f2fe', color: '#0369a1', borderColor: '#7dd3fc' }}
        >
          Role: {role}
        </span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {loading ? (
        <p style={{ color: '#64748b' }}>Loading profile...</p>
      ) : (
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label" htmlFor="profileEmail">
              Email Address
            </label>
            <input
              id="profileEmail"
              type="email"
              className="form-control"
              value={email}
              disabled
              style={{ backgroundColor: '#f1f5f9', cursor: 'not-allowed' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="profileName">
              Full Name
            </label>
            <input
              id="profileName"
              type="text"
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="profilePhone">
              Phone Number
            </label>
            <input
              id="profilePhone"
              type="tel"
              className="form-control"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
            />
          </div>

          <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
            Member since: <strong>{formatDateTime(createdAt)}</strong>
          </p>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}
    </section>
  );
}
