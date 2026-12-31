export type StudioConfig = {
  databaseUrl: string;
  password: string;
  secret: string;
  timeZone: string;
  apiToken: string | null;
};

const MIN_SECRET_LENGTH = 32;
const MIN_PASSWORD_LENGTH = 12;
const MIN_API_TOKEN_LENGTH = 32;

export function readConfig(env: Record<string, string | undefined>): StudioConfig | null {
  const { DATABASE_URL, STUDIO_PASSWORD, STUDIO_SECRET, STUDIO_TIME_ZONE, STUDIO_API_TOKEN } = env;
  if (!DATABASE_URL || !STUDIO_PASSWORD || !STUDIO_SECRET) return null;
  if (STUDIO_PASSWORD.length < MIN_PASSWORD_LENGTH || STUDIO_SECRET.length < MIN_SECRET_LENGTH) {
    console.error(
      `Studio is off: STUDIO_PASSWORD needs ${MIN_PASSWORD_LENGTH}+ characters and STUDIO_SECRET ${MIN_SECRET_LENGTH}+`,
    );
    return null;
  }
  const apiToken = STUDIO_API_TOKEN && STUDIO_API_TOKEN.length >= MIN_API_TOKEN_LENGTH ? STUDIO_API_TOKEN : null;
  if (STUDIO_API_TOKEN && !apiToken) console.error(`Studio API is off: STUDIO_API_TOKEN needs ${MIN_API_TOKEN_LENGTH}+ characters`);
  return {
    databaseUrl: DATABASE_URL,
    password: STUDIO_PASSWORD,
    secret: STUDIO_SECRET,
    timeZone: STUDIO_TIME_ZONE || "America/Chicago",
    apiToken,
  };
}

let config: StudioConfig | null | undefined;

export function studioConfig(): StudioConfig | null {
  if (config === undefined) config = readConfig(process.env);
  return config;
}
