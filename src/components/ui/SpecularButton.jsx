import { useEffect, useRef, useState } from "react";
import "./SpecularButton.css";

/**
 * SpecularButton – Glass button with animated light edge using WebGL2
 * Props:
 * - size: "sm" | "md" | "lg" (default: "md")
 * - radius: corner radius in pixels (default: 12)
 * - tint: base tint color (default: "#ff6b35")
 * - tintOpacity: opacity of tint overlay (default: 0.08)
 * - textColor: button text color (default: "#f5f5f5")
 * - lineColor: animated line color (default: "#ffffff")
 * - baseColor: button background color (default: "#ff6b35")
 * - intensity: line brightness multiplier (default: 1.2)
 * - followMouse: whether line follows cursor (default: true)
 * - proximity: mouse proximity detection radius in px (default: 250)
 * - children: button content
 * - onClick: click handler
 * - disabled: disabled state
 * - className: additional CSS classes
 */
export default function SpecularButton({
  size = "md",
  radius = 12,
  tint = "#ff6b35",
  tintOpacity = 0.08,
  textColor = "#f5f5f5",
  lineColor = "#ffffff",
  baseColor = "#ff6b35",
  intensity = 1.2,
  followMouse = true,
  proximity = 250,
  children,
  onClick,
  disabled = false,
  className = "",
  ...rest
}) {
  const canvasRef = useRef(null);
  const buttonRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const animationRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5, active: false });

  const sizeClasses = {
    sm: "px-3 py-1.5 text-[11.5px]",
    md: "px-4 py-2.5 text-[13px]",
    lg: "px-5 py-3 text-[14px]",
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    if (!canvas || !button) return;

    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false });
    if (!gl) return;

    // Vertex shader
    const vertexShaderSource = `#version 300 es
      in vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    // Fragment shader
    const fragmentShaderSource = `#version 300 es
      precision highp float;
      uniform vec2 u_resolution;
      uniform vec2 u_mouse;
      uniform float u_radius;
      uniform vec3 u_tint;
      uniform float u_tintOpacity;
      uniform vec3 u_lineColor;
      uniform float u_intensity;
      uniform float u_time;
      uniform bool u_active;
      out vec4 fragColor;

      float sdRoundBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }

      void main() {
        vec2 st = gl_FragCoord.xy;
        vec2 center = u_resolution * 0.5;
        vec2 p = st - center;
        vec2 size = u_resolution * 0.5 - vec2(1.0);
        
        // Rounded rectangle mask
        float d = sdRoundBox(p, size, u_radius);
        float mask = smoothstep(1.0, 0.0, d);
        
        // Glass base with subtle tint
        vec3 glassBase = mix(vec3(0.08), u_tint, u_tintOpacity);
        
        // Animated specular line
        vec2 mousePos = u_active ? u_mouse * u_resolution : vec2(u_resolution.x * 0.5, u_resolution.y * 0.3);
        vec2 toMouse = st - mousePos;
        float dist = length(toMouse);
        float angle = atan(toMouse.y, toMouse.x) + u_time * 0.5;
        
        // Create sharp, bright line
        float lineWidth = 60.0;
        float lineFalloff = 20.0;
        float line = smoothstep(lineWidth + lineFalloff, lineWidth, dist) * 
                     smoothstep(0.0, lineFalloff, dist);
        line *= (1.0 + 0.3 * sin(angle * 3.0 + u_time));
        
        // Edge highlight
        float edgeDist = abs(d);
        float edge = exp(-edgeDist * 0.5) * 0.15;
        
        // Combine
        vec3 color = glassBase + u_lineColor * line * u_intensity + vec3(edge);
        
        fragColor = vec4(color, mask * 0.95);
      }
    `;

    function createShader(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Shader compile error:", gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vertexShader = createShader(gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(gl.FRAGMENT_SHADER, fragmentShaderSource);

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program));
      return;
    }

    const positionAttributeLocation = gl.getAttribLocation(program, "a_position");
    const resolutionUniformLocation = gl.getUniformLocation(program, "u_resolution");
    const mouseUniformLocation = gl.getUniformLocation(program, "u_mouse");
    const radiusUniformLocation = gl.getUniformLocation(program, "u_radius");
    const tintUniformLocation = gl.getUniformLocation(program, "u_tint");
    const tintOpacityUniformLocation = gl.getUniformLocation(program, "u_tintOpacity");
    const lineColorUniformLocation = gl.getUniformLocation(program, "u_lineColor");
    const intensityUniformLocation = gl.getUniformLocation(program, "u_intensity");
    const timeUniformLocation = gl.getUniformLocation(program, "u_time");
    const activeUniformLocation = gl.getUniformLocation(program, "u_active");

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    const positions = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(positionAttributeLocation);
    gl.vertexAttribPointer(positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);

    // Convert hex color to RGB
    function hexToRgb(hex) {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result
        ? [parseInt(result[1], 16) / 255, parseInt(result[2], 16) / 255, parseInt(result[3], 16) / 255]
        : [1, 1, 1];
    }

    const tintRgb = hexToRgb(tint);
    const lineRgb = hexToRgb(lineColor);

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      const rect = button.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(button);

    let startTime = Date.now();

    function render() {
      const elapsed = (Date.now() - startTime) / 1000;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.uniform2f(resolutionUniformLocation, canvas.width, canvas.height);
      gl.uniform2f(mouseUniformLocation, mouseRef.current.x, mouseRef.current.y);
      gl.uniform1f(radiusUniformLocation, radius * (window.devicePixelRatio || 1));
      gl.uniform3f(tintUniformLocation, tintRgb[0], tintRgb[1], tintRgb[2]);
      gl.uniform1f(tintOpacityUniformLocation, tintOpacity);
      gl.uniform3f(lineColorUniformLocation, lineRgb[0], lineRgb[1], lineRgb[2]);
      gl.uniform1f(intensityUniformLocation, intensity);
      gl.uniform1f(timeUniformLocation, elapsed);
      gl.uniform1i(activeUniformLocation, mouseRef.current.active ? 1 : 0);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animationRef.current = requestAnimationFrame(render);
    }

    render();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      resizeObserver.disconnect();
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteBuffer(positionBuffer);
      gl.deleteVertexArray(vao);
    };
  }, [radius, tint, tintOpacity, lineColor, intensity]);

  useEffect(() => {
    if (!followMouse || !buttonRef.current) return;

    function handleMouseMove(e) {
      const button = buttonRef.current;
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distX = e.clientX - centerX;
      const distY = e.clientY - centerY;
      const distance = Math.sqrt(distX * distX + distY * distY);

      if (distance < proximity) {
        const relX = (e.clientX - rect.left) / rect.width;
        const relY = 1 - (e.clientY - rect.top) / rect.height;
        mouseRef.current = { x: relX, y: relY, active: true };
      } else {
        mouseRef.current.active = false;
      }
    }

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [followMouse, proximity]);

  return (
    <button
      ref={buttonRef}
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        mouseRef.current.active = false;
      }}
      className={`specular-button ${sizeClasses[size]} ${isHovered ? "hovered" : ""} ${disabled ? "disabled" : ""} ${className}`}
      style={{
        "--base-color": baseColor,
        "--text-color": textColor,
        "--radius": `${radius}px`,
      }}
      {...rest}
    >
      <canvas ref={canvasRef} className="specular-canvas" />
      <span className="specular-content">{children}</span>
    </button>
  );
}
