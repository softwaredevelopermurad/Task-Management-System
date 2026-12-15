/**
 * App.jsx
 * ------------------------------------------------------------
 * 1. Tətbiq açılanda sessiyanı bərpa edir (refresh cookie → yeni access token)
 * 2. Route-lar (keçid linkləri): qonaq səhifələri, qorunan səhifələr, admin səhifəsi
 * 3. Səhifələr "lazy" yüklənir — ilk açılış sürətli olur
 */
import { lazy, Suspense, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { BrowserRouter, Route, Routes } from 'react-router'
import { refreshSession } from './api/baseApi'
import { ErrorBoundary } from './components/ErrorBoundary'
import Layout from './components/Layout'
import { AdminRoute, GuestRoute, ProtectedRoute } from './components/RouteGuards'
import { PageLoader } from './components/Spinner'
import Toaster from './components/Toaster'
import NotFound from './pages/NotFound'
import { loggedOut } from './redux/authSlice'
import { showToast } from './redux/uiSlice'

const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Projects = lazy(() => import('./pages/Projects'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Profile = lazy(() => import('./pages/Profile'))
const Users = lazy(() => import('./pages/Users'))

export default function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    // StrictMode effekti 2 dəfə işlədir — refreshSession tək sorğu göndərir (single-flight)
    refreshSession(dispatch).then((outcome) => {
      if (outcome === 'ok') return
      dispatch(loggedOut())
      if (outcome === 'network') {
        dispatch(showToast({ type: 'error', message: 'Serverə qoşulmaq olmadı. Backend işləyirmi?' }))
      }
    })
  }, [dispatch])

  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Yalnız daxil OLMAMIŞ istifadəçilər */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* Yalnız daxil olmuş istifadəçilər (yan menyu ilə) */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/:projectId" element={<ProjectDetail />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/profile" element={<Profile />} />

                {/* Yalnız admin */}
                <Route element={<AdminRoute />}>
                  <Route path="/users" element={<Users />} />
                </Route>
              </Route>
            </Route>

            {/* Mövcud olmayan ünvan → 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <Toaster />
    </BrowserRouter>
  )
}