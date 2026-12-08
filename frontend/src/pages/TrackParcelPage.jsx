import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  STATUS_COLOR_MAP,
  STATUS_FLOW,
  formatDateTime,
} from '../utils/parcelHelpers';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function TrackParcelPage() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';

  const [trackingIdInput, setTrackingIdInput] = useState(initialId);
  const [parcel, setParcel] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const lookupParcel = async (idToTrack) => {
    const cleanId = idToTrack.trim();
    if (!cleanId) return;

    setLoading(true);
    setError('');
    setParcel(null);

    try {
      const res = await fetch(
        `${API_URL}/api/v1/parcels/track/${encodeURIComponent(cleanId)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to track parcel.');
        return;
      }

      setParcel(data.parcel);
    } catch {
      setError('Network error while tracking parcel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      lookupParcel(initialId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    lookupParcel(trackingIdInput);
  };

  const activeStepIndex = parcel ? STATUS_FLOW.indexOf(parcel.status) : -1;

  return (
    <div className="container" style={{ maxWidth: '720px' }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Track Parcel</h1>
        <p style={{ color: '#64748b', marginTop: 0 }}>
          Enter your SwiftParcel Tracking ID (e.g. <code>SP...</code>) to inspect live delivery
          progress.
        </p>

        <form onSubmit={handleSubmit} className="track-form">
          <input
            type="text"
            className="form-control"
            placeholder="Enter Tracking ID"
            value={trackingIdInput}
            onChange={(e) => setTrackingIdInput(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Tracking...' : 'Track'}
          </button>
        </form>

        {error && (
          <div className="alert alert-error" style={{ marginTop: '1rem' }}>
            {error}
          </div>
        )}

        {parcel && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="parcel-card-header" style={{ marginBottom: '1rem' }}>
              <div>
                <span className="tracking-id" style={{ fontSize: '1.1rem' }}>
                  {parcel.trackingId}
                </span>
                {parcel.serviceType === 'express' && (
                  <span className="express-tag" style={{ marginLeft: '0.6rem' }}>
                    EXPRESS
                  </span>
                )}
              </div>
              <span
                className="status-pill"
                style={STATUS_COLOR_MAP[parcel.status] || STATUS_COLOR_MAP.cancelled}
              >
                {parcel.status}
              </span>
            </div>

            {parcel.status === 'cancelled' ? (
              <div className="alert alert-error">
                This parcel was cancelled on {formatDateTime(parcel.updatedAt)}.
              </div>
            ) : (
              <div className="timeline-steps">
                {STATUS_FLOW.map((step, idx) => {
                  const completed = idx <= activeStepIndex;
                  return (
                    <div
                      key={step}
                      className={`timeline-step ${completed ? 'completed' : ''}`}
                    >
                      <div className="timeline-dot">{completed ? '✓' : idx + 1}</div>
                      <div className="timeline-label">{step}</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="parcel-meta" style={{ marginTop: '1.25rem' }}>
              <div>
                Origin Hub:{' '}
                <strong>
                  {parcel.originHubId?.name} ({parcel.originHubId?.city})
                </strong>
              </div>
              <div>
                Destination City: <strong>{parcel.destinationCity}</strong>
              </div>
              <div>
                Weight: <strong>{parcel.weightKg} kg</strong>
              </div>
              <div>
                Service Type:{' '}
                <strong style={{ textTransform: 'capitalize' }}>{parcel.serviceType}</strong>
              </div>
              <div>
                Charge: <strong>₹{parcel.charge}</strong>
              </div>
              <div>
                Booked On: <strong>{formatDateTime(parcel.createdAt)}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
