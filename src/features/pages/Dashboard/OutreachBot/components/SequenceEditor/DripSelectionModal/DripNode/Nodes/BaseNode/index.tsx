import type { ComponentProps } from "react";

import Styles from "./index.module.scss";

interface BaseNodeProps extends ComponentProps<"div"> {
  /** When set, wraps content in a reveal animation with this delay (ms). Used for row-by-row cinematic reveal. */
  revealDelayMs?: number;
}

export function BaseNode({ className, revealDelayMs, ...props }: BaseNodeProps) {
  const rootClassName = [Styles.baseNode, className].filter(Boolean).join(" ");
  const content = <div className={rootClassName} tabIndex={0} {...props} />;

  if (revealDelayMs !== undefined && revealDelayMs >= 0) {
    return (
      <div className={Styles.baseNodeReveal} style={{ animationDelay: `${revealDelayMs}ms` }} aria-hidden={false}>
        {content}
      </div>
    );
  }

  return content;
}

/**
 * A container for a consistent header layout intended to be used inside the
 * `<BaseNode />` component.
 */
export function BaseNodeHeader({ className, ...props }: ComponentProps<"header">) {
  return <header {...props} className={[Styles.baseNodeHeader, className].filter(Boolean).join(" ")} />;
}

/**
 * The title text for the node. To maintain a native application feel, the title
 * text is not selectable.
 */
export function BaseNodeHeaderTitle({ className, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      data-slot="base-node-title"
      className={[Styles.baseNodeHeaderTitle, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export function BaseNodeContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="base-node-content"
      className={[Styles.baseNodeContent, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export function BaseNodeFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="base-node-footer"
      className={[Styles.baseNodeFooter, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}
