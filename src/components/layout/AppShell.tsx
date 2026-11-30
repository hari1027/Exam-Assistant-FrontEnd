import { useQuery } from '@tanstack/react-query'
import {
  ChartColumn,
  ClipboardPen,
  TableProperties,
  BookOpen,
  ClipboardList,
  FileCheck,
  FileText,
  LayoutList,
  Library,
  MessageSquareText,
  Building2,
  CalendarDays,
  ChevronDown,
  GraduationCap,
  Grid3x3,
  History,
  House,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Rows3,
  Sun,
  UserCheck,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'

import { GlobalLoading } from '@/components/layout/GlobalLoading'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { useTheme } from '@/lib/theme'
import type { Me, MyWork } from '@/lib/types'
import { cn } from '@/lib/utils'

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean }

function navFor(me: Me, myWork?: MyWork): NavItem[] {
  if (me.is_master_admin) {
    return [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/schools', label: 'Schools', icon: Building2 },
      { to: '/admin/school-admins', label: 'School admins', icon: UserCog },
      { to: '/admin/library', label: 'Textbook library', icon: Library },
    ]
  }
  if (me.roles.includes('school_admin')) {
    return [
      { to: '/school', label: 'Home', icon: House, end: true },
      { to: '/school/years', label: 'Academic years', icon: CalendarDays },
      { to: '/school/classes', label: 'Classes', icon: Rows3 },
      { to: '/school/subjects', label: 'Subjects', icon: BookOpen },
      { to: '/school/teachers', label: 'Teachers', icon: Users },
      { to: '/school/assignments', label: 'Subject teachers', icon: Grid3x3 },
      { to: '/school/class-teachers', label: 'Class teachers', icon: UserCheck },
      { to: '/school/students', label: 'Students', icon: GraduationCap },
      { to: '/school/exams', label: 'Exams', icon: ClipboardList },
      { to: '/school/patterns', label: 'Paper patterns', icon: LayoutList },
      { to: '/school/approvals', label: 'Approvals', icon: FileCheck },
      { to: '/school/marks', label: 'Marks', icon: ClipboardPen },
      { to: '/school/analytics', label: 'Analytics', icon: ChartColumn },
      { to: '/school/results', label: 'Class results', icon: TableProperties },
      { to: '/school/audit', label: 'Activity log', icon: History },
    ]
  }
  if (me.roles.includes('teacher')) {
    const items: NavItem[] = [{ to: '/teacher', label: 'My work', icon: House, end: true }]
    items.push({ to: '/teacher/papers', label: 'Question papers', icon: FileText })
    items.push({ to: '/teacher/marks', label: 'Enter marks', icon: ClipboardPen })
    items.push({ to: '/teacher/analytics', label: 'My results', icon: ChartColumn })
    items.push({ to: '/teacher/results', label: 'Class results', icon: TableProperties })
    items.push({ to: '/teacher/assistant', label: 'Book assistant', icon: MessageSquareText })
    if (myWork?.class_teacher_of) {
      items.push({
        to: '/teacher/class',
        label: `My class (${myWork.class_teacher_of.label})`,
        icon: GraduationCap,
      })
    }
    return items
  }
  return [{ to: '/parent', label: 'Home', icon: House, end: true }]
}

function Brand({ me }: { me: Me }) {
  return (
    <div className="flex items-center gap-3 px-2">
      <img src="/favicon.svg" alt="" className="h-9 w-9 shrink-0" />
      <div className="min-w-0 leading-tight">
        <div className="font-semibold text-text">Exam Assistant</div>
        <div
          className="truncate text-xs text-muted"
          title={me.is_master_admin ? 'App owner' : (me.school_name ?? undefined)}
        >
          {me.is_master_admin ? 'App owner' : (me.school_name ?? 'Tamil Nadu State Board')}
        </div>
      </div>
    </div>
  )
}

function NavItems({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              isActive ? 'bg-ink-soft text-ink' : 'text-muted hover:bg-ink-soft hover:text-text',
            )
          }
        >
          <Icon size={18} aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function SchoolSwitcher({ me }: { me: Me }) {
  const { switchSchool } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  if (me.schools.length < 2) return null
  return (
    <select
      aria-label="Switch school"
      title={me.school_name ?? undefined}
      value={me.school_id ?? ''}
      onChange={async (e) => {
        try {
          await switchSchool(e.target.value)
          navigate('/')
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Could not switch school.', 'error')
        }
      }}
      className="h-9 max-w-[14rem] truncate rounded-md border border-line bg-surface px-2 text-sm"
    >
      {me.schools.map((s) => (
        <option key={s.school_id} value={s.school_id}>
          {s.school_name}
        </option>
      ))}
    </select>
  )
}

function AccountMenu({ me }: { me: Me }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <Button variant="ghost" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="max-w-[10rem] truncate" title={me.full_name}>
          {me.full_name}
        </span>
        <ChevronDown size={14} aria-hidden />
      </Button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-56 rounded-md border border-line bg-surface py-1 shadow-lg">
          <div className="border-b border-line px-3 py-2 text-xs text-muted">
            Signed in as <span className="font-medium text-text">{me.username}</span>
          </div>
          <button
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-ink-soft"
            onClick={() => navigate('/change-password')}
          >
            <KeyRound size={15} aria-hidden /> Change password
          </button>
          <button
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-ink-soft"
            onClick={() => logout()}
          >
            <LogOut size={15} aria-hidden /> Log out
          </button>
          <button
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-muted hover:bg-ink-soft"
            onClick={() => logout(true)}
          >
            <LogOut size={15} aria-hidden /> Log out on all devices
          </button>
        </div>
      )}
    </div>
  )
}

export function AppShell() {
  const { me } = useAuth()
  const { theme, toggle } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const isTeacher = !!me?.roles.includes('teacher') && !me.roles.includes('school_admin')
  const myWork = useQuery({
    queryKey: ['my-work'],
    queryFn: () => api<MyWork>('/school/my-work'),
    enabled: isTeacher,
  })
  if (!me) return null
  const items = navFor(me, myWork.data)

  return (
    <div className="flex min-h-full">
      <GlobalLoading />
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface p-4 md:block">
        <Brand me={me} />
        <NavItems items={items} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true">
          <button
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative h-full w-72 bg-surface p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <Brand me={me} />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={18} />
              </Button>
            </div>
            <NavItems items={items} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-2 border-b border-line bg-surface px-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={18} />
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <SchoolSwitcher me={me} />
            <Button
              variant="ghost"
              size="icon"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={toggle}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <AccountMenu me={me} />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
