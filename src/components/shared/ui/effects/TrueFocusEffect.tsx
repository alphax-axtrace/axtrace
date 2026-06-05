// src/components/shared/ui/effects/TrueFocusEffect.tsx

"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

interface TrueFocusProps {
  sentence?: string;
  separator?: string;
  manualMode?: boolean;
  blurAmount?: number;
  textColor?: string;
  activeTextColor?: string;
  borderColor?: string;
  glowColor?: string;
  animationDuration?: number;
  pauseBetweenAnimations?: number;
  className?: string;
}

interface FocusRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const TrueFocus: React.FC<TrueFocusProps> = ({
  sentence = "Loading Scheduler...",
  separator = " ",
  manualMode = false,
  blurAmount = 2,
  textColor = "#234B67",
  activeTextColor = "#0AA8A8",
  borderColor = "#0AA8A8",
  glowColor = "rgba(10, 168, 168, 0.45)",
  animationDuration = 0.55,
  pauseBetweenAnimations = 0.8,
  className = "",
}) => {
  const words = sentence.split(separator);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [lastActiveIndex, setLastActiveIndex] = useState<number | null>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [focusRect, setFocusRect] = useState<FocusRect>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });

  useEffect(() => {
    if (manualMode || words.length <= 1) return;

    const interval = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % words.length);
    }, (animationDuration + pauseBetweenAnimations) * 1000);

    return () => window.clearInterval(interval);
  }, [manualMode, animationDuration, pauseBetweenAnimations, words.length]);

  useEffect(() => {
    const activeWord = wordRefs.current[currentIndex];
    const container = containerRef.current;

    if (!activeWord || !container) return;

    const updateFocusRect = () => {
      const parentRect = container.getBoundingClientRect();
      const activeRect = activeWord.getBoundingClientRect();

      setFocusRect({
        x: activeRect.left - parentRect.left,
        y: activeRect.top - parentRect.top,
        width: activeRect.width,
        height: activeRect.height,
      });
    };

    updateFocusRect();

    window.addEventListener("resize", updateFocusRect);
    return () => window.removeEventListener("resize", updateFocusRect);
  }, [currentIndex, words.length]);

  const handleMouseEnter = (index: number) => {
    if (!manualMode) return;

    setLastActiveIndex(index);
    setCurrentIndex(index);
  };

  const handleMouseLeave = () => {
    if (!manualMode) return;

    setCurrentIndex(lastActiveIndex ?? 0);
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-wrap items-center justify-center gap-4 ${className}`}
      style={{ outline: "none", userSelect: "none" }}
    >
      {words.map((word, index) => {
        const isActive = index === currentIndex;

        return (
          <span
            key={`${word}-${index}`}
            ref={(el) => {
              wordRefs.current[index] = el;
            }}
            className="relative cursor-pointer text-[3rem] font-black tracking-tight"
            style={{
              color: isActive ? activeTextColor : textColor,
              filter: isActive ? "blur(0px)" : `blur(${blurAmount}px)`,
              opacity: isActive ? 1 : 0.72,
              transition: `filter ${animationDuration}s ease, color ${animationDuration}s ease, opacity ${animationDuration}s ease`,
              outline: "none",
              userSelect: "none",
            }}
            onMouseEnter={() => handleMouseEnter(index)}
            onMouseLeave={handleMouseLeave}
          >
            {word}
          </span>
        );
      })}

      <motion.div
        className="pointer-events-none absolute left-0 top-0 box-border border-0"
        animate={{
          x: focusRect.x,
          y: focusRect.y,
          width: focusRect.width,
          height: focusRect.height,
          opacity: currentIndex >= 0 ? 1 : 0,
        }}
        transition={{
          duration: animationDuration,
          ease: "easeInOut",
        }}
        style={
          {
            "--border-color": borderColor,
            "--glow-color": glowColor,
          } as React.CSSProperties
        }
      >
        {["top-left", "top-right", "bottom-left", "bottom-right"].map((pos) => (
          <span
            key={pos}
            className={[
              "absolute h-4 w-4 rounded-[3px] border-[3px]",
              pos === "top-left" && "left-[-10px] top-[-10px] border-b-0 border-r-0",
              pos === "top-right" && "right-[-10px] top-[-10px] border-b-0 border-l-0",
              pos === "bottom-left" && "bottom-[-10px] left-[-10px] border-r-0 border-t-0",
              pos === "bottom-right" && "bottom-[-10px] right-[-10px] border-l-0 border-t-0",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{
              borderColor: "var(--border-color)",
              filter:
                "drop-shadow(0 0 4px var(--border-color)) drop-shadow(0 0 10px var(--glow-color))",
            }}
          />
        ))}
      </motion.div>
    </div>
  );
};

export default TrueFocus;