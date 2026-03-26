import Avatar from "@components/Avatar";
import { getPlayColorScheme } from "@utils/color-scheme";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";

interface OutboxPlayCellProps {
  name: string;
  playId?: string;
  decisionMakers: number;
}

const OutboxPlayCell = ({ name, playId, decisionMakers }: OutboxPlayCellProps) => {
  const colorScheme = getPlayColorScheme(playId ?? name);

  return (
    <div className={Styles.playCell}>
      <div className={Styles.playCellAvatar}>
        <Avatar name={name} size="md" className={Styles.playCellAvatarInner} primaryColor={colorScheme.primary} />
      </div>
      <div className={Styles.playCellInfo}>
        <div className={Styles.playCellName}>{name}</div>
        <div className={Styles.playCellMeta}>
          <Icon icon="lsicon:user-crowd-filled" width={16} height={16} className={Styles.playCellMetaIcon} />
          <span className={Styles.playCellMetaText}>{decisionMakers} decision makers</span>
        </div>
      </div>
    </div>
  );
};

export default OutboxPlayCell;
