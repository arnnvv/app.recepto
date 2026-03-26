import RippleLogo from "@assets/icons/recepto-logo-full.svg";
import Styles from "./index.module.scss";

const CenterContentLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className={Styles.centerContentLayout}>
      <header className={Styles.centerContentLayoutHeader}>
        <img className={Styles.centerContentLayoutHeaderLogo} src={RippleLogo} alt="Recepto AI" />
      </header>
      <main className={Styles.centerContentLayoutContent}>{children}</main>

      <footer className={Styles.centerContentLayoutCopyright}>
        <div className={Styles.centerContentLayoutCopyrightTitle}>
          Copyright © 2026 Recepto AI | All Rights Reserved
        </div>
      </footer>
    </div>
  );
};

export default CenterContentLayout;
