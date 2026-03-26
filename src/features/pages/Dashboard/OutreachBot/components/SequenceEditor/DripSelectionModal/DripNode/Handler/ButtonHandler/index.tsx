import { Position, type HandleProps } from "@xyflow/react";
import { BaseHandle } from "../index";
import Styles from "./index.module.scss";

export function ButtonHandle({
  showButton = true,
  position = Position.Bottom,
  children,
  ...props
}: HandleProps & { showButton?: boolean }) {
  const vertical = position === Position.Top || position === Position.Bottom;

  const wrapperClassMap: Record<Position, string> = {
    [Position.Top]: Styles.buttonHandleWrapperTop,
    [Position.Bottom]: Styles.buttonHandleWrapperBottom,
    [Position.Left]: Styles.buttonHandleWrapperLeft,
    [Position.Right]: Styles.buttonHandleWrapperRight,
  };

  const wrapperClassName = wrapperClassMap[position || Position.Bottom];
  const lineClassName = vertical ? Styles.buttonHandleLineVertical : Styles.buttonHandleLineHorizontal;

  return (
    <BaseHandle position={position} id={props.id} {...props}>
      {showButton && (
        <div className={[Styles.buttonHandleWrapper, wrapperClassName].join(" ")}>
          <div className={[Styles.buttonHandleLine, lineClassName].join(" ")} />
          <div className={`${Styles.buttonHandleButton} nodrag nopan`}>{children}</div>
        </div>
      )}
    </BaseHandle>
  );
}
