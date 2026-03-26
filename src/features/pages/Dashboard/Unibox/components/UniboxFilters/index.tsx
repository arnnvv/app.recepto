import React from "react";
import type { OutreachConfig } from "@app/services/api/backend";
import UniboxSenderAccountDropdown from "../UniboxSenderAccountDropdown";
import UniboxPlayDropdown, { type PlayOption } from "../UniboxPlayDropdown";
import Styles from "../../index.module.scss";

interface UniboxFiltersProps {
  configs: OutreachConfig[];
  plays: PlayOption[];
  selectedPlay: string | undefined;
  selectedOutreachConfig: string | undefined;
  onPlayChange: (playId: string | undefined) => void;
  onOutreachConfigChange: (configId: string | undefined) => void;
}

const UniboxFilters: React.FC<UniboxFiltersProps> = ({
  configs,
  plays,
  selectedPlay,
  selectedOutreachConfig,
  onPlayChange,
  onOutreachConfigChange,
}) => {
  const filterGroupClassName = Styles.uniboxFilterGroup;
  const dropdownClassName = Styles.uniboxPlayDropdown;

  return (
    <div className={filterGroupClassName}>
      <UniboxSenderAccountDropdown
        configs={configs}
        value={selectedOutreachConfig}
        onChange={onOutreachConfigChange}
        className={dropdownClassName}
      />
      <UniboxPlayDropdown plays={plays} value={selectedPlay} onChange={onPlayChange} className={dropdownClassName} />
    </div>
  );
};

export default UniboxFilters;
