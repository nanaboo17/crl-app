import FAQPage from '@/components/faq/FAQPage'
import { agentFaq } from '@/components/faq/agent-faq'
import { superadminFaq } from '@/components/faq/superadmin-faq'

export default function Page() {
  return <FAQPage audience="superadmin" agentEntries={agentFaq} adminEntries={superadminFaq} />
}
