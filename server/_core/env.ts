export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  githubToken: process.env.GITHUB_TOKEN ?? "",
  railwayApiToken: process.env.RAILWAY_API_TOKEN ?? "",
  // V0.2.34: Multi-provider LLM keys (Claude removed, Kimi + Qwen added)
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openrouterApiKey: process.env.OPENROUTER_GLM_KEY ?? "",
  openrouterKimiKey: process.env.OPENROUTER_KIMI_KEY ?? "",
  openrouterQwenKey: process.env.OPENROUTER_QWEN_KEY ?? "",
};
