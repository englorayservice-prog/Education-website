import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('lms_admin_user');
      return (storedUser && storedUser !== 'undefined') ? JSON.parse(storedUser) : null;
    } catch (e) {
      console.warn('Failed to parse stored admin user:', e);
      return null;
    }
  });

  const loginUser = (userData, token) => {
    setUser(userData);
    localStorage.setItem('lms_admin_user', JSON.stringify(userData));
    localStorage.setItem('lms_token', token);
  };

  const logoutUser = () => {
    setUser(null);
    localStorage.removeItem('lms_admin_user');
    localStorage.removeItem('lms_token');
  };

  const isSuperAdmin = () => user?.role === 'super_admin' || user?.role === 'ROLE_SUPER_ADMIN';

  // ── School context helpers (multi-school isolation) ────────────────────────
  // These are read-only derived values — UI components should use these instead of
  // building their own school resolution logic.
  const isGlobalAdmin = () => user?.role === 'ROLE_ADMIN' || user?.role === 'super_admin';
  const getSchoolId = () => user?.schoolId || null;
  const getSchoolName = () => user?.schoolName || null;
  const getSchoolCode = () => user?.schoolCode || null;

  return (
    <AuthContext.Provider value={{
      user,
      loginUser,
      logoutUser,
      isSuperAdmin,
      // School context
      isGlobalAdmin,
      getSchoolId,
      getSchoolName,
      getSchoolCode
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
