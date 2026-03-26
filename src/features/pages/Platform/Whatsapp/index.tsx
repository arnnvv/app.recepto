import { useAppSelector } from "@store";
import WhatsappLogin from "./components/WhatsappLogin";
import { selectWhatsappChannelId, selectWhatsappQr, selectWhatsappStatus } from "@store/slices/whatsapp";
import {
  useCreateChannelMutation,
  useFetchChannelsQuery,
  useGetWhatsappQrMutation,
  useStreamWhatsappQrQuery,
} from "@services/api";
import useErrorModal from "@hooks/error-modal";
import Styles from "./index.module.scss";
import { useEffect, useRef, useState } from "react";
import { Platform, PlatformStatus } from "@utils/constants/enums";
import LoadingIcons from "react-loading-icons";
import { useNavigate } from "react-router-dom";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { selectActiveCompany } from "@store/slices/superadmin";

const MAX_POLLING_ATTEMPTS = 3;
const POLLING_INTERVAL = 10000;
const INITIAL_POLL_TIMEOUT = 10000;

const Whatsapp = () => {
  const whatsappChannelId = useAppSelector(selectWhatsappChannelId);
  const whatsappStatus = useAppSelector(selectWhatsappStatus);
  const qr = useAppSelector(selectWhatsappQr);
  const navigate = useNavigate();

  const [pollingAttempts, setPollingAttempts] = useState(0);
  const pollingIntervalRef = useRef<NodeJS.Timeout>();
  const streamTimeoutRef = useRef<NodeJS.Timeout>();
  const activeCompany = useAppSelector(selectActiveCompany);
  const { isSuccess: isChannelsSuccess } = useFetchChannelsQuery(
    { companyId: activeCompany?.id ?? "" },
    {
      skip: !activeCompany?.id,
    }
  );
  const [
    createWhatsappChannel,
    {
      isLoading: isCreateWhatsappChannelLoading,
      error: createWhatsappChannelError,
      isError: isCreateWhatsappChannelError,
    },
  ] = useCreateChannelMutation();

  const {
    isError: isWhatsappError,
    error: whatsappError,
    refetch: restartStreamWhatsapp,
  } = useStreamWhatsappQrQuery(whatsappChannelId!, {
    skip: !whatsappChannelId,
  });

  const [getWhatsappQr, { isError: isQrError, error: qrError }] = useGetWhatsappQrMutation();
  const combinedError = whatsappError || createWhatsappChannelError || qrError;

  useErrorModal({
    error: combinedError as FetchBaseQueryError,
    isError:
      isWhatsappError || isCreateWhatsappChannelError || (pollingAttempts >= MAX_POLLING_ATTEMPTS && !qr && isQrError),
  });

  const handleQrPolling = async () => {
    if (!whatsappChannelId) return;
    try {
      await getWhatsappQr(whatsappChannelId);
    } catch (error) {
      console.error("Error fetching QR:", JSON.stringify(error));
    } finally {
      setPollingAttempts((prev) => {
        const newAttempts = prev + 1;
        if ((newAttempts >= MAX_POLLING_ATTEMPTS && pollingIntervalRef.current) || qr) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = undefined;
        }
        return newAttempts;
      });
    }
  };
  useEffect(() => {
    if (whatsappChannelId) {
      setPollingAttempts(0);
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
      }
      streamTimeoutRef.current = setTimeout(() => {
        pollingIntervalRef.current = setInterval(handleQrPolling, POLLING_INTERVAL);
      }, INITIAL_POLL_TIMEOUT);
    }

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
      }
    };
  }, [whatsappStatus, whatsappChannelId]);

  useEffect(() => {
    if (!isChannelsSuccess) {
      return;
    }
    if (whatsappStatus === PlatformStatus.INEXISTENT) {
      const createChannel = async () => {
        await createWhatsappChannel(Platform.WHATSAPP);
      };
      createChannel();
    } else if (whatsappStatus === PlatformStatus.INACTIVE) {
      restartStreamWhatsapp();
      setPollingAttempts(0);
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
      }

      streamTimeoutRef.current = setTimeout(() => {
        pollingIntervalRef.current = setInterval(handleQrPolling, POLLING_INTERVAL);
      }, INITIAL_POLL_TIMEOUT);
    } else if (whatsappStatus === PlatformStatus.INTEGRATED || whatsappStatus === PlatformStatus.ONGOING) {
      navigate("/dashboard/whatsapp/modify");
    } else if (whatsappStatus === PlatformStatus.ACTIVE) {
      navigate("/settings/sources");
    }

    return () => {
      if (streamTimeoutRef.current) clearTimeout(streamTimeoutRef.current);
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    };
  }, [whatsappStatus, whatsappChannelId, restartStreamWhatsapp, navigate, createWhatsappChannel, isChannelsSuccess]);

  useEffect(() => {
    if (qr && pollingIntervalRef.current) {
      setPollingAttempts(0);
      clearInterval(pollingIntervalRef.current);
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
      }
    }
  }, [qr]);

  const isLoading = isCreateWhatsappChannelLoading;

  return (
    <div className={Styles.whatsappLoginPlatformContainer}>
      {isLoading ? (
        <LoadingIcons.TailSpin className={Styles.platformPageContentJoinItemLoading} stroke="#fff" strokeWidth={4} />
      ) : (
        <WhatsappLogin />
      )}
    </div>
  );
};

export default Whatsapp;
