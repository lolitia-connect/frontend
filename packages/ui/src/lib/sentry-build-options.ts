export async function replayAssetHeaders() {
  return [
    {
      source: "/_next/static/:path*",
      headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
    },
  ];
}

export function sentryBuildOptions(
  project: string,
  env: NodeJS.ProcessEnv = process.env
) {
  const authToken = env.SENTRY_AUTH_TOKEN;
  const org = env.SENTRY_ORG;
  const upload = Boolean(
    env.NODE_ENV === "production" &&
      authToken &&
      org &&
      env.NEXT_PUBLIC_SENTRY_DSN &&
      (!env.CONTEXT || env.CONTEXT === "production")
  );

  if (upload && (env.NEXT_PUBLIC_USER_EMAIL || env.NEXT_PUBLIC_USER_PASSWORD)) {
    throw new Error(
      "Remove the development default login credentials before uploading Sentry source maps."
    );
  }

  return {
    org,
    project,
    authToken: upload ? authToken : undefined,
    release: {
      name: env.NEXT_PUBLIC_SENTRY_RELEASE || env.COMMIT_REF,
      create: false,
      finalize: false,
      setCommits: false as const,
    },
    sourcemaps: { disable: !upload, deleteSourcemapsAfterUpload: upload },
    sentryUrl: "https://sentry.io",
    errorHandler(error: Error) {
      console.error("[Sentry] Release or source map processing failed:", error);
      throw error;
    },
    telemetry: false,
  };
}
