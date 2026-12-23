import { describe, expect, it } from "vitest"
import { countryCodeForLocation } from "./location-country"
import { buildActorInput } from "@/services/search-service"

describe("countryCodeForLocation", () => {
  it("reads the country the location picker writes last", () => {
    expect(countryCodeForLocation("Kuala Lumpur, Federal Territory of Kuala Lumpur, Malaysia")).toBe("MY")
    expect(countryCodeForLocation("Bandar Seri Begawan, Brunei-Muara, Brunei")).toBe("BN")
    expect(countryCodeForLocation("Jakarta, Indonesia")).toBe("ID")
    expect(countryCodeForLocation("Bangi, Selangor, Malaysia 43650")).toBe("MY")
    expect(countryCodeForLocation("London, England")).toBe("GB")
    expect(countryCodeForLocation("Brunei Darussalam")).toBe("BN")
  })

  it("finds a country named at the end of free text", () => {
    expect(countryCodeForLocation("Surabaya Indonesia")).toBe("ID")
  })

  it("keeps US places and unknown places on the US default", () => {
    expect(countryCodeForLocation("Austin, Texas 78701")).toBe("US")
    expect(countryCodeForLocation("Atlanta, Georgia")).toBe("US")
    expect(countryCodeForLocation("Austin, TX")).toBe("US")
    expect(countryCodeForLocation("Miami, United States")).toBe("US")
    expect(countryCodeForLocation("Springfield")).toBe("US")
    expect(countryCodeForLocation("")).toBe("US")
    expect(countryCodeForLocation(undefined)).toBe("US")
  })
})

describe("local search actor input", () => {
  it("restricts Google Maps to the searched country", () => {
    expect(buildActorInput("LOCAL", { businessType: "dentist", location: "Kuala Lumpur, Malaysia" })).toMatchObject({
      searchTerms: ["dentist Kuala Lumpur, Malaysia"],
      country: "MY",
    })
    expect(buildActorInput("LOCAL", { businessType: "dentist", location: "Austin, Texas" })).toMatchObject({ country: "US" })
  })
})
