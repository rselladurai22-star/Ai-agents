import type { NextConfig } from "next";

const config: NextConfig = {
  // Runs Postgres from its own files, which bundling would move.
  serverExternalPackages: ["@electric-sql/pglite"],
};
export default config;
