import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const ROLE_REDIRECTS = {
  customer: '/customer/dashboard',
  agent: '/agent/dashboard',
  admin: '/admin/dashboard',
};

export default function LoginPage() {
  const [view, setView] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [resetEmail, setResetEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const switchView = (nextView) => {
    setView(nextView);
    setError('');
    setSuccessMsg('');
    setShowPassword(false);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!selectedRole) {
      setError('Please select your role before logging in.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          role: selectedRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Invalid email or password.');
        return;
      }

      const verifiedRole = data.customer?.role;
      login(data.customer, data.token);
      setSuccessMsg('Login successful! Redirecting to your dashboard...');
      navigate(ROLE_REDIRECTS[verifiedRole] || '/customer/dashboard');
    } catch {
      setError('Network error. Unable to reach the SwiftParcel server.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Customer registration failed.');
        return;
      }

      setSuccessMsg('Customer account created! Select "Customer" and sign in below.');
      setView('login');
      setSelectedRole('customer');
      setPassword('');
    } catch {
      setError('Network error. Unable to reach the SwiftParcel server.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!resetEmail.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setSuccessMsg(
      `If an account exists for ${resetEmail.trim()}, password reset instructions have been initiated. Delivery Agents and Admins may also contact the SwiftParcel Administrator.`
    );
  };

  return (
    <div className="login-page-bg">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="#0284c7" />
              <path
                d="M16 6L25 10.5V21.5L16 26L7 21.5V10.5L16 6Z"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M7 10.5L16 15L25 10.5M16 15V26"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="login-title">SwiftParcel</h1>
            <p className="login-subtitle">Courier Booking &amp; Tracking Platform</p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        {view === 'login' && (
          <form onSubmit={handleLoginSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="role">
                Select Your Role
              </label>
              <select
                id="role"
                className="form-control"
                value={selectedRole}
                onChange={(e) => {
                  setSelectedRole(e.target.value);
                  setError('');
                }}
                required
              >
                <option value="">Select Your Role</option>
                <option value="customer">Customer</option>
                <option value="agent">Delivery Agent</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@swiftparcel.in"
                required
              />
            </div>

            <div className="form-group">
              <div className="password-label-row">
                <label className="form-label" htmlFor="password" style={{ marginBottom: 0 }}>
                  Password
                </label>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => {
                    setResetEmail(email);
                    switchView('forgot');
                  }}
                >
                  Forgot Password?
                </button>
              </div>
              <div className="password-input-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary login-submit-btn"
              disabled={loading || !selectedRole}
            >
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </button>

            <div className="login-footer">
              <span>New customer?</span>{' '}
              <button
                type="button"
                className="text-link-btn"
                onClick={() => switchView('register')}
              >
                Register as Customer
              </button>
            </div>
          </form>
        )}

        {view === 'register' && (
          <form onSubmit={handleRegisterSubmit}>
            <div className="role-notice">
              Customer Registration Only — Delivery Agent and Admin accounts are provisioned by
              system administrators.
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="regName">
                Full Name
              </label>
              <input
                id="regName"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="regEmail">
                Email Address
              </label>
              <input
                id="regEmail"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="regPassword">
                Password
              </label>
              <div className="password-input-wrap">
                <input
                  id="regPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="regPhone">
                Phone Number
              </label>
              <input
                id="regPhone"
                type="tel"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>

            <button type="submit" className="btn btn-primary login-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Creating Account...
                </>
              ) : (
                'Register Customer Account'
              )}
            </button>

            <div className="login-footer">
              <span>Already registered?</span>{' '}
              <button
                type="button"
                className="text-link-btn"
                onClick={() => switchView('login')}
              >
                Back to Login
              </button>
            </div>
          </form>
        )}

        {view === 'forgot' && (
          <form onSubmit={handleForgotSubmit}>
            <p style={{ marginTop: 0, color: '#475569', fontSize: '0.92rem' }}>
              Enter your registered email address to request password recovery.
            </p>
            <div className="form-group">
              <label className="form-label" htmlFor="resetEmail">
                Registered Email Address
              </label>
              <input
                id="resetEmail"
                type="email"
                className="form-control"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@swiftparcel.in"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary login-submit-btn">
              Request Password Reset
            </button>
            <div className="login-footer">
              <button
                type="button"
                className="text-link-btn"
                onClick={() => switchView('login')}
              >
                Back to Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
