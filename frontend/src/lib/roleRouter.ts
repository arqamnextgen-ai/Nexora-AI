/**
 * Role-based dashboard routing utility.
 * Maps a backend role string to the correct frontend dashboard URL.
 * This is used for redirecting after login — the actual route guard
 * also validates the role server-side via AuthContext.
 */
export function getDashboardRoute(role: string): string {
  const r = (role || '').trim().toLowerCase();
  if (r.includes('admin')) return '/dashboard/admin';
  if (r.includes('control')) return '/dashboard/control-room';
  if (r.includes('field')) return '/dashboard/field';
  if (r.includes('logistics') || r.includes('operator')) return '/dashboard/logistics';
  return '/dashboard/user';
}

/**
 * Returns the display label for a role.
 */
export function getRoleLabel(role: string): string {
  const r = (role || '').trim().toLowerCase();
  if (r.includes('admin')) return 'System Administrator';
  if (r.includes('control')) return 'Control Room Officer';
  if (r.includes('field')) return 'Field Officer';
  if (r.includes('logistics') || r.includes('operator')) return 'Logistics Operator';
  return 'Public User';
}

/**
 * Returns the badge color class for a role.
 */
export function getRoleBadgeClass(role: string): string {
  const r = (role || '').trim().toLowerCase();
  if (r.includes('admin')) return 'bg-purple-100 text-purple-800 border-purple-200';
  if (r.includes('control')) return 'bg-blue-100 text-blue-800 border-blue-200';
  if (r.includes('field')) return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (r.includes('logistics') || r.includes('operator')) return 'bg-amber-100 text-amber-800 border-amber-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

