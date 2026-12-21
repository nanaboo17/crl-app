import FAQPage from '@/components/faq/FAQPage'
import { agentFaq } from '@/components/faq/agent-faq'

export default function Page() {
  return <FAQPage audience="agent" agentEntries={agentFaq} />
}
