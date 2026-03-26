import SlackWorkspaces from "@features/pages/Dashboard/HomePage/components/SlackWorkspaces";
import WhatsappGroup from "@features/pages/Dashboard/HomePage/components/WhatsappGroup";
import { Platform } from "@utils/constants/enums";
import { useParams } from "react-router-dom";

const GroupModifier = () => {
  const { platform } = useParams();

  return <div>{platform === Platform.WHATSAPP ? <WhatsappGroup /> : <SlackWorkspaces />}</div>;
};

export default GroupModifier;
