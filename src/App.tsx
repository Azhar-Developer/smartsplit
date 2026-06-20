import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppLayout } from './components/layout/AppLayout';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Groups = lazy(() => import('./pages/Groups'));
const GroupDetail = lazy(() => import('./pages/GroupDetail'));
const Friends = lazy(() => import('./pages/Friends'));
const History = lazy(() => import('./pages/History'));
const Analytics = lazy(() => import('./pages/Analytics'));
const AIAssistant = lazy(() => import('./pages/AIAssistant'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register')); // newly added

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <Router>
        <Routes>
          <Route path="/login" element={<Suspense fallback={null}><Login /></Suspense>} />
          <Route path="/register" element={<Suspense fallback={null}><Register /></Suspense>} />
          
          {/* Protected Routes using Layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Suspense fallback={null}><Dashboard /></Suspense>} />
              <Route path="/groups" element={<Suspense fallback={null}><Groups /></Suspense>} />
              <Route path="/groups/:id" element={<Suspense fallback={null}><GroupDetail /></Suspense>} />
              <Route path="/friends" element={<Suspense fallback={null}><Friends /></Suspense>} />
              <Route path="/history" element={<Suspense fallback={null}><History /></Suspense>} />
              <Route path="/analytics" element={<Suspense fallback={null}><Analytics /></Suspense>} />
              <Route path="/ai-assistant" element={<Suspense fallback={null}><AIAssistant /></Suspense>} />
              <Route path="/settings" element={<div className="p-8">Settings coming soon...</div>} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
