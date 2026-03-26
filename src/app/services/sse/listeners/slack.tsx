import { useAppDispatch } from "@store";
import { updateStatus } from "@store/slices/slack";
import { PlatformStatus, SlackEventType } from "@utils/constants/enums";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";

type SlackEvent = {
  id: string;
  action: SlackEventType;
  data: string;
};

const SSESlackListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();

  const SlackEvent = useSSE<SlackEvent | null>("slack", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  const slackHandler = (event: SlackEvent) => {
    if (event.data === PlatformStatus.INACTIVE) {
      switch (event.action) {
        case SlackEventType.STATUS_CHANGE:
          dispatch(
            updateStatus({
              id: event.id,
              state: PlatformStatus.ACTIVE,
            })
          );
          break;
        default:
          break;
      }
    } else {
      switch (event.action) {
        case SlackEventType.STATUS_CHANGE:
          dispatch(
            updateStatus({
              id: event.id,
              state: event.data as PlatformStatus,
            })
          );
          break;
        default:
          break;
      }
    }
  };

  useEffect(() => {
    if (SlackEvent != null) {
      slackHandler(SlackEvent);
    }
  }, [SlackEvent]);

  return <>{children}</>;
};

export default SSESlackListener;
