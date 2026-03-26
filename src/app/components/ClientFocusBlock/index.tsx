import React from "react";
import Styles from "./index.module.scss";

interface ClientFocusBlockProps {
  clientB2B: boolean;
  onClientB2BChange: (checked: boolean) => void;
  clientB2C: boolean;
  onClientB2CChange: (checked: boolean) => void;
}

const ClientFocusBlock: React.FC<ClientFocusBlockProps> = ({
  clientB2B,
  onClientB2BChange,
  clientB2C,
  onClientB2CChange,
}) => {
  return (
    <div className={Styles.clientFocusBlock}>
      <div className={Styles.clientFocusBlockHeader}>
        <div className={Styles.clientFocusBlockTitle}>Client Focus</div>
      </div>

      <div className={Styles.clientFocusBlockContent}>
        <div className={Styles.checkboxGroup}>
          <label className={Styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={clientB2B}
              onChange={(e) => onClientB2BChange(e.target.checked)}
              className={Styles.checkbox}
            />
            <span className={Styles.checkboxText}>B2B</span>
          </label>

          <label className={Styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={clientB2C}
              onChange={(e) => onClientB2CChange(e.target.checked)}
              className={Styles.checkbox}
            />
            <span className={Styles.checkboxText}>B2C</span>
          </label>
        </div>
      </div>
    </div>
  );
};

export default ClientFocusBlock;
