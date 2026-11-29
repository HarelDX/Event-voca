import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { WorkstationPurpose } from '@ev/core';

/**
 * Workspace registry: which component renders for each workstation purpose.
 * Feature sessions replace the placeholder for their purpose with their real workspace,
 * e.g.  kitchen: lazy(() => import('../features/kds/KitchenWorkspace.tsx')),
 */
type WS = LazyExoticComponent<ComponentType> | ComponentType;

const Placeholder = lazy(() => import('./Placeholder.tsx'));

export const WORKSPACE_COMPONENTS: Record<WorkstationPurpose, WS> = {
  pos: Placeholder,
  waiter: Placeholder,
  kitchen: Placeholder,
  bar: Placeholder,
  hostess: Placeholder,
  cleaning: Placeholder,
  customer_display: Placeholder,
  manager: Placeholder,
  bridge: Placeholder,
};

/** Workspaces that are display-only and don't require an employee PIN to view. */
export const NO_LOGIN_PURPOSES: WorkstationPurpose[] = ['customer_display', 'bridge'];
