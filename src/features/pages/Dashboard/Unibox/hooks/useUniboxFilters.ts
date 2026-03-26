import { useState } from "react";

export interface UseUniboxFiltersResult {
  selectedPlay: string | undefined;
  setSelectedPlay: React.Dispatch<React.SetStateAction<string | undefined>>;
  selectedOutreachConfig: string | undefined;
  setSelectedOutreachConfig: React.Dispatch<React.SetStateAction<string | undefined>>;
}

export function useUniboxFilters(): UseUniboxFiltersResult {
  const [selectedPlay, setSelectedPlay] = useState<string | undefined>(undefined);
  const [selectedOutreachConfig, setSelectedOutreachConfig] = useState<string | undefined>(undefined);

  return {
    selectedPlay,
    setSelectedPlay,
    selectedOutreachConfig,
    setSelectedOutreachConfig,
  };
}
