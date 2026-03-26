import { useAppDispatch } from "@store";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import companyApi from "@services/api/backend/company";
import { useFetchUserQuery } from "@services/api";

const SSEPlanListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { data: user } = useFetchUserQuery();

  const updatedPlan = useSSE<string>("updated_plan", "", {
    parser: (data) => {
      return data;
    },
  });
  useEffect(() => {
    dispatch(
      companyApi.util.updateQueryData("fetchCompanies", undefined, (draft) => {
        let userCompanyIndex = draft.findIndex((company) => company.id === user?.company.id);
        userCompanyIndex = userCompanyIndex === -1 ? 0 : userCompanyIndex; // Fallback to first company
        const allowedPlans = ["starter", "growth", "professional", "enterprise"] as const;
        draft[userCompanyIndex].plan = allowedPlans.includes(updatedPlan as any)
          ? (updatedPlan as (typeof allowedPlans)[number])
          : undefined;
      })
    );
  }, [updatedPlan]);

  return <>{children}</>;
};

export default SSEPlanListener;
