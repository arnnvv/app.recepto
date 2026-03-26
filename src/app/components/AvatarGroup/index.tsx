import Avatar from "@components/Avatar";
import OutreachStatusIcon from "@components/OutreachStatusIcon";
import { mergeModuleClasses } from "@utils/classes/className";
import type { OutreachStatusPresentation } from "@utils/outreach-status";
import Styles from "./index.module.scss";

type AvatarGroupProps = {
  avatars?: {
    id?: string;
    name: string;
    image: string | undefined;
    outreachStatus?: OutreachStatusPresentation | null;
  }[];
  size?: "xs" | "small" | "medium" | "large";
};

const avatarSizeMap: Record<NonNullable<AvatarGroupProps["size"]>, "xs" | "sm" | "md" | "lg"> = {
  xs: "xs",
  small: "sm",
  medium: "md",
  large: "lg",
};

const AvatarGroup = ({ avatars, size = "medium" }: AvatarGroupProps) => {
  if (!avatars?.length) {
    return null;
  }

  const avatarClassName = mergeModuleClasses(Styles.avatarGroupItem, Styles[`avatarGroupItem${size}`]);

  return (
    <div className={Styles.avatarGroup}>
      {avatars.slice(0, 3).map((avatar, index) => {
        const effectiveTone =
          avatar.outreachStatus?.icon === "pending" ? "neutral" : (avatar.outreachStatus?.tone ?? "neutral");
        const statusToneClassName = avatar.outreachStatus ? Styles[`avatarGroupItemTone${effectiveTone}`] : "";
        const tagLabel = avatar.outreachStatus?.shortLabel ?? avatar.outreachStatus?.label ?? "";
        const titleText = avatar.outreachStatus ? `${avatar.name}: ${avatar.outreachStatus.label}` : avatar.name;

        const rowClassName = mergeModuleClasses(
          Styles.avatarGroupRow,
          Styles[`avatarGroupRow${size}`],
          avatar.outreachStatus ? Styles.avatarGroupRowTag : ""
        );
        const tagToneClassName = avatar.outreachStatus ? Styles[`avatarGroupRowTag${effectiveTone}`] : "";

        return (
          <div
            className={[rowClassName, tagToneClassName].filter(Boolean).join(" ")}
            key={`${avatar.id ?? avatar.name}-${index}`}
          >
            <div
              className={[
                avatarClassName,
                avatar.outreachStatus ? Styles.avatarGroupItemWithStatus : "",
                statusToneClassName,
              ]
                .filter(Boolean)
                .join(" ")}
              title={titleText}
            >
              <div className={Styles.avatarGroupItemMedia}>
                <Avatar
                  name={avatar.name || "Unknown Person"}
                  src={avatar.image}
                  size={avatarSizeMap[size]}
                  className={Styles.avatarGroupItemAvatarFallback}
                />
              </div>
              {avatar.outreachStatus && (
                <div className={Styles.avatarGroupItemBadge} aria-hidden="true">
                  <OutreachStatusIcon
                    icon={avatar.outreachStatus.icon}
                    size={size === "xs" ? 9 : size === "small" ? 10 : 12}
                    strokeWidth={2.2}
                  />
                </div>
              )}
            </div>
            {avatar.outreachStatus && tagLabel && (
              <span className={Styles.avatarGroupItemLabel} title={titleText}>
                {tagLabel}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default AvatarGroup;
