import React, { useState } from "react";
import { Plus } from "lucide-react";
import CreateSequenceModal from "@features/pages/Dashboard/Campaign/components/CreateSequenceModal";
import Styles from "./index.module.scss";

interface CreateSequenceButtonProps {
  onSequenceTypeSelect?: (type: "ai-assisted" | "templates" | "scratch") => void;
  variant?: "primary" | "secondary" | "minimal";
  size?: "small" | "medium" | "large";
  className?: string;
  children?: React.ReactNode;
  campaignId?: string;
}

const CreateSequenceButton: React.FC<CreateSequenceButtonProps> = ({
  onSequenceTypeSelect,
  variant = "primary",
  size = "medium",
  className = "",
  children = "Configure Campaign",
  campaignId,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSequenceTypeSelect = (type: "ai-assisted" | "templates" | "scratch") => {
    if (onSequenceTypeSelect) {
      onSequenceTypeSelect(type);
    }
  };

  const buttonClasses = [Styles.createSequenceButton, Styles[variant], Styles[size], className]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <button type="button" className={buttonClasses} onClick={handleOpenModal}>
        <Plus size={16} />
        {children}
      </button>

      <CreateSequenceModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSequenceTypeSelect={handleSequenceTypeSelect}
        campaignId={campaignId}
      />
    </>
  );
};

export default CreateSequenceButton;
