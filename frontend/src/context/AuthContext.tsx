import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserSession } from '../types';

interface AuthContextType {
  user: UserSession | null;
  login: (session: UserSession) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(() => {
    const token = localStorage.getItem('docmind_token');
    const role = localStorage.getItem('docmind_role') as any;
    const userId = localStorage.getItem('docmind_user_id');
    const name = localStorage.getItem('docmind_name');
    if (token && role && userId && name) {
      return { token, role, userId, name };
    }
    return null;
  });

  const login = (session: UserSession) => {
    localStorage.setItem('docmind_token', session.token);
    localStorage.setItem('docmind_role', session.role);
    localStorage.setItem('docmind_user_id', session.userId);
    localStorage.setItem('docmind_name', session.name);
    setUser(session);
  };

  const logout = () => {
    localStorage.removeItem('docmind_token');
    localStorage.removeItem('docmind_role');
    localStorage.removeItem('docmind_user_id');
    localStorage.removeItem('docmind_name');
    setUser(null);
  };

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('docmind:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('docmind:unauthorized', handleUnauthorized);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
