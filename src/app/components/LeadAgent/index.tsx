import { User } from "@app/types";
import Avatar from "@components/Avatar";
import Tooltip from "@components/Tooltip";
import { useAppSelector } from "@store";
import Styles from "./index.module.scss";

type LeadAgentProps = {
  leadAgents?: User[];
  leadAgent?: User;
  isRipple: boolean;
  showText?: boolean;
};

const LeadAgents: React.FC<LeadAgentProps> = (props) => {
  const { leadAgent, leadAgents, isRipple, showText = true } = props;

  const superAdminState = useAppSelector((state) => state.superadmin);

  const formatName = (name?: string) => {
    if (name == null) return "";
    return `${name.split(" ")[0]}'s`;
  };

  const classNamePrefix = showText ? Styles.leadAgent : Styles.leadAgentNoText;

  return (
    !(isRipple && !superAdminState?.is_superadmin) && (
      <div className={classNamePrefix}>
        {leadAgents && leadAgents.length > 0 && leadAgents[0].name ? (
          <>
            <div className={Styles.leadAgentImages}>
              {leadAgents.slice(0, 3).map((agent, index) => (
                <Tooltip
                  key={index}
                  content={
                    <span className={Styles.leadAgentImagesItemNetworkTooltip}>
                      <Avatar
                        name={agent?.name || "Unknown Person"}
                        src={agent?.photo_url}
                        size="sm"
                        className={Styles.leadAgentImagesItem}
                      />
                      {agent?.name || "Unknown Person"}
                    </span>
                  }
                  placement="top"
                >
                  <Avatar
                    name={agent?.name || "Unknown Person"}
                    src={agent?.photo_url}
                    size="sm"
                    className={[Styles.leadAgentImagesItem, index > 0 ? Styles.leadAgentImagesItemStacked : ""]
                      .filter(Boolean)
                      .join(" ")}
                  />
                </Tooltip>
              ))}
            </div>
            {showText && (
              <span>
                {leadAgents.length === 1 ? `${formatName(leadAgents[0]?.name ?? "")} network` : "Org's network"}
              </span>
            )}
          </>
        ) : leadAgent ? (
          <>
            <Avatar
              name={leadAgent?.name || "Unknown Person"}
              src={leadAgent?.photo_url}
              size="sm"
              className={Styles.leadAgentImagesItem}
            />
            {showText && (
              <>
                <span>{`${formatName(leadAgent?.name ?? "")}`}</span>
                <span>{"Org's network"}</span>
              </>
            )}
          </>
        ) : null}
      </div>
    )
  );
};

export default LeadAgents;
