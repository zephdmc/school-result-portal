// client/src/pages/Unauthorized.jsx
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Unauthorized = () => {
  const { user } = useAuth();
  return (
    <div className="page-centered">
      <h1>403 — Access Denied</h1>
      <p>You are signed in as <strong>{user?.role}</strong>. This area is restricted.</p>
      <Link to="/" className="btn btn-primary">Go to my dashboard</Link>
    </div>
  );
};

export default Unauthorized;