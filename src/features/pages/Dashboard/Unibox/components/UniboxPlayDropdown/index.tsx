import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { ChevronDown, Search } from "lucide-react";
import { createPortal } from "react-dom";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import Styles from "./index.module.scss";

export interface PlayOption {
  id: string;
  title: string;
}

interface DropdownPlacement {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  maxHeight?: number;
  width?: number;
}

interface UniboxPlayDropdownProps {
  plays: PlayOption[];
  value: string | undefined;
  onChange: (playId: string | undefined) => void;
  className?: string;
}

const ESTIMATED_DROPDOWN_HEIGHT = 320;
const GAP = 6;
const PADDING = 16;

const UniboxPlayDropdown: React.FC<UniboxPlayDropdownProps> = ({ plays, value, onChange, className = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [placement, setPlacement] = useState<DropdownPlacement>({});
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredPlays = !searchQuery.trim()
    ? plays
    : plays.filter((p) => p.title?.toLowerCase().includes(searchQuery.toLowerCase()));

  const selectedPlay = value ? plays.find((p) => p.id === value) : null;

  const handleClickOutside = useCallback((event: MouseEvent) => {
    const target = event.target as Node;
    if (containerRef.current?.contains(target) || dropdownRef.current?.contains(target)) {
      return;
    }
    setIsOpen(false);
  }, []);

  // Viewport-aware positioning when dropdown opens (useLayoutEffect to avoid visible jump)
  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const calculatePlacement = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const triggerRect = trigger.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;

      const spaceBelow = viewportHeight - triggerRect.bottom - GAP;
      const spaceAbove = triggerRect.top - GAP;
      const spaceRight = viewportWidth - triggerRect.right;

      // Prefer opening downward; open upward if not enough space below and more above
      const openUpward = spaceBelow < ESTIMATED_DROPDOWN_HEIGHT && spaceAbove > spaceBelow;

      const maxHeight = openUpward
        ? Math.min(spaceAbove - PADDING, ESTIMATED_DROPDOWN_HEIGHT)
        : Math.min(spaceBelow - PADDING, ESTIMATED_DROPDOWN_HEIGHT);

      // Align right edge of dropdown with right edge of trigger (top-right corner)
      const right = viewportWidth - triggerRect.right;
      const minWidth = 280;
      const dropdownWidth = Math.min(Math.max(triggerRect.width, minWidth), Math.max(spaceRight, minWidth));

      if (openUpward) {
        setPlacement({
          bottom: viewportHeight - triggerRect.top + GAP,
          right,
          maxHeight,
          width: dropdownWidth,
        });
      } else {
        setPlacement({
          top: triggerRect.bottom + GAP,
          right,
          maxHeight,
          width: dropdownWidth,
        });
      }
    };

    const timeoutId = setTimeout(calculatePlacement, 0);
    window.addEventListener("resize", calculatePlacement);
    window.addEventListener("scroll", calculatePlacement, true);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("resize", calculatePlacement);
      window.removeEventListener("scroll", calculatePlacement, true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      setSearchQuery("");
      queueMicrotask(() => searchInputRef.current?.focus());
    } else {
      setPlacement({});
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, handleClickOutside]);

  const handleSelect = (playId: string | undefined) => {
    onChange(playId);
    setIsOpen(false);
  };

  const rootClassName = [Styles.uniboxPlayDropdown, className].filter(Boolean).join(" ");
  const triggerClassName = [Styles.trigger, isOpen ? Styles.triggerOpen : ""].filter(Boolean).join(" ");

  const PlayIconBadge: React.FC<{ title: string; playId?: string; size?: number }> = ({ title, playId, size = 20 }) => {
    const PlayIcon = getIconForPlay(title);
    const colorScheme = getPlayColorScheme(playId ?? title);
    return (
      <div
        className={Styles.playIconBadge}
        style={{
          width: size,
          height: size,
          backgroundColor: colorScheme.primary,
        }}
      >
        <PlayIcon size={size * 0.6} strokeWidth={2.5} color="white" />
      </div>
    );
  };

  return (
    <div className={rootClassName} ref={containerRef} style={{ minWidth: "220px" }}>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <div className={Styles.triggerContent}>
          {selectedPlay ? (
            <>
              <PlayIconBadge title={selectedPlay.title} playId={selectedPlay.id} />
              <span className={Styles.triggerName}>{selectedPlay.title}</span>
            </>
          ) : (
            <>
              <span className={Styles.triggerIconAll}>All</span>
              <span className={Styles.triggerName}>All Plays</span>
            </>
          )}
        </div>
        <ChevronDown size={16} className={Styles.chevron} aria-hidden />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className={Styles.dropdown}
            role="listbox"
            style={{
              position: "fixed",
              visibility: placement.right !== undefined ? "visible" : "hidden",
              ...(placement.top !== undefined && { top: placement.top }),
              ...(placement.bottom !== undefined && { bottom: placement.bottom }),
              ...(placement.right !== undefined && { right: placement.right }),
              ...(placement.left !== undefined && { left: placement.left }),
              ...(placement.maxHeight !== undefined && { maxHeight: placement.maxHeight }),
              ...(placement.width !== undefined && {
                minWidth: placement.width,
                maxWidth: placement.width,
              }),
            }}
          >
            <div className={Styles.searchWrap}>
              <Search size={16} className={Styles.searchIcon} aria-hidden />
              <input
                ref={searchInputRef}
                type="text"
                className={Styles.searchInput}
                placeholder="Search plays"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label="Search plays"
              />
            </div>

            <div className={Styles.list}>
              <button
                type="button"
                className={[Styles.option, !value ? Styles.optionSelected : ""].filter(Boolean).join(" ")}
                onClick={() => handleSelect(undefined)}
                role="option"
                aria-selected={!value}
              >
                <span className={Styles.optionIconAll}>All</span>
                <span className={Styles.optionName}>All Plays</span>
              </button>

              {filteredPlays.length === 0 && searchQuery.trim() ? (
                <div className={Styles.empty}>No plays match your search</div>
              ) : (
                filteredPlays.map((play) => {
                  const isSelected = value === play.id;

                  return (
                    <button
                      key={play.id}
                      type="button"
                      className={[Styles.option, isSelected ? Styles.optionSelected : ""].filter(Boolean).join(" ")}
                      onClick={() => handleSelect(play.id)}
                      role="option"
                      aria-selected={isSelected}
                    >
                      <PlayIconBadge title={play.title} playId={play.id} size={28} />
                      <span className={Styles.optionName}>{play.title}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default UniboxPlayDropdown;
