import React, { useState, useRef, useEffect } from "react";
import { Search, ChevronRight, User, Mail, Phone, Briefcase, MapPin, Building, Factory, Settings } from "lucide-react";
import Styles from "./index.module.scss";

// Icon mapping function
const getFieldIcon = (iconName: string, size: number = 16) => {
  const iconProps = { size };
  const lowerName = iconName.toLowerCase();

  if (lowerName === "user") {
    return <User {...iconProps} />;
  }
  if (lowerName === "mail") {
    return <Mail {...iconProps} />;
  }
  if (lowerName === "phone") {
    return <Phone {...iconProps} />;
  }
  if (lowerName === "briefcase") {
    return <Briefcase {...iconProps} />;
  }
  if (lowerName === "mappin") {
    return <MapPin {...iconProps} />;
  }
  if (lowerName === "building") {
    return <Building {...iconProps} />;
  }
  if (lowerName === "factory") {
    return <Factory {...iconProps} />;
  }
  return <Settings {...iconProps} />;
};

export interface FieldOption {
  id: string;
  name: string;
  label: string;
  type: string;
  icon: string;
  category: string;
  count?: number;
}

interface FieldMappingDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (field: FieldOption) => void;
  fields: FieldOption[];
  triggerRef?: React.RefObject<HTMLDivElement>;
  position?: "left" | "right";
}

