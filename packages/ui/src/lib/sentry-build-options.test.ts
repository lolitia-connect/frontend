import { describe, expect, it, vi } from "vitest";
import { sentryBuildOptions } from "./sentry-build-options";

const project = "lolitia-connect-user";
const production = {
  COMMIT_REF: "commit-sha",
  CONTEXT: "production",
  NEXT_PUBLIC_SENTRY_DSN: "https://public@example.test/123",
  NODE_ENV: "production",
  SENTRY_AUTH_TOKEN: "test-upload-token",
  SENTRY_ORG: "test-org",
};

describe("Sentry source map uploads", () => {
  it("routes production uploads to the app project and removes browser maps", () => {
    expect(sentryBuildOptions(project, production)).toMatchObject({
      authToken: production.SENTRY_AUTH_TOKEN,
      org: production.SENTRY_ORG,
      project,
      release: { name: production.COMMIT_REF },
      sentryUrl: "https://sentry.io",
      sourcemaps: { disable: false, deleteSourcemapsAfterUpload: true },
    });
  });

  it("logs and rethrows the original Sentry build error", () => {
    const error = new Error("Sentry request failed: 403");
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      expect(() =>
        sentryBuildOptions(project, production).errorHandler(error)
      ).toThrow(error);
      expect(logError).toHaveBeenCalledWith(
        "[Sentry] Release or source map processing failed:",
        error
      );
    } finally {
      logError.mockRestore();
    }
  });

  it.each([
    { SENTRY_AUTH_TOKEN: undefined },
    { SENTRY_ORG: undefined },
    { NEXT_PUBLIC_SENTRY_DSN: undefined },
    { CONTEXT: "deploy-preview" },
    { NODE_ENV: "development" },
  ])("disables map generation and uploads with %j", (override) => {
    const options = sentryBuildOptions(project, { ...production, ...override });
    expect(options.authToken).toBeUndefined();
    expect(options.sourcemaps.disable).toBe(true);
  });

  it("blocks uploads before test credentials can enter build artifacts", () => {
    expect(() =>
      sentryBuildOptions(project, {
        ...production,
        NEXT_PUBLIC_USER_PASSWORD: "test-password",
      })
    ).toThrow("Remove the development default login credentials");
  });
});
