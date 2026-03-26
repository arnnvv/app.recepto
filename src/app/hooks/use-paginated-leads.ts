import { useFetchUserQuery, useLazyFetchLeadsQuery } from "@services/api";
import { useAppDispatch, useAppSelector } from "@store";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import {
  clearLeads,
  selectLeadPagesWithHistory,
  selectLeadsFilters,
  selectTotalLeads,
  setLeadsFilter,
  updateLeadBatch,
} from "@store/slices/leads";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

type PaginatedLeadsProps = {
  isArchived?: boolean;
};

const usePaginatedLeads = ({ isArchived = false }: PaginatedLeadsProps) => {
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0.1,
  });

  const { data: user } = useFetchUserQuery();
  const [initialPageFetching, setInitialPageFetching] = useState(false);
  const currentPageRef = useRef(1);
  const abortFunctionsRef = useRef<{ [key: number]: () => void }>({});
  const dispatch = useAppDispatch();
  const leadPages = useAppSelector(selectLeadPagesWithHistory);
  const activeCompany = useAppSelector(selectActiveCompany);
  const filters = useAppSelector((state) => state.filter);
  const selectedPlayId = useAppSelector(selectLeadsFilters).selectedPlayId;
  const totalLeads = useAppSelector(selectTotalLeads);
  const [fetchLeads, { data: leadBatch, isFetching, isSuccess, isError, error }] = useLazyFetchLeadsQuery();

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
    if (!leadBatch) return false;
    if (leadBatch.data.length > 0) return true;
    return false;
  }, [leadBatch]);

  const abortAllRequests = () => {
    Object.values(abortFunctionsRef.current).forEach((abort) => abort());
    abortFunctionsRef.current = {};
  };

  const fetchNextLeadsPage = () => {
    if (!companyId) return;

    const leadFilterParam = filters.leadFilterOptions === "" ? undefined : filters.leadFilterOptions;

    const params = {
      companyId: companyId,
      page: currentPageRef.current,
      isArchived: isArchived,
      ...filters,
      companyPlayId: selectedPlayId ?? "",
      view: filters.qualifiedLeadViewFilter,
      leadFilter: leadFilterParam,
    };

    const { abort } = fetchLeads(params, true);
    abortFunctionsRef.current[currentPageRef.current] = abort;
    currentPageRef.current += 1;
  };

  const loadInitialPages = async () => {
    if (!companyId) return;

    abortAllRequests();
    currentPageRef.current = 1;
    dispatch(clearLeads());
    dispatch(
      setLeadsFilter({
        archivedFilter: isArchived,
        selectedPlayId: selectedPlayId,
      })
    );
    setInitialPageFetching(true);
    dispatch(setPriorityPagesReady(false));
    fetchNextLeadsPage();
  };

  useEffect(() => {
    if (companyId != null) {
      loadInitialPages();
    }

    return () => {
      abortAllRequests();
    };
  }, [
    companyId,
    filters.durationFilter,
    filters.scoreFilter,
    filters.networkFilter,
    filters.searchQuery,
    filters.signalType,
    filters.locationFilter,
    filters.newStatusFilter,
    filters.leadFilterOptions,
    filters.qualifiedLeadViewFilter,
    selectedPlayId,
    isArchived,
  ]);

  useEffect(() => {
    if (leadBatch) {
      dispatch(updateLeadBatch(leadBatch));
      setInitialPageFetching(false);

      if (currentPageRef.current <= 3) {
        dispatch(setPriorityPagesReady(true));
      }
    }
  }, [dispatch, leadBatch]);

  useEffect(() => {
    if (inView && hasMore && !isFetching) {
      fetchNextLeadsPage();
    }
  }, [inView, hasMore, isFetching]);

  const isPageLoading = !isSuccess || initialPageFetching;

  return {
    isLoading: isPageLoading,
    isError: isError,
    error,
    hasMore,
    fetchNextLeadsPage,
    data: leadPages,
    ref: loadMoreRef,
    leadCounts: totalLeads,
    currentPage: currentPageRef.current,
  };
};

export default usePaginatedLeads;
