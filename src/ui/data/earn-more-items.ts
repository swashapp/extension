import { EARN_WEBSITE, DASHBOARD_PATHS, MOBILE_DOWNLOAD_LINK } from "@/paths";

export interface EarnMoreItem {
  title: string;
  subtitle: string;
  action: string;
  image: string;
  link: string;
}

export const EarnMoreItems = [
  {
    title: "Offers",
    subtitle: "Complete daily tasks, get paid.",
    action: "Open Swash Earn",
    image: "/images/misc/talk.webp",
    link: EARN_WEBSITE,
  },
  {
    title: "Ads",
    subtitle: "Get paid for seeing ads on your browser.",
    action: "Manage ads",
    image: "/images/misc/smile.webp",
    link: DASHBOARD_PATHS.earnFromAds,
  },
  {
    title: "Invite friends",
    subtitle: "Earn more by inviting your friends.",
    action: "Invite friends",
    image: "/images/misc/speaker.webp",
    link: DASHBOARD_PATHS.inviteFriends,
  },
  {
    title: "Mobile app",
    subtitle: "Earn on the go with the Swash mobile app.",
    action: "Get it on Google Play",
    image: "/images/misc/cursor.webp",
    link: MOBILE_DOWNLOAD_LINK,
  },
] as EarnMoreItem[];
