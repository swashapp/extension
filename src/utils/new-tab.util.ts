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

// Each slot runs from its hour to the next slot's hour, on the local clock.
const GREETINGS = [
  { from: 0, messages: ["Hello, night owl", "Still up?", "It's getting late"] },
  { from: 5, messages: ["Good morning", "You're up early", "A fresh start"] },
  {
    from: 8,
    messages: ["Good morning", "Ready for the day?", "Have a great morning"],
  },
  {
    from: 11,
    messages: ["Good morning", "Almost noon", "Morning's nearly done"],
  },
  {
    from: 12,
    messages: ["Good afternoon", "Time for lunch?", "Halfway through the day"],
  },
  {
    from: 14,
    messages: [
      "Good afternoon",
      "Keep it going",
      "Hope your day is going well",
    ],
  },
  {
    from: 17,
    messages: ["Good evening", "Time to unwind?", "Hope you had a good day"],
  },
  { from: 21, messages: ["Good night", "Winding down?", "Have a quiet night"] },
];

// The message follows the date, so it stays the same in every tab of a slot
// and is a different one the next day.
export function greetingAt(date: Date): string {
  const hour = date.getHours();
  const slot = GREETINGS.findLastIndex(({ from }) => from <= hour);
  const day =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const { messages } = GREETINGS[slot];
  // The slot is added so that one day does not use the same column throughout.
  return messages[(day + slot) % messages.length];
}
