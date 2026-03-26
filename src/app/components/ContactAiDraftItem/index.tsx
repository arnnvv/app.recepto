import Styles from "./index.module.scss";
import Tooltip from "@components/Tooltip";
import DoneIcon from "@assets/icons/new/done.svg";
import CopyIcon from "@assets/icons/new/copy-icon.svg";

interface ContactAidraftItemProps {
  icon: React.ReactNode;
  value: string;
  index: number;
  selectedIndex: number;
  onSelect: (index: number) => void;
  onCopy: () => void;
  tooltipKey: string;
  copiedState: Record<string, boolean>;
  type: string;
  showVerification?: boolean;
}

const ContactAidraftItem: React.FC<ContactAidraftItemProps> = ({
  icon,
  value,
  index,
  selectedIndex,
  onSelect,
  onCopy,
  tooltipKey,
  copiedState,
  type,
  showVerification = true,
}) => {
  const getTooltipContent = (label: string, key: string): JSX.Element => (
    <div
      style={{
        padding: "0.25rem 0.25rem",
        fontSize: "12px",
        borderRadius: "8px",
        color: "#8e97ab",
        background: "white",
      }}
    >
      {copiedState[key] ? "Copied!" : `Copy ${label}`}
    </div>
  );

  return (
    <div className={Styles.contactAidraftItem}>
      <div
        className={`${Styles.contactAidraftItemContent} ${selectedIndex === index ? "selected" : ""}`}
        onClick={() => onSelect(index)}
      >
        <span className={Styles.contactAidraftItemValue}>
          <div className={Styles.contactAidraftItemRadio}>
            <label className={Styles.contactAidraftItemRadioContainer}>
              <input
                type="checkbox"
                className={Styles.contactAidraftItemRadioCheckbox}
                checked={selectedIndex === index}
                onChange={() => onSelect(index)}
              />
              <span className={Styles.contactAidraftItemRadioCheckmark}></span>
            </label>
          </div>
          {icon}
          <span className={Styles.contactAidraftItemValueText}>{value}</span>
          {showVerification && <img src={DoneIcon} alt="done" className={Styles.contactAidraftItemVerificationIcon} />}
        </span>

        <Tooltip
          content={getTooltipContent(type, tooltipKey)}
          placement="top"
          // activated={copiedState[tooltipKey]}
        >
          <button
            className={Styles.contactAidraftItemModalFollowupHeaderCopy}
            onClick={(e) => {
              e.stopPropagation();
              onCopy();
            }}
          >
            <img src={CopyIcon} alt="copy" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
};

export default ContactAidraftItem;
