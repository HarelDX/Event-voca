import { useEffect, useSyncExternalStore } from 'react';
import type { ChangeEvent } from '@ev/core';
import { runtime, type RuntimeState } from './runtime.ts';

export function useRuntime(): RuntimeState {
  return useSyncExternalStore(
    (l) => runtime.onState(l),
    () => runtime.state,
  );
}

/** Subscribe to change-feed events of one entity type for the lifetime of a component. */
export function useChanges(entity: string, handler: (c: ChangeEvent) => void) {
  useEffect(() => {
    const off = runtime.subscribe(entity, handler);
    return () => void off();
  }, [entity, handler]);
}
