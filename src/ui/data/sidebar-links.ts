import { ComponentType, lazy } from "react";

import { DASHBOARD_PATHS } from "@/paths";
import { Any } from "@/types/any.type";
import CoinsIcon from "~/images/icons/coins.svg?react";
import DonateIcon from "~/images/icons/heart.svg?react";
import AccountIcon from "~/images/icons/id.svg?react";
import DataIcon from "~/images/icons/shield.svg?react";
import WalletIcon from "~/images/icons/wallet.svg?react";

// Each page loads when it is first opened, so opening the dashboard does not
// download every page's code. `preloadPages` fetches the rest once the first
// page has shown, so later page changes do not wait.
const loaders: (() => Promise<unknown>)[] = [];

function page<K extends string>(
  load: () => Promise<Record<K, ComponentType<Any>>>,
  name: K,
): ComponentType<Any> {
  loaders.push(load);
  return lazy(() => load().then((module) => ({ default: module[name] })));
}

export function preloadPages(): void {
  loaders.forEach((load) => load().catch(() => undefined));
}

const Data = page(() => import("@/ui/pages/data"), "Data");
const Donation = page(() => import("@/ui/pages/donation"), "Donation");
const EarnFromAds = page(
  () => import("@/ui/pages/earn-from-ads"),
  "EarnFromAds",
);
const EarnMore = page(() => import("@/ui/pages/earn-more"), "EarnMore");
const Earnings = page(() => import("@/ui/pages/earnings"), "Earnings");
const Help = page(() => import("@/ui/pages/help"), "Help");
const History = page(() => import("@/ui/pages/history"), "History");
const InviteFriends = page(
  () => import("@/ui/pages/invite-friends"),
  "InviteFriends",
);
const Profile = page(() => import("@/ui/pages/profile"), "Profile");
const Settings = page(() => import("@/ui/pages/settings"), "Settings");
const UpgradeToV3 = page(
  () => import("@/ui/pages/upgrade-to-v3"),
  "UpgradeToV3",
);

export interface SidebarLink {
  title: string;
  route: string;
  component: ComponentType<Any>;
}

export const SidebarLinks: SidebarLink[] = [
  { title: "Earnings", route: DASHBOARD_PATHS.earnings, component: Earnings },
  { title: "History", route: DASHBOARD_PATHS.history, component: History },
  { title: "Earn More", route: DASHBOARD_PATHS.earnMore, component: EarnMore },
  {
    title: "Earn From Ads",
    route: DASHBOARD_PATHS.earnFromAds,
    component: EarnFromAds,
  },
  {
    title: "Invite Friends",
    route: DASHBOARD_PATHS.inviteFriends,
    component: InviteFriends,
  },
  { title: "Donation", route: DASHBOARD_PATHS.donation, component: Donation },
  { title: "Data", route: DASHBOARD_PATHS.data, component: Data },
  { title: "Settings", route: DASHBOARD_PATHS.settings, component: Settings },
  { title: "Profile", route: DASHBOARD_PATHS.profile, component: Profile },
  { title: "Help", route: DASHBOARD_PATHS.help, component: Help },
];

export const SidebarMigrationLinks: SidebarLink[] = [
  ...SidebarLinks.map((item) => ({ ...item, component: UpgradeToV3 })),
  {
    title: "Upgrade To V3",
    route: DASHBOARD_PATHS.upgrade,
    component: UpgradeToV3,
  },
];

export interface NavPage {
  title: string;
  route: string;
}

export interface NavSection {
  title: string;
  shortTitle: string;
  icon?: ComponentType<{ className?: string }>;
  pages: NavPage[];
}

// The five tabs. The first page of a section is the one its tab opens.
export const NavSections: NavSection[] = [
  {
    title: "Wallet",
    shortTitle: "Wallet",
    icon: WalletIcon,
    pages: [
      { title: "Overview", route: DASHBOARD_PATHS.earnings },
      { title: "History", route: DASHBOARD_PATHS.history },
    ],
  },
  {
    title: "Earn more",
    shortTitle: "Earn",
    icon: CoinsIcon,
    pages: [
      { title: "Overview", route: DASHBOARD_PATHS.earnMore },
      { title: "Ads", route: DASHBOARD_PATHS.earnFromAds },
      { title: "Invite friends", route: DASHBOARD_PATHS.inviteFriends },
    ],
  },
  {
    title: "Donations",
    shortTitle: "Donate",
    icon: DonateIcon,
    pages: [{ title: "Donations", route: DASHBOARD_PATHS.donation }],
  },
  {
    title: "Your data",
    shortTitle: "Data",
    icon: DataIcon,
    pages: [{ title: "Your data", route: DASHBOARD_PATHS.data }],
  },
  {
    title: "Account",
    shortTitle: "Account",
    icon: AccountIcon,
    pages: [
      { title: "Overview", route: DASHBOARD_PATHS.settings },
      { title: "Profile", route: DASHBOARD_PATHS.profile },
    ],
  },
];

// Reached from the "?" button in the top bar, not from a tab.
export const HelpSection: NavSection = {
  title: "Help",
  shortTitle: "Help",
  pages: [{ title: "Help", route: DASHBOARD_PATHS.help }],
};

export function findNavSection(path: string): NavSection | undefined {
  return [...NavSections, HelpSection].find((section) =>
    section.pages.some((page) => page.route === path),
  );
}
