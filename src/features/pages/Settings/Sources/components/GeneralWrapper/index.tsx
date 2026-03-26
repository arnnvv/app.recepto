import { ReactNode } from "react";
import Styles from "./index.module.scss";

const GeneralWrapper = ({
  children,
  heading,
  className,
}: {
  children: ReactNode;
  heading: ReactNode;
  className?: string;
}) => {
  return (
    <div className={Styles.wrapper}>
      <div className={Styles.wrapperHeader}>
        <h3 className={Styles.wrapperHeaderTitle}>{heading}</h3>
      </div>

      <div className={[Styles.wrapperContent, className].join(" ")}>{children}</div>
    </div>
  );
};

export default GeneralWrapper;
