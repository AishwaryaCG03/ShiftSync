import { BarChart3, Bell, CalendarDays, ClipboardList, LayoutDashboard, RefreshCcw, Send, UserRound, UsersRound } from 'lucide-react'

export const managerNavigation = [
  { icon: LayoutDashboard, label: 'Overview', to: '/manager' },
  { icon: UsersRound, label: 'Employees', to: '/manager/employees' },
  { icon: CalendarDays, label: 'Team schedule', to: '/manager/schedule' },
  { icon: ClipboardList, label: 'Replacement approvals', to: '/manager/approvals' },
  { icon: BarChart3, label: 'Workload analytics', to: '/manager/analytics' },
  { icon: ClipboardList, label: 'Activity history', to: '/manager/activity' },
  { icon: Bell, label: 'Notifications', to: '/manager/notifications' },
  { icon: UserRound, label: 'My profile', to: '/manager/profile' },
]

export const employeeNavigation = [
  { icon: LayoutDashboard, label: 'Overview', to: '/employee' },
  { icon: CalendarDays, label: 'My schedule', to: '/employee/schedule' },
  { icon: CalendarDays, label: 'My availability', to: '/employee/availability' },
  { icon: Send, label: 'Request replacement', to: '/employee/request-replacement' },
  { icon: RefreshCcw, label: 'Incoming requests', to: '/employee/incoming-requests' },
  { icon: RefreshCcw, label: 'My requests', to: '/employee/my-requests' },
  { icon: Bell, label: 'Notifications', to: '/employee/notifications' },
  { icon: UserRound, label: 'My profile', to: '/employee/profile' },
]
