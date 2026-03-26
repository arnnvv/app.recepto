import styles from "./index.module.scss";
import { Zap } from "lucide-react";

interface TagProps {
  text: string;
  hasIcon?: boolean;
  distribution?: {
    type: "avatar" | "initials";
    value: string;
  };
}

const Tag = ({ text, hasIcon, distribution }: TagProps) => {
  return (
    <div className={styles.tag}>
      {text}
      {hasIcon && <Zap size={14} />}
      {distribution &&
        (distribution.type === "avatar" ? (
          <img src={distribution.value} alt="avatar" className={styles.avatar} />
        ) : (
          <span className={styles.initials}>{distribution.value}</span>
        ))}
    </div>
  );
};

export default Tag;
