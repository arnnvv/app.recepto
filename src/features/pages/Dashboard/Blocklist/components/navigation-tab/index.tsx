import { useGetBlocklistAccountsQuery } from "@services/api/backend/blocklist-account";
import Styles from "./index.module.scss";
import { BlocklistAccount, BlocklistAccountType } from "@app/types/model/base";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useMemo } from "react";

type BlocklistNavigationProps = {
  selectedTab: "all" | BlocklistAccountType.COMPETITOR | BlocklistAccountType.CUSTOMER;
  onTabChange: (tab: "all" | BlocklistAccountType.COMPETITOR | BlocklistAccountType.CUSTOMER) => void;
};

const BlocklistNavigation = ({ selectedTab, onTabChange }: BlocklistNavigationProps) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: blocklistAccounts } = useGetBlocklistAccountsQuery({ companyId: activeCompany?.id || "" });

  const totalCompetitors = useMemo(() => {
    return blocklistAccounts?.filter(
      (companyAccount: BlocklistAccount) => companyAccount.account_type === BlocklistAccountType.COMPETITOR
    ).length;
  }, [blocklistAccounts]);

  const totalCustomers = useMemo(() => {
    return blocklistAccounts?.filter(
      (companyAccount: BlocklistAccount) => companyAccount.account_type === BlocklistAccountType.CUSTOMER
    ).length;
  }, [blocklistAccounts]);

  return (
    <div className={`${Styles.blocklistNavigation}`}>
      <div className={`${Styles.blocklistNavigationTabs}`}>
        <button
          className={`${Styles.blocklistNavigationTabsTab} ${
            selectedTab === "all" ? Styles.blocklistNavigationTabsTabActive : ""
          }`}
          onClick={() => onTabChange("all")}
        >
          <span className={`${Styles.blocklistNavigationTabsTabText}`}>All</span>
          {blocklistAccounts && (
            <span className={`${Styles.blocklistNavigationTabsTabCount}`}>{blocklistAccounts.length}</span>
          )}
        </button>

        {totalCompetitors && totalCompetitors > 0 ? (
          <button
            className={`${Styles.blocklistNavigationTabsTab} ${
              selectedTab === BlocklistAccountType.COMPETITOR ? Styles.blocklistNavigationTabsTabActive : ""
            }`}
            onClick={() => onTabChange(BlocklistAccountType.COMPETITOR)}
          >
            <span className={`${Styles.blocklistNavigationTabsTabText}`}>Competitors</span>
            {blocklistAccounts && (
              <span className={`${Styles.blocklistNavigationTabsTabCount}`}>{totalCompetitors}</span>
            )}
          </button>
        ) : null}
        {totalCustomers && totalCustomers > 0 ? (
          <button
            className={`${Styles.blocklistNavigationTabsTab} ${
              selectedTab === BlocklistAccountType.CUSTOMER ? Styles.blocklistNavigationTabsTabActive : ""
            }`}
            onClick={() => onTabChange(BlocklistAccountType.CUSTOMER)}
          >
            <span className={`${Styles.blocklistNavigationTabsTabText}`}>Customers</span>
            {blocklistAccounts && <span className={`${Styles.blocklistNavigationTabsTabCount}`}>{totalCustomers}</span>}
          </button>
        ) : null}
      </div>
    </div>
  );
};

export default BlocklistNavigation;
