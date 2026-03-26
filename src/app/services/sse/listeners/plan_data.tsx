import { useAppDispatch } from "@store";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import planApi from "@services/api/backend/plan";
import { useFetchUserQuery } from "@services/api";
import { PLAN_TAG } from "@utils/constants/api-tags";

const SSEPlanDataListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { data: user } = useFetchUserQuery();

  const updatedPlanData = useSSE<any>("updated_plan", null, {
    parser: (data) => {
      return data;
    },
  });

  useEffect(() => {
    if (updatedPlanData && user?.company?.id) {
      // Method 1: Simple invalidation (Recommended)
      // This will invalidate all plan queries and let RTK Query handle refetching
      dispatch(planApi.util.invalidateTags([{ type: PLAN_TAG }]));

      // Method 2: Alternative - Direct cache update (Optional)
      // You can also directly update the cache if you have the new data
      // dispatch(
      //   planApi.util.updateQueryData("fetchActivePlan", { companyId: user.company.id }, (draft) => {
      //     Object.assign(draft, updatedPlanData);
      //   })
      // );
    }
  }, [updatedPlanData, user?.company?.id, dispatch]);

  return <>{children}</>;
};

export default SSEPlanDataListener;
