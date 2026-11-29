import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChevronsLeft,
  ChevronsRight,
  Home,
  KanbanSquare,
  ListTodo,
  LogOut,
  Menu,
  Plus,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTaskSheet } from '../context/TaskSheetContext'
import { useToast } from '../context/ToastContext'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import { addDays, endOfDay, isSameDay } from '../lib/dates'
import { TaskListSkeleton } from './bits'
import { FocusCard, FocusMini } from './FocusTimer'
import { Logo } from './Logo'
import { TaskList } from './TaskItem'
import { TaskSheet } from './TaskSheet'
import { IconButton, cn } from './ui'

const NAV = [
  { to: '/app', label: 'Dashboard', icon: Home, end: true },
  { to: '/app/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/app/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/app/board', label: 'Board', icon: KanbanSquare },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
]

function useLogout() {
  const { logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  return async () => {
    await logout()
    navigate('/login', { replace: true })
    toast.success('You have been logged out.')
  }
}

function Sidebar({ collapsed, onToggle }) {
  const { openNew } = useTaskSheet()
  const logout = useLogout()
  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 hidden flex-col bg-sidebar text-sidebar-fg transition-[width] duration-200 md:flex',
        collapsed ? 'w-20' : 'w-64',
      )}
      aria-label="Main navigation"
    >
      <div className={cn('flex h-20 items-center', collapsed ? 'justify-center' : 'px-5')}>
        <Link to="/app" className="rounded-lg" aria-label="Calm Planner home">
          <Logo inverted showText={!collapsed} />
        </Link>
      </div>

      <div className={cn('mb-4', collapsed ? 'px-3' : 'px-4')}>
        <button
          type="button"
          onClick={() => openNew()}
          className={cn(
            'flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white font-semibold text-burgundy-700 shadow-sm transition-colors duration-150 hover:bg-burgundy-50 dark:bg-burgundy-200 dark:text-burgundy-900 dark:hover:bg-burgundy-100',
          )}
          aria-label="New task"
          title={collapsed ? 'New task' : undefined}
        >
          <Plus className="size-5" aria-hidden />
          {!collapsed && 'New task'}
        </button>
      </div>

      <nav className={cn('flex-1 space-y-1', collapsed ? 'px-3' : 'px-4')}>
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors duration-150',
                collapsed && 'justify-center px-0',
                isActive ? 'bg-white/15 text-white dark:text-burgundy-50' : 'text-sidebar-muted hover:bg-white/10 hover:text-white',
              )
            }
          >
            <Icon className="size-5 shrink-0" aria-hidden />
            <span className={cn(collapsed && 'sr-only')}>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className={cn('space-y-1 border-t border-white/15 py-4', collapsed ? 'px-3' : 'px-4')}>
        <button
          type="button"
          onClick={logout}
          title={collapsed ? 'Log out' : undefined}
          className={cn(
            'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-sidebar-muted transition-colors duration-150 hover:bg-white/10 hover:text-white',
            collapsed && 'justify-center px-0',
          )}
        >
          <LogOut className="size-5 shrink-0" aria-hidden />
          <span className={cn(collapsed && 'sr-only')}>Log out</span>
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn(
            'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-sidebar-muted transition-colors duration-150 hover:bg-white/10 hover:text-white',
            collapsed && 'justify-center px-0',
          )}
        >
          {collapsed ? <ChevronsRight className="size-5" aria-hidden /> : <ChevronsLeft className="size-5" aria-hidden />}
          {!collapsed && 'Collapse'}
        </button>
      </div>
    </aside>
  )
}

function MobileTopBar({ onMenu }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-page/90 px-4 backdrop-blur md:hidden">
      <Link to="/app" className="rounded-lg text-fg" aria-label="Calm Planner home">
        <Logo />
      </Link>
      <IconButton label="Open menu" onClick={onMenu} className="text-fg">
        <Menu className="size-6" aria-hidden />
      </IconButton>
    </header>
  )
}

