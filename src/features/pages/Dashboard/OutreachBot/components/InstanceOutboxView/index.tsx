import React, { useMemo } from "react";
import Styles from "./index.module.scss";
import UniboxInboxOutboxTable from "@features/pages/Dashboard/Unibox/components/UniboxInboxOutboxTable";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchUserQuery } from "@services/api";

type InstanceOutboxViewProps = {
  instanceId: string;
  instanceName: string;
  instanceDescription?: string;
  playColor?: { primary: string; background: string; text: string };
  playTitle?: string;
  decisionMakersCount?: number;
  onBack: () => void;
};

const InstanceOutboxView: React.FC<InstanceOutboxViewProps> = ({ instanceId }) => {
  const { data: user } = useFetchUserQuery();
  const activeCompany = useAppSelector(selectActiveCompany);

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
    return activeCompany?.id ?? null;
  }, [user?.company?.id, activeCompany]);

  return (
    <div className={Styles.instanceOutboxView}>
      <div className={Styles.instanceOutboxViewTableWrapper}>
        <div className={Styles.instanceOutboxViewTableContainer}>
          <UniboxInboxOutboxTable companyId={companyId} playId={instanceId} />
        </div>
      </div>
    </div>
  );
};

export default InstanceOutboxView;
