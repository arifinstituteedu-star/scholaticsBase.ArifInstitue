import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import { RealtimeSyncProvider } from './context/RealtimeSyncContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { SchoolProfileProvider } from './context/SchoolProfileContext.jsx';
import { ViewModeProvider } from './context/ViewModeContext.jsx';
import { ConfirmProvider } from './context/ConfirmContext.jsx';
import { AlertProvider } from './context/AlertContext.jsx';

// Eagerly loaded (always needed at startup)
import LoginScreen from './components/LoginScreen.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import SuperAdminSwitcher from './components/SuperAdminSwitcher.jsx';
import SectionErrorBoundary from './components/SectionErrorBoundary.jsx';
import { PortalSkeleton } from './components/SkeletonLoader.jsx';

// Lazily loaded with chunk-mismatch protection after fresh deployments
const lazyWithRetry = (importer) =>
  lazy(() =>
    importer().catch((err) => {
      if (typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined') {
        const key = 'scholasticbase_chunk_retry_at';
        const last = Number(window.sessionStorage.getItem(key) || 0);
        if (Date.now() - last > 10000) {
          window.sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
          return new Promise(() => {});
        }
      }
      throw err;
    })
  );

const AdminDashboard = lazyWithRetry(() => import('./components/AdminDashboard.jsx'));
const TeacherPanel = lazyWithRetry(() => import('./components/TeacherPanel.jsx'));
const StudentView = lazyWithRetry(() => import('./components/StudentView.jsx'));
const PrincipalDashboard = lazyWithRetry(() => import('./components/PrincipalDashboard.jsx'));

export default function App() {
  return (
    <RealtimeSyncProvider>
      <LanguageProvider>
        <AuthProvider>
          <SchoolProfileProvider>
            <ViewModeProvider>
              <ConfirmProvider>
                <AlertProvider>
                  <SuperAdminSwitcher />
                  <Suspense fallback={<PortalSkeleton message="Loading panel..." />}>
                    <Routes>
                      <Route path="/login" element={<LoginScreen />} />
                      <Route path="/login/:role" element={<LoginScreen />} />
                      <Route
                        path="/super-admin"
                        element={<Navigate to="/admin" replace />}
                      />
                      <Route
                        path="/admin/*"
                        element={
                          <ProtectedRoute allowedRoles={['admin']}>
                            <SectionErrorBoundary sectionName="Admin Panel">
                              <AdminDashboard />
                            </SectionErrorBoundary>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/teacher/*"
                        element={
                          <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                            <SectionErrorBoundary sectionName="Teacher Panel">
                              <TeacherPanel />
                            </SectionErrorBoundary>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/student/*"
                        element={
                          <ProtectedRoute allowedRoles={['student', 'admin']}>
                            <SectionErrorBoundary sectionName="Student Portal">
                              <StudentView />
                            </SectionErrorBoundary>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/principal/*"
                        element={
                          <ProtectedRoute allowedRoles={['principal', 'admin']}>
                            <SectionErrorBoundary sectionName="Principal Dashboard">
                              <PrincipalDashboard />
                            </SectionErrorBoundary>
                          </ProtectedRoute>
                        }
                      />
                      <Route path="*" element={<Navigate to="/login" replace />} />
                    </Routes>
                  </Suspense>
                </AlertProvider>
              </ConfirmProvider>
            </ViewModeProvider>
          </SchoolProfileProvider>
        </AuthProvider>
      </LanguageProvider>
    </RealtimeSyncProvider>
  );
}
