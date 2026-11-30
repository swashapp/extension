import { EARN_WEBSITE, DASHBOARD_PATHS, MOBILE_DOWNLOAD_LINK } from "@/paths";
import { SupportingScene } from "@/ui/components/art/supporting-art";

export interface EarnMoreItem {
  title: string;
  subtitle: string;
  action: string;
  scene: SupportingScene;
  link: string;
}

export const EarnMoreItems = [
  {
    title: "Offers",
    subtitle: "Complete daily tasks, get paid.",
    action: "Open Swash Earn",
    scene: "earn",
    link: EARN_WEBSITE,
  },
  {
    title: "Ads",
    subtitle: "Get paid for seeing ads on your browser.",
    action: "Manage ads",
    scene: "advertise",
    link: DASHBOARD_PATHS.earnFromAds,
  },
  {
    title: "Invite friends",
    subtitle: "Earn more by inviting your friends.",
    action: "Invite friends",
    scene: "friends",
    link: DASHBOARD_PATHS.inviteFriends,
  },
  {
    title: "Mobile app",
    subtitle: "Earn on the go with the Swash mobile app.",
    action: "Get it on Google Play",
    scene: "mobile",
    link: MOBILE_DOWNLOAD_LINK,
  },
] as EarnMoreItem[];
