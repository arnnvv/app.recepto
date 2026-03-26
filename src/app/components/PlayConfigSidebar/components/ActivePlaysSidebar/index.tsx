import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay as getIconForPlayUtil } from "@utils/data-utils";
import { PlayConfiguration } from "@app/types/model/plays";
import Styles from "./index.module.scss";

type PlayInstance = {
  id: string;
  title: string;
  order?: number;
  is_active?: boolean;
  qualifications_enabled?: boolean;
};

export type ActivePlaysSidebarProps = {
  activePlayInstances: PlayInstance[];
  instanceToPlayMap: Map<string, Pick<PlayConfiguration, "id" | "title" | "instances">>;
  selectedInstanceId: string | undefined;
  isCollapsed: boolean;
  onCollapseChange: (collapsed: boolean) => void;
  onSelectPlay: (play: Pick<PlayConfiguration, "id" | "title" | "instances">, instanceId?: string) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
};

const ActivePlaysSidebar: React.FC<ActivePlaysSidebarProps> = ({
  activePlayInstances,
  instanceToPlayMap,
  selectedInstanceId,
  isCollapsed,
  onCollapseChange,
  onSelectPlay,
  onMouseEnter,
  onMouseLeave,
}) => {
  const rootClassName = [Styles.activePlaysSidebar, isCollapsed ? Styles.activePlaysSidebarCollapsed : ""]
    .filter(Boolean)
    .join(" ");

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onCollapseChange(false);
    }
  };

  return (
    <aside
      className={rootClassName}
      onClick={isCollapsed ? () => onCollapseChange(false) : undefined}
      onMouseLeave={!isCollapsed ? onMouseLeave : undefined}
      onMouseEnter={!isCollapsed ? onMouseEnter : undefined}
      role={isCollapsed ? "button" : undefined}
      tabIndex={isCollapsed ? 0 : undefined}
      title={isCollapsed ? "Expand sidebar" : undefined}
      onKeyDown={isCollapsed ? handleKeyDown : undefined}
    >
      {isCollapsed ? (
        <div className={Styles.activePlaysSidebarCompact}>
          {activePlayInstances.map((inst) => {
            const parentPlay = instanceToPlayMap.get(inst.id);
            if (!parentPlay) return null;
            const playIconScheme = getPlayColorScheme(inst.id);
            const PlayIcon = getIconForPlayUtil(inst.title);
            const isActive = inst.id === selectedInstanceId;
            const itemClassName = [
              Styles.activePlaysSidebarCompactButton,
              isActive ? Styles.activePlaysSidebarCompactButtonActive : "",
              !isActive ? Styles.activePlaysSidebarCompactButtonInactive : "",
            ]
              .filter(Boolean)
              .join(" ");
            const activeStyles = isActive
              ? ({
                  "--play-active-bg": playIconScheme.background,
                  "--play-active-border": playIconScheme.primary,
                } as React.CSSProperties)
              : {};
            return (
              <div
                key={inst.id}
                className={itemClassName}
                style={activeStyles}
                title={isActive ? inst.title : undefined}
              >
                <div
                  className={[
                    Styles.activePlaysSidebarCompactIconBadge,
                    isActive ? Styles.activePlaysSidebarCompactIconBadgeActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={isActive ? { backgroundColor: playIconScheme.primary } : undefined}
                >
                  <PlayIcon
                    className={Styles.activePlaysSidebarCompactIcon}
                    size={14}
                    strokeWidth={2.5}
                    color={isActive ? "white" : undefined}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {activePlayInstances.length > 0 && (
            <nav className={Styles.activePlaysSidebarNav}>
              <div className={Styles.activePlaysSidebarListHeader}>
                <h3 className={Styles.activePlaysSidebarListTitle}>Active Plays</h3>
                <span className={Styles.activePlaysSidebarListCount}>{activePlayInstances.length}</span>
              </div>
              <div className={Styles.activePlaysSidebarList}>
                {activePlayInstances.map((inst) => {
                  const parentPlay = instanceToPlayMap.get(inst.id);
                  if (!parentPlay) return null;
                  const playIconScheme = getPlayColorScheme(inst.id);
                  const PlayIcon = getIconForPlayUtil(inst.title);
                  const isActive = inst.id === selectedInstanceId;
                  const itemClassName = [
                    Styles.activePlaysSidebarItem,
                    isActive ? Styles.activePlaysSidebarItemActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  const activeStyles = isActive
                    ? ({
                        "--play-active-bg": playIconScheme.background,
                        "--play-active-border": playIconScheme.primary,
                        "--play-active-text": playIconScheme.text,
                      } as React.CSSProperties)
                    : {};
                  return (
                    <div
                      key={inst.id}
                      role="button"
                      tabIndex={0}
                      style={activeStyles}
                      className={itemClassName}
                      onClick={() => onSelectPlay(parentPlay, inst.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectPlay(parentPlay, inst.id);
                        }
                      }}
                    >
                      <div
                        className={Styles.activePlaysSidebarItemIconBadge}
                        style={{ backgroundColor: playIconScheme.primary }}
                      >
                        <PlayIcon
                          className={Styles.activePlaysSidebarItemIcon}
                          size={14}
                          strokeWidth={2.5}
                          color="white"
                        />
                      </div>
                      <span className={Styles.activePlaysSidebarItemText}>{inst.title}</span>
                    </div>
                  );
                })}
              </div>
            </nav>
          )}
        </>
      )}
    </aside>
  );
};

export default ActivePlaysSidebar;
