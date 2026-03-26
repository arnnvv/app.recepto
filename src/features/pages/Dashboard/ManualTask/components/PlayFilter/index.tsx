import { useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import type { CSSProperties } from "react";
import Styles from "./index.module.scss";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { GroupedManualTask } from "@app/types";
import GmailIcon from "@assets/icons/new/gmail.svg";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";
import PhoneIcon from "@assets/icons/new/phone-blue.svg";

export type PlayChannel = "linkedin" | "phone" | "email" | "sms";

const CHANNEL_ORDER: PlayChannel[] = ["linkedin", "phone", "email", "sms"];

function getChannelsFromTasks(tasks: { channel: PlayChannel }[] | undefined): PlayChannel[] {
  if (!tasks?.length) return [];
  const set = new Set(tasks.map((t) => t.channel));
  return CHANNEL_ORDER.filter((c) => set.has(c));
}

const CHANNEL_ICONS: Record<PlayChannel, string> = {
  linkedin: LinkedInIcon,
  phone: PhoneIcon,
  email: GmailIcon,
  sms: GmailIcon,
};

const CHANNEL_LABELS: Record<PlayChannel, string> = {
  linkedin: "LinkedIn",
  phone: "Phone",
  email: "Email",
  sms: "SMS",
};

const ManualPlays = ({
  manualPlays,
  selectedPlayId,
  setSelectedPlayId,
}: {
  manualPlays: GroupedManualTask[] | undefined;
  selectedPlayId: string | null;
  setSelectedPlayId: (playId: string | null) => void;
}) => {
  type PlayListItemStyle = CSSProperties & {
    "--play-active-bg"?: string;
    "--play-active-border"?: string;
    "--play-active-text"?: string;
    "--play-active-bg-hover"?: string;
  };

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchToggle = () => {
    setIsSearchOpen(!isSearchOpen);
    if (isSearchOpen) {
      setSearchQuery("");
    }
  };

  const handleSearchClose = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
  };

  const filteredPlays = useMemo(() => {
    if (!searchQuery.trim()) {
      return manualPlays;
    }
    return manualPlays?.filter((play) => play.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery, manualPlays]);

  if (!manualPlays) {
    return null;
  }

  const hasNoPlays = manualPlays.length === 0;

  return (
    <div className={Styles.manualPlaysWrapper}>
      <div className={Styles.manualPlays}>
        <div className={Styles.manualPlaysHeader}>
          {!isSearchOpen ? (
            <>
              <div className={Styles.manualPlaysHeaderLeft}>
                <h3 className={Styles.manualPlaysHeaderTitle}>Plays</h3>
                <span className={Styles.manualPlaysHeaderCount}>{manualPlays?.length}</span>
              </div>
              <div className={Styles.manualPlaysHeaderSearch} onClick={handleSearchToggle}>
                <Search size={16} className={Styles.manualPlaysHeaderSearchIcon} />
              </div>
            </>
          ) : (
            <div className={Styles.manualPlaysHeaderSearchBar}>
              <Search size={16} className={Styles.manualPlaysHeaderSearchBarIcon} />
              <input
                type="text"
                className={Styles.manualPlaysHeaderSearchBarInput}
                placeholder="Search plays..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              <button className={Styles.manualPlaysHeaderSearchBarClose} onClick={handleSearchClose}>
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        {/* List */}
        <div className={Styles.manualPlaysList}>
          {hasNoPlays ? (
            <div className={Styles.manualPlaysListEmpty}>
              <p className={Styles.manualPlaysListEmptyText}>No manual tasks available</p>
              <p className={Styles.manualPlaysListEmptySubtext}>
                There are no manual tasks configured for your account yet.
              </p>
            </div>
          ) : filteredPlays && filteredPlays.length > 0 ? (
            filteredPlays.map((play) => {
              const isActive = selectedPlayId === play.id;
              const playColorScheme = getPlayColorScheme(play.id);
              const PlayIcon = getIconForPlay(play.name);
              const channels = getChannelsFromTasks(play.tasks);
              const activeStyles: PlayListItemStyle | undefined = isActive
                ? {
                    "--play-active-bg": playColorScheme.background,
                    "--play-active-border": playColorScheme.primary,
                    "--play-active-text": playColorScheme.text,
                    "--play-active-bg-hover": playColorScheme.background,
                  }
                : undefined;

              const showMeta = channels.length > 0 || play.template_type;
              const metaChannelsTitle = channels.map((c) => CHANNEL_LABELS[c]).join(", ");

              return (
                <div
                  key={play.id}
                  className={`${Styles.manualPlaysListItem} ${isActive ? Styles.manualPlaysListItemActive : ""}`}
                  onClick={() => setSelectedPlayId(play.id)}
                  style={activeStyles}
                >
                  <div
                    className={Styles.manualPlaysListItemIconBadge}
                    style={{ backgroundColor: playColorScheme.primary }}
                  >
                    <PlayIcon className={Styles.manualPlaysListItemIcon} size={12} strokeWidth={2.5} color="white" />
                  </div>
                  <div className={Styles.manualPlaysListItemTextWrap}>
                    <span className={Styles.manualPlaysListItemText}>{play.name}</span>
                  </div>
                  {showMeta && (
                    <div className={Styles.manualPlaysListItemMeta}>
                      {channels.length > 0 && (
                        <div className={Styles.manualPlaysListItemMetaChannels} title={metaChannelsTitle}>
                          {channels.map((channel) => (
                            <img
                              key={channel}
                              src={CHANNEL_ICONS[channel]}
                              alt={CHANNEL_LABELS[channel]}
                              className={Styles.manualPlaysListItemMetaChannelsIcon}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className={Styles.manualPlaysListEmpty}>
              <p className={Styles.manualPlaysListEmptyText}>No plays found</p>
              {searchQuery.trim().length > 0 && (
                <button className={Styles.manualPlaysListEmptyButton} onClick={() => setSearchQuery("")}>
                  Clear search
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManualPlays;
