import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@store";
import { selectSlackStatus } from "@store/slices/slack";
import { PlatformStatus } from "@utils/constants/enums";
import { useLazyPingExtensionQuery } from "@services/api";
import ExtensionPage from "./components/ExtensionPage";

const Slack = () => {
  const navigate = useNavigate();
  const slackStatus = useAppSelector(selectSlackStatus);
  const [pingExtension, { isSuccess: isExtensionSuccess }] = useLazyPingExtensionQuery();

  useEffect(() => {
    const timeInterval = setInterval(() => {
      pingExtension().unwrap();
    }, 5000);

    return () => {
      clearInterval(timeInterval);
    };
  }, []);

  useEffect(() => {
    if (isExtensionSuccess) {
      if (slackStatus === PlatformStatus.INEXISTENT) {
        navigate("/dashboard/slack/modify");
      } else {
        navigate("/settings/sources");
      }
    }
  }, [isExtensionSuccess, slackStatus]);

  return <ExtensionPage />;
};

export default Slack;
