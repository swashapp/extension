import { describe, expect, it } from "vitest";

import { WithdrawInfoRes } from "@/types/api/withdraw.type";
import {
  Offer,
  lowestMinimum,
  offerCategoryKey,
  pickOffer,
  usableOffers,
} from "@/utils/offer.util";

function offer(
  id: number,
  amount: string,
  popularity: number,
  platforms: string[] = [],
): Offer {
  return {
    id,
    amount,
    popularity,
    platforms,
    provider: "test",
    offerId: String(id),
    offerName: "test",
    countries: [],
    description: "",
    image: "",
    devices: [],
    categories: ["signup"],
    clicks: 0,
    url: "",
  };
}

describe("offer decisions", () => {
  it("keeps paying desktop offers and sorts them by popularity", () => {
    const input = [
      offer(1, "3", 1),
      offer(2, "4", 5, ["desktop"]),
      offer(3, "5", 9, ["ios"]),
      offer(4, "0", 10),
    ];
    expect(usableOffers(input).map((item) => item.id)).toEqual([2, 1]);
    expect(input.map((item) => item.id)).toEqual([1, 2, 3, 4]);
  });

  it("chooses the least expensive offer that covers the withdrawal gap", () => {
    const list = [offer(1, "10", 10), offer(2, "2", 5), offer(3, "4", 3)];
    expect(pickOffer(list, 8, 8, 10)).toEqual({
      offer: list[1],
      label: "Covers the rest",
      goal: { min: 10, gap: 2 },
    });
    expect(pickOffer(list, 10, 10, 10)).toEqual({
      offer: list[0],
      label: "Sign-up",
    });
    expect(pickOffer([], 1, 1, 10)).toBeUndefined();
  });

  it("uses the lead offer if conversion is unknown or no offer covers the gap", () => {
    const list = [offer(1, "1", 10)];
    expect(pickOffer(list, 0, 0, 10)).toEqual({
      offer: list[0],
      label: "Sign-up",
      goal: { min: 10, gap: 10 },
    });
    expect(pickOffer(list, 5, 5, 10)?.offer).toBe(list[0]);
  });

  it("normalizes category names and finds the lowest positive minimum", () => {
    expect(
      offerCategoryKey({ ...offer(1, "1", 1), categories: ["Sign-ups"] }),
    ).toBe("signup");
    const info = {
      networks: [
        { tokens: [{ min: 5 }, { min: 0 }] },
        { tokens: [{ min: 2 }] },
      ],
    } as WithdrawInfoRes;
    expect(lowestMinimum(info)).toBe(2);
    expect(lowestMinimum({ networks: [], withdrawStates: [] })).toBeNaN();
  });
});