function MobileMenu({ open, onClose }) {
  const { user, displayName } = useAuth()
  const logout = useLogout()
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="animate-fade-in absolute inset-0 bg-burgundy-900/40" onClick={onClose} aria-hidden />
      <div className="animate-sheet-left absolute inset-y-0 right-0 flex w-[82%] max-w-xs flex-col bg-sidebar text-sidebar-fg">
        <div className="flex h-16 items-center justify-between px-4">
          <Logo inverted />
          <IconButton label="Close menu" onClick={onClose} className="text-sidebar-fg hover:bg-white/10 hover:text-white">
            <X className="size-6" aria-hidden />
          </IconButton>
        </div>
        <div className="px-4 pb-4">
          <p className="font-semibold">{displayName}</p>
          <p className="truncate text-sm text-sidebar-muted">{user?.email}</p>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold',
                  isActive ? 'bg-white/15 text-white' : 'text-sidebar-muted hover:bg-white/10',
                )
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="safe-bottom border-t border-white/15 p-3">
          <button
            type="button"
            onClick={logout}
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 font-semibold text-sidebar-muted hover:bg-white/10"
          >
            <LogOut className="size-5" aria-hidden /> Log out
          </button>
        </div>
      </div>
    </div>
  )
}

function BottomTabs() {
  const { openNew } = useTaskSheet()
  const tab = ({ isActive }) =>
    cn(
      'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors duration-150',
      isActive ? 'text-accent' : 'text-fg-muted',
    )
  return (
    <nav
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 backdrop-blur md:hidden"
      aria-label="Main navigation"
    >
      <div className="mx-auto flex max-w-md items-stretch px-2">
        <NavLink to="/app" end className={tab}>
          <Home className="size-6" aria-hidden />
          Home
        </NavLink>
        <button type="button" onClick={() => openNew()} className="flex flex-1 flex-col items-center justify-center" aria-label="Add task">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary text-on-primary shadow-lift">
            <Plus className="size-6" aria-hidden />
          </span>
        </button>
        <NavLink to="/app/calendar" className={tab}>
          <CalendarDays className="size-6" aria-hidden />
          Calendar
        </NavLink>
        <NavLink to="/app/profile" className={tab}>
          <UserRound className="size-6" aria-hidden />
          Profile
        </NavLink>
      </div>
    </nav>
  )
}

function RightPanel() {
  const { tasks, loading } = useTasks()
  const now = useNow()
  const today = tasks.filter((t) => !t.completed && t.dueDate && isSameDay(t.dueDate, now))
  const upcoming = tasks
    .filter((t) => !t.completed && t.dueDate && t.dueDate > endOfDay(now) && t.dueDate <= addDays(now, 14))
    .slice(0, 5)

  return (
    <aside className="hidden w-80 shrink-0 border-l border-line px-6 py-8 xl:block" aria-label="Today and upcoming">
      <div className="sticky top-8 space-y-8">
        <FocusCard />
        <section>
          <h2 className="mb-3 text-lg font-semibold text-fg">Today</h2>
          {loading ? null : today.length ? (
            <TaskList tasks={today} now={now} compact />
          ) : (
            <p className="text-sm text-fg-muted">Nothing due today. Enjoy the breathing room.</p>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold text-fg">Upcoming deadlines</h2>
          {loading ? null : upcoming.length ? (
            <TaskList tasks={upcoming} now={now} compact />
          ) : (
            <p className="text-sm text-fg-muted">No deadlines in the next two weeks.</p>
          )}
        </section>
      </div>
    </aside>
  )
}

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar') === 'collapsed')
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const showRightPanel = location.pathname === '/app' || location.pathname === '/app/tasks'

  useEffect(() => {
    localStorage.setItem('sidebar', collapsed ? 'collapsed' : 'expanded')
  }, [collapsed])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-dvh bg-page">
      <a href="#main" className="sr-only z-[80] rounded-lg bg-card px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className={cn('transition-[padding] duration-200', collapsed ? 'md:pl-20' : 'md:pl-64')}>
        <MobileTopBar onMenu={() => setMenuOpen(true)} />
        <div className="flex">
          <main id="main" className="min-w-0 flex-1 px-4 pt-6 pb-32 md:px-8 md:pt-10 md:pb-12 xl:px-10">
            <div className="mx-auto max-w-5xl">
              <Suspense fallback={<TaskListSkeleton rows={4} />}>
                <Outlet />
              </Suspense>
            </div>
          </main>
          {showRightPanel && <RightPanel />}
        </div>
      </div>
      <BottomTabs />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <FocusMini hideOnXl={showRightPanel} />
      <TaskSheet />
    </div>
  )
}

export function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-page" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <div className="h-1 w-24 overflow-hidden rounded-full bg-soft">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
      </div>
    </div>
  )
}

