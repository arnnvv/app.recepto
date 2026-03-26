import React from "react";
import { useNavigate } from "react-router-dom";
import Styles from "./index.module.scss";
import ExternalLinkIcon from "@assets/icons/new/openLink.svg";
import { Notification as NotificationType } from "@app/types";
import { formatRelativeDate } from "@utils/date";

const Notification: React.FC<{ notifications: NotificationType[] }> = ({ notifications }) => {
  const navigate = useNavigate();
  if (notifications.length === 0) {
    return (
      <div className={Styles.notification}>
        <div className={Styles.notificationHeader}>
          <h2 className={Styles.notificationHeaderTitle}>Notifications</h2>
        </div>
        <div className={Styles.notificationList}>
          <div className={Styles.notificationItem}>
            <p className={Styles.notificationItemText}>No new notifications</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.notification}>
      <div className={Styles.notificationHeader}>
        <h2 className={Styles.notificationHeaderTitle}>Notifications</h2>
      </div>
      <div className={Styles.notificationList}>
        {notifications.map((notification) => (
          <div
            key={notification.id}
            className={Styles.notificationItem}
            onClick={() => notification.path && navigate(notification.path)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" && notification.path) navigate(notification.path);
            }}
          >
            <div className={Styles.notificationItemBullet}></div>
            <p className={Styles.notificationItemText}>{notification.message}</p>
            <span className={Styles.notificationItemDate}>
              {formatRelativeDate(
                notification.timestamp instanceof Date ? notification.timestamp : new Date(notification.timestamp)
              )}
            </span>
            <button
              type="button"
              className={Styles.notificationItemAction}
              onClick={(event) => {
                event.stopPropagation();
                if (notification.path) navigate(notification.path);
              }}
            >
              <span className={Styles.notificationItemActionText}>View</span>
              <img
                src={ExternalLinkIcon}
                alt=""
                aria-hidden
                className={Styles.notificationItemActionIcon}
                loading="lazy"
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Notification;
