import { MotionConfig } from 'framer-motion';
import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminRoute, ProtectedRoute } from './components/auth/RouteGuards';
import { AppShell } from './components/layout/AppShell';
import { LoadingState } from './components/ui/StatusState';
import { AuthProvider } from './context/AuthContext';
import { LearningStateProvider } from './context/LearningStateContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { LandingPage } from './features/auth/LandingPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { CourseMapPage } from './features/curriculum/CourseMapPage';
import { PointerLessonPage } from './features/lessons/PointerLessonPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { ProjectDetailPage } from './features/projects/ProjectDetailPage';
import { ProjectsPage } from './features/projects/ProjectsPage';
import { AboutPage } from './features/public/AboutPage';
import { ContactPage } from './features/public/ContactPage';
import { QuizPage } from './features/quizzes/QuizPage';

const AdminDashboardPage = lazy(() =>
  import('./features/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);

const PlaygroundPage = lazy(() =>
  import('./features/playground/PlaygroundPage').then((m) => ({
    default: m.PlaygroundPage,
  })),
);

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <SiteSettingsProvider>
          <LearningStateProvider>
            <BrowserRouter>
              <AppShell>
                <Suspense fallback={<LoadingState message="جاري تحميل الصفحة..." />}>
                  <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/map" element={<CourseMapPage />} />

                <Route
                  path="/lesson"
                  element={
                    <ProtectedRoute>
                      <PointerLessonPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/lessons/:slug"
                  element={
                    <ProtectedRoute>
                      <PointerLessonPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/quiz"
                  element={
                    <ProtectedRoute>
                      <QuizPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/quizzes/:lessonSlug"
                  element={
                    <ProtectedRoute>
                      <QuizPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/playground"
                  element={
                    <ProtectedRoute>
                      <PlaygroundPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route
                  path="/projects/:slug"
                  element={
                    <ProtectedRoute>
                      <ProjectDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminDashboardPage />
                    </AdminRoute>
                  }
                />
                  <Route path="*" element={<Navigate to="/map" replace />} />
                  </Routes>
                </Suspense>
              </AppShell>
            </BrowserRouter>
          </LearningStateProvider>
        </SiteSettingsProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
