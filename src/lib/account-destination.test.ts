import { describe, expect, it } from "vitest";

import { accountDestination } from "./account-destination";

describe("account destination", () => {
  it("sends an administrator to the admin panel", () => {
    expect(accountDestination(true)).toBe("/admin");
  });

  it("sends a regular account to the same public library", () => {
    expect(accountDestination(false)).toBe("/");
  });
});