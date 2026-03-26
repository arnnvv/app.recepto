import ManualPlays from "./components/PlayFilter";
import Steps from "./components/Steps";
import Styles from "./index.module.scss";
import { useGetManualTasksGroupedQuery } from "@services/api/backend/manual-task";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useAppSelector } from "@store/index";
import { useEffect, useMemo, useState } from "react";
import PlayFilterShimmer from "./components/PlayFilter/PlayFilterShimmer";

const ManualTask = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: manualTasks, isLoading: isLoadingManualTasks } = useGetManualTasksGroupedQuery({
    companyId: activeCompany?.id,
  });

  const [selectedPlayId, setSelectedPlayId] = useState<string | null>(manualTasks?.[0]?.id ?? null);

  useEffect(() => {
    setSelectedPlayId(manualTasks?.[0]?.id ?? null);
  }, [manualTasks]);

  const selectedTasks = useMemo(() => {
    return manualTasks?.find((play) => play.id === selectedPlayId)?.tasks;
  }, [manualTasks, selectedPlayId]);

  const playsToShow = manualTasks ?? [];
  const playIdToShow = selectedPlayId;

  const contentGridClassName = Styles.ManualTaskContent;

  return (
    <div className={Styles.ManualTaskPage}>
      <div className={Styles.ManualTaskContentWrapper}>
        <div className={contentGridClassName}>
          {isLoadingManualTasks ? (
            <PlayFilterShimmer items={5} />
          ) : (
            <ManualPlays
              manualPlays={playsToShow}
              selectedPlayId={playIdToShow}
              setSelectedPlayId={setSelectedPlayId}
            />
          )}
          <div className={Styles.ManualTaskContentColumn}>
            <Steps
              selectedTasks={selectedTasks}
              selectedPlayId={playIdToShow}
              isLoadingManualTasks={isLoadingManualTasks}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManualTask;
