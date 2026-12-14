import { SIGN_IN_PATH } from "@/constants/site";

export const signInPathFor = ({ pathname, search = "" }) =>
  `${SIGN_IN_PATH}&next=${encodeURIComponent(pathname + search)}`;

// Only same-site paths, so a crafted ?next= can't send someone off to another site after sign-in.
export const safeNextPath = (raw) =>
  raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : null;
