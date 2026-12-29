import { NewTabSite } from "@/types/new-tab.type";

// `ids` in order, with `from` moved to the place of `to`.
export function moveId(ids: number[], from: number, to: number): number[] {
  const order = ids.filter((id) => id !== from);
  order.splice(ids.indexOf(to), 0, from);
  return order;
}

// Puts the site saved under `from` in the place of the one under `to`. The
// used places stay the same, so the first free one does not change.
export function moveSite(
  sites: Record<number, NewTabSite>,
  from: number,
  to: number,
): Record<number, NewTabSite> {
  if (!(from in sites) || !(to in sites)) return sites;
  const ids = Object.keys(sites).map(Number);
  const order = moveId(ids, from, to);
  return Object.fromEntries(ids.map((id, place) => [id, sites[order[place]]]));
}
