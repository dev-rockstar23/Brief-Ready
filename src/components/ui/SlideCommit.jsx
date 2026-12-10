import { useRef, useState } from "react";
import { motion, useMotionValue, useTransform, animate } from "motion/react";
import { CheckCircle } from "lucide-react";
import "./SlideCommit.css";

/**
 * SlideCommit – Slide-to-confirm interaction component
 * Props:
 * - label: Text shown before slide (default: "Slide to pay")
 * - doneLabel: Text shown after completion (default: "Paid")
 * - successColor: Color for completed state (default: "#22c55e")
 * - onCommit: Callback fired when slide completes
 * - disabled: Disabled state
 * - className: Additional CSS classes
 */
export default function SlideCommit({
  label = "Slide to pay",
  doneLabel = "Paid",
  successColor = "#22c55e",
  onCommit,
  disabled = false,
  className = "",
}) {
  const [isDone, setIsDone] = useState(false);
  const constraintsRef = useRef(null);
  const dragX = useMotionValue(0);
  const [trackWidth, setTrackWidth] = useState(0);

  const handleDragStart = () => {
    if (constraintsRef.current) {
      const width = constraintsRef.current.offsetWidth;
      setTrackWidth(width - 56); // 56px is handle width
    }
  };

  const handleDragEnd = () => {
    const current = dragX.get();
    const threshold = trackWidth * 0.8;

    if (current >= threshold && !isDone) {
      // Complete the action
      animate(dragX, trackWidth, {
        type: "spring",
        stiffness: 400,
        damping: 30,
      });
      setIsDone(true);
      if (onCommit) {
        setTimeout(() => onCommit(), 300);
      }
    } else if (!isDone) {
      // Reset
      animate(dragX, 0, {
        type: "spring",
        stiffness: 400,
        damping: 30,
      });
    }
  };

  const progress = useTransform(dragX, [0, trackWidth], [0, 1]);
  const opacity = useTransform(progress, [0, 0.5, 1], [1, 0.5, 0]);
  const doneOpacity = useTransform(progress, [0.7, 1], [0, 1]);
  const scale = useTransform(progress, [0, 0.5, 1], [1, 1.05, 1]);

  const reset = () => {
    setIsDone(false);
    animate(dragX, 0, {
      type: "spring",
      stiffness: 400,
      damping: 30,
    });
  };

  return (
    <div
      className={`slide-commit ${isDone ? "done" : ""} ${disabled ? "disabled" : ""} ${className}`}
      style={{
        "--success-color": successColor,
      }}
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

        {/* Draggable handle */}
        {!isDone && (
          <motion.div
            className="slide-commit-handle"
            drag={disabled ? false : "x"}
            dragConstraints={constraintsRef}
            dragElastic={0}
            dragMomentum={false}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            style={{ x: dragX, scale }}
          >
            <svg className="slide-commit-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </motion.div>
        )}
      </div>

      {/* Reset button (only shows when done) */}
      {isDone && (
        <button onClick={reset} className="slide-commit-reset" type="button">
          Reset
        </button>
      )}
    </div>
  );
}
