'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Modal, UserPicker, api, primaryButton, secondaryButton, useApi } from './shared'

/** `target` is { leadIds } or { filter }; `count` is how many leads that covers. */
export default function AssignDialog({ open, target, count, onClose, onDone }) {
  const { data } = useApi(open ? '/api/admin/crm/users' : null)
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState(false)

  async function assign(userIds) {
    setBusy(true)
    try {
      const { updated } = await api('/api/admin/crm/leads/assign', { method: 'POST', body: { ...target, userIds } })
      toast.success(updated ? `${updated} lead${updated === 1 ? '' : 's'} updated.` : 'Nothing needed to change.')
      setSelected([])
      onDone?.()
      onClose()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Assign ${count} lead${count === 1 ? '' : 's'}`}
      description="Pick one account, or several to split the leads evenly between them."
    >
      <UserPicker users={data?.users || []} selected={selected} onChange={setSelected} />
      <div className="flex flex-wrap justify-between gap-2">
        <button type="button" className={secondaryButton} disabled={busy} onClick={() => assign([])}>
          Unassign
        </button>
        <button type="button" className={primaryButton} disabled={busy || !selected.length} onClick={() => assign(selected)}>
          {busy ? 'Assigning…' : selected.length > 1 ? `Split between ${selected.length}` : 'Assign'}
        </button>
      </div>
    </Modal>
  )
}
