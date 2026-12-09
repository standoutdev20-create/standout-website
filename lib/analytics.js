// Thin wrapper around the Google Tag Manager dataLayer.
// Only pass non-personal parameters (form id, a fixed service option, the page path).
// Never pass names, emails, phone numbers or free-text messages.
export function trackEvent(name, params = {}) {
  if (typeof window === 'undefined') return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event: name, ...params })
}
