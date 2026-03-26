import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { forwardRef, MutableRefObject, useRef, useState } from "react";
import ColorDropdownItem from "./ColorDropdownItem";
import Styles from "./index.module.scss";
import useClickOutside from "@hooks/use-click-outside";
import { useDropdownPosition } from "@hooks/use-dropdown-position";
import { useScrollClose } from "@hooks/use-scroll-close";
import { SalesLeadStatusEnum } from "@utils/constants";

export type ColorDropdownItemType = {
  value: string;
  textColor: string;
  backgroundColor: string;
  borderColor: string;
  label: SalesLeadStatusEnum;
};

type ColorDropdownProps = {
  items: ColorDropdownItemType[];
  onSelect: (item: ColorDropdownItemType) => void;
  width?: string;
  position?: "left" | "right" | "top" | "bottom";
  defaultValue: string;
};

const ColorDropdown = forwardRef<HTMLDivElement, ColorDropdownProps>(
  ({ items, onSelect, width = "auto", defaultValue, position }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<ColorDropdownItemType | null>(
      defaultValue ? items.find((item) => item.label === defaultValue) || null : null
    );
    const dropdownItemRef = useRef<HTMLDivElement | null>(null) as MutableRefObject<HTMLDivElement | null>;
    const dropdownOptionsRef = useRef<HTMLDivElement>(null);

    useClickOutside(() => {
      setIsOpen(false);
    }, dropdownItemRef);

    const { fitsBelow, fitsAbove } = useDropdownPosition(dropdownItemRef, dropdownOptionsRef, isOpen);

    // Close dropdown when it reaches the top of parent scroll container
    useScrollClose(isOpen, () => setIsOpen(false), dropdownOptionsRef, dropdownItemRef);

    const getDropdownPosition = (): "below" | "above" => {
      if (fitsBelow) {
        return "below";
      } else if (fitsAbove) {
        return "above";
      } else {
        return "below";
      }
    };

    const handleSelect = (item: ColorDropdownItemType) => {
      setSelectedItem(item);
      onSelect(item);
      setIsOpen(false);
    };

    const handleClickOutside = (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsOpen(!isOpen);
    };

    const setRef = (el: HTMLDivElement | null) => {
      dropdownItemRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref && typeof ref === "object") ref.current = el;
    };

    return (
      <div className={Styles.colorDropdown} ref={setRef} style={{ width }} onClick={handleClickOutside}>
        <div className={Styles.colorDropdownSelected}>
          <div
            className={Styles.colorDropdownTag}
            style={{
              backgroundColor: selectedItem?.backgroundColor,
              color: selectedItem?.textColor,
              border: `1px solid ${selectedItem?.borderColor}`,
            }}
          >
            {selectedItem?.value}
            {isOpen ? (
              <ChevronUpIcon className={Styles.colorDropdownTagIcon} />
            ) : (
              <ChevronDownIcon className={Styles.colorDropdownTagIcon} />
            )}
          </div>
        </div>

        {isOpen && (
          <div
            className={`${Styles.colorDropdownOptions} ${(() => {
              const position = getDropdownPosition();
              return position === "above" ? Styles.colorDropdownOptionsAbove : "";
            })()}`}
            ref={dropdownOptionsRef}
            style={{
              width,
              left: position === "right" ? "0" : undefined,
              right: position === "left" ? "0" : undefined,
              top: position === "bottom" ? "0" : undefined,
              bottom: position === "top" ? "0" : undefined,
            }}
          >
            {items.map((item, idx) => (
              <ColorDropdownItem
                key={`${item.value}-${idx}`}
                item={item}
                isSelected={selectedItem?.label === item.label}
                onSelect={() => handleSelect(item)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
);

ColorDropdown.displayName = "ColorDropdown";

export default ColorDropdown;
