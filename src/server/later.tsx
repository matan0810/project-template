import { lazy } from 'react';

// The screens few people open, each downloaded when it is.
export const Privacy = lazy(() => import('./Privacy'));
export const Admin = lazy(() => import('./admin/Admin'));