const FieldMappingDropdown: React.FC<FieldMappingDropdownProps> = ({
  isOpen,
  onClose,
  onSelect,
  fields,
  triggerRef,
  position = "left",
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [verticalPosition, setVerticalPosition] = useState<"top" | "bottom">("bottom");
  const [dropdownWidth, setDropdownWidth] = useState<number>(360);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  }>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Get unique categories
  const categories = ["All", ...Array.from(new Set(fields.map((f) => f.category)))];

  // Filter fields based on search and category
  const filteredFields = fields.filter((field) => {
    const matchesSearch =
      field.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      field.label.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || field.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Group fields by section (e.g., "Recently created", "Basic information")
  const groupedFields = filteredFields.reduce(
    (acc, field) => {
      const section = field.category === "Recently created" ? "Recently created" : "Basic information";
      if (!acc[section]) {
        acc[section] = [];
      }
      acc[section].push(field);
      return acc;
    },
    {} as Record<string, FieldOption[]>
  );

  // Calculate viewport-aware positioning
  useEffect(() => {
    if (!isOpen || !triggerRef?.current || !dropdownRef.current) return;

    const calculatePosition = () => {
      const trigger = triggerRef.current;
      const dropdown = dropdownRef.current;
      if (!trigger || !dropdown) return;

      const triggerRect = trigger.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const estimatedDropdownHeight = 350;
      const spaceBelow = viewportHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;
      const spaceRight = viewportWidth - triggerRect.right;
      const spaceLeft = triggerRect.left;
      const padding = 16;

      // Calculate fixed positioning
      const preferredWidth = Math.max(triggerRect.width, 300);
      const maxWidth =
        position === "left"
          ? Math.min(preferredWidth, spaceRight - padding)
          : Math.min(preferredWidth, spaceLeft - padding);
      const finalWidth = Math.max(280, Math.min(maxWidth, 400));
      setDropdownWidth(finalWidth);

      // Set vertical position based on available space
      if (spaceBelow < estimatedDropdownHeight && spaceAbove > spaceBelow) {
        setVerticalPosition("top");
        // Position above trigger
        const bottomPosition = viewportHeight - triggerRect.top + 6;
        setDropdownPosition({
          bottom: bottomPosition,
          top: undefined,
          left: position === "left" ? triggerRect.left : undefined,
          right: position === "right" ? viewportWidth - triggerRect.right : undefined,
        });
        // Adjust max height if opening upward
        if (dropdown) {
          dropdown.style.maxHeight = `${Math.min(spaceAbove - padding, estimatedDropdownHeight)}px`;
        }
      } else {
        setVerticalPosition("bottom");
        // Position below trigger
        setDropdownPosition({
          top: triggerRect.bottom + 6,
          bottom: undefined,
          left: position === "left" ? triggerRect.left : undefined,
          right: position === "right" ? viewportWidth - triggerRect.right : undefined,
        });
        // Adjust max height based on available space below
        if (dropdown) {
          dropdown.style.maxHeight = `${Math.min(spaceBelow - padding, estimatedDropdownHeight)}px`;
        }
      }
    };

    // Small delay to ensure DOM is ready
    const timeoutId = setTimeout(calculatePosition, 0);
    window.addEventListener("resize", calculatePosition);
    window.addEventListener("scroll", calculatePosition, true);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("resize", calculatePosition);
      window.removeEventListener("scroll", calculatePosition, true);
    };
  }, [isOpen, triggerRef, position]);

  // Reset search and position when dropdown closes
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm("");
      setSelectedCategory("All");
      setDropdownPosition({});
    }
  }, [isOpen]);

  // Handle click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      // Early return if clicking inside dropdown or trigger
      if (dropdownRef.current?.contains(target) || triggerRef?.current?.contains(target)) {
        return;
      }

      // For outside clicks, close dropdown
      // Don't do any special handling for navigation - just close and let navigation proceed normally
      onClose();
    };

    // Focus search input when dropdown opens
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    // Use mousedown like other dropdowns in the codebase
    // This fires before click, so navigation click handlers will still work
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  const handleFieldSelect = (field: FieldOption) => {
    onSelect(field);
    setSearchTerm("");
    onClose();
  };

  return (
    <div
      ref={dropdownRef}
      className={`${Styles.fieldMappingDropdown} ${Styles[position]} ${Styles[verticalPosition]}`}
      style={{
        width: `${dropdownWidth}px`,
        top: dropdownPosition.top !== undefined ? `${dropdownPosition.top}px` : undefined,
        bottom: dropdownPosition.bottom !== undefined ? `${dropdownPosition.bottom}px` : undefined,
        left: dropdownPosition.left !== undefined ? `${dropdownPosition.left}px` : undefined,
        right: dropdownPosition.right !== undefined ? `${dropdownPosition.right}px` : undefined,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Search Bar */}
      <div className={Styles.searchContainer}>
        <Search size={16} className={Styles.searchIcon} />
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={Styles.searchInput}
        />
      </div>

      {/* Category Tabs */}
      <div className={Styles.categoryTabs}>
        {categories.map((category) => (
          <button
            key={category}
            className={`${Styles.categoryTab} ${selectedCategory === category ? Styles.active : ""}`}
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Fields List */}
      <div className={Styles.fieldsList}>
        {Object.entries(groupedFields).map(([section, sectionFields]) => (
          <div key={section} className={Styles.fieldSection}>
            {sectionFields.length > 0 && section !== "Basic information" && (
              <div className={Styles.sectionHeader}>{section}</div>
            )}
            <div className={Styles.fieldsContainer}>
              {sectionFields.map((field) => (
                <button
                  key={field.id}
                  type="button"
                  className={Styles.fieldItem}
                  onClick={() => handleFieldSelect(field)}
                >
                  <div className={Styles.fieldIcon}>{getFieldIcon(field.icon, 18)}</div>
                  <div className={Styles.fieldContent}>
                    <div className={Styles.fieldName}>{field.label}</div>
                    <div className={Styles.fieldType}>{field.type}</div>
                  </div>
                  <div className={Styles.fieldMeta}>
                    {field.count !== undefined && <span className={Styles.fieldCount}>{field.count}</span>}
                    <ChevronRight size={14} className={Styles.fieldArrow} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}

        {filteredFields.length === 0 && (
          <div className={Styles.noResults}>
            <div className={Styles.noResultsText}>No fields found</div>
            <div className={Styles.noResultsSubtext}>Try adjusting your search or category filter</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FieldMappingDropdown;
