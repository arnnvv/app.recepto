import React, { useMemo } from "react";
import ModalWrapper from "@components/Modal";
import PlayInstanceCard from "../PlayLibraryModal/PlayInstanceCard";
import Styles from "./index.module.scss";
import { Plays } from "@app/types/model/plays";
import { X, Trash2 } from "lucide-react";
import EmptyStateImage from "@assets/images/emptystate.png";

type DeactivatedPlaysDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  inactiveInstances: Array<{ instance: any; play: Plays }>;
  onInstanceEdit: (play: Plays, instanceId: string) => void;
  onCreateVariant: (playId: string) => void;
};

const DeactivatedPlaysDialogHeader = ({ onClose }: { onClose: () => void }) => {
  return (
    <div className={Styles.deactivatedPlaysDialogHeader}>
      <div className={Styles.deactivatedPlaysDialogHeaderLeft}>
        <div className={Styles.deactivatedPlaysDialogHeaderIcon}>
          <Trash2 size={24} />
        </div>
        <div className={Styles.deactivatedPlaysDialogHeaderContent}>
          <h2 className={Styles.deactivatedPlaysDialogHeaderTitle}>Deactivated Plays</h2>
          <p className={Styles.deactivatedPlaysDialogHeaderDescription}>
            These plays have been deactivated and are no longer generating leads. You can reactivate them or create new
            variants.
          </p>
        </div>
      </div>
      <div className={Styles.deactivatedPlaysDialogHeaderRight}>
        <button
          className={Styles.deactivatedPlaysDialogHeaderCloseButton}
          aria-label="Close deactivated plays dialog"
          onClick={onClose}
        >
          <X className={Styles.deactivatedPlaysDialogHeaderCloseIcon} />
        </button>
      </div>
    </div>
  );
};

const DeactivatedPlaysDialog: React.FC<DeactivatedPlaysDialogProps> = ({
  isOpen,
  onClose,
  inactiveInstances,
  onInstanceEdit,
  onCreateVariant,
}) => {
  const { leftColumn, middleColumn, rightColumn } = useMemo(() => {
    const left: typeof inactiveInstances = [];
    const middle: typeof inactiveInstances = [];
    const right: typeof inactiveInstances = [];

    inactiveInstances.forEach((item, index) => {
      if (index % 3 === 0) {
        left.push(item);
      } else if (index % 3 === 1) {
        middle.push(item);
      } else {
        right.push(item);
      }
    });

    return { leftColumn: left, middleColumn: middle, rightColumn: right };
  }, [inactiveInstances]);

  const isEmpty = inactiveInstances.length === 0;

  if (!isOpen) return null;

  return (
    <ModalWrapper
      onClose={onClose}
      title={<DeactivatedPlaysDialogHeader onClose={onClose} />}
      showCloseX={false}
      className={Styles.deactivatedPlaysDialogModal}
    >
      <div className={Styles.deactivatedPlaysDialog}>
        {isEmpty ? (
          <div className={Styles.deactivatedPlaysDialogEmpty}>
            <img
              src={EmptyStateImage}
              alt="No deactivated plays illustration"
              className={Styles.deactivatedPlaysDialogEmptyImage}
            />
            <h2 className={Styles.deactivatedPlaysDialogEmptyTitle}>No deactivated plays</h2>
            <p className={Styles.deactivatedPlaysDialogEmptySubtitle}>
              All your plays are currently active. Deactivated plays will appear here when you pause or deactivate them.
            </p>
          </div>
        ) : (
          <div className={Styles.deactivatedPlaysDialogGrid}>
            <div className={Styles.deactivatedPlaysDialogGridColumn}>
              {leftColumn.map(({ instance, play }) => (
                <PlayInstanceCard
                  key={`${instance.id}-${play.id}`}
                  instance={instance}
                  playTitle={instance.title || play.title}
                  playPhotoUrl={instance.photo_url || play.photo_url}
                  playData={play}
                  onEdit={() => onInstanceEdit(play, instance.id)}
                  onCreateVariant={() => onCreateVariant(play.id)}
                />
              ))}
            </div>
            <div className={Styles.deactivatedPlaysDialogGridColumn}>
              {middleColumn.map(({ instance, play }) => (
                <PlayInstanceCard
                  key={`${instance.id}-${play.id}`}
                  instance={instance}
                  playTitle={instance.title || play.title}
                  playPhotoUrl={instance.photo_url || play.photo_url}
                  playData={play}
                  onEdit={() => onInstanceEdit(play, instance.id)}
                  onCreateVariant={() => onCreateVariant(play.id)}
                />
              ))}
            </div>
            <div className={Styles.deactivatedPlaysDialogGridColumn}>
              {rightColumn.map(({ instance, play }) => (
                <PlayInstanceCard
                  key={`${instance.id}-${play.id}`}
                  instance={instance}
                  playTitle={instance.title || play.title}
                  playPhotoUrl={instance.photo_url || play.photo_url}
                  playData={play}
                  onEdit={() => onInstanceEdit(play, instance.id)}
                  onCreateVariant={() => onCreateVariant(play.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalWrapper>
  );
};

export default DeactivatedPlaysDialog;
