import type { CSSProperties, ElementType, ReactNode } from "react";
import styles from "./SeesawText.module.css";

type SeesawTextProps = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  angle?: number;
  zoom?: number;
  duration?: number;
};

export default function SeesawText({
  children,
  as: Tag = "span",
  className = "",
  angle = 2,
  zoom = 0.025,
  duration = 4.8,
}: SeesawTextProps) {
  const style = {
    "--seesaw-angle": `${angle}deg`,
    "--seesaw-scale-min": String(1 - zoom),
    "--seesaw-scale-max": String(1 + zoom),
    "--seesaw-duration": `${duration}s`,
  } as CSSProperties;

  return (
    <Tag className={`${styles.seesaw} ${className}`} style={style}>
      {children}
    </Tag>
  );
}
