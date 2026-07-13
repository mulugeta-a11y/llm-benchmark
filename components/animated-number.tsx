"use client";

import { useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  format?: (v: number) => string;
  className?: string;
}

/** Smoothly animates numeric changes (used by the cost calculator). */
export function AnimatedNumber({
  value,
  format = (v) => v.toFixed(3),
  className,
}: AnimatedNumberProps) {
  const motionValue = useMotionValue(value);
  const spring = useSpring(motionValue, {
    stiffness: 180,
    damping: 26,
    mass: 0.6,
  });
  const display = useTransform(spring, (v) => format(v));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      motionValue.jump(value);
      return;
    }
    motionValue.set(value);
  }, [value, motionValue]);

  return <motion.span className={className}>{display}</motion.span>;
}
