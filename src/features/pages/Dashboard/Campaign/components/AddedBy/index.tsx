import Styles from "./index.module.scss";
import AddedByIcon from "@assets/icons/campaigns/added-by.svg";
import ListBuilderIcon from "@assets/icons/campaigns/list-builder.svg";
type AddedByProps = {
  unlockedBy?: string;

  isAutomated?: boolean;
};

const AddedBy = (props: AddedByProps) => {
  const { unlockedBy, isAutomated } = props;
  if (isAutomated && !unlockedBy) {
    return (
      <div className={Styles.automatedContainer}>
        <img src={ListBuilderIcon} alt="img" />
        <span className={Styles.automatedContainerText}>List Builder</span>
      </div>
    );
  }
  if (unlockedBy)
    return (
      <div className={Styles.addedByContainer} title={`Added by ${unlockedBy}`}>
        <img src={AddedByIcon} alt="img" />

        <span className={Styles.addedByContainerText}>{unlockedBy}</span>
      </div>
    );
};

export default AddedBy;
