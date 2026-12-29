type AnalyticsEvents = {
  'reference-opened': {
    reference_id: number
  }
  'search-performed': {
    search_length: number
    result_count: number
  }
  'character-filter-changed': {
    character_id: number | null
  }
  'franchise-filter-changed': {
    franchise_id: number | null
  }
}

type AnalyticsPayload = {
  url?: string
  referrer?: string
  [key: string]: unknown
}

declare global {
  interface Window {
    umami?: {
      track: (event: string, data: object) => unknown
    }
    sanitizeAnalyticsPayload?: (
      type: string,
      payload: AnalyticsPayload,
    ) => AnalyticsPayload
  }
}

export function initializeAnalytics(): void {
  const websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID
  const domain = import.meta.env.VITE_UMAMI_DOMAIN

  if (
    !import.meta.env.PROD ||
    !websiteId ||
    !domain ||
    window.location.hostname !== domain
  ) {
    return
  }

  if (document.getElementById('umami-tracker')) {
    return
  }

  // Search terms are stored in the URL and must not reach analytics.
  window.sanitizeAnalyticsPayload = (_, payload) => {
    return {
      ...payload,
      url: payload.url?.split(/[?#]/)[0],
      referrer: payload.referrer?.split(/[?#]/)[0],
    }
  }

  const script = document.createElement('script')

  script.id = 'umami-tracker'
  script.src = 'https://cloud.umami.is/script.js'
  script.async = true

  script.dataset.websiteId = websiteId
  script.dataset.domains = domain
  script.dataset.excludeSearch = 'true'
  script.dataset.excludeHash = 'true'
  script.dataset.doNotTrack = 'true'
  script.dataset.beforeSend = 'sanitizeAnalyticsPayload'

  document.head.appendChild(script)
}

export async function trackEvent<T extends keyof AnalyticsEvents>(
  event: T,
  data: AnalyticsEvents[T],
): Promise<void> {
  try {
    await window.umami?.track(event, data)
  } catch {
    // Analytics failures must not interrupt application functionality.
  }
}
