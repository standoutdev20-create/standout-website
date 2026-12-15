import LeadsView from '@/components/admin/crm/LeadsView'

export const metadata = { title: 'Leads — StandoutDev', robots: { index: false, follow: false } }

export default async function LeadsPage({ searchParams }) {
  const params = await searchParams
  // key: a new set of filters in the URL starts the view afresh.
  return <LeadsView key={JSON.stringify(params)} initial={params} />
}
