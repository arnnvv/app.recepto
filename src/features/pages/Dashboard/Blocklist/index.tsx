import { useMemo, useState, useEffect } from "react";
import Styles from "./index.module.scss";
import ContainerStyles from "./components/blocklist-container/index.module.scss";
import BlocklistNavigation from "./components/navigation-tab";
import BlocklistContainer from "./components/blocklist-container";
import BlocklistActions from "./components/blocklist-actions";
import { BlocklistAccount, BlocklistAccountType } from "@app/types/model/base";
import { useGetBlocklistAccountsQuery } from "@services/api/backend/blocklist-account";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useAppSelector } from "@store";
import EmptyImage from "@assets/images/Empty-file.svg";
import { useFetchUserQuery } from "@services/api";

const Blocklist = () => {
  const [selectedTab, setSelectedTab] = useState<
    "all" | BlocklistAccountType.COMPETITOR | BlocklistAccountType.CUSTOMER
  >("all");
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: user } = useFetchUserQuery();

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

  const { data: blocklistAccounts, isLoading } = useGetBlocklistAccountsQuery(
    { companyId: companyId || "" },
    { skip: !companyId }
  );

  const [localBlocklistAccounts, setLocalBlocklistAccounts] = useState<BlocklistAccount[]>([]);

  useEffect(() => {
    if (blocklistAccounts !== undefined) {
      setLocalBlocklistAccounts(blocklistAccounts);
    }
  }, [blocklistAccounts]);

  const filteredBlocklistAccounts = useMemo(() => {
    if (!localBlocklistAccounts) return [];

    return selectedTab === "all"
      ? localBlocklistAccounts
      : localBlocklistAccounts.filter(
          (companyAccount: BlocklistAccount) => companyAccount.account_type === selectedTab
        );
  }, [localBlocklistAccounts, selectedTab]);

  return (
    <div className={`${Styles.blocklistPage}`}>
      <div className={`${Styles.blocklistPageHeader}`}>
        <div className={`${Styles.blocklistPageHeaderTitle}`}>
          <h1 className={`${Styles.blocklistPageHeaderTitleText}`}>Blacklist Accounts</h1>
          <span className={`${Styles.blocklistPageHeaderTitleDescription}`}>
            View blocked accounts of competitors and customers
          </span>
        </div>
      </div>
      {isLoading ? (
        <div className={ContainerStyles.blocklistContainer}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={`skeleton-${idx}`} className={ContainerStyles.blocklistCardWrapper}>
              <div className={ContainerStyles.skeletonCard} />
            </div>
          ))}
        </div>
      ) : (
        blocklistAccounts && (
          <>
            <div className={`${Styles.blocklistPageFilters}`}>
              <BlocklistNavigation selectedTab={selectedTab} onTabChange={setSelectedTab} />
              <BlocklistActions
                blocklistAccounts={localBlocklistAccounts}
                setBlocklistAccounts={setLocalBlocklistAccounts}
                companyId={companyId || ""}
              />
            </div>
            {filteredBlocklistAccounts.length === 0 ? (
              <div className={ContainerStyles.blocklistEmptyContainer}>
                <div className={ContainerStyles.blocklistEmptyContainerContent}>
                  <img src={EmptyImage} alt="empty" className={ContainerStyles.blocklistEmptyContainerContentImage} />
                  <span className={ContainerStyles.blocklistEmptyContainerContentTitle}>
                    {selectedTab === BlocklistAccountType.COMPETITOR
                      ? "No Competitors Blocked"
                      : selectedTab === BlocklistAccountType.CUSTOMER
                        ? "No Customers Blocked"
                        : "No Accounts Blocked"}
                  </span>
                  <span className={ContainerStyles.blocklistEmptyContainerContentDescription}>
                    {selectedTab === BlocklistAccountType.COMPETITOR
                      ? "There are no blocked competitors at the moment"
                      : selectedTab === BlocklistAccountType.CUSTOMER
                        ? "There are no blocked customers at the moment"
                        : "You haven't blocked any accounts yet"}
                  </span>
                </div>
              </div>
            ) : (
              <BlocklistContainer blocklistAccounts={filteredBlocklistAccounts} />
            )}
          </>
        )
      )}
    </div>
  );
};

export default Blocklist;
