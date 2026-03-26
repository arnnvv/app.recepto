import { useAppDispatch } from "@store";
import { updateQr, updateStatus } from "@store/slices/whatsapp";
import { PlatformStatus, WhatsappEventType } from "@utils/constants/enums";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";

type WhatsappEvent = {
  id: string;
  action: WhatsappEventType;
  data: string;
};

const SSEWhatsappListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();

  const whatsappEvent = useSSE<WhatsappEvent | null>("whatsapp", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  const whatsappHandler = (event: WhatsappEvent) => {
    switch (event.action) {
      case WhatsappEventType.QR:
        dispatch(
          updateQr({
            id: event.id,
            qrCode: event.data,
          })
        );
        break;
      case WhatsappEventType.STATUS_CHANGE:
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
  };

  useEffect(() => {
    if (whatsappEvent != null) {
      whatsappHandler(whatsappEvent);
    }
  }, [whatsappEvent]);

  return <>{children}</>;
};

export default SSEWhatsappListener;
