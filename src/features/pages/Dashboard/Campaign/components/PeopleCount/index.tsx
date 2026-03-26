import Styles from "./index.module.scss";
import PeopleIcon from "@app/assets/icons/campaigns/people.svg";
import PeopleSlotIcon from "@app/assets/icons/campaigns/people-slot.svg";

type PeopleCountProps = {
  count: number;
};

const PeopleCount = (props: PeopleCountProps) => {
  const { count } = props;

  const peopleIconCount = Math.min(count, 3);
  const slotIconCount = 3 - peopleIconCount;

  return (
    <div className={Styles.peopleCountContainer}>
      {Array.from({ length: peopleIconCount }).map((_, index) => (
        <img key={`people-${index}`} src={PeopleIcon} alt="" />
      ))}

      {Array.from({ length: slotIconCount }).map((_, index) => (
        <img key={`slot-${index}`} src={PeopleSlotIcon} alt="" />
      ))}
    </div>
  );
};

export default PeopleCount;
