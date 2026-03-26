import Styles from "./index.module.scss";

const NotificationStatus = ({ type }: { type: string }) => {
  const message = function getMessage(type: string) {
    switch (type) {
      case "replied":
        return "Reply Received";
      case "processing":
        return "Processing";
      default:
        return "";
    }
  };

  return (
    <>
      {message(type) && (
        <div className={[Styles.notificationStatus, Styles[type]].join(" ")}>
          <span className={Styles.notificationStatusText}>{message(type)}</span>
        </div>
      )}
    </>
  );
};

export default NotificationStatus;
