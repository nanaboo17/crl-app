import {
  Building2,
  ArrowLeftRight,
  CalendarCheck2,
  ClipboardCheck,
  PhoneCall,
  Wrench,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  MapPin,
  MapPinned,
  Route,
  Settings2,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavItem = {
  href: string
  /** Translation key for the nav label. */
  labelKey: string
  icon: LucideIcon
  exact?: boolean
}

export type NavGroup = { labelKey: string; items: NavItem[] }

export type Role = 'superadmin' | 'admin' | 'agent'

export type ShellConfig = {
  role: Role
  home: string
  brandLabel: string
  navAriaKey: string
  navGroups: NavGroup[]
}

const overviewGroup = (items: NavItem[]): NavGroup => ({
  labelKey: 'common.overview',
  items,
})

const managementGroup = (items: NavItem[]): NavGroup => ({
  labelKey: 'common.management',
  items,
})

export const superadminConfig: ShellConfig = {
  role: 'superadmin',
  home: '/superadmin',
  brandLabel: 'CRL',
  navAriaKey: 'nav.aria.superadmin',
  navGroups: [
    overviewGroup([
      { href: '/superadmin', labelKey: 'common.dashboard', icon: LayoutDashboard, exact: true },
      { href: '/workspace', labelKey: 'nav.switchWorkspace', icon: ArrowLeftRight, exact: true },
    ]),
    managementGroup([
      { href: '/superadmin/agents', labelKey: 'nav.agents', icon: Users },
      { href: '/superadmin/territories', labelKey: 'nav.territories', icon: MapPinned },
      { href: '/superadmin/customers', labelKey: 'nav.customers', icon: Building2 },
      { href: '/superadmin/pre-visits', labelKey: 'nav.preVisits', icon: ClipboardList },
      { href: '/superadmin/visits', labelKey: 'nav.visits', icon: MapPin },
      { href: '/superadmin/attendance', labelKey: 'nav.attendance', icon: CalendarCheck2 },
      { href: '/superadmin/leave', labelKey: 'nav.leave', icon: ClipboardList },
      { href: '/superadmin/reports', labelKey: 'nav.reports', icon: FileBarChart2 },
      { href: '/superadmin/cms', labelKey: 'nav.cms', icon: Settings2 },
    ]),
  ],
}

export const adminConfig: ShellConfig = {
  role: 'admin',
  home: '/admin',
  brandLabel: 'CRL',
  navAriaKey: 'nav.aria.admin',
  navGroups: [
    overviewGroup([
      { href: '/admin', labelKey: 'common.dashboard', icon: LayoutDashboard, exact: true },
      { href: '/workspace', labelKey: 'nav.switchWorkspace', icon: ArrowLeftRight, exact: true },
    ]),
    managementGroup([
      { href: '/admin/territories', labelKey: 'nav.territories', icon: MapPinned },
      { href: '/admin/customers', labelKey: 'nav.customers', icon: Building2 },
      { href: '/admin/visits', labelKey: 'nav.visits', icon: MapPin },
      { href: '/admin/pre-visits', labelKey: 'nav.preVisits', icon: ClipboardList },
    ]),
  ],
}

export const agentConfig: ShellConfig = {
  role: 'agent',
  home: '/agent',
  brandLabel: 'CRL',
  navAriaKey: 'nav.aria.agent',
  navGroups: [
    overviewGroup([
      { href: '/agent', labelKey: 'common.dashboard', icon: LayoutDashboard, exact: true },
      { href: '/workspace', labelKey: 'nav.switchWorkspace', icon: ArrowLeftRight, exact: true },
    ]),
    managementGroup([
      { href: '/agent/incentives', labelKey: 'nav.incentives', icon: Wallet },
      { href: '/agent/customers', labelKey: 'nav.customers', icon: Building2 },
      { href: '/agent/route', labelKey: 'nav.route', icon: Route },
      { href: '/agent/pre-visits', labelKey: 'nav.preVisits', icon: ClipboardList },
      { href: '/agent/visits', labelKey: 'nav.visits', icon: MapPin },
      { href: '/agent/attendance/weekly', labelKey: 'nav.attendance', icon: CalendarCheck2 },
      { href: '/agent/leave', labelKey: 'nav.leave', icon: ClipboardList },
    ]),
  ],
}

/** Separate D+3 navigation, rendered by the same CRL shell (not the recovery sidebar). */
export const d3AgentConfig: ShellConfig = {
  ...agentConfig,
  home: '/d3/agent',
  navGroups: [
    overviewGroup([
      { href: '/d3/agent', labelKey: 'nav.d3InstallationQA', icon: LayoutDashboard, exact: true },
      { href: '/workspace', labelKey: 'nav.switchWorkspace', icon: ArrowLeftRight, exact: true },
    ]),
    managementGroup([
      { href: '/d3/agent?section=remote', labelKey: 'nav.d3Remote', icon: PhoneCall },
      { href: '/d3/agent?section=field', labelKey: 'nav.d3Field', icon: ClipboardCheck },
      { href: '/d3/agent?section=issues', labelKey: 'nav.d3Issues', icon: Wrench },
    ]),
  ],
}
export const d3SuperadminConfig: ShellConfig = {
  ...superadminConfig,
  home: '/d3/superadmin',
  navGroups: [
    overviewGroup([
      { href: '/d3/superadmin', labelKey: 'nav.d3InstallationQA', icon: LayoutDashboard, exact: true },
      { href: '/workspace', labelKey: 'nav.switchWorkspace', icon: ArrowLeftRight, exact: true },
    ]),
    managementGroup([
      { href: '/d3/superadmin?section=remote', labelKey: 'nav.d3Remote', icon: PhoneCall },
      { href: '/d3/superadmin?section=field', labelKey: 'nav.d3Field', icon: ClipboardCheck },
      { href: '/d3/superadmin?section=issues', labelKey: 'nav.d3Issues', icon: Wrench },
      { href: '/d3/superadmin?section=assignments', labelKey: 'nav.d3Assignments', icon: Users },
    ]),
  ],
}
