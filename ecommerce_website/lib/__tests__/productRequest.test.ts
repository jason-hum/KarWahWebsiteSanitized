import { describe, it, expect } from "vitest";
import {
  formatProductRequestEmail,
  normalizeProductRequestPayload,
} from "../product-request";

describe("normalizeProductRequestPayload", () => {
  it("trims and normalizes optional fields", () => {
    const payload = normalizeProductRequestPayload({
      productName: "  Thai basil  ",
      quantity: " 10 kg ",
      urgency: "soon",
      notes: "  Please source weekly ",
      searchQuery: "  basil ",
    });

    expect(payload.productName).toBe("Thai basil");
    expect(payload.quantity).toBe("10 kg");
    expect(payload.urgency).toBe("soon");
    expect(payload.notes).toBe("Please source weekly");
    expect(payload.searchQuery).toBe("basil");
  });

  it("returns null for blank optional fields and invalid urgency", () => {
    const payload = normalizeProductRequestPayload({
      productName: "Nori sheets",
      quantity: " ",
      urgency: "later",
      notes: "",
      searchQuery: "",
    });

    expect(payload.quantity).toBeNull();
    expect(payload.urgency).toBeNull();
    expect(payload.notes).toBeNull();
    expect(payload.searchQuery).toBeNull();
  });

  it("rejects invalid product name lengths", () => {
    expect(() =>
      normalizeProductRequestPayload({ productName: "a" })
    ).toThrow();
  });
});

describe("formatProductRequestEmail", () => {
  it("formats the email body for scanning", () => {
    const { subject, text } = formatProductRequestEmail({
      customerName: "Acme Foods",
      customerId: "cust_123",
      userName: "Jamie",
      userEmail: "jamie@example.com",
      productName: "Ginger",
      quantity: null,
      urgency: "exploring",
      notes: null,
      searchQuery: "ginger",
      timestamp: "2024-01-01T00:00:00.000Z",
    });

    expect(subject).toBe("Product request — Acme Foods");
    expect(text).toContain("Customer: Acme Foods (cust_123)");
    expect(text).toContain("Requester: Jamie <jamie@example.com>");
    expect(text).toContain("Product: Ginger");
    expect(text).toContain("Urgency: Just exploring");
    expect(text).toContain("Time: 2024-01-01T00:00:00.000Z");
  });
});
