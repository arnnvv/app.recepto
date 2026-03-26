import type { ComponentProps } from "react";
import { Handle, type HandleProps } from "@xyflow/react";
import Styles from "./index.module.scss";

export type BaseHandleProps = HandleProps;

export function BaseHandle({ className, children, ...props }: ComponentProps<typeof Handle>) {
  return (
    <Handle {...props} className={[Styles.baseHandle, className].filter(Boolean).join(" ")}>
      {children}
    </Handle>
  );
}
