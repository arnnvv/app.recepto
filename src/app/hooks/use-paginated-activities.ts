import { useFetchUserQuery } from "@services/api";
import { useLazyGetActivitiesQuery } from "@services/api/backend/activities";
import { useAppDispatch, useAppSelector } from "@store";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import {
  clearActivities,
  selectActivities,
  selectTotalActivities,
  setActivities,
  setCurrentPage,
  setTotalActivities,
  setTotalPages,
} from "@store/slices/activities";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useInView } from "react-intersection-observer";
import { Activity } from "@app/types/model/base";

type PaginatedActivitiesProps = {
  categories?: string[];
  types?: string[];
};

const usePaginatedActivities = ({ categories = [], types = [] }: PaginatedActivitiesProps) => {
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0.1,
  });

  const { data: user } = useFetchUserQuery();
  const [initialPageFetching, setInitialPageFetching] = useState(false);
  const currentPageRef = useRef(1);
  const allActivitiesRef = useRef<Activity[]>([]);
  const abortFunctionsRef = useRef<{ [key: number]: () => void }>({});
  const dispatch = useAppDispatch();
  const activities = useAppSelector(selectActivities);
  const activeCompany = useAppSelector(selectActiveCompany);
  const totalActivities = useAppSelector(selectTotalActivities);

  const [fetchActivities, { data: activitiesBatch, isFetching, isSuccess }] = useLazyGetActivitiesQuery();

  // Memoize the arrays to prevent unnecessary re-renders
  const memoizedCategories = useMemo(() => categories, [JSON.stringify(categories)]);
  const memoizedTypes = useMemo(() => types, [JSON.stringify(types)]);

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
    if (activitiesBatch) {
      return activitiesBatch?.metadata.page < activitiesBatch?.metadata.total_page;
    }
    return false;
  }, [activitiesBatch]);

  const abortAllRequests = useCallback(() => {
    Object.values(abortFunctionsRef.current).forEach((abort) => abort());
    abortFunctionsRef.current = {};
  }, []);

  const fetchNextActivitiesPage = useCallback(() => {
    if (!companyId) return;

    const { abort } = fetchActivities(
      {
        page: currentPageRef.current,
        limit: 5,
        category: memoizedCategories.length > 0 ? memoizedCategories : undefined,
        type: memoizedTypes.length > 0 ? memoizedTypes : undefined,
        companyId: companyId,
      },
      true
    );
    abortFunctionsRef.current[currentPageRef.current] = abort;
    currentPageRef.current += 1;
  }, [fetchActivities, companyId, memoizedCategories, memoizedTypes]);

  const loadInitialPages = useCallback(async () => {
    if (!companyId) return;

    abortAllRequests();
    currentPageRef.current = 1;
    allActivitiesRef.current = [];
    dispatch(clearActivities());
    setInitialPageFetching(true);
    dispatch(setPriorityPagesReady(false));
    fetchNextActivitiesPage();
  }, [abortAllRequests, dispatch, fetchNextActivitiesPage, companyId]);

  useEffect(() => {
    if (companyId) {
      loadInitialPages();
    }

    return () => {
      abortAllRequests();
    };
  }, [memoizedCategories, memoizedTypes, companyId, loadInitialPages, abortAllRequests]);

  useEffect(() => {
    if (activitiesBatch) {
      // Append new activities to the existing list
      const newActivities = [...allActivitiesRef.current, ...activitiesBatch.data];
      allActivitiesRef.current = newActivities;

      dispatch(setActivities(newActivities));
      dispatch(setTotalActivities(activitiesBatch.metadata.total));
      dispatch(setTotalPages(activitiesBatch.metadata.total_page));
      dispatch(setCurrentPage(activitiesBatch.metadata.page));
      setInitialPageFetching(false);

      if (currentPageRef.current <= 2) {
        dispatch(setPriorityPagesReady(true));
      }
    }
  }, [activitiesBatch, dispatch]);

  useEffect(() => {
    if (inView && hasMore && !isFetching && companyId) {
      fetchNextActivitiesPage();
    }
  }, [inView, hasMore, isFetching, companyId, fetchNextActivitiesPage]);

  const isPageLoading = !isSuccess || initialPageFetching;

  return {
    isLoading: isPageLoading,
    hasMore,
    fetchNextActivitiesPage,
    data: activities,
    ref: loadMoreRef,
    totalActivities,
    currentPage: currentPageRef.current,
    totalPages: activitiesBatch?.metadata.total_page ?? 0,
    pageCount: activitiesBatch?.metadata.count ?? 0,
  };
};

export default usePaginatedActivities;
