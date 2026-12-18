// Picks the offer Wallet, the popup and Earn more show (ADR 0043). Pure, so
// the rule can be checked without the UI.
import { GetOffersRes } from "@/types/api/offer.type";
import { WithdrawInfoRes } from "@/types/api/withdraw.type";

export type Offer = GetOffersRes["data"][number];

export type OfferPick = {
  offer: Offer;
  label: string;
  // Set below the withdrawal minimum (state A).
  goal?: { min: number; gap: number };
};

const CATEGORIES: Record<string, string> = {
  app: "Apps",
  casino: "Casino",
  crypto: "Crypto",
  deposit: "Deposit",
  freetrial: "Free trial",
  game: "Games",
  other: "Other",
  purchase: "Purchase",
  quiz: "Quiz",
  signup: "Sign-up",
  surveys: "Surveys",
};

export function offerReward(offer: Offer): number {
  return Number(offer.amount);
}

export function offerCategory(offer: Offer): string {
  const first = offer.categories?.[0] ?? "";
  return CATEGORIES[first] ?? first.replace(/^./, (c) => c.toUpperCase());
}

// The first category as a plain singular key: "Sign-up" and "signups" are
// both "signup".
export function offerCategoryKey(offer: Offer): string {
  return (offer.categories?.[0] ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/s$/, "");
}

// The server filters by country, not device: keep offers a desktop browser
// can do and that pay a dollar amount ("Multi Reward" does not), by
// popularity.
export function usableOffers(list: Offer[]): Offer[] {
  return list
    .filter((offer) => {
      const platforms = offer.platforms ?? [];
      return (
        offerReward(offer) > 0 &&
        (platforms.length === 0 ||
          platforms.includes("desktop") ||
          platforms.includes("all"))
      );
    })
    .sort((a, b) => b.popularity - a.popularity);
}

// The first withdrawal is possible from the lowest token minimum.
export function lowestMinimum(info: WithdrawInfoRes): number {
  const mins = info.networks
    .flatMap((network) => network.tokens.map((token) => Number(token.min)))
    .filter((min) => min > 0);
  return mins.length ? Math.min(...mins) : NaN;
}

// `offers` comes from usableOffers, lead first. NaN balance or minimum
// means unknown.
export function pickOffer(
  offers: Offer[],
  balance: number,
  balanceInUSD: number,
  min: number,
): OfferPick | undefined {
  const lead = offers[0];
  if (!lead) return undefined;
  const byCategory = { offer: lead, label: offerCategory(lead) };
  if (!(balance < min)) return byCategory;

  const gap = Math.round((min - balance) * 100) / 100;
  const goal = { min, gap };
  const price = balance > 0 ? balanceInUSD / balance : NaN;
  if (!(price > 0)) return { ...byCategory, goal };

  const gapInUSD = gap * price;
  // The smallest covering reward; the sort is stable, so ties keep the more
  // popular offer.
  const covering = offers
    .filter((offer) => offerReward(offer) >= gapInUSD)
    .sort((a, b) => offerReward(a) - offerReward(b))[0];
  return covering
    ? { offer: covering, label: "Covers the rest", goal }
    : { ...byCategory, goal };
}
