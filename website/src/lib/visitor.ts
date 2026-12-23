export function browserName(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes("edg")) return "Edge";
  if (ua.includes("firefox") || ua.includes("fxios")) return "Firefox";
  if (ua.includes("chrome") || ua.includes("crios")) return "Chrome";
  if (ua.includes("safari")) return "Safari";
  return "something exotic";
}

export function osName(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes("iphone") || ua.includes("ipad")) return "iOS";
  if (ua.includes("android")) return "Android";
  if (ua.includes("win")) return "Windows";
  if (ua.includes("mac")) return "macOS";
  if (ua.includes("linux")) return "Linux";
  return "an unknown machine";
}

export function deviceKind(userAgent: string): "Phone" | "Tablet" | "Desktop" {
  if (/ipad|tablet|android(?!.*mobile)/i.test(userAgent)) return "Tablet";
  if (/mobile|iphone/i.test(userAgent)) return "Phone";
  return "Desktop";
}
