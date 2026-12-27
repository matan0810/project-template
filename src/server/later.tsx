import { later } from './loadAgain';

// The screens few people open, each downloaded when it is.
export const Privacy = later(() => import('./Privacy'));
export const ReportForm = later(() => import('./ReportForm'));
// groups:start
export const GroupsScreen = later(() => import('./groups/GroupsScreen'));
export const GroupScreen = later(() => import('./groups/GroupScreen'));
export const JoinScreen = later(() => import('./groups/JoinScreen'));
// groups:end
export const Admin = later(() => import('./admin/Admin'));
