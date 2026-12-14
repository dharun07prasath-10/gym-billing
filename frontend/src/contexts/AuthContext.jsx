import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('battle_user');
    const token = localStorage.getItem('battle_token');
    if (savedUser && token) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('battle_user');
        localStorage.removeItem('battle_token');
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const data = await api.post('/api/auth/login', { username, password });
    localStorage.setItem('battle_token', data.access_token);
    const userData = {
      username: data.username,
      full_name: data.full_name,
      role: data.role,
      user_type: data.user_type,
      must_change_password: data.must_change_password,
      permissions: data.permissions || []
    };
    localStorage.setItem('battle_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('battle_token');
    localStorage.removeItem('battle_user');
    setUser(null);
    window.location.href = '/login';
  };

  const changePassword = async (current_password, new_password) => {
    const res = await api.post('/api/auth/change-password', { current_password, new_password });
    if (user) {
      const updated = { ...user, must_change_password: false };
      setUser(updated);
      localStorage.setItem('battle_user', JSON.stringify(updated));
    }
    return res;
  };

  const hasPermission = (permKey) => {
    if (!user) return false;
    if (user.user_type === 'admin' || user.role === 'Owner' || user.role === 'System Administrator') {
      return true;
    }
    return user.permissions?.includes(permKey) || user.permissions?.includes('*');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, changePassword, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

