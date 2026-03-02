import { describe, expect, it } from "vitest";

import { filterProducts, paginateProducts } from "@/lib/products/cache";

const products = [
  {
    item_number: "A100",
    item_description: "Soy Sauce",
    desc_en: "Soy Sauce",
    desc_fr: "Sauce soja",
    desc_zh: "酱油",
    brand_en: "Dragon",
    brand_fr: "Dragon FR",
    brand_zh: "Dragon ZH",
    category_en: "Sauces",
  },
  {
    item_number: "B200",
    item_description: "Rice Vinegar",
    desc_en: "Rice Vinegar",
    desc_fr: "Vinaigre de riz",
    desc_zh: "米醋",
    brand_en: "Pearl",
    brand_fr: "Pearl FR",
    brand_zh: "Pearl ZH",
    category_en: "Vinegar",
  },
] as never[];

describe("product cache helpers", () => {
  it("filters by search term across multilingual fields", () => {
    const zhResults = filterProducts(products, { q: "酱油" });
    const numberResults = filterProducts(products, { q: "b200" });

    expect(zhResults).toHaveLength(1);
    expect(zhResults[0].item_number).toBe("A100");
    expect(numberResults).toHaveLength(1);
    expect(numberResults[0].item_number).toBe("B200");
  });

  it("filters by category and brand when provided", () => {
    const categoryResults = filterProducts(products, { category: "Sauces" });
    const brandResults = filterProducts(products, { brand: "Pearl" });
    const allResults = filterProducts(products, { category: "all", brand: "all" });

    expect(categoryResults).toHaveLength(1);
    expect(categoryResults[0].item_number).toBe("A100");

    expect(brandResults).toHaveLength(1);
    expect(brandResults[0].item_number).toBe("B200");

    expect(allResults).toHaveLength(2);
  });

  it("paginates in-memory with safe page floor", () => {
    expect(paginateProducts([1, 2, 3, 4, 5], 1, 2)).toEqual({
      items: [1, 2],
      total: 5,
    });

    expect(paginateProducts([1, 2, 3, 4, 5], 3, 2)).toEqual({
      items: [5],
      total: 5,
    });

    // page <= 0 should behave like page 1
    expect(paginateProducts([1, 2, 3], 0, 2)).toEqual({
      items: [1, 2],
      total: 3,
    });
  });
});
