import { useFetchUserQuery } from "@services/api";
import { useLazyGetOutboxCampaignConversationsQuery } from "@app/services/api/backend/outreach";
import { useAppDispatch, useAppSelector } from "@store";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import {
  clearCampaignConversations,
  selectCampaignConversationPagesWithHistory,
  selectTotalCampaignConversations,
  setCampaignConversationsFilter,
  setTotalCampaignConversations,
  updateCampaignConversationBatch,
} from "@store/slices/campaign-conversations";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

type PaginatedCampaignConversationsProps = {
  campaignId: string;
};

const usePaginatedCampaignConversations = ({ campaignId }: PaginatedCampaignConversationsProps) => {
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0.1,
  });

  const { data: user } = useFetchUserQuery();
  const [initialPageFetching, setInitialPageFetching] = useState(false);
  const currentPageRef = useRef(1);
  const abortFunctionsRef = useRef<{ [key: number]: () => void }>({});
  const dispatch = useAppDispatch();
  const campaignConversationPages = useAppSelector(selectCampaignConversationPagesWithHistory);
  const activeCompany = useAppSelector(selectActiveCompany);
  const totalConversations = useAppSelector(selectTotalCampaignConversations);

  const [fetchCampaignConversations, { data: campaignConversationBatch, isFetching, isSuccess }] =
    useLazyGetOutboxCampaignConversationsQuery();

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
    if (campaignConversationBatch) {
      const hasMorePages = campaignConversationBatch?.metadata.page < campaignConversationBatch?.metadata.total_page;
      return hasMorePages;
    }
    return false;
  }, [campaignConversationBatch]);

  const abortAllRequests = () => {
    Object.values(abortFunctionsRef.current).forEach((abort) => abort());
    abortFunctionsRef.current = {};
  };

  const fetchNextCampaignConversationsPage = () => {
    if (!campaignId) return;

    const { abort } = fetchCampaignConversations(
      {
        campaignId,
        companyId: companyId ?? undefined,
        page: currentPageRef.current,
      },
      true
    );
    abortFunctionsRef.current[currentPageRef.current] = abort;
    currentPageRef.current += 1;
  };

  const loadInitialPages = async () => {
    if (!campaignId) return;

    abortAllRequests();
    currentPageRef.current = 1;
    dispatch(clearCampaignConversations());
    dispatch(
      setCampaignConversationsFilter({
        campaignId,
        companyId: companyId ?? undefined,
      })
    );
    setInitialPageFetching(true);
    dispatch(setPriorityPagesReady(false));
    fetchNextCampaignConversationsPage();
  };

  useEffect(() => {
    if (campaignId) {
      loadInitialPages();
    }

    return () => {
      abortAllRequests();
    };
  }, [companyId, campaignId]);

  useEffect(() => {
    if (campaignConversationBatch) {
      dispatch(updateCampaignConversationBatch(campaignConversationBatch));
      dispatch(setTotalCampaignConversations(campaignConversationBatch.metadata.total));
      setInitialPageFetching(false);

      if (currentPageRef.current <= 1) {
        dispatch(setPriorityPagesReady(true));
      }
    }
  }, [campaignConversationBatch, dispatch]);

  useEffect(() => {
    if (inView && hasMore && !isFetching) {
      fetchNextCampaignConversationsPage();
    }
  }, [inView, hasMore, isFetching]);

  const isPageLoading = !isSuccess || initialPageFetching;

  return {
    isLoading: isPageLoading,
    hasMore,
    fetchNextCampaignConversationsPage,
    data: campaignConversationPages,
    ref: loadMoreRef,
    conversationCounts: totalConversations,
    currentPage: currentPageRef.current,
    totalPages: campaignConversationBatch?.metadata.total_page ?? 0,
    pageConversationCount: campaignConversationBatch?.metadata.count ?? 0,
  };
};

export default usePaginatedCampaignConversations;
