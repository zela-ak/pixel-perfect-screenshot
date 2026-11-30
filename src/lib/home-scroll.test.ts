import { expect, it } from "vitest";
import { shouldOpenShelves } from "./home-scroll";

const bottom = {
  enabled: true,
  scrollTop: 500,
  scrollHeight: 1200,
  clientHeight: 700,
  verticalIntent: 60,
};

it("opens Categories when an upward swipe or downward scroll reaches the end of home", () => {
  expect(shouldOpenShelves(bottom)).toBe(true);
  expect(shouldOpenShelves({ ...bottom, scrollTop: 300 })).toBe(false);
});

it("does not reopen Categories from a restored position or a reverse scroll", () => {
  expect(shouldOpenShelves({ ...bottom, verticalIntent: 0 })).toBe(false);
  expect(shouldOpenShelves({ ...bottom, verticalIntent: -60 })).toBe(false);
});

it("does not open Categories over a layer or outside home", () => {
  expect(shouldOpenShelves({ ...bottom, enabled: false })).toBe(false);
});
