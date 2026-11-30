import { SUPPORT_URLS } from "@/paths";

export interface HelpItem {
  title: string;
  text: string;
  image: string;
  tone: "is-attn" | "is-mint" | "is-select";
  link: string;
}

export const HelpItems = [
  {
    title: "General",
    text: "What Swash is and how to get started.",
    image: "/images/misc/question.webp",
    tone: "is-attn",
    link: SUPPORT_URLS.general,
  },
  {
    title: "My Swash Account",
    text: "Sign in, backup and phone verification.",
    image: "/images/misc/person.webp",
    tone: "is-mint",
    link: SUPPORT_URLS.account,
  },
  {
    title: "Earn More",
    text: "Offers, ads, referrals and the mobile app.",
    image: "/images/misc/save.webp",
    tone: "is-select",
    link: SUPPORT_URLS.earnMore,
  },
  {
    title: "Data for Good",
    text: "How donating to charity works.",
    image: "/images/misc/flower.webp",
    tone: "is-mint",
    link: SUPPORT_URLS.dataForGood,
  },
  {
    title: "Community & Ecosystem",
    text: "The SWASH token and partners.",
    image: "/images/misc/wave-hand.webp",
    tone: "is-select",
    link: SUPPORT_URLS.ecosystem,
  },
  {
    title: "Data Privacy",
    text: "What Swash collects and your controls.",
    image: "/images/misc/shield.webp",
    tone: "is-attn",
    link: SUPPORT_URLS.privacy,
  },
] as HelpItem[];

export const HelpGuides = [
  {
    title: "How do I withdraw my earnings",
    link: SUPPORT_URLS.withdrawalHelp,
  },
  {
    title: "What are revenue-sharing referrals",
    link: SUPPORT_URLS.revenueSharing,
  },
  {
    title: "How do the monthly referrals work",
    link: SUPPORT_URLS.monthlyReferral,
  },
  {
    title: "How do Limited referrals work",
    link: SUPPORT_URLS.limitedReferral,
  },
];
