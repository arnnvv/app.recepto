import Styles from "./index.module.scss";
import { BlocklistAccount } from "@app/types";
import BlocklistCard from "../blocklist-card";

type BlocklistContainerProps = {
  blocklistAccounts: BlocklistAccount[];
};

const BlocklistContainer = ({ blocklistAccounts }: BlocklistContainerProps) => {
  return (
    <div className={Styles.blocklistContainerWrapper}>
      <div className={Styles.blocklistContainer}>
        {blocklistAccounts?.map((companyAccount: BlocklistAccount) => (
          <div key={companyAccount.name} className={`${Styles.blocklistCardWrapper}`}>
            <BlocklistCard companyAccount={companyAccount} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default BlocklistContainer;
