/** Platforms people may connect right now (set NEXT_PUBLIC_SOCIAL_PLATFORMS=YOUTUBE,INSTAGRAM,FACEBOOK to enable more). */
export const ENABLED_PLATFORMS = (process.env.NEXT_PUBLIC_SOCIAL_PLATFORMS ?? "YOUTUBE").split(",").map((p) => p.trim().toUpperCase()).filter(Boolean);
