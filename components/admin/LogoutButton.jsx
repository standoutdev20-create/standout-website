'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

export default function LogoutButton({ className }) {
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } finally {
      // Full page load to the public homepage, so no admin state stays in the browser.
      window.location.replace('/')
    }
  }

  return (
    <Button variant="outline" onClick={handleLogout} disabled={loading} className={className}>
      {loading ? 'Signing out…' : 'Logout'}
    </Button>
  )
}
