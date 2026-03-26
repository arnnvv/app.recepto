import { useAppDispatch } from "@store";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import helpdeskApi from "@services/api/backend/helpdesk";
import { HelpdeskMessage, HelpdeskMessageParams } from "@services/api";

const SSEHelpdeskListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();

  const helpdeskMessage = useSSE<HelpdeskMessageParams | null>("chatbot", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  const helpdeskHandler = (helpdeskMessage: HelpdeskMessageParams) => {
    const { message } = helpdeskMessage;
    dispatch(
      helpdeskApi.util.updateQueryData("fetchHelpdeskHistory", undefined, (history) => {
        const slackMessage: HelpdeskMessage = {
          message,
          user_sent: false,
        };

        history.push(slackMessage);
      })
    );
  };

  useEffect(() => {
    if (helpdeskMessage != null) {
      helpdeskHandler(helpdeskMessage);
    }
  }, [helpdeskMessage]);

  return <>{children}</>;
};

export default SSEHelpdeskListener;
