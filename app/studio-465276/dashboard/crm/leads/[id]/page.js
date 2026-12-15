import LeadDetail from '@/components/admin/crm/LeadDetail'

export const metadata = { title: 'Lead — StandoutDev', robots: { index: false, follow: false } }

export default async function LeadPage({ params }) {
  const { id } = await params
  return <LeadDetail id={id} />
}
