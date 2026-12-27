import { later } from './loadAgain';

// The screens few people open, each downloaded when it is.
export const Privacy = later(() => import('./Privacy'));
export const ReportForm = later(() => import('./ReportForm'));
export const Admin = later(() => import('./admin/Admin'));
