import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to={token ? '/my-parcels' : '/'} className="navbar-brand">
        SwiftParcel
      </Link>

      <div className="navbar-links">
        {!token ? (
          <Link to="/" className="navbar-link">
            Login
          </Link>
        ) : (
          <>
            <Link to="/book" className="navbar-link">
              Book Parcel
            </Link>
            <Link to="/my-parcels" className="navbar-link">
              My Parcels
            </Link>
            {role === 'agent' && (
              <Link to="/agent" className="navbar-link">
                Agent Panel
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
