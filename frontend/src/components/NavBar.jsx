import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const homePath = !token
    ? '/'
    : role === 'admin'
    ? '/admin'
    : role === 'agent'
    ? '/agent'
    : '/customer';

  return (
    <nav className="navbar">
      <Link to={homePath} className="navbar-brand">
        SwiftParcel
      </Link>

      <div className="navbar-links">
        {!token ? (
          <Link to="/" className="navbar-link">
            Login
          </Link>
        ) : (
          <>
            {role === 'customer' && (
              <>
                <Link to="/customer" className="navbar-link">
                  Dashboard
                </Link>
                <Link to="/book" className="navbar-link">
                  Book Parcel
                </Link>
                <Link to="/my-parcels" className="navbar-link">
                  My Parcels
                </Link>
                <Link to="/track" className="navbar-link">
                  Track Parcel
                </Link>
              </>
            )}
            {role === 'agent' && (
              <Link to="/agent" className="navbar-link">
                Agent Dashboard
              </Link>
            )}
            {role === 'admin' && (
              <Link to="/admin" className="navbar-link">
                Admin Dashboard
              </Link>
            )}
            <span className="navbar-user">
              {customer?.name} ({role})
            </span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
