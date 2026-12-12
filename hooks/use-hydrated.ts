import { useSyncExternalStore } from 'react'

const noopSubscribe = () => () => {}

/** True only after hydration, for UI that depends on browser storage. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}
