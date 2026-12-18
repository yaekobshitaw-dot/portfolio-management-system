import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import GuestRoute from './components/admin/GuestRoute.jsx'
import ProtectedRoute from './components/admin/ProtectedRoute.jsx'
import SeoManager from './components/SeoManager.jsx'
import { AdminAuthProvider } from './contexts/AdminAuthContext.jsx'
import { ProfileProvider } from './contexts/ProfileContext.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import About from './pages/About.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import ChangePassword from './pages/admin/ChangePassword.jsx'
import AdminExperiences from './pages/admin/AdminExperiences.jsx'
import AdminLogin from './pages/admin/AdminLogin.jsx'
import AdminMessages from './pages/admin/AdminMessages.jsx'
import AdminProjects from './pages/admin/AdminProjects.jsx'
import AdminServices from './pages/admin/AdminServices.jsx'
import Contact from './pages/Contact.jsx'
import Education from './pages/Education.jsx'
import Experience from './pages/Experience.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'
import Projects from './pages/Projects.jsx'
import AdminProfile from './pages/admin/AdminProfile.jsx'
import AdminEducation from './pages/admin/AdminEducation.jsx'
import AdminSkills from './pages/admin/AdminSkills.jsx'
import AdminSettings from './pages/admin/AdminSettings.jsx'
import Services from './pages/Services.jsx'
import Skills from './pages/Skills.jsx'

const AdminBlog = lazy(() => import('./pages/admin/AdminBlog.jsx'))
const AdminNotifications = lazy(() => import('./pages/admin/AdminNotifications.jsx'))
const Blog = lazy(() => import('./pages/Blog.jsx'))
const BlogPost = lazy(() => import('./pages/BlogPost.jsx'))

function LazyPageFallback() {
  return (
    <div role="status" className="grid min-h-64 place-items-center text-sm text-slate-400">
      Loading page…
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <ProfileProvider>
          <SeoManager />
          <Routes>
            <Route
              path="/admin/login"
              element={
                <GuestRoute>
                  <AdminLogin />
                </GuestRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="profile" element={<AdminProfile />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route
                path="blog"
                element={
                  <Suspense fallback={<LazyPageFallback />}>
                    <AdminBlog />
                  </Suspense>
                }
              />
              <Route
                path="notifications"
                element={
                  <Suspense fallback={<LazyPageFallback />}>
                    <AdminNotifications />
                  </Suspense>
                }
              />
              <Route path="education" element={<AdminEducation />} />
              <Route path="skills" element={<AdminSkills />} />
              <Route path="projects" element={<AdminProjects />} />
              <Route path="services" element={<AdminServices />} />
              <Route path="messages" element={<AdminMessages />} />
              <Route path="account/change-password" element={<ChangePassword />} />
              <Route path="experience" element={<AdminExperiences />} />
              <Route path="experiences" element={<AdminExperiences />} />
            </Route>
            <Route element={<MainLayout />}>
              <Route index element={<Home />} />
              <Route path="about" element={<About />} />
              <Route
                path="blog"
                element={
                  <Suspense fallback={<LazyPageFallback />}>
                    <Blog />
                  </Suspense>
                }
              />
              <Route
                path="blog/:slug"
                element={
                  <Suspense fallback={<LazyPageFallback />}>
                    <BlogPost />
                  </Suspense>
                }
              />
              <Route path="education" element={<Education />} />
              <Route path="skills" element={<Skills />} />
              <Route path="projects" element={<Projects />} />
              <Route path="experience" element={<Experience />} />
              <Route path="services" element={<Services />} />
              <Route path="contact" element={<Contact />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ProfileProvider>
      </AdminAuthProvider>
    </BrowserRouter>
  )
}

export default App
