import { HTMLProps, useEffect, useRef } from "react";
import Styles from "./index.module.scss";

const IndeterminateCheckbox = ({
  indeterminate,
  className = "",
  ...rest
}: { indeterminate?: boolean } & HTMLProps<HTMLInputElement>) => {
  const ref = useRef<HTMLInputElement>(null!);

  useEffect(() => {
    if (typeof indeterminate === "boolean") {
      ref.current.indeterminate = !rest.checked && indeterminate;
    }
  }, [ref, indeterminate, rest.checked]);

  return (
    <label className={[Styles.indeterminateCheckboxContainer, className].join(" ")}>
      <input type="checkbox" ref={ref} className={Styles.indeterminateCheckboxInput} {...rest} />
      <span className={Styles.indeterminateCheckboxInputCheckmark} />
    </label>
  );
};

export default IndeterminateCheckbox;
