import { useAuthContext } from '../lib/AuthContext';

/**
 * Convenience hook for accessing auth state throughout the app.
 * Re-exports from AuthContext for cleaner component imports.
 */
export function useAuth() {
  return useAuthContext();
}