"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useSettings } from "@/lib/settings";
import { MAX_STAINS, prefersStill, type Signal } from "./signal";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./tube-shader";

const FRAME_MS = 1000 / 30;

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

function readTint(element: Element): [number, number, number] {
  const hex = getComputedStyle(element).getPropertyValue("--phosphor").trim().slice(1);
  const value = parseInt(hex, 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

type Props = { signal: RefObject<Signal>; running: boolean };

export default function TubeCanvas({ signal, running }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [supported, setSupported] = useState(true);
  const { phosphor, picture } = useSettings();

  useEffect(() => {
    const canvas = canvasRef.current;
    const live = signal.current;
    const gl = canvas?.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    const program = gl && !gl.isContextLost() ? buildProgram(gl) : null;
    if (!canvas || !gl || !program) {
      setSupported(false);
      return;
    }
    if (!running) return;

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const at = {
      size: uniform("size"),
      ratio: uniform("ratio"),
      time: uniform("time"),
      tint: uniform("tint"),
      worn: uniform("worn"),
      snow: uniform("snow"),
      degauss: uniform("degauss"),
      magnet: uniform("magnet"),
      stains: uniform("stains"),
    };

    const tint = readTint(canvas);
    const still = picture === "clean" || prefersStill();
    const stainData = new Float32Array(MAX_STAINS * 3);
    let width = 0;
    let height = 0;
    let ratio = 1;

    const draw = () => {
      if (!width || !height) return;
      const { snow, baseSnow, degauss, magnet, stains } = live;
      stainData.fill(0);
      stains.forEach((stain, i) => stainData.set([stain.x, stain.y, stain.strength], i * 3));
      gl.uniform2f(at.size, width, height);
      gl.uniform1f(at.ratio, ratio);
      gl.uniform1f(at.time, still ? 0 : (performance.now() / 1000) % 600);
      gl.uniform3f(at.tint, ...tint);
      gl.uniform1f(at.worn, still ? 0 : 1);
      gl.uniform1f(at.snow, Math.max(snow, baseSnow));
      gl.uniform1f(at.degauss, degauss);
      gl.uniform3f(at.magnet, magnet?.x ?? 0, magnet?.y ?? 0, magnet ? 1 : 0);
      gl.uniform3fv(at.stains, stainData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    });
    resize.observe(canvas);
    live.draw = draw;

    let request = 0;
    let last = 0;
    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      const busy = live.snow > 0 || live.degauss > 0 || live.magnet !== null;
      if (!busy && now - last < FRAME_MS - 2) return;
      last = now;
      draw();
    };
    if (!still) request = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(request);
      resize.disconnect();
      live.draw = () => {};
    };
  }, [signal, running, phosphor, picture]);

  return (
    <canvas
      ref={canvasRef}
      className={supported ? "tube-canvas" : "tube-canvas tube-canvas-plain"}
      aria-hidden="true"
    />
  );
}
