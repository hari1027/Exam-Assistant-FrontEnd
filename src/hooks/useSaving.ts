import { useSyncExternalStore } from 'react'

import { getSavesInFlight, subscribeSaves } from '@/lib/api'

/** True while any save (POST, PUT, PATCH or DELETE) is still running. */
export function useSaving(): boolean {
  return useSyncExternalStore(subscribeSaves, getSavesInFlight) > 0
}
