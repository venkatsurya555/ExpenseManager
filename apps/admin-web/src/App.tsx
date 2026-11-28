import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminProtectedRoute } from './components/AdminProtectedRoute';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { AdminPlatformProvider } from './context/AdminPlatformContext';
import { AdminLayout } from './layouts/AdminLayout';
import { ActivityLogsPage } from './pages/ActivityLogsPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { CategoriesManagementPage } from './pages/CategoriesManagementPage';
import { FeedbackSupportPage } from './pages/FeedbackSupportPage';
import { PlatformAnalyticsPage } from './pages/PlatformAnalyticsPage';
import { UsersManagementPage } from './pages/UsersManagementPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AdminAuthProvider>
        <AdminPlatformProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<AdminLoginPage />} />

              <Route element={<AdminProtectedRoute />}>
                <Route element={<AdminLayout />}>
                  <Route path="/overview" element={<AdminOverviewPage />} />
                  <Route path="/users" element={<UsersManagementPage />} />
                  <Route path="/analytics" element={<PlatformAnalyticsPage />} />
                  <Route
                    path="/categories"
                    element={<CategoriesManagementPage />}
                  />
                  <Route
                    path="/announcements"
                    element={<AnnouncementsPage />}
                  />
                  <Route path="/feedback" element={<FeedbackSupportPage />} />
                  <Route path="/activity-logs" element={<ActivityLogsPage />} />
                  <Route path="/settings" element={<AdminSettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/overview" replace />} />
            </Routes>
          </BrowserRouter>
        </AdminPlatformProvider>
      </AdminAuthProvider>
    </MotionConfig>
  );
}

export default App;
