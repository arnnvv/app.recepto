import { useAppDispatch } from "@store";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import creditsApi from "@services/api/backend/credits";
import { useFetchUserQuery } from "@services/api";
import { PAYMENT_METHODS_TAG } from "@utils/constants/api-tags";

const SSEPaymentMethodsListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { data: user } = useFetchUserQuery();

  const addedPaymentMethod = useSSE<any>("added_payment_method", null, {
    parser: (data) => {
      return data;
    },
  });

  useEffect(() => {
    if (addedPaymentMethod && user?.company?.id) {
      // Method 1: Simple invalidation (Recommended)
      // This will invalidate all payment method queries and let RTK Query handle refetching
      dispatch(creditsApi.util.invalidateTags([{ type: PAYMENT_METHODS_TAG }]));

      // Method 2: Alternative - Direct cache update (Optional)
      // You can also directly update the cache if you have the new payment method data
      // dispatch(
      //   creditsApi.util.updateQueryData("fetchPaymentMethods", undefined, (draft) => {
      //     draft.push(addedPaymentMethod);
      //   })
      // );
    }
  }, [addedPaymentMethod, user?.company?.id, dispatch]);

  return <>{children}</>;
};

export default SSEPaymentMethodsListener;
