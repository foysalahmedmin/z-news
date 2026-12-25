export type TLanguage = {
  name: string;
  code: string;
  flag: string;
  [key: string]: unknown;
};

export const LANGUAGES: Record<string, TLanguage> = {
  en: {
    name: "English",
    code: "en",
    flag: "/images/flags/usa.svg",
  },
  bn: {
    name: "Bangla",
    code: "bn",
    flag: "/images/flags/bn.svg",
  },
};

export const SOCIALS = [
  {
    name: "x",
    label: "এক্স (টুইটার)",
    href: "https://x.com/z-news",
    icon: "x-logo",
  },
  {
    name: "facebook",
    label: "ফেসবুক",
    href: "https://facebook.com/z-news",
    icon: "facebook",
  },
  {
    name: "instagram",
    label: "ইনস্টাগ্রাম",
    href: "https://instagram.com/z-news",
    icon: "instagram",
  },
  {
    name: "linkedin",
    label: "লিংকডইন",
    href: "https://linkedin.com/in/z-news",
    icon: "linkedin",
  },
];
