/** Admin-only: per-employee activity dashboard. */
export function employeeActivityHref(employeeUserId: string) {
  return `/dashboard/admin/performance/${employeeUserId}`;
}
