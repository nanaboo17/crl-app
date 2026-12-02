import { redirect } from 'next/navigation'

// Agent-based monitoring has been retired. Use the date-range report.
export default function AdminPreVisitsPage() {
  redirect('/superadmin/pre-visits/date')
}
