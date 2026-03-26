import { useFetchUserQuery } from "@services/api/backend/auth";
import { useLazyGetIcpQuery } from "@services/api/backend/icp";
import { useAppDispatch, useAppSelector } from "@store";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import { clearICPs, selectICPPagesWithHistory, setICPFilter, setTotalICPs, updateICPBatch } from "@store/slices/icp";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

const usePaginatedIcp = ({ isSaved = false }: { isSaved: boolean }) => {
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0.1,
  });
  const { data: user } = useFetchUserQuery();

  const [initialPageFetching, setInitialPageFetching] = useState(false);

  const currentPageRef = useRef(1);
  const abortFunctionsRef = useRef<{ [key: number]: () => void }>({});
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);
  const icpPages = useAppSelector(selectICPPagesWithHistory);
  const [fetchIcp, { data: icpBatch, isFetching, isSuccess, isError, error }] = useLazyGetIcpQuery();

  const companyId = useMemo(() => {
    if (user?.company?.id) {
      if (!activeCompany) {
        return user.company.id;
      }
      if (activeCompany.id === user.company.id) {
        return user.company.id;
      }
      return activeCompany.id;
    }
    return activeCompany?.id || null;
  }, [user?.company?.id, activeCompany]);

  const hasMore = useMemo(() => {
    if (icpBatch) {
      return icpBatch?.metadata.page < icpBatch?.metadata.total_page;
    }
  }, [icpBatch]);

  const abortAllRequests = () => {
    Object.values(abortFunctionsRef.current).forEach((abort) => abort());
    abortFunctionsRef.current = {};
  };

  const fetchNextIcpPage = () => {
    if (!companyId) return;

    const { abort } = fetchIcp(
      {
        companyId: companyId,
        page: currentPageRef.current,
        isSaved: isSaved,
      },
      true
    );
    abortFunctionsRef.current[currentPageRef.current] = abort;
    currentPageRef.current += 1;
  };

  const loadInitialPages = async () => {
    if (!companyId) return;
    abortAllRequests();
    currentPageRef.current = 1;
    dispatch(clearICPs());
    dispatch(
      setICPFilter({
        savedFilter: isSaved,
      })
    );
    setInitialPageFetching(true);
    dispatch(setPriorityPagesReady(false));
    fetchNextIcpPage();
  };

  useEffect(() => {
    if (companyId != null) {
      loadInitialPages();
    }

    return () => {
      abortAllRequests();
    };
  }, [companyId, isSaved]);

  useEffect(() => {
    if (icpBatch) {
      dispatch(updateICPBatch(icpBatch));
      dispatch(setTotalICPs(icpBatch.metadata.total));
      setInitialPageFetching(false);

      if (currentPageRef.current <= 2) {
        dispatch(setPriorityPagesReady(true));
      }
    }
  }, [icpBatch]);

  useEffect(() => {
    if (inView && hasMore && !isFetching) {
      fetchNextIcpPage();
    }
  }, [inView, hasMore, isFetching]);

  const isPageLoading = !isSuccess || initialPageFetching;

  return {
    isLoading: isPageLoading,
    isError: isError,
    error,
    hasMore,
    fetchNextIcpPage,
    data: icpPages,
    ref: loadMoreRef,
    currentPage: currentPageRef.current,
    totalPages: icpBatch?.metadata.total_page ?? 0,
    pageIcpCount: icpBatch?.metadata.count ?? 0,
  };
};

export default usePaginatedIcp;
