export const env = {
  databaseUrl: required("DATABASE_URL"),
  nextAuthSecret: required("NEXTAUTH_SECRET"),
  nextAuthUrl: process.env.NEXTAUTH_URL || "http://localhost:3001",
  appUrl: process.env.APP_URL || "http://localhost:3001",
  openAiKey: process.env.OPENAI_API_KEY || "",
  openAiModel: process.env.OPENAI_MODEL || "gpt-4.1-mini",
  aiReportMode: process.env.AI_REPORT_MODE || "auto"
};

function required(key: string) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}
