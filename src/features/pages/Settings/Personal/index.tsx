import { useFetchUserQuery } from "@services/api";
import PersonalInfo from "../Sources/components/PersonalInfo";
import Styles from "./index.module.scss";

const PersonalSettings = () => {
  const { data: user } = useFetchUserQuery();

  return (
    <div className={Styles.personalSettings}>
      <div className={Styles.pageHeader}>
        <h1>Personal Information</h1>
        <p>Manage your personal details and account information.</p>
      </div>

      <div className={Styles.contentWrapper}>
        <PersonalInfo
          name={user?.name || ""}
          email={user?.email || ""}
          role={user?.role || ""}
          contact={user?.contact}
        />
      </div>
    </div>
  );
};

export default PersonalSettings;
