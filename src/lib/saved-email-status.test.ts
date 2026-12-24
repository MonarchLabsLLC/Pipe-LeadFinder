import { expect, it } from "vitest"
import { savedEmailStatus } from "./email-status"

it("saves a treg email as Possible until someone verifies it", () => {
  expect(savedEmailStatus("a@b.co", { workEmailSource: { via: "treg", email: "a@b.co" } })).toBe("POTENTIAL")
  expect(savedEmailStatus("a@b.co", { workEmailSource: { via: "apollo" } })).toBe("FOUND")
  expect(savedEmailStatus("a@b.co", null)).toBe("FOUND")
  expect(savedEmailStatus(null, {})).toBe("NOT_FOUND")
})
