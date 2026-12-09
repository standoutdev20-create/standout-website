'use client'

import { useEffect } from 'react'
import { trackEvent } from '@/lib/analytics'

// One delegated listener for contact-channel clicks across the whole site.
// Records the channel and the page only, never the link text or the number.
export default function AnalyticsEvents() {
  useEffect(() => {
    const onClick = (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!link) return
      const href = link.getAttribute('href') || ''

      let name = null
      if (href.startsWith('mailto:')) name = 'click_email'
      else if (href.startsWith('tel:')) name = 'click_phone'
      else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) name = 'click_whatsapp'

      if (name) trackEvent(name, { page_path: window.location.pathname })
    }

    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return null
}
