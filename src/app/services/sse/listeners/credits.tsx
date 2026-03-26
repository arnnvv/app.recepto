import { useAppDispatch } from "@store";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import companyApi from "@services/api/backend/company";
import planApi from "@services/api/backend/plan";
import { useFetchUserQuery } from "@services/api";
import { PLAN_TAG } from "@utils/constants/api-tags";

/**
 * SSE Credits Listener - Handles credit updates for both company API (super admin) and plan API (users)
 * This maintains backward compatibility while supporting the transition to plan-based credits
 */
const SSECreditsListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { data: user } = useFetchUserQuery();

  const updatedCredits = useSSE<number>("updated_credits", 0, {
    parser: (data) => {
      return data;
    },
  });

  useEffect(() => {
    if (updatedCredits && user?.company?.id) {
      // Update company credits for super admin functionality
      dispatch(
        companyApi.util.updateQueryData("fetchCompanies", undefined, (draft) => {
          let userCompanyIndex = draft.findIndex((company) => company.id === user?.company.id);
          userCompanyIndex = userCompanyIndex === -1 ? 0 : userCompanyIndex; // Fallback to first company
          draft[userCompanyIndex].credits = updatedCredits;
        })
      );

      // Also invalidate plan cache for user-facing components
      dispatch(planApi.util.invalidateTags([{ type: PLAN_TAG }]));
    }
  }, [updatedCredits, user?.company?.id, dispatch]);

  return <>{children}</>;
};

export default SSECreditsListener;
