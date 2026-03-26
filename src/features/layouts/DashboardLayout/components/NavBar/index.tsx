import Styles from "./index.module.scss";
import OraganizationBanner from "../OrganizationBanner";
import InviteUser from "./components/Invite";
import CreditSystem from "./components/CreditSystem";
import Notification from "./components/Notification";
import useClickOutside from "@app/hooks/use-click-outside";
import { Bell } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useFetchDailyMetricsQuery } from "@services/api/backend/notification";
import { useAppDispatch, useAppSelector } from "@store";
import { setLastNotificationDate } from "@store/slices/global-state";

export type Notifications = {
  id: string;
  message: string;
  timestamp: Date;
  path: string;
};

const DashboardNavBar = () => {
  const [isNotificationOpen, setIsNotificationOpen] = useState<boolean>(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const bellButtonRef = useRef<HTMLDivElement>(null);
  const { data: dailyMetrics } = useFetchDailyMetricsQuery();
  const lastNotificationDate = useAppSelector((state) => state.globalState.lastNotificationDate);
  const dispatch = useAppDispatch();

  useClickOutside(
    () => {
      setIsNotificationOpen(false);
    },
    notificationRef,
    bellButtonRef
  );

  const handleBellClick = () => {
    setIsNotificationOpen((prev) => !prev);
    dispatch(setLastNotificationDate(new Date().toISOString()));
  };

  const isNewNotification = useMemo(() => {
    if (!lastNotificationDate || lastNotificationDate.trim() === "") {
      return !!dailyMetrics?.since_date;
    }

    if (!dailyMetrics?.since_date) {
      return false;
    }

    const sinceDate = new Date(dailyMetrics.since_date).getTime();
    const lastDate = new Date(lastNotificationDate).getTime();
    const oneDayInMs = 24 * 60 * 60 * 1000;
    const dayDifference = (sinceDate - lastDate) / oneDayInMs;

    return dayDifference >= 1;
  }, [dailyMetrics, lastNotificationDate]);

  const notifications = useMemo(() => {
    if (!dailyMetrics) return [];

    const items: Notifications[] = [];
    const timestamp = dailyMetrics.since_date
      ? typeof dailyMetrics.since_date === "string"
        ? new Date(dailyMetrics.since_date)
        : dailyMetrics.since_date
      : new Date();

    // New lead unlocked by scout
    if (dailyMetrics.leads_unlocked > 0) {
      items.push({
        id: "leads_unlocked",
        message: `${dailyMetrics.leads_unlocked} new lead${dailyMetrics.leads_unlocked > 1 ? "s" : ""} unlocked by scout`,
        timestamp,
        path: "/dashboard/crm",
      });
    }

    // Manual tasks done
    if (dailyMetrics.manual_tasks_done > 0) {
      items.push({
        id: "manual_tasks",
        message: `${dailyMetrics.manual_tasks_done} manual task${dailyMetrics.manual_tasks_done > 1 ? "s" : ""} created`,
        timestamp,
        path: "/dashboard/manual-tasks",
      });
    }

    // Replies received
    if (dailyMetrics.replies_received > 0) {
      items.push({
        id: "replies_received",
        message: `${dailyMetrics.replies_received} repl${dailyMetrics.replies_received > 1 ? "ies" : "y"} received`,
        timestamp,
        path: "/dashboard/unibox",
      });
    }

    return items;
  }, [dailyMetrics]);

  return (
    <div className={Styles.dashboardNavBar}>
      <div className={Styles.dashboardNavBarRight}>
        <OraganizationBanner />
        <InviteUser />
      </div>
      <div className={Styles.dashboardNavBarRight}>
        <div className={Styles.notificationWrapper}>
          <div ref={bellButtonRef}>
            <button
              className={`${Styles.notificationBell} ${isNewNotification ? Styles.notificationBellAnimated : ""}`}
              onClick={handleBellClick}
              aria-label="Notifications"
              aria-expanded={isNotificationOpen}
            >
              <Bell size={20} />
              {isNewNotification && notifications.length > 0 ? (
                <span className={`${Styles.notificationBadge} ${Styles.notificationBadgeAnimated}`}>
                  {notifications.length}
                </span>
              ) : null}
            </button>
          </div>
          {isNotificationOpen && (
            <div ref={notificationRef} className={Styles.notificationDropdown}>
              <Notification notifications={notifications} />
            </div>
          )}
        </div>
        <CreditSystem />
      </div>
    </div>
  );
};

export default DashboardNavBar;
