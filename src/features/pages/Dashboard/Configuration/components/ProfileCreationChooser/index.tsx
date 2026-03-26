import React from "react";
import { Users } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody } from "@app/components/Dialog";
import Styles from "./index.module.scss";
import NetworkingIcon from "@app/assets/icons/config/networking.png";
import TeamLeaderIcon from "@app/assets/icons/config/team-leader.png";

type ProfileCreationOption = "define" | "track-list";

interface ProfileCreationChooserProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (option: ProfileCreationOption) => void;
}

const ProfileCreationChooser: React.FC<ProfileCreationChooserProps> = ({ isOpen, onClose, onSelect }) => {
  const handleDefineProfile = () => {
    onSelect("define");
    onClose();
  };

  const handleTrackList = () => {
    onSelect("track-list");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={true} className={Styles.profileCreationChooser}>
        <DialogHeader>
          <DialogTitle icon={<Users size={24} />}>Create Customer Profile</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className={Styles.modalContent}>
            <p className={Styles.description}>
              Choose how you want to set up your Customer Profile. Define targeting criteria or track an existing list
              of contacts.
            </p>

            <div className={Styles.optionsGrid}>
              <button type="button" className={Styles.optionCard} onClick={handleDefineProfile}>
                <div className={Styles.iconContainer}>
                  <img src={TeamLeaderIcon} alt="Define Customer Profile" className={Styles.optionIcon} />
                </div>
                <div className={Styles.optionContent}>
                  <h4 className={Styles.optionTitle}>Define Customer Profile</h4>
                  <p className={Styles.optionDescription}>
                    Set up targeting filters to define your ideal customer profile based on people and company
                    characteristics.
                  </p>
                </div>
              </button>

              <button type="button" className={Styles.optionCard} onClick={handleTrackList}>
                <div className={Styles.iconContainer}>
                  <img src={NetworkingIcon} alt="Track an existing list" className={Styles.optionIcon} />
                </div>
                <div className={Styles.optionContent}>
                  <h4 className={Styles.optionTitle}>Track an existing list</h4>
                  <p className={Styles.optionDescription}>
                    Upload or paste LinkedIn URLs to track specific people and companies as a Customer Profile.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};

export default ProfileCreationChooser;
