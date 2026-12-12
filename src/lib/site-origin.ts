/** Public origin of the WebSide app itself (used for sitemap, robots and social cards). */
export const siteOrigin = (): string => (process.env.NEXT_PUBLIC_APP_ORIGIN || "https://web-side.pages.dev").replace(/\/+$/, "");
