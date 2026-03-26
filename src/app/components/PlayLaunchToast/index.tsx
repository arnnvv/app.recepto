import React from "react";
import { toast } from "react-hot-toast";
import { X, Zap } from "lucide-react";
import Styles from "./index.module.scss";

type PlayLaunchToastProps = {
  t: any; // Toast instance
  title: string;
  playName: string;
  isUpdate?: boolean;
  icon?: React.ReactNode;
  playColor?: string;
};

const PlayLaunchToast: React.FC<PlayLaunchToastProps> = ({ t, title, playName, isUpdate, icon, playColor }) => {
  return (
    <div className={Styles.launchToast}>
      <div
        className={Styles.iconWrapper}
        style={playColor ? { backgroundColor: playColor, color: "white" } : undefined}
      >
        {icon ? icon : isUpdate ? <Zap size={24} fill="currentColor" /> : <Zap size={24} fill="currentColor" />}
      </div>

      <div className={Styles.content}>
        <div className={Styles.title}>{title}</div>
        <div className={Styles.message}>
          {isUpdate ? (
            <span>
              Changes saved for <strong>{playName}</strong>.
            </span>
          ) : (
            <span>
              {" "}
              <strong>New leads </strong>are on their way!
            </span>
          )}
        </div>
      </div>

      <button className={Styles.closeButton} onClick={() => toast.dismiss(t.id)}>
        <X size={18} />
      </button>
    </div>
  );
};

export const showPlayLaunchToast = (playName: string, isUpdate = false, icon?: React.ReactNode, playColor?: string) => {
  toast.custom(
    (t) => (
      <PlayLaunchToast
        t={t}
        title={isUpdate ? "Play Configured" : `${playName} Launched 🚀`}
        playName={playName}
        isUpdate={isUpdate}
        icon={icon}
        playColor={playColor}
      />
    ),
    {
      duration: 4000,
      position: "top-center",
    }
  );
};

export default PlayLaunchToast;
