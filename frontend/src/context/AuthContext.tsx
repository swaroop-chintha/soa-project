import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { UserSession, LoginRequest, RegisterRequest, LoginResponse } from '../types/auth';
import { authService } from '../services/authService';

export interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isDba: boolean;
  login: (credentials: LoginRequest) => Promise<LoginResponse>;
  completeMfaLogin: (response: LoginResponse) => void;
  register: (data: RegisterRequest) => Promise<void>;
  setUserSession: (session: UserSession | null) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(() => authService.getCurrentUser());

  useEffect(() => {
    const handleStorage = () => {
      setUser(authService.getCurrentUser());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const login = async (credentials: LoginRequest): Promise<LoginResponse> => {
    const response = await authService.login(credentials);
    if (response.token) {
      const session: UserSession = {
        token: response.token,
        username: response.username || 'user',
        role: response.role || 'ROLE_USER'
      };
      setUser(session);
    }
    return response;
  };

  const completeMfaLogin = (response: LoginResponse) => {
    const session = authService.completeMfaSession(response);
    setUser(session);
  };

  const register = async (data: RegisterRequest) => {
    const response = await authService.register(data);
    if (response.token) {
      const session: UserSession = {
        token: response.token,
        username: response.username || 'user',
        role: response.role || 'ROLE_USER'
      };
      setUser(session);
    }
  };

  const setUserSession = (session: UserSession | null) => {
    setUser(session);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const isAdmin = user?.role === 'ROLE_ADMIN';
  const isDba = user?.role === 'ROLE_DBA_ADMIN';
  const isAuthenticated = Boolean(user && user.token);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isAdmin, isDba, login, completeMfaLogin, register, setUserSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
