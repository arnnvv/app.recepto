import { useNavigate } from "react-router-dom";
import { Info } from "lucide-react";
import { useFetchEmailAccountsQuery, useFetchLinkedinAccountsQuery } from "@services/api/backend";
import Styles from "./index.module.scss";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import Tooltip from "@components/Tooltip";

type ConnectCardProps = {
  title: string;
  icon: string;
  status: "Active" | "Inactive";
  connectPath: string;
  accountType: "email" | "linkedin";
};

const ConnectCard = ({ title, icon, status, connectPath, accountType }: ConnectCardProps) => {
  const navigate = useNavigate();

  const activeCompany = useAppSelector(selectActiveCompany);

  const { data: emailAccounts } = useFetchEmailAccountsQuery(
    { companyId: activeCompany?.id || "" },
    {
      skip: accountType !== "email",
    }
  );

  const { data: linkedinAccounts } = useFetchLinkedinAccountsQuery(
    { companyId: activeCompany?.id || "" },
    {
      skip: accountType !== "linkedin",
    }
  );

  const accounts = accountType === "email" ? emailAccounts : linkedinAccounts;
  const hasAccounts = accounts && accounts.length > 0;
  const isActive = status === "Active";
  const showDisconnectTooltip = status === "Inactive";

  const getButtonText = () => {
    if (!hasAccounts) return "Connect";
    if (isActive) return "Manage";
    return `Reconnect (${accounts.length})`;
  };

  const getButtonClassName = () => {
    if (!hasAccounts) return Styles.connectCardButton;
    if (isActive) return `${Styles.connectCardButton} ${Styles.connectCardButtonManage}`;
    return `${Styles.connectCardButton} ${Styles.connectCardButtonReconnect}`;
  };

  const handleCardClick = () => {
    navigate(connectPath);
  };

  return (
    <div className={Styles.connectCard} onClick={handleCardClick}>
      <div className={Styles.connectCardHeader}>
        <div className={Styles.connectCardHeaderLeft}>
          <img className={Styles.connectCardHeaderIcon} src={icon} alt={title} />
          <div className={Styles.connectCardHeaderTitle}>{title}</div>
          <div className={[Styles.connectCardStatus, Styles[`status${status}`]].join(" ")}>
            <div className={Styles.connectCardStatusDot} />
            <span className={Styles.connectCardStatusText}>{status}</span>
            {showDisconnectTooltip && (
              <Tooltip
                customStyles={{
                  padding: "0.25rem 0.5rem",
                  borderRadius: "8px",
                  color: "#667085",
                  fontSize: "12px",
                  fontWeight: "400",
                  background: "white",
                }}
                content="One or more accounts are disconnected—please fix this asap."
                placement="left-start"
              >
                <div className={Styles.connectCardStatusTooltip} onClick={(e) => e.stopPropagation()}>
                  <Info size={12} />
                </div>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
      <div className={Styles.connectCardFooter}>
        {hasAccounts && (
          <div className={Styles.connectCardAccountTag}>
            {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
          </div>
        )}
        <div className={getButtonClassName()}>{getButtonText()}</div>
      </div>
    </div>
  );
};

export default ConnectCard;
