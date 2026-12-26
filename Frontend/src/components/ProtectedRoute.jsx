import { useContext, useEffect, useRef } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import EVLoader from "./EVLoader";
import { evToast } from "./EVToast";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();
  const notifiedRef = useRef("");

  const isUnauthorizedRole = Boolean(
    !loading && user && allowedRoles && !allowedRoles.includes(user.role),
  );

  useEffect(() => {
    if (isUnauthorizedRole && notifiedRef.current !== location.pathname) {
      notifiedRef.current = location.pathname;
      if (location.pathname === "/add-station") {
        evToast.error("Access restricted. Only Station Owners can add a charging station.");
      } else {
        evToast.error("You do not have permission to access this page.");
      }
    }
  }, [isUnauthorizedRole, location.pathname]);

  // Still checking localStorage / fetching user
  if (loading) {
    return <EVLoader fullScreen label="Loading..." className="bg-white" />;
  }

  // Not logged in → go to auth (remember where they came from)
  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Logged in but wrong role → go home
  if (isUnauthorizedRole) {
    return <Navigate to="/" replace />;
  }

  // All good → render the page
  return children;
}

export default ProtectedRoute;