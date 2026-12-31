import { later } from './loadAgain';

// The screens few people open, each downloaded when it is.
// Only the privacy page the site leads to is in the build.
export const OwnPrivacy = __OWN_PRIVACY__ ? later(() => import('./privacy/OwnPrivacy')) : undefined;
export const SharedPrivacy = later(() => import('./privacy/SharedPrivacy'));
export const ReportForm = later(() => import('./ReportForm'));
// groups:start
export const GroupsScreen = later(() => import('./groups/GroupsScreen'));
export const GroupScreen = later(() => import('./groups/GroupScreen'));
export const JoinScreen = later(() => import('./groups/JoinScreen'));
// groups:end
export const Admin = later(() => import('./admin/Admin'));
