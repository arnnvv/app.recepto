import React, { useState, useEffect, useRef } from "react";
import { PlayInstance, Plays } from "@app/types/model/plays";
import PlayCard from "../PlayCard";
import { MoreVertical, Pause, Play, Copy } from "lucide-react";
import { useDeactivatePlayInstanceMutation, useActivatePlayInstanceMutation } from "@services/api/backend/plays";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import Styles from "./index.module.scss";

type PlayInstanceCardProps = {
  instance: PlayInstance;
  playTitle: string;
  playPhotoUrl?: string | null;
  playData: Plays;
  badgeLabel?: string | null;
  onEdit: () => void;
  onCreateVariant?: () => void;
  trashIconRef?: React.RefObject<HTMLButtonElement>;
  onDeactivateAnimationStart?: () => void;
  onDeactivateAnimationEnd?: () => void;
  onTrashAnimationTrigger?: () => void;
};

const PlayInstanceCard: React.FC<PlayInstanceCardProps> = ({
  instance,
  playTitle,
  playPhotoUrl,
  badgeLabel: propBadgeLabel,
  onEdit,
  onCreateVariant,
  trashIconRef,
  onDeactivateAnimationStart,
  onDeactivateAnimationEnd,
  onTrashAnimationTrigger,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const activeCompany = useAppSelector(selectActiveCompany);
  const [deactivatePlayInstance] = useDeactivatePlayInstanceMutation();
  const [activatePlayInstance] = useActivatePlayInstanceMutation();

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleDeactivate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(false);

    // If we have a trash icon ref, animate the card to it
    if (trashIconRef?.current && cardRef.current) {
      setIsAnimating(true);
      onDeactivateAnimationStart?.();

      const cardRect = cardRef.current.getBoundingClientRect();
      const trashRect = trashIconRef.current.getBoundingClientRect();

      // Create a clone of the card for animation
      const flyingCard = cardRef.current.cloneNode(true) as HTMLElement;
      // Preserve computed styles
      const computedStyle = window.getComputedStyle(cardRef.current);
      // Store initial values for animation
      const startX = cardRect.left;
      const startY = cardRect.top;

      flyingCard.style.cssText = `
        position: fixed;
        top: ${startY}px;
        left: ${startX}px;
        width: ${cardRect.width}px;
        height: ${cardRect.height}px;
        z-index: 10000;
        pointer-events: none;
        opacity: 1;
        transform: scale(1) rotate(0deg);
        box-shadow: ${computedStyle.boxShadow};
        border-radius: ${computedStyle.borderRadius};
        overflow: hidden;
        will-change: transform, opacity, top, left;
      `;
      document.body.appendChild(flyingCard);

      // Hide the original card with a slight delay for smoother transition
      setTimeout(() => {
        if (cardRef.current) {
          cardRef.current.style.transition = "opacity 0.3s ease-out";
          cardRef.current.style.opacity = "0";
        }
      }, 100);

      // Calculate final position (center of trash icon)
      const targetX = trashRect.left + trashRect.width / 2 - cardRect.width / 2;
      const targetY = trashRect.top + trashRect.height / 2 - cardRect.height / 2;
      const scale = Math.min(trashRect.width / cardRect.width, trashRect.height / cardRect.height) * 0.12;

      // Calculate rotation based on direction (more natural arc)
      const deltaX = targetX - startX;
      const deltaY = targetY - startY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      const rotation = Math.atan2(deltaY, deltaX) * (180 / Math.PI) + 90;

      // Add a slight curve to the path by offsetting the midpoint
      const midX = (startX + targetX) / 2;
      const midY = (startY + targetY) / 2;
      const curveOffset = Math.min(distance * 0.25, 80); // Curved path
      const perpendicularX = distance > 0 ? -deltaY / distance : 0;
      const perpendicularY = distance > 0 ? deltaX / distance : 0;
      const controlX = midX + perpendicularX * curveOffset;
      const controlY = midY + perpendicularY * curveOffset;

      // Start trash icon animation slightly delayed to sync with card arrival
      // The animation should start when the card is about 60% of the way there
      setTimeout(() => {
        onTrashAnimationTrigger?.();
      }, 700);

      // Force reflow and start animation
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          // Use CSS animation for smoother curved path
          const animationDuration = 1200; // 1.2s

          // Create keyframe animation for curved path
          const keyframes = [
            {
              top: `${startY}px`,
              left: `${startX}px`,
              transform: `scale(1) rotate(0deg)`,
              opacity: 1,
              filter: "blur(0px)",
            },
            {
              top: `${controlY}px`,
              left: `${controlX}px`,
              transform: `scale(${0.5 + scale * 2.5}) rotate(${rotation * 0.5}deg)`,
              opacity: 0.8,
              filter: "blur(1px)",
              offset: 0.5,
            },
            {
              top: `${targetY}px`,
              left: `${targetX}px`,
              transform: `scale(${scale}) rotate(${rotation}deg)`,
              opacity: 0,
              filter: "blur(3px)",
            },
          ];

          const animation = flyingCard.animate(keyframes, {
            duration: animationDuration,
            easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
            fill: "forwards",
          });

          // After animation completes, call the API and clean up
          animation.onfinish = async () => {
            // Ensure final styles are set
            flyingCard.style.top = `${targetY}px`;
            flyingCard.style.left = `${targetX}px`;
            flyingCard.style.transform = `scale(${scale}) rotate(${rotation}deg)`;
            flyingCard.style.opacity = "0";

            // Small delay to let trash animation complete
            setTimeout(async () => {
              try {
                await deactivatePlayInstance({
                  companyId: activeCompany?.id || "",
                  playInstanceId: instance.id,
                }).unwrap();
              } catch (error) {
                console.error("Failed to deactivate play instance:", error);
              } finally {
                if (document.body.contains(flyingCard)) {
                  document.body.removeChild(flyingCard);
                }
                if (cardRef.current) {
                  cardRef.current.style.opacity = "1";
                  cardRef.current.style.transition = "";
                }
                setIsAnimating(false);
                onDeactivateAnimationEnd?.();
              }
            }, 200);
          };
        });
      });
    } else {
      // Fallback: no animation, just deactivate
      try {
        await deactivatePlayInstance({
          companyId: activeCompany?.id || "",
          playInstanceId: instance.id,
        }).unwrap();
      } catch (error) {
        console.error("Failed to deactivate play instance:", error);
      }
    }
  };

  const handleReactivate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await activatePlayInstance({
        companyId: activeCompany?.id || "",
        playInstanceId: instance.id,
      }).unwrap();
      setShowMenu(false);
    } catch (error) {
      console.error("Failed to reactivate play instance:", error);
    }
  };

  const handleCreateVariant = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onCreateVariant) {
      onCreateVariant();
    }
    setShowMenu(false);
  };

  const badgeLabel = propBadgeLabel ?? (instance.is_active ? "Activated" : "Inactive");
  const handlePrimaryAction = () => {
    if (instance.is_active) {
      // For active instances, open the sidebar to manage
      onEdit();
    } else if (badgeLabel === "Recepto Recommended") {
      // For recommended instances, open the sidebar without calling activation API
      // User can configure the instance before activating
      onEdit();
    } else {
      // For inactive (non-recommended) instances, directly reactivate via API
      const syntheticEvent = {
        stopPropagation: () => {},
      } as React.MouseEvent;
      handleReactivate(syntheticEvent);
    }
  };
  const volumeLabel = instance.volume?.trim() ? instance.volume.trim() : null;
  const budgetLabel =
    instance.daily_unlock_count != null && instance.daily_unlock_count > 0
      ? `${instance.daily_unlock_count} budget/day`
      : null;
  const variant = badgeLabel === "Recepto Recommended" ? "recommended" : instance.is_active ? "active" : "available";
  const ctaLabel = instance.is_active ? "Manage" : variant === "recommended" ? "Activate" : "Reactivate";

  // Determine variant based on badgeLabel

  const isCustomType = instance.type === "custom";

  return (
    <div className={Styles.instanceCardWrapper} ref={cardRef} style={{ opacity: isAnimating ? 0 : 1 }}>
      <PlayCard
        title={instance.title || playTitle}
        playId={instance.id}
        description={instance.description || ""}
        hypothesis={instance.hypothesis || undefined}
        qualifications_enabled={instance.qualifications_enabled}
        photo_url={instance.photo_url || playPhotoUrl}
        badgeLabel={badgeLabel}
        volumeLabel={volumeLabel}
        budgetLabel={budgetLabel}
        variant={variant}
        ctaLabel={ctaLabel}
        onPrimaryAction={handlePrimaryAction}
        onCardClick={onEdit}
        isCustomType={isCustomType}
      />
      {badgeLabel !== "Recepto Recommended" && (
        <div className={Styles.menuContainer} ref={menuRef}>
          <button
            className={Styles.menuButton}
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            title="More options"
          >
            <MoreVertical size={16} />
          </button>
          {showMenu && (
            <div className={Styles.menuDropdown}>
              {onCreateVariant && (
                <button className={Styles.menuItem} onClick={handleCreateVariant}>
                  <Copy size={14} />
                  Create Variant
                </button>
              )}
              {instance.is_active ? (
                <button className={`${Styles.menuItem} ${Styles.menuItemDanger}`} onClick={handleDeactivate}>
                  <Pause size={14} />
                  Deactivate
                </button>
              ) : (
                <button className={Styles.menuItem} onClick={handleReactivate}>
                  <Play size={14} fill="currentColor" />
                  {variant === "recommended" ? "Activate" : "Re-activate"}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PlayInstanceCard;
