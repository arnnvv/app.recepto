import { useFetchUserQuery } from "@services/api/backend/auth";
import { useLazyFetchSmartBuilderCampaignsQuery } from "@services/api/backend/smartbuilder-summary";
import { useAppDispatch, useAppSelector } from "@store";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import {
  clearCampaigns,
  selectTotalCampaigns,
  updateCampaignBatch,
  setTotalCampaigns,
  selectCampaignPagesWithHistory,
} from "@store/slices/smartbuilder-campaigns";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

const usePaginatedSmartBuilderCampaigns = () => {
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0.1,
  });
  const [initialPageFetching, setInitialPageFetching] = useState(false);
  const currentPageRef = useRef(1);
  const abortFunctionsRef = useRef<{ [key: number]: () => void }>({});
  const dispatch = useAppDispatch();
  const campaignPages = useAppSelector(selectCampaignPagesWithHistory);
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: user } = useFetchUserQuery();

  const filters = useAppSelector((state) => state.filter);
  const totalCampaigns = useAppSelector(selectTotalCampaigns);
  const [fetchCampaigns, { data: campaignBatch, isFetching, isSuccess, isError, error }] =
    useLazyFetchSmartBuilderCampaignsQuery();

  const hasMore = useMemo(() => {
    if (campaignBatch) return campaignBatch?.metadata.page < campaignBatch?.metadata.total_page;
  }, [campaignBatch]);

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

  const abortAllRequests = () => {
    Object.values(abortFunctionsRef.current).forEach((abort) => abort());
    abortFunctionsRef.current = {};
  };

  const fetchNextCampaignsPage = () => {
    if (!companyId) return;
    const { abort } = fetchCampaigns(
      {
        campaignId: filters.smartBuilderCampaignId,
        page: currentPageRef.current,
        companyId: companyId,
      },
      true
    );
    abortFunctionsRef.current[currentPageRef.current] = abort;
    currentPageRef.current += 1;
  };

  const loadInitialPages = async () => {
    abortAllRequests();
    currentPageRef.current = 1;
    dispatch(clearCampaigns());
    setInitialPageFetching(true);
    dispatch(setPriorityPagesReady(false));
    fetchNextCampaignsPage();
  };

  useEffect(() => {
    loadInitialPages();

    return () => {
      abortAllRequests();
    };
  }, [filters.smartBuilderCampaignId, companyId]);

  useEffect(() => {
    if (campaignBatch) {
      dispatch(updateCampaignBatch(campaignBatch));
      dispatch(setTotalCampaigns(campaignBatch.metadata.total));
      setInitialPageFetching(false);

      if (currentPageRef.current <= 2) {
        dispatch(setPriorityPagesReady(true));
      }
    }
  }, [campaignBatch]);

  useEffect(() => {
    if (inView && hasMore && !isFetching) {
      fetchNextCampaignsPage();
    }
  }, [inView, hasMore, isFetching]);

  const isPageLoading = !isSuccess || initialPageFetching;

  return {
    isLoading: isPageLoading,
    isError: isError,
    error,
    hasMore,
    fetchNextCampaignsPage,
    data: campaignPages,
    ref: loadMoreRef,
    campaignCounts: totalCampaigns,
    currentPage: currentPageRef.current,
    totalPages: campaignBatch?.metadata.total_page ?? 0,
    pageCampaignCount: campaignBatch?.metadata.count ?? 0,
  };
};

export default usePaginatedSmartBuilderCampaigns;
