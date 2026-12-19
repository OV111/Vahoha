export const PROFILE_CERTIFICATES_COPY = {
  title: "Certificates",
  subtitle: "Proof you earned by passing a capstone. Anyone with the link can verify it.",
  loading: "Loading your certificates…",
  errorTitle: "Couldn't load your certificates",
  retry: "Try again",
  view: "View",
  revoked: "Revoked",
  issued: (date) => `Issued ${date}`,
  empty: {
    title: "No certificates yet",
    body: "Finish a capstone and pass its defense. The certificate shows up here.",
    to: "/capstone",
    cta: "Open capstones",
  },
};
