import { lazy, Suspense } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Index from './pages/Index';
import Login from './pages/Login';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import FAQWidget from './components/FAQWidget';
import { PageErrorBoundary } from './components/PageErrorBoundary';
import { PreferencesSync } from './components/PreferencesSync';
import { Spinner } from './components/Spinner';
import { CHANGE_PASSWORD_PATH, ROUTE_PERMISSIONS } from './config/permissions';
import { useLocaleSettings } from './i18n';

// Cada página se descarga al entrar en ella; inicio de sesión y panel van en el paquete principal.
const Profile = lazy(() => import('./pages/Profile'));
const Volunteers = lazy(() => import('./pages/Volunteers'));
const Activities = lazy(() => import('./pages/Activities'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
const Hours = lazy(() => import('./pages/Hours'));
const Resources = lazy(() => import('./pages/Resources'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Settings = lazy(() => import('./pages/Settings'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));
const NotFound = lazy(() => import('./pages/NotFound'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ChangePassword = lazy(() => import('./pages/ChangePassword'));

const PageLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Spinner size="lg" color="text-primary" />
  </div>
);

const App = () => {
  // Al cambiar el idioma o el formato de fecha se vuelve a pintar todo
  useLocaleSettings();

  return (
    <ThemeProvider>
      <AuthProvider>
        <Toaster />
        <BrowserRouter>
          <PageErrorBoundary>
            <Suspense fallback={<PageLoading />}>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path={CHANGE_PASSWORD_PATH} element={<ChangePassword />} />
                {/* Rutas protegidas */}
                <Route
                  path="/*"
                  element={
                    <ProtectedRoute>
                      <>
                        <PreferencesSync />
                        <Routes>
                          <Route path="/" element={<Index />} />
                          <Route path="/profile" element={<Profile />} />
                          <Route path="/unauthorized" element={<Unauthorized />} />
                          {/* Rutas protegidas por rol */}
                          <Route
                            path="/volunteers"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.VOLUNTEERS}
                              >
                                <Volunteers />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/activities"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.ACTIVITIES}
                              >
                                <Activities />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/projects"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.PROJECTS}
                              >
                                <Projects />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/projects/:id"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.PROJECTS}
                              >
                                <ProjectDetails />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/hours"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.HOURS}
                              >
                                <Hours />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/resources"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.RESOURCES}
                              >
                                <Resources />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/notifications"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.NOTIFICATIONS}
                              >
                                <Notifications />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/settings"
                            element={
                              <ProtectedRoute
                                allowedRoles={ROUTE_PERMISSIONS.SETTINGS}
                              >
                                <Settings />
                              </ProtectedRoute>
                            }
                          />
                          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                        <FAQWidget />
                      </>
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </Suspense>
          </PageErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
