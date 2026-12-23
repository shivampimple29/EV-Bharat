import { useContext } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import EVLoader from "./EVLoader";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation(); 

  // Still checking localStorage / fetching user
  if (loading) {
    return <EVLoader fullScreen label="Loading..." className="bg-white" />;
  }

  // Not logged in → go to auth (remember where they came from)
  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Logged in but wrong role → go home
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  // All good → render the page
  return children;
}

export default ProtectedRoute;