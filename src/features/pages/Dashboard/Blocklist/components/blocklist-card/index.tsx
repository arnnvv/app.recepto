import Styles from "./index.module.scss";

import Avatar from "@components/Avatar";
import { BlocklistAccount } from "@app/types";
import { formatRelativeDate } from "@utils/date";
import { Calendar, Building2 } from "lucide-react";

type BlocklistCardProps = {
  companyAccount: BlocklistAccount;
};

const BlocklistCard = ({ companyAccount }: BlocklistCardProps) => {
  return (
    <div className={`${Styles.blocklistCard}`}>
      <div className={`${Styles.blocklistCardHeader}`}>
        <div className={`${Styles.blocklistCardHeaderProfile}`}>
          <Avatar
            name={companyAccount.name || "unknown"}
            src={companyAccount.photo_url}
            size="lg"
            className={Styles.blocklistCardHeaderProfileImage}
          />
          <div className={`${Styles.blocklistCardHeaderProfileInfo}`}>
            <span className={`${Styles.blocklistCardHeaderProfileInfoName}`}>{companyAccount.name || "unknown"}</span>
            <span className={`${Styles.blocklistCardHeaderProfileInfoDesignation}`}>
              {companyAccount.domain && (
                <div className={`${Styles.blocklistCardHeaderProfileInfoDesignationGroup}`}>
                  <Building2 size={14} strokeWidth={1.5} />
                  <span>{companyAccount.domain}</span>
                </div>
              )}
            </span>
            <span className={`${Styles.blocklistCardHeaderProfileInfoTime}`}>
              {companyAccount.blocked_time && (
                <div className={`${Styles.blocklistCardHeaderProfileInfoTimeGroup}`}>
                  <Calendar size={14} strokeWidth={1.5} />{" "}
                  <span className={`${Styles.blocklistCardHeaderProfileInfoTimeText}`}>
                    {" "}
                    Blocked {formatRelativeDate(new Date(companyAccount.blocked_time))}
                  </span>
                </div>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlocklistCard;
