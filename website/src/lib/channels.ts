export type Channel = { number: number; name: string; path: string };

export const CHANNELS: Channel[] = [
  { number: 1, name: "Home", path: "/" },
  { number: 2, name: "About", path: "/about" },
  { number: 3, name: "Experience", path: "/experience" },
  { number: 4, name: "Projects", path: "/projects" },
  { number: 5, name: "Blog", path: "/blog" },
  { number: 6, name: "Shell", path: "/shell" },
  { number: 7, name: "Coop cam", path: "/coop" },
];

export function channelForPath(path: string): Channel | null {
  return (
    CHANNELS.find((channel) =>
      channel.path === "/"
        ? path === "/"
        : path === channel.path || path.startsWith(`${channel.path}/`),
    ) ?? null
  );
}

export function stepChannel(from: Channel | null, step: 1 | -1): Channel {
  if (!from) return CHANNELS[0];
  const index = CHANNELS.indexOf(from) + step;
  return CHANNELS[(index + CHANNELS.length) % CHANNELS.length];
}

export const OFF_AIR_ROUTES = [["recruiter"], ["v"], ["studio", "videos"]];

export const isOffAir = (segments: string[]) =>
  OFF_AIR_ROUTES.some((route) => route.every((segment, index) => segments[index] === segment));
