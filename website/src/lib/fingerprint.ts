import type { BrowserSignals } from "./signal-report";

function graphicsCard(): string {
  const gl = document.createElement("canvas").getContext("webgl");
  if (!gl) return "";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}

function drawing(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 40;
  const context = canvas.getContext("2d");
  if (!context) return "";
  context.font = "16px Arial";
  context.fillStyle = "#2a78d6";
  context.fillRect(100, 4, 60, 24);
  context.fillStyle = "rgba(217, 89, 38, 0.7)";
  context.fillText("Bella & 3 hens \u{1F414}", 4, 24);
  return canvas.toDataURL();
}

export async function readBrowser(): Promise<{ fingerprint: string; signals: BrowserSignals }> {
  const renderer = graphicsCard();
  const traits = [
    navigator.userAgent,
    navigator.languages.join(),
    navigator.hardwareConcurrency,
    navigator.maxTouchPoints,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    [screen.width, screen.height].sort((a, b) => a - b).join("x"),
    screen.colorDepth,
    renderer,
    drawing(),
  ];
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(traits.join("|")));
  return {
    fingerprint: Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join(""),
    signals: {
      webdriver: navigator.webdriver === true,
      noLanguages: navigator.languages.length === 0,
      softwareRenderer: /swiftshader|llvmpipe|software/i.test(renderer),
      noWindow: window.outerWidth === 0 || window.outerHeight === 0,
    },
  };
}
