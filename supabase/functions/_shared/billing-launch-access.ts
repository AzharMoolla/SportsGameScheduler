// A bounded owner acceptance window never enables checkout for other visitors.
export function checkoutAllowed(config: { checkout_enabled?: boolean; launch_user_id?: string | null; launch_until?: string | null } | null, userId?: string, now = Date.now()) {
  if (config?.checkout_enabled === true) return true
  const expiry = Date.parse(config?.launch_until ?? '')
  return Boolean(userId && config?.launch_user_id === userId && Number.isFinite(expiry) && expiry > now)
}
