export type AddReferralLinkReq = {
  title: string;
  referral_share: number;
  is_default: boolean;
};

export type DefaultReferralLinkReq = {
  referral_id: string;
};

export type ReferralLinkRes = {
  id: string;
  title: string;
  code: string;
  referral_share: number;
  registrations: number;
  is_default: boolean;
};

export type ReferralSummaryRes = {
  registrations: number;
  default_link?: ReferralLinkRes;
};
