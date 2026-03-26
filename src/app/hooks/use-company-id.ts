import { useMemo } from "react";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchUserQuery } from "@services/api/backend/auth";

/**
 * Returns the effective company ID for API calls.
 *
 * Semantics:
 * - Non-superadmin users resolve to `user.company.id` when it is available.
 * - Superadmins resolve to the currently selected `activeCompany.id`.
 * - If one source is missing, the hook falls back to the other and returns `null` only when neither exists.
 */
export function useCompanyId(): string | null {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: user } = useFetchUserQuery();

  return useMemo(() => {
    if (user?.company?.id) {
      if (!activeCompany) return user.company.id;
      if (activeCompany.id === user.company.id) return user.company.id;
      return activeCompany.id;
    }
    return activeCompany?.id ?? null;
  }, [user?.company?.id, activeCompany]);
}
