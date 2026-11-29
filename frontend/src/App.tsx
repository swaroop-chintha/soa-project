import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { CustomerLayout } from './components/CustomerLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { OAuthCallbackPage } from './pages/OAuthCallbackPage';
import { DashboardPage } from './pages/DashboardPage';
import { PoliciesPage } from './pages/PoliciesPage';
import { ClaimsPage } from './pages/ClaimsPage';
import { ClaimDetailPage } from './pages/ClaimDetailPage';
import { FileClaimPage } from './pages/FileClaimPage';
import { BuyInsurancePage } from './pages/BuyInsurancePage';
import { ProfilePage } from './pages/ProfilePage';
import { DocumentsPage } from './pages/DocumentsPage';
import { HelpPage } from './pages/HelpPage';
import { PrivacyPage } from './pages/PrivacyPage';

// Admin Portal Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminClaimsPage } from './pages/admin/AdminClaimsPage';
import { AdminPoliciesPage } from './pages/admin/AdminPoliciesPage';
import { AdminCreatePolicyPage } from './pages/admin/AdminCreatePolicyPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';

// DBA Management Portal Pages (ROLE_DBA_ADMIN)
import { DbaLayout } from './layouts/DbaLayout';
import { DbaDashboardPage } from './pages/dba/DbaDashboardPage';
import { DbaAdminsPage } from './pages/dba/DbaAdminsPage';
import { DbaCreateAdminPage } from './pages/dba/DbaCreateAdminPage';
import { DbaAdminDetailPage } from './pages/dba/DbaAdminDetailPage';
import { DbaAuditLogsPage } from './pages/dba/DbaAuditLogsPage';
import { DbaSecurityPage } from './pages/dba/DbaSecurityPage';

import { ErrorBoundary } from './components/ErrorBoundary';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary fallbackTitle="Application Error Encountered">
          <Routes>
            {/* Public Landing Page */}
            <Route path="/" element={<LandingPage />} />

            {/* Public Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/oauth2/callback" element={<OAuthCallbackPage />} />

            {/* ==================================================================== */}
            {/* PORTAL A — CUSTOMER / POLICYHOLDER PORTAL (ROLE_USER)                */}
            {/* ==================================================================== */}
            <Route element={<ProtectedRoute allowedRoles={['ROLE_USER']} />}>
              <Route
                path="/dashboard"
                element={
                  <CustomerLayout>
                    <DashboardPage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/claims"
                element={
                  <CustomerLayout>
                    <ClaimsPage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/claims/new"
                element={
                  <CustomerLayout>
                    <FileClaimPage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/claims/:id"
                element={
                  <CustomerLayout>
                    <ClaimDetailPage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/buy-insurance"
                element={
                  <CustomerLayout>
                    <BuyInsurancePage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/policies"
                element={
                  <CustomerLayout>
                    <PoliciesPage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/profile"
                element={
                  <CustomerLayout>
                    <ProfilePage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/documents"
                element={
                  <CustomerLayout>
                    <DocumentsPage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/help"
                element={
                  <CustomerLayout>
                    <HelpPage />
                  </CustomerLayout>
                }
              />
              <Route
                path="/privacy"
                element={
                  <CustomerLayout>
                    <PrivacyPage />
                  </CustomerLayout>
                }
              />
            </Route>

            {/* ==================================================================== */}
            {/* PORTAL B — ADMINISTRATOR / INSURANCE MANAGEMENT PORTAL (ROLE_ADMIN) */}
            {/* ==================================================================== */}
            <Route element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']} />}>
              <Route
                path="/admin/dashboard"
                element={
                  <AdminLayout>
                    <AdminDashboard />
                  </AdminLayout>
                }
              />
              <Route
                path="/admin/claims"
                element={
                  <AdminLayout>
                    <AdminClaimsPage />
                  </AdminLayout>
                }
              />
              <Route
                path="/admin/policies"
                element={
                  <AdminLayout>
                    <AdminPoliciesPage />
                  </AdminLayout>
                }
              />
              <Route
                path="/admin/policies/new"
                element={
                  <AdminLayout>
                    <AdminCreatePolicyPage />
                  </AdminLayout>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <AdminLayout>
                    <AdminCustomersPage />
                  </AdminLayout>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <AdminLayout>
                    <AdminAnalyticsPage />
                  </AdminLayout>
                }
              />
            </Route>

            {/* ==================================================================== */}
            {/* PORTAL C — DATABASE ADMINISTRATOR (DBA) CONSOLE (ROLE_DBA_ADMIN)   */}
            {/* ==================================================================== */}
            <Route element={<ProtectedRoute allowedRoles={['ROLE_DBA_ADMIN']} />}>
              <Route element={<DbaLayout />}>
                <Route path="/dba/dashboard" element={<DbaDashboardPage />} />
                <Route path="/dba/admins" element={<DbaAdminsPage />} />
                <Route path="/dba/admins/create" element={<DbaCreateAdminPage />} />
                <Route path="/dba/admins/:id" element={<DbaAdminDetailPage />} />
                <Route path="/dba/audit-logs" element={<DbaAuditLogsPage />} />
                <Route path="/dba/security" element={<DbaSecurityPage />} />
              </Route>
            </Route>

            {/* Fallback Redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
