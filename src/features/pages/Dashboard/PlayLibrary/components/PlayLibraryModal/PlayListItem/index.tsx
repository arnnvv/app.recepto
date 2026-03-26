import React from "react";
import Styles from "./index.module.scss";
import { ChevronRight, Play, Pause } from "lucide-react";
import { getPlayColorScheme } from "@utils/color-scheme";

type PlayListItemProps = {
  id: string;
  index: number;
  title: string;
  description: string;
  super_category?: string;
  instances: Array<{ id: string; is_active: boolean }>;
  onPlayClick: (playIndex: number) => void;
  onCreateInstance?: (playId: string) => void;
};

const PlayListItem: React.FC<PlayListItemProps> = ({
  id,
  index,
  title,
  description,
  super_category,
  instances,
  onPlayClick,
  onCreateInstance,
}) => {
  const colorScheme = getPlayColorScheme(id);
  const activeInstancesCount = instances.filter((i) => i.is_active).length;
  const hasInstances = instances.length > 0;

  return (
    <div className={Styles.playListItem} onClick={() => onPlayClick(index)}>
      <div className={Styles.playColorBar} style={{ backgroundColor: colorScheme.primary }} />
      <div className={Styles.playContent}>
        <div className={Styles.playHeader}>
          <div className={Styles.playTitleSection}>
            <h3 className={Styles.playTitle}>{title}</h3>
            {super_category && <span className={Styles.playCategory}>{super_category}</span>}
          </div>
          <div className={Styles.playActions}>
            {hasInstances ? (
              <div className={Styles.instanceInfo}>
                {activeInstancesCount > 0 ? (
                  <div className={Styles.statusActive}>
                    <Play size={12} fill="currentColor" />
                    <span>{activeInstancesCount} Active</span>
                  </div>
                ) : (
                  <div className={Styles.statusInactive}>
                    <Pause size={12} />
                    <span>Inactive</span>
                  </div>
                )}
                <span className={Styles.instanceCount}>
                  {instances.length} {instances.length === 1 ? "instance" : "instances"}
                </span>
              </div>
            ) : (
              <button
                className={Styles.createInstanceButton}
                onClick={(e) => {
                  e.stopPropagation();
                  onCreateInstance?.(id);
                }}
              >
                Create Instance
              </button>
            )}
            <ChevronRight size={20} className={Styles.chevronIcon} />
          </div>
        </div>
        <p className={Styles.playDescription}>{description}</p>
      </div>
    </div>
  );
};

export default PlayListItem;
