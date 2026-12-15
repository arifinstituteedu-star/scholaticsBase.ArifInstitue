import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getDefaultHomeForUser } from '../utils/routePersistence.js';
import { PortalSkeleton } from './SkeletonLoader.jsx';

function RedirectNotice({ to, state = undefined, message, subtext = 'Redirecting you...' }) {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => navigate(to, { replace: true, ...(state ? { state } : {}) }), 350);
    return () => clearTimeout(timer);
  }, [navigate, to, state]);

  return (
    <div className="page-shell">
      <div className="page-shell-card">
        <p>{message}</p>
        <small>{subtext}</small>
      </div>
    </div>
  );
}

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PortalSkeleton message="Authenticating & verifying permissions..." />;
  }

  if (!user) {
    return (
      <RedirectNotice
        to="/login"
        state={{ from: location }}
        message="You must be signed in to view this page."
        subtext="Redirecting you to the login page..."
      />
    );
  }

  const userRole = String(user?.role || '').toLowerCase();
  const isSuper = !!user?.isSuperAdmin;

  // Super Admin & Admin access bypass to all panels
  if (isSuper || userRole === 'admin') {
    return children;
  }

  // Principal access to principal, teacher, and student panels
  if (userRole === 'principal' && Array.isArray(allowedRoles) && (allowedRoles.includes('principal') || allowedRoles.includes('teacher') || allowedRoles.includes('student'))) {
    return children;
  }

  // Standard role check
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    const authorizedHome = getDefaultHomeForUser(user);
    return (
      <RedirectNotice
        to={authorizedHome}
        message="You do not have permission to view this panel."
        subtext="Redirecting you to your authorized dashboard..."
      />
    );
  }

  return children;
}
