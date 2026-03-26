import { useRef } from "react";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import styles from "./index.module.scss";

type PlayInstance = {
  playId: string;
  playTitle?: string;
  instanceId: string;
  instanceTitle: string;
  isActive: boolean;
};

type ActivePlaysBannerProps = {
  playInstances: PlayInstance[];
};

const ActivePlaysBanner = ({ playInstances }: ActivePlaysBannerProps) => {
  const playsListRef = useRef<HTMLDivElement>(null);

  if (playInstances.length === 0) return null;

  return (
    <div className={styles.activePlaysBanner}>
      <div className={styles.activePlaysBannerHeader}>
        <span className={styles.activePlaysBannerLabel}>Working on Plays</span>
        <span className={styles.activePlaysBannerCount}>{playInstances.length}</span>
      </div>
      <div className={styles.activePlaysBannerList} ref={playsListRef}>
        {playInstances.map((item) => {
          const colorScheme = getPlayColorScheme(
            item.instanceId ?? item.playId ?? item.playTitle ?? item.instanceTitle ?? ""
          );
          const PlayIcon = getIconForPlay(item.playTitle || item.instanceTitle);
          return (
            <div
              key={`${item.playId}-${item.instanceId}`}
              className={styles.activePlaysBannerItem}
              title={item.instanceTitle}
            >
              <span
                className={styles.activePlaysBannerIcon}
                style={{
                  backgroundColor: colorScheme.primary,
                  color: "white",
                }}
              >
                <PlayIcon size={14} strokeWidth={2.25} />
              </span>
              <span className={styles.activePlaysBannerText}>{item.instanceTitle}</span>
              {item.isActive && <span className={styles.activePlaysBannerStatus}>Active</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ActivePlaysBanner;
