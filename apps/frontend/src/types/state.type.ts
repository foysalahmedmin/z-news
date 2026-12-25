import type { TUser } from "./user.type";

export type TUserState = {
  token?: string;
  _id?: string;
  name?: string;
  role?: string;
  image?: string;
  email?: string;
  info?: Partial<TUser>;
  isAuthenticated?: boolean;
};

export type TPreferenceState = {
  /** "semi-dark": a light page with a dark admin sidebar. */
  theme: "light" | "dark" | "system" | "semi-dark";
  direction: "ltr" | "rtl";
  sidebar: "expanded" | "compact";
};
