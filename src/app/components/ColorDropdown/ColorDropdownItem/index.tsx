import Styles from "./index.module.scss";
import { ColorDropdownItemType } from "..";

type ColorDropdownItemProps = {
  item: ColorDropdownItemType;
  isSelected: boolean;
  onSelect: (item: ColorDropdownItemType) => void;
};

const ColorDropdownItem = ({ item, isSelected, onSelect }: ColorDropdownItemProps) => {
  const handleClick = () => {
    onSelect(item);
  };

  return (
    <div className={Styles.colorDropdownItem} onClick={handleClick}>
      <input
        type="radio"
        checked={isSelected}
        name="colorDropdown"
        value={item.value}
        className={Styles.colorDropdownItemInput}
        readOnly
      />
      <div
        className={Styles.colorDropdownItemTag}
        style={{
          backgroundColor: item.backgroundColor,
          color: item.textColor,
          border: `1px solid ${item.borderColor}`,
        }}
      >
        {item.value}
      </div>
    </div>
  );
};

export default ColorDropdownItem;
