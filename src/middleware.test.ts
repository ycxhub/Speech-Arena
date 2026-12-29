import { middleware } from "./middleware";
import { NextRequest } from "next/server";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockGetUser = jest.fn();
const mockFrom = jest.fn();

// Mock @supabase/ssr createServerClient
jest.mock("@supabase/ssr", () => ({
  createServerClient: jest.fn(() => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

// Set required env vars
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeRequest(path: string): NextRequest {
  return new NextRequest(new URL(path, "http://localhost:3000"));
}

function getRedirectLocation(response: Response): string | null {
  const location = response.headers.get("location");
  if (!location) return null;
  try {
    return new URL(location).pathname;
  } catch {
    return location;
  }
}

function isRedirect(response: Response): boolean {
  return response.status >= 300 && response.status < 400;
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeEach(() => {
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Tests: Unauthenticated user
// ---------------------------------------------------------------------------

describe("middleware – unauthenticated user", () => {
  beforeEach(() => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
  });

  it("redirects /blind-test to /auth/sign-in", async () => {
    const res = await middleware(makeRequest("/blind-test"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/auth/sign-in");
  });

  it("redirects /my-results to /auth/sign-in", async () => {
    const res = await middleware(makeRequest("/my-results"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/auth/sign-in");
  });

  it("redirects /admin to /auth/sign-in", async () => {
    const res = await middleware(makeRequest("/admin"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/auth/sign-in");
  });

  it("redirects /admin/logs to /auth/sign-in", async () => {
    const res = await middleware(makeRequest("/admin/logs"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/auth/sign-in");
  });

  it("allows /leaderboard (public page)", async () => {
    const res = await middleware(makeRequest("/leaderboard"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /auth/sign-in (already on sign-in)", async () => {
    const res = await middleware(makeRequest("/auth/sign-in"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /auth/sign-up", async () => {
    const res = await middleware(makeRequest("/auth/sign-up"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows / (home page) for unauthenticated users", async () => {
    const res = await middleware(makeRequest("/"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });
});

// ---------------------------------------------------------------------------
// Tests: Authenticated regular user
// ---------------------------------------------------------------------------

describe("middleware – authenticated regular user", () => {
  beforeEach(() => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-123", email: "user@test.com" } },
    });
  });

  it("allows /blind-test", async () => {
    const res = await middleware(makeRequest("/blind-test"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /my-results", async () => {
    const res = await middleware(makeRequest("/my-results"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /leaderboard", async () => {
    const res = await middleware(makeRequest("/leaderboard"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("redirects /auth/sign-in to /blind-test (already signed in)", async () => {
    const res = await middleware(makeRequest("/auth/sign-in"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/blind-test");
  });

  it("redirects /auth/sign-up to /blind-test (already signed in)", async () => {
    const res = await middleware(makeRequest("/auth/sign-up"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/blind-test");
  });

  it("redirects /auth/forgot-password to /blind-test (already signed in)", async () => {
    const res = await middleware(makeRequest("/auth/forgot-password"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/blind-test");
  });

  it("does NOT redirect /auth/callback (needed for OAuth flow)", async () => {
    const res = await middleware(makeRequest("/auth/callback"));
    expect(isRedirect(res)).toBe(false);
  });

  it("does NOT redirect /auth/sign-out (needed for sign-out flow)", async () => {
    const res = await middleware(makeRequest("/auth/sign-out"));
    expect(isRedirect(res)).toBe(false);
  });

  it("redirects / to /blind-test", async () => {
    const res = await middleware(makeRequest("/"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/blind-test");
  });
});

// ---------------------------------------------------------------------------
// Tests: Authenticated admin user
// ---------------------------------------------------------------------------

describe("middleware – authenticated admin user", () => {
  beforeEach(() => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "admin-456", email: "admin@test.com" } },
    });
  });

  it("allows /admin", async () => {
    const res = await middleware(makeRequest("/admin"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /admin/logs", async () => {
    const res = await middleware(makeRequest("/admin/logs"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /admin/analytics", async () => {
    const res = await middleware(makeRequest("/admin/analytics"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /admin/providers", async () => {
    const res = await middleware(makeRequest("/admin/providers"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("allows /blind-test", async () => {
    const res = await middleware(makeRequest("/blind-test"));
    expect(isRedirect(res)).toBe(false);
    expect(res.status).toBe(200);
  });

  it("redirects /auth/sign-in to /blind-test", async () => {
    const res = await middleware(makeRequest("/auth/sign-in"));
    expect(isRedirect(res)).toBe(true);
    expect(getRedirectLocation(res)).toBe("/blind-test");
  });
});

// ---------------------------------------------------------------------------
// Tests: Admin role check
// ---------------------------------------------------------------------------

describe("middleware – admin role check", () => {
  it("leaves the /admin role check to the admin layout", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-123", email: "user@test.com" } },
    });

    const res = await middleware(makeRequest("/admin"));

    expect(isRedirect(res)).toBe(false);
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
