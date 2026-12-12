import { DOWN, OKAY, OVERLOADED, SLOW, STRONG, WEAK } from "./constants.js";

export default [
  {
    id: "leaked-secret",
    lens: "security",
    title: "A password on GitHub",
    roles: {
      server: { kinds: ["server"] },
      db: { kinds: ["database"] },
      vault: { kinds: ["secrets"], optional: true },
    },
    wire: ["server", "db"],
    steps: [
      {
        events: [
          {
            id: "pushed",
            highlight: { db: OVERLOADED },
            title: "15:00",
            body: "You notice that the password {server} uses for {db} was pushed to a public GitHub repo 3 hours ago.",
            options: [
              {
                id: "rotate",
                label: "Change the password now, update {server}, then check {db}'s access logs since the push",
                quality: STRONG,
                flags: ["checkedLogs"],
                outcome: "The old password stops working in 10 minutes. The logs show one unknown connection.",
                principle: "one-way-doors",
                senior: "Once a secret is public, assume it's been copied. Bots scan GitHub within minutes. Change it first, then look at what happened.",
              },
              {
                id: "delete-commit",
                label: "Remove the commit from the repo's history",
                quality: WEAK,
                outcome: "It's gone from GitHub, and the password still works for anyone who copied it.",
                principle: "one-way-doors",
                senior: "Deleting it doesn't un-leak it. The only fix is making the old password useless.",
              },
              {
                id: "private-repo",
                label: "Make the repo private",
                quality: OKAY,
                outcome: "Nobody new can see it, but anyone who already copied it still can use it.",
                principle: "one-way-doors",
                senior: "This stops new viewers, but the password has been public for 3 hours. Change it.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "unknown-access",
            requires: ["checkedLogs"],
            highlight: { db: SLOW },
            title: "15:30",
            body: "The logs show an unknown IP address connected to {db} 40 minutes after the push and read the users table.",
            options: [
              {
                id: "breach-process",
                label: "Treat it as a breach: find exactly what was read, tell affected users and the authorities if the law requires it",
                quality: STRONG,
                outcome: "Hard day, but users hear it from you, with clear advice on what to do.",
                principle: "communicate",
                senior: "A data breach usually has legal deadlines for telling people. Users forgive a company that tells them quickly much more than one they hear it about from the news.",
              },
              {
                id: "quiet-fix",
                label: "The password is changed. Keep it quiet",
                quality: WEAK,
                outcome: "Three months later the data appears for sale, with your name on it.",
                principle: "communicate",
                senior: "Hiding a breach turns a mistake into a cover-up, which is worse for users, for trust and legally.",
              },
            ],
          },
          {
            id: "prevent-leak",
            highlight: {},
            title: "Next week",
            body: "How do you stop the next secret from reaching GitHub?",
            options: [
              {
                id: "secret-store",
                label: "Keep secrets out of the code entirely, and turn on secret scanning that blocks a push containing one",
                quality: STRONG,
                outcome: "A month later the scanner blocks a teammate's push with an API key in it.",
                principle: "least-privilege",
                senior: "Secrets in code end up in history, forks and laptops. Keep them out of code, and let a tool catch mistakes.",
              },
              {
                id: "use-vault",
                needs: ["vault"],
                label: "Move every secret into {vault}, give {server} only the ones it needs, and turn on secret scanning",
                quality: STRONG,
                outcome: "Secrets are now in one place, and changing one takes a minute.",
                principle: "least-privilege",
                senior: "This is what {vault} is for: secrets live there, not in code, and each part gets only what it needs.",
              },
              {
                id: "remind-team",
                label: "Remind the team not to commit secrets",
                quality: WEAK,
                outcome: "Someone commits one in a hurry next month.",
                principle: "least-privilege",
                senior: "Everyone already knows. A tool that blocks the push works when people are tired.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "stolen-sessions",
    lens: "security",
    title: "Strangers in users' accounts",
    roles: {
      auth: { kinds: ["auth"] },
      client: { kinds: ["client", "mobile"] },
    },
    wire: ["client", "auth"],
    steps: [
      {
        events: [
          {
            id: "foreign-logins",
            highlight: { auth: DOWN, client: SLOW },
            title: "Saturday",
            body: "Users report being logged in from other countries. You find that a comment field lets people run scripts, and login tokens from {auth} are stored where any script on the page can read them.",
            options: [
              {
                id: "fix-and-revoke",
                label: "Fix the comment field, end every session so everyone logs in again, and check what the attackers did",
                quality: STRONG,
                outcome: "Attackers lose access at once. You find 12 accounts they changed.",
                principle: "one-way-doors",
                senior: "Fixing the hole doesn't take back the stolen tokens. Ending all sessions does.",
              },
              {
                id: "fix-only",
                label: "Fix the comment field",
                quality: OKAY,
                flags: ["tokensValid"],
                outcome: "No new tokens are stolen, but the stolen ones still work.",
                principle: "one-way-doors",
                senior: "Closing the door doesn't remove the people already inside.",
              },
              {
                id: "reset-reported",
                label: "Reset passwords for the users who reported it",
                quality: WEAK,
                flags: ["tokensValid"],
                outcome: "Their tokens still work, because changing a password didn't end sessions.",
                principle: "observe-first",
                senior: "Check what a password reset actually does. Here it didn't end existing sessions.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "still-inside",
            requires: ["tokensValid"],
            highlight: { auth: SLOW },
            title: "Sunday",
            body: "More reports come in: the attackers are still using stolen tokens.",
            options: [
              {
                id: "revoke-all",
                label: "End every session now and make everyone log in again",
                quality: STRONG,
                outcome: "Attackers are out within minutes.",
                principle: "one-way-doors",
                senior: "Annoying for users, but the only way to make every stolen token useless.",
              },
              {
                id: "block-countries",
                label: "Block logins from the countries in the reports",
                quality: WEAK,
                outcome: "Attackers switch to a VPN in your country.",
                principle: "least-privilege",
                senior: "Location is easy to fake. The tokens are the problem.",
              },
            ],
          },
          {
            id: "harden",
            highlight: {},
            title: "Next week",
            body: "How do you make stolen tokens less likely and less useful?",
            options: [
              {
                id: "httponly-short",
                label: "Store tokens in cookies scripts can't read, make them expire quickly, and limit which scripts can run on the page",
                quality: STRONG,
                outcome: "Even if another script hole appears, it can't read tokens, and old tokens soon expire.",
                principle: "least-privilege",
                senior: "Layers: scripts can't read the token, a stolen one soon expires, and a policy limits which scripts can run at all.",
              },
              {
                id: "audit-inputs",
                label: "Check every input field for the same bug",
                quality: OKAY,
                outcome: "You find two more holes. The tokens are still readable if a fourth appears.",
                principle: "least-privilege",
                senior: "Good, but it relies on never making the mistake again. Make the token safe even when you do.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "injection",
    lens: "security",
    title: "A strange login request",
    roles: {
      entry: { kinds: ["entry", "gateway", "server"] },
      db: { kinds: ["database"] },
      guard: { kinds: ["firewall", "ratelimiter"], optional: true },
    },
    wire: ["entry", "db"],
    steps: [
      {
        events: [
          {
            id: "odd-payload",
            highlight: { entry: OVERLOADED, db: SLOW },
            title: "03:00",
            body: "The logs show login requests where the password is an object, not text: {\"$ne\": null}. {entry} passed it straight into the {db} query, meaning 'password is not empty'. One login succeeded as an admin.",
            options: [
              {
                id: "validate-revoke",
                label: "Reject anything that isn't plain text for each field at {entry}, end the admin's sessions, and check what that login did",
                quality: STRONG,
                outcome: "The hole is closed within an hour, and you see exactly what the attacker touched.",
                principle: "least-privilege",
                senior: "Never put user input into a query without checking its type. Then assume the attacker did something, and find out what.",
              },
              {
                id: "block-ip",
                label: "Block the attacker's IP address",
                quality: WEAK,
                outcome: "They come back from another one 10 minutes later.",
                principle: "observe-first",
                senior: "The hole is in your code, not in their IP.",
              },
              {
                id: "guard-rule",
                needs: ["guard"],
                label: "Add a rule at {guard} to block requests containing '$'",
                quality: OKAY,
                outcome: "This attack stops. A slightly different one gets through next week.",
                principle: "least-privilege",
                senior: "An edge rule buys time, but the real fix is checking input types in the code that builds the query.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "what-did-they-do",
            highlight: { db: SLOW },
            title: "05:00",
            body: "The admin session exported the list of all users with their emails.",
            options: [
              {
                id: "notify",
                label: "Tell affected users what was taken and what to watch for, and report it as the law requires",
                quality: STRONG,
                outcome: "Users are warned about phishing emails before they arrive.",
                principle: "communicate",
                senior: "Users whose email leaked will get phishing emails. Warn them before the scammers reach them.",
              },
              {
                id: "monitor-only",
                label: "Watch for misuse before telling anyone",
                quality: WEAK,
                outcome: "Phishing emails using your name start two days later.",
                principle: "communicate",
                senior: "Waiting only gives attackers a head start.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "third-party-data",
    lens: "security",
    title: "Sending too much to a partner",
    roles: {
      server: { kinds: ["server", "gateway"] },
      ext: { kinds: ["external"] },
    },
    wire: ["server", "ext"],
    steps: [
      {
        events: [
          {
            id: "too-much",
            highlight: { ext: OVERLOADED },
            title: "Code review",
            body: "You notice {server} sends the whole user record to {ext}, a support chat tool: address, phone number, even the password hash. The tool only needs a name and email.",
            options: [
              {
                id: "minimise",
                label: "Change it to send only name and email, then ask {ext} to delete what they already have",
                quality: STRONG,
                outcome: "Fixed today, and {ext} confirms deletion in a week.",
                principle: "least-privilege",
                senior: "Every field you send is a field that can leak from someone else's system. Send only what is needed.",
              },
              {
                id: "trust-vendor",
                label: "Leave it. {ext} is a trusted company",
                quality: WEAK,
                flags: ["vendorBreach"],
                outcome: "Six months later {ext} is hacked.",
                principle: "least-privilege",
                senior: "Trusting a company doesn't make its systems unbreakable. Data you didn't send can't leak from them.",
              },
              {
                id: "remove-hash",
                label: "Remove just the password hash",
                quality: OKAY,
                outcome: "The worst field is gone, but addresses and phones still go.",
                principle: "least-privilege",
                senior: "Better, but start from what's needed, not from what's dangerous.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "vendor-breach",
            requires: ["vendorBreach"],
            highlight: { ext: DOWN },
            title: "Six months later",
            body: "{ext} announces a breach. Your users' addresses, phone numbers and password hashes were taken.",
            options: [
              {
                id: "force-reset",
                label: "Make every user set a new password, tell them what leaked, and change what you send to {ext}",
                quality: STRONG,
                outcome: "Painful, but users are protected and informed.",
                principle: "communicate",
                senior: "It's their breach, but your users' data. Act as if it were yours.",
              },
              {
                id: "blame-vendor",
                label: "Point users to {ext}'s announcement. It was their breach",
                quality: WEAK,
                outcome: "Users blame you anyway. You chose to send their data.",
                principle: "communicate",
                senior: "Your users trusted you, not your vendor.",
              },
            ],
          },
          {
            id: "review-all",
            highlight: {},
            title: "Next step",
            body: "If {ext} got too much, other partners might too.",
            options: [
              {
                id: "list-flows",
                label: "List every outside service, what you send each one, and remove what they don't need",
                quality: STRONG,
                outcome: "You find two more services getting more than they need, and fix them.",
                principle: "least-privilege",
                senior: "Know where your users' data goes. You can't protect flows you haven't listed.",
              },
              {
                id: "only-this",
                label: "Fix this one and move on",
                quality: WEAK,
                outcome: "The analytics tool is also getting full user records.",
                principle: "least-privilege",
                senior: "One bad flow usually means others like it.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "hacked-server",
    lens: "security",
    title: "One server is hacked",
    roles: {
      server: { kinds: ["server"] },
      db: { kinds: ["database"] },
      vault: { kinds: ["secrets"], optional: true },
    },
    wire: ["server", "db"],
    steps: [
      {
        events: [
          {
            id: "compromised",
            highlight: { server: DOWN, db: SLOW },
            title: "Tuesday",
            body: "An attacker got into {server} through an old library with a known security hole. {server} connects to {db} as an admin and holds every API key the company has.",
            options: [
              {
                id: "contain",
                label: "Take {server} off the network, change every secret it could read, and check what it accessed",
                quality: STRONG,
                outcome: "The attacker loses access, and their stolen keys stop working within the hour.",
                principle: "blast-radius",
                senior: "Contain first, then assume everything the server could reach is exposed and act accordingly.",
              },
              {
                id: "patch-restart",
                label: "Update the library and restart {server}",
                quality: WEAK,
                flags: ["keysStillValid"],
                outcome: "The hole is closed, and the attacker still has all the keys they copied.",
                principle: "one-way-doors",
                senior: "Patching stops new attacks, not the one that already happened.",
              },
              {
                id: "rebuild",
                label: "Rebuild {server} from scratch",
                quality: OKAY,
                flags: ["keysStillValid"],
                outcome: "A clean server, still using the same keys the attacker has.",
                principle: "one-way-doors",
                senior: "A clean server is good, but it still uses the stolen keys.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "keys-used",
            requires: ["keysStillValid"],
            highlight: { db: DOWN },
            title: "Wednesday",
            body: "Someone uses the old admin password to copy {db}.",
            options: [
              {
                id: "rotate-now",
                label: "Change every secret now, and treat it as a data breach",
                quality: STRONG,
                outcome: "Access stops. The breach process begins, a day later than it should have.",
                principle: "communicate",
                senior: "Late, but the right steps. A stolen key stays dangerous until it's changed.",
              },
              {
                id: "rotate-db-only",
                label: "Change only the {db} password",
                quality: OKAY,
                outcome: "{db} is safe, and the other stolen API keys are used next.",
                principle: "blast-radius",
                senior: "Every secret on that server was exposed, not just this one.",
              },
            ],
          },
          {
            id: "least-privilege-fix",
            highlight: {},
            title: "Next week",
            body: "Why did one server give away so much?",
            options: [
              {
                id: "limit-access",
                label: "Give {server} a database user with only the access it needs, and only the keys it uses",
                quality: STRONG,
                outcome: "If it's hacked again, the attacker can read one table and has two keys.",
                principle: "least-privilege",
                senior: "You can't promise a server will never be hacked. You can limit what an attacker gets when it is.",
              },
              {
                id: "vault-scoped",
                needs: ["vault"],
                label: "Have {server} get only its own secrets from {vault}, with short lifetimes, and give it a limited database user",
                quality: STRONG,
                outcome: "Stolen secrets expire within hours and only open what this server needs.",
                principle: "least-privilege",
                senior: "Secrets from {vault} that expire soon and open little make a hacked server a small problem.",
              },
              {
                id: "update-libraries",
                label: "Update libraries more often",
                quality: OKAY,
                outcome: "Fewer known holes, but the next hack still gets everything.",
                principle: "least-privilege",
                senior: "Good habit, but holes you don't know about will always exist. Limit what each part can reach.",
              },
            ],
          },
        ],
      },
    ],
  },
];
