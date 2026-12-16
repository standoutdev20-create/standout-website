import { getDb } from '@/lib/mongodb'

export async function crm() {
  const db = await getDb()
  const collections = {
    users: db.collection('crm_users'),
    leads: db.collection('crm_leads'),
    datasets: db.collection('crm_datasets'),
    activities: db.collection('crm_activities'),
    teams: db.collection('crm_teams'),
  }
  if (!global._crmIndexes) {
    global._crmIndexes = Promise.all([
      collections.users.createIndex({ email: 1 }, { unique: true }),
      collections.users.createIndex({ id: 1 }, { unique: true }),
      collections.leads.createIndex({ id: 1 }, { unique: true }),
      collections.leads.createIndex({ assignedTo: 1, status: 1 }),
      collections.leads.createIndex({ assignedTo: 1, nextFollowUpAt: 1 }),
      collections.leads.createIndex({ datasetId: 1 }),
      collections.leads.createIndex({ phoneKey: 1 }),
      collections.leads.createIndex({ createdAt: -1 }),
      collections.activities.createIndex({ leadId: 1, at: -1 }),
      collections.activities.createIndex({ at: -1 }),
      collections.activities.createIndex({ userId: 1, at: -1 }),
      collections.users.createIndex({ ownerId: 1 }),
      collections.leads.createIndex({ memberId: 1 }),
      collections.teams.createIndex({ ownerId: 1 }, { unique: true }),
      collections.teams.createIndex({ code: 1 }, { unique: true }),
    ]).catch((error) => {
      global._crmIndexes = null // retry on the next request
      throw error
    })
  }
  await global._crmIndexes
  return collections
}
