import { useAuth } from "@/context/AuthContext";
import { jwtDecode } from "jwt-decode";
import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";

const isTokenValid = (token) => {
  try {
    const decoded = jwtDecode(token);
    return decoded.exp >= new Date().getTime() / 1000;
  } catch {
    return false;
  }
};

const PrivateRoute = ({ children }) => {
  const { token, tokenSetter } = useAuth();

  useEffect(() => {
    if (token && !isTokenValid(token)) {
      tokenSetter(null);
    }
  }, [token, tokenSetter]);

  if (!token || !isTokenValid(token)) {
    return <Navigate to="/login" replace />;
  }

  return <div>{children}</div>;
};

export default PrivateRoute;
