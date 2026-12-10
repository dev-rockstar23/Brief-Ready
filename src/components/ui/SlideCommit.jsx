import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, animate } from "motion/react";
import { CheckCircle } from "lucide-react";
import "./SlideCommit.css";

/**
 * SlideCommit – Slide-to-open interaction component
 * Props:
 * - label: Text shown before slide (default: "Slide to open")
 * - doneLabel: Text shown after completion (default: "Opened")
 * - onCommit: Callback fired when slide completes
 * - isActive: Whether this slide is currently active
 * - disabled: Disabled state
 * - className: Additional CSS classes
 * - autoResetDelay: Time in ms before auto-reset (default: 4000)
 */
export default function SlideCommit({
  label = "Slide to open",
  doneLabel = "Opened",
  onCommit,
  isActive = false,
  disabled = false,
  className = "",
  autoResetDelay = 4000,
}) {
  const constraintsRef = useRef(null);
  const dragX = useMotionValue(0);
  const trackWidthRef = useRef(0);
  const [localActive, setLocalActive] = useState(false);
  const autoResetTimerRef = useRef(null);

  // Handle isActive prop changes
  useEffect(() => {
    if (isActive) {
      setLocalActive(true);
      if (trackWidthRef.current > 0) {
        // Snap to end when activated
        animate(dragX, trackWidthRef.current, {
          type: "spring",
          stiffness: 400,
          damping: 30,
        });
      }
    } else {
      // Reset animation when deactivated
      setLocalActive(false);
      animate(dragX, 0, {
        type: "spring",
        stiffness: 400,
        damping: 30,
      });
    }
  }, [isActive, dragX]);

  // Auto-reset after delay when locally activated
  useEffect(() => {
    if (localActive && isActive && autoResetDelay > 0) {
      // Clear any existing timer
      if (autoResetTimerRef.current) {
        clearTimeout(autoResetTimerRef.current);
      }
      
      // Set new timer for auto-reset
      autoResetTimerRef.current = setTimeout(() => {
        setLocalActive(false);
        // The component that controls isActive will reset it
      }, autoResetDelay);
    }

    return () => {
      if (autoResetTimerRef.current) {
        clearTimeout(autoResetTimerRef.current);
      }
    };
  }, [localActive, isActive, autoResetDelay]);

  const handleDragStart = () => {
    if (constraintsRef.current) {
      const width = constraintsRef.current.offsetWidth;
      trackWidthRef.current = width - 44; // 44px is handle width (medium size)
    }
  };

  const handleDragEnd = () => {
    const current = dragX.get();
    const threshold = trackWidthRef.current * 0.75; // 75% threshold

    if (current >= threshold && !isActive) {
      // Complete the action
      animate(dragX, trackWidthRef.current, {
        type: "spring",
        stiffness: 400,
        damping: 30,
      });
      if (onCommit) {
        setTimeout(() => onCommit(), 200);
      }
    } else if (!isActive) {
      // Reset
      animate(dragX, 0, {
        type: "spring",
        stiffness: 400,
        damping: 30,
      });
    }
  };

  const progress = useTransform(dragX, [0, trackWidthRef.current || 100], [0, 1]);
  const opacity = useTransform(progress, [0, 0.5, 1], [1, 0.5, 0]);
  const doneOpacity = useTransform(progress, [0.7, 1], [0, 1]);

  return (
    <div
      className={`slide-commit ${isActive ? "done" : ""} ${disabled ? "disabled" : ""} ${className}`}
    >
      <div ref={constraintsRef} className="slide-commit-track">
        {/* Label */}
        <motion.div className="slide-commit-label" style={{ opacity }}>
          {label}
        </motion.div>

        {/* Done label */}
        <motion.div className="slide-commit-done-label" style={{ opacity: doneOpacity }}>
          <CheckCircle className="slide-commit-check-icon" />
          {doneLabel}
        </motion.div>

        {/* Draggable handle - always visible */}
        <motion.div
          className="slide-commit-handle"
          drag={disabled || isActive ? false : "x"}
          dragConstraints={constraintsRef}
          dragElastic={0}
          dragMomentum={false}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          style={{ x: dragX }}
        >
          <svg className="slide-commit-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </motion.div>
      </div>
    </div>
  );
}
