import { Link } from "@tanstack/react-router";
import SpecularButton from "@/components/ui/SpecularButton";
import "./NotFound.css";

export function NotFound({ children }) {
  return (
    <div className="not-found-container">
      <div className="not-found-content">
        {/* Animated 4-block logo */}
        <div className="animated-logo">
          <div className="logo-block block-tl"></div>
          <div className="logo-block block-tr"></div>
          <div className="logo-block block-bl"></div>
          <div className="logo-block block-br"></div>
        </div>

        <h1 className="not-found-title">404</h1>
        <p className="not-found-message">
          {children ?? "The page you are looking for does not exist."}
        </p>

        <div className="not-found-actions">
          <SpecularButton
            size="lg"
            radius={18}
            tint="#ff6b35"
            tintOpacity={0.08}
            textColor="#f5f5f5"
            lineColor="#ffffff"
            baseColor="#ff6b35"
            intensity={1.2}
            followMouse
            proximity={250}
            onClick={() => window.history.back()}
          >
            Go back
          </SpecularButton>
          <Link to="/">
            <SpecularButton
              size="lg"
              radius={18}
              tint="#ff6b35"
              tintOpacity={0.08}
              textColor="#f5f5f5"
              lineColor="#ffffff"
              baseColor="#ff6b35"
              intensity={1.2}
              followMouse
              proximity={250}
            >
              Return Home
            </SpecularButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
