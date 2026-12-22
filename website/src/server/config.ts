export type StudioConfig = { databaseUrl: string; password: string; secret: string; timeZone: string };

const MIN_SECRET_LENGTH = 32;
const MIN_PASSWORD_LENGTH = 12;

export function readConfig(env: Record<string, string | undefined>): StudioConfig | null {
  const { DATABASE_URL, STUDIO_PASSWORD, STUDIO_SECRET, STUDIO_TIME_ZONE } = env;
  if (!DATABASE_URL || !STUDIO_PASSWORD || !STUDIO_SECRET) return null;
  if (STUDIO_PASSWORD.length < MIN_PASSWORD_LENGTH || STUDIO_SECRET.length < MIN_SECRET_LENGTH) {
    console.error(
      `Studio is off: STUDIO_PASSWORD needs ${MIN_PASSWORD_LENGTH}+ characters and STUDIO_SECRET ${MIN_SECRET_LENGTH}+`,
    );
    return null;
  }
  return {
    databaseUrl: DATABASE_URL,
    password: STUDIO_PASSWORD,
    secret: STUDIO_SECRET,
    timeZone: STUDIO_TIME_ZONE || "America/Chicago",
  };
}

let config: StudioConfig | null | undefined;

export function studioConfig(): StudioConfig | null {
  if (config === undefined) config = readConfig(process.env);
  return config;
}
