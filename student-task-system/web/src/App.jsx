import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppShell, FullPageLoader } from './components/AppShell'
import { FocusProvider } from './context/FocusContext'
import { TaskSheetProvider } from './context/TaskSheetContext'
import { TasksProvider } from './context/TasksContext'
import { ProtectedRoute, PublicOnlyRoute } from './routes/ProtectedRoute'

const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Board = lazy(() => import('./pages/Board'))
const Profile = lazy(() => import('./pages/Profile'))
const NotFound = lazy(() => import('./pages/NotFound'))

function SignedInApp() {
  return (
    <TasksProvider>
      <TaskSheetProvider>
        <FocusProvider>
          <AppShell />
        </FocusProvider>
      </TaskSheetProvider>
    </TasksProvider>
  )
}

export default function App() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <SignedInApp />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="board" element={<Board />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
