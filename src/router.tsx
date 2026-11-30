import { MarkSheetPage } from '@/pages/marks/MarkSheetPage'
import { MarksListPage } from '@/pages/marks/MarksListPage'
import { RouteError } from '@/components/layout/RouteError'
import { createBrowserRouter, Outlet } from 'react-router'

import { AppShell } from '@/components/layout/AppShell'
import { HomeRedirect, RequireAuth, RequireRole } from '@/components/layout/guards'
import { LibraryPage } from '@/pages/admin/LibraryPage'
import { OverviewPage } from '@/pages/admin/OverviewPage'
import { SchoolAdminsPage } from '@/pages/admin/SchoolAdminsPage'
import { SchoolsPage } from '@/pages/admin/SchoolsPage'
import { TextbookPage } from '@/pages/admin/TextbookPage'
import { ChangePasswordPage } from '@/pages/ChangePasswordPage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ApprovalsPage } from '@/pages/school/ApprovalsPage'
import { AssignmentsPage } from '@/pages/school/AssignmentsPage'
import { AuditPage } from '@/pages/school/AuditPage'
import { ClassesPage } from '@/pages/school/ClassesPage'
import { ClassTeachersPage } from '@/pages/school/ClassTeachersPage'
import { ExamsPage } from '@/pages/school/ExamsPage'
import { PaperReviewPage } from '@/pages/school/PaperReviewPage'
import { PatternsPage } from '@/pages/school/PatternsPage'
import { SchoolHomePage } from '@/pages/school/SchoolHomePage'
import { StudentsPage } from '@/pages/school/StudentsPage'
import { SubjectsPage } from '@/pages/school/SubjectsPage'
import { TeachersPage } from '@/pages/school/TeachersPage'
import { YearsPage } from '@/pages/school/YearsPage'
import { AssistantPage } from '@/pages/teacher/AssistantPage'
import { ClassListPage } from '@/pages/teacher/ClassListPage'
import { MyPapersPage } from '@/pages/teacher/MyPapersPage'
import { PaperWorkspacePage } from '@/pages/teacher/PaperWorkspacePage'
import { MyClassPage } from '@/pages/teacher/MyClassPage'
import { MyWorkPage } from '@/pages/teacher/MyWorkPage'
import type { Me } from '@/lib/types'

import {
  ClassResultsListPage,
  ClassResultsPage,
  Later,
  ParentHomePage,
  SchoolDashboardPage,
  TeacherAnalyticsPage,
} from '@/lazyPages'

const isMaster = (me: Me) => me.is_master_admin
const isSchoolAdmin = (me: Me) => me.roles.includes('school_admin')
const isTeacher = (me: Me) => me.roles.includes('teacher')
const isParent = (me: Me) => me.roles.includes('parent')

const only = (allow: (me: Me) => boolean) => (
  <RequireRole allow={allow}>
    <Outlet />
  </RequireRole>
)

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <RouteError /> },
  {
    path: '/change-password',
    errorElement: <RouteError />,
    element: (
      <RequireAuth>
        <ChangePasswordPage />
      </RequireAuth>
    ),
  },
  {
    errorElement: <RouteError />,
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <HomeRedirect /> },
      {
        path: 'admin',
        element: only(isMaster),
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'schools', element: <SchoolsPage /> },
          { path: 'school-admins', element: <SchoolAdminsPage /> },
          { path: 'library', element: <LibraryPage /> },
          { path: 'library/:textbookId', element: <TextbookPage /> },
        ],
      },
      {
        path: 'school',
        element: only(isSchoolAdmin),
        children: [
          { index: true, element: <SchoolHomePage /> },
          { path: 'years', element: <YearsPage /> },
          { path: 'classes', element: <ClassesPage /> },
          { path: 'subjects', element: <SubjectsPage /> },
          { path: 'teachers', element: <TeachersPage /> },
          { path: 'assignments', element: <AssignmentsPage /> },
          { path: 'class-teachers', element: <ClassTeachersPage /> },
          { path: 'students', element: <StudentsPage /> },
          { path: 'audit', element: <AuditPage /> },
          { path: 'exams', element: <ExamsPage /> },
          { path: 'patterns', element: <PatternsPage /> },
          { path: 'approvals', element: <ApprovalsPage /> },
          { path: 'papers/:paperId', element: <PaperReviewPage /> },
          { path: 'marks', element: <MarksListPage base="/school/marks" /> },
          {
            path: 'analytics',
            element: (
              <Later>
                <SchoolDashboardPage />
              </Later>
            ),
          },
          {
            path: 'results',
            element: (
              <Later>
                <ClassResultsListPage base="/school/results" />
              </Later>
            ),
          },
          {
            path: 'results/:sectionId',
            element: (
              <Later>
                <ClassResultsPage base="/school/results" />
              </Later>
            ),
          },
          { path: 'marks/:examId/:sectionId', element: <MarkSheetPage base="/school/marks" /> },
        ],
      },
      {
        path: 'teacher',
        element: only(isTeacher),
        children: [
          { index: true, element: <MyWorkPage /> },
          { path: 'class', element: <MyClassPage /> },
          { path: 'assistant', element: <AssistantPage /> },
          { path: 'papers', element: <MyPapersPage /> },
          { path: 'papers/:paperId', element: <PaperWorkspacePage /> },
          { path: 'classes/:sectionId', element: <ClassListPage /> },
          { path: 'marks', element: <MarksListPage base="/teacher/marks" /> },
          {
            path: 'analytics',
            element: (
              <Later>
                <TeacherAnalyticsPage />
              </Later>
            ),
          },
          {
            path: 'results',
            element: (
              <Later>
                <ClassResultsListPage base="/teacher/results" />
              </Later>
            ),
          },
          {
            path: 'results/:sectionId',
            element: (
              <Later>
                <ClassResultsPage base="/teacher/results" />
              </Later>
            ),
          },
          { path: 'marks/:examId/:sectionId', element: <MarkSheetPage base="/teacher/marks" /> },
        ],
      },
      {
        path: 'parent',
        element: only(isParent),
        children: [
          {
            index: true,
            element: (
              <Later>
                <ParentHomePage />
              </Later>
            ),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
