import { useEffect, useRef, useState } from "react";
import "./SpecularButton.css";

/**
 * SpecularButton – Button with metallic specular highlight (like polished metal)
 * Props:
 * - size: "sm" | "md" | "lg" (default: "md")
 * - children: button content
 * - onClick: click handler
 * - disabled: disabled state
 * - className: additional CSS classes
 */
export default function SpecularButton({
  size = "md",
  children,
  onClick,
  disabled = false,
  className = "",
  type = "button",
  ...rest
}) {
  const canvasRef = useRef(null);
  const buttonRef = useRef(null);
  const animationRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  const sizeClasses = {
    sm: "px-4 py-2 text-[12px]",
    md: "px-6 py-3 text-[14px]",
    lg: "px-8 py-4 text-[16px]",
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    if (!canvas || !button) return;

    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false });
    if (!gl) {
      console.warn("WebGL2 not supported, falling back to CSS");
      return;
    }

    // Vertex shader
    const vertexShaderSource = `#version 300 es
      in vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    // Fragment shader - metallic specular reflection
    const fragmentShaderSource = `#version 300 es
      precision highp float;
      uniform vec2 u_resolution;
      uniform vec2 u_mouse;
      uniform float u_time;
      out vec4 fragColor;

      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution;
        vec2 center = vec2(0.5, 0.5);
        
        // Base orange color (copper/bronze tone)
        vec3 baseColor = vec3(1.0, 0.42, 0.21); // #ff6b35
        
        // Calculate angle from mouse position
        vec2 toMouse = u_mouse - uv;
        float dist = length(toMouse);
        float angle = atan(toMouse.y, toMouse.x);
        
        // Create sharp metallic specular highlight
        // This is the key: a narrow, intense band that follows viewing angle
        float specularAngle = angle + u_time * 0.3;
        float specular = pow(max(0.0, cos(specularAngle * 2.0 - 1.0)), 32.0);
        
        // Distance-based intensity (stronger when mouse is closer)
        float mouseDist = length(u_mouse - uv);
        float distFactor = smoothstep(1.5, 0.3, mouseDist);
        
        // Sharp specular band across the button
        float band = smoothstep(0.02, 0.0, abs(uv.x - u_mouse.x + sin(uv.y * 3.14159 + u_time) * 0.1));
        band *= smoothstep(1.0, 0.0, abs(uv.y - 0.5) * 2.0);
        
        // Combine specular effects
        float finalSpecular = max(specular * distFactor, band * 0.8);
        
        // Metallic shine color (bright white/cream)
        vec3 specularColor = vec3(1.0, 0.98, 0.95);
        
        // Edge darkening for depth
        float edgeDark = smoothstep(0.0, 0.1, uv.x) * smoothstep(0.0, 0.1, 1.0 - uv.x);
        edgeDark *= smoothstep(0.0, 0.1, uv.y) * smoothstep(0.0, 0.1, 1.0 - uv.y);
        
        // Combine base color with specular highlight
        vec3 color = baseColor * (0.85 + edgeDark * 0.15) + specularColor * finalSpecular * 2.5;
        
        fragColor = vec4(color, 1.0);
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
    if (!vertexShader || !fragmentShader) return;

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
    const timeUniformLocation = gl.getUniformLocation(program, "u_time");

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    const positions = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(positionAttributeLocation);
    gl.vertexAttribPointer(positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);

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
      gl.uniform1f(timeUniformLocation, elapsed);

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
  }, []);

  useEffect(() => {
    if (!buttonRef.current) return;

    function handleMouseMove(e) {
      const button = buttonRef.current;
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = 1 - (e.clientY - rect.top) / rect.height;
      mouseRef.current = { x: relX, y: relY };
    }

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <button
      ref={buttonRef}
      onClick={onClick}
      disabled={disabled}
      type={type}
      className={`specular-button ${sizeClasses[size]} ${disabled ? "disabled" : ""} ${className}`}
      {...rest}
    >
      <canvas ref={canvasRef} className="specular-canvas" />
      <span className="specular-content">{children}</span>
    </button>
  );
}
