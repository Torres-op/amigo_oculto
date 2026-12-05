import type { CSSProperties, ElementType, ReactNode } from "react";
import styles from "./SeesawText.module.css";

type SeesawTextProps = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  angle?: number;
  zoom?: number;
  duration?: number;
  cycles?: number;
};

export default function SeesawText({
  children,
  as: Tag = "span",
  className = "",
  angle = 2,
  zoom = 0.025,
  duration = 4.8,
  cycles = 3,
}: SeesawTextProps) {
  const endless = !Number.isFinite(cycles);
  const style = {
    "--seesaw-angle": `${angle}deg`,
    "--seesaw-scale-min": String(1 - zoom),
    "--seesaw-scale-max": String(1 + zoom),
    "--seesaw-duration": `${duration}s`,
    ...(endless ? {} : { "--seesaw-cycles": String(Math.max(0, cycles)) }),
  } as CSSProperties;

  return (
    <Tag
      className={`${styles.seesaw} ${endless ? styles.endless : ""} ${className}`}
      style={style}
    >
      {children}
    </Tag>
  );
}
