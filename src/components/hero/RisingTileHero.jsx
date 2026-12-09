import { useEffect, useRef } from "react";
import "./rising-tile.css";
import { createTileScene } from "./tileScene";

const SPECS = [
  { dt: "Verified quotes", dd: "Every claim" },
  { dt: "Rules-based risk", dd: "No black box" },
  { dt: "Editable brief", dd: "Yours to send" },
];

export default function RisingTileHero() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = createTileScene(canvas);
    return () => scene.dispose();
  }, []);

  return (
    <section className="rising-tile">
      {/* pointer-events-auto so mouse tracking works through the canvas */}
      <canvas ref={canvasRef} className="gl" aria-hidden="true" style={{ pointerEvents: "auto" }} />

      <div className="hero">
        <div className="hero-block hero-top">
          <div>
            <p className="eyebrow" style={{
              background: "linear-gradient(105deg, #ff780a 0%, #fff8f0 40%, #ff780a 100%)",
              backgroundSize: "200% auto",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              animation: "brand-sweep 2.8s linear infinite",
            }}>BriefReady</p>
            <p className="tagline">Turn a vague client message into a verified scope.</p>
            <p className="status on">
              <span className="dot" />
              Analysis engine active
            </p>
          </div>

          <dl className="specs">
            {SPECS.map((spec) => (
              <div key={spec.dt}>
                <dt>{spec.dt}</dt>
                <dd>{spec.dd}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero-block hero-bottom">
          <h1 className="hero-title">
            <span>Vague briefs,</span>
            <span>verified scope.</span>
          </h1>
          <a href="#intake" className="cta">
            Analyze a client message
          </a>
        </div>
      </div>
    </section>
  );
}
