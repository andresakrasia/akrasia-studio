import { dashboardRoute, dashResponse } from '../../../../lib/dashboard';
import { bookingNotificationStatus } from '../../../../lib/booking-notification-status';
import { serverEnv } from '../../../../lib/server-env';

export const GET = dashboardRoute(async () => dashResponse(bookingNotificationStatus(serverEnv(), import.meta.env.PROD)));
