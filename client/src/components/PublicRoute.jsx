import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { jwtDecode } from "jwt-decode";
import { useEffect } from "react";

const isTokenValid = (token) => {
  try {
    const decoded = jwtDecode(token);
    return decoded.exp >= new Date().getTime() / 1000;
  } catch {
    return false;
  }
};

const PublicRoute = ({ children }) => {
  const { token, tokenSetter } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (token && !isTokenValid(token)) {
      tokenSetter(null);
    }
  }, [token, tokenSetter]);

  if (!token || !isTokenValid(token)) return children;

  return <Navigate to="/" replace state={{ from: location }} />;
};

export default PublicRoute;
