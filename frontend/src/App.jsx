import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { BrandingProvider } from './contexts/BrandingContext';
import { SplashScreen } from './components/SplashScreen';
import { AppLayout } from './layouts/AppLayout';
import { PublicPortal } from './pages/PublicPortal';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { CoachManagement } from './pages/CoachManagement';
import { Members } from './pages/Members';
import { Memberships } from './pages/Memberships';
import { Billing } from './pages/Billing';
import { Settings } from './pages/Settings';

const ProtectedRoute = ({ children, requiredAdmin = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredAdmin && user.user_type !== 'admin' && user.role !== 'Owner' && user.role !== 'System Administrator') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export const App = () => {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <AuthProvider>
      <BrandingProvider>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
        <BrowserRouter>
          <Routes>
            {/* Public Landing */}
            <Route path="/" element={<PublicPortal />} />
            <Route path="/login" element={<Login />} />

            {/* Authenticated Dashboard & Management Routes */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/members" element={<Members />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/memberships" element={<Memberships />} />
              <Route
                path="/coaches"
                element={
                  <ProtectedRoute requiredAdmin={true}>
                    <CoachManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute requiredAdmin={true}>
                    <Settings />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </BrandingProvider>
    </AuthProvider>
  );
};

export default App;

