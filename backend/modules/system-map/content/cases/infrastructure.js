import { DOWN, OKAY, OVERLOADED, SLOW, STRONG, WEAK } from "./constants.js";

export default [
  {
    id: "bad-deploy",
    lens: "infrastructure",
    title: "A deploy breaks production",
    roles: {
      cicd: { kinds: ["cicd"] },
      runtime: { kinds: ["container", "cluster"] },
      mon: { kinds: ["monitoring"], optional: true },
    },
    wire: ["cicd", "runtime"],
    steps: [
      {
        events: [
          {
            id: "errors-after-deploy",
            highlight: { runtime: DOWN },
            title: "17:05, Friday",
            body: "{cicd} deployed a new version to {runtime} at 17:00. Since then, 30% of requests fail.",
            options: [
              {
                id: "rollback",
                label: "Roll back to the previous version through {cicd}, then find the cause",
                quality: STRONG,
                outcome: "Errors stop in 3 minutes. You find the bug on Monday morning, calmly.",
                principle: "one-way-doors",
                senior: "When a deploy breaks things, undo it first. Debugging while users fail is slow and stressful.",
              },
              {
                id: "fix-forward",
                label: "Find the bug and deploy a fix",
                quality: OKAY,
                flags: ["longOutage"],
                outcome: "You find it in 40 minutes. 40 minutes of failed requests.",
                principle: "blast-radius",
                senior: "Fixing forward can work for tiny, obvious bugs. For 30% errors, roll back first.",
              },
              {
                id: "restart-pods",
                label: "Restart {runtime}",
                quality: WEAK,
                flags: ["longOutage"],
                outcome: "The same broken version starts again.",
                principle: "observe-first",
                senior: "It started failing exactly when the new version went out. Restarting runs the same code.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "long-outage",
            requires: ["longOutage"],
            highlight: { runtime: SLOW },
            title: "18:00",
            body: "It's fixed, but users were failing for close to an hour. Your manager asks why rollback wasn't used.",
            options: [
              {
                id: "honest-review",
                label: "Explain honestly and agree: roll back first, debug second, from now on",
                quality: STRONG,
                outcome: "The team adds 'roll back first' to the incident checklist.",
                principle: "communicate",
                senior: "A short, blame-free review turns a bad evening into a better process.",
              },
              {
                id: "defend",
                label: "Explain that you were close to the fix the whole time",
                quality: WEAK,
                outcome: "Nothing changes, and the next incident goes the same way.",
                principle: "communicate",
                senior: "Defending the choice stops the team from learning from it.",
              },
            ],
          },
          {
            id: "safer-deploys",
            highlight: {},
            title: "Monday",
            body: "How do you make the next bad deploy smaller?",
            options: [
              {
                id: "canary",
                label: "Deploy to a small share of {runtime} first, compare error rates, and roll back automatically if they rise",
                quality: STRONG,
                outcome: "The next bad deploy fails for 2% of users for 2 minutes, then rolls back by itself.",
                principle: "blast-radius",
                senior: "Release to a few first, compare, then to everyone. A bad version then hurts a few people briefly.",
              },
              {
                id: "mon-gate",
                needs: ["mon"],
                label: "Have {cicd} check {mon} after each step of the rollout and stop if errors rise",
                quality: STRONG,
                outcome: "{mon} stops the next bad rollout at 5%.",
                principle: "blast-radius",
                senior: "Connecting {mon} to the deploy turns your alerts into an automatic brake.",
              },
              {
                id: "no-friday",
                label: "No deploys on Fridays",
                quality: OKAY,
                outcome: "Fewer weekend incidents, same size when they happen.",
                principle: "good-enough",
                senior: "A reasonable habit, but it doesn't make any deploy safer.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "dns-move",
    lens: "infrastructure",
    title: "Half the users go to the old server",
    roles: {
      dns: { kinds: ["dns"] },
      edge: { kinds: ["loadbalancer", "cdn", "gateway"] },
    },
    wire: ["dns", "edge"],
    steps: [
      {
        events: [
          {
            id: "split-traffic",
            highlight: { dns: SLOW, edge: SLOW },
            title: "Moving day",
            body: "You moved to new servers behind {edge}, changed the address in {dns}, and shut down the old servers. But the old address was set to be cached for 24 hours, so half of users still go to the old, now dead servers.",
            options: [
              {
                id: "old-back-on",
                label: "Turn the old servers back on and have them forward everything to the new ones until the 24 hours pass",
                quality: STRONG,
                outcome: "Everyone works again within 15 minutes, whichever address they have.",
                principle: "blast-radius",
                senior: "You can't make the internet forget a cached address faster. Make the old address work until it expires.",
              },
              {
                id: "lower-ttl-now",
                label: "Lower the cache time in {dns} to 1 minute",
                quality: WEAK,
                outcome: "Nothing changes for today. The new setting only applies after the old 24 hours expire.",
                principle: "observe-first",
                senior: "The 24 hours were already handed out. Changing it now only helps next time.",
              },
              {
                id: "tell-users-flush",
                label: "Tell users to clear their DNS cache",
                quality: WEAK,
                outcome: "Almost nobody knows how. Many caches are at their internet provider anyway.",
                principle: "communicate",
                senior: "Most of the caching happens at internet providers, out of users' reach.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "next-move",
            highlight: {},
            title: "Next move",
            body: "You'll move again next year. How?",
            options: [
              {
                id: "lower-ttl-ahead",
                label: "Lower the cache time a few days before, keep old and new running together, switch, then shut down the old ones after it's quiet",
                quality: STRONG,
                outcome: "The next move takes 5 minutes and nobody notices.",
                principle: "one-way-doors",
                senior: "Lower the cache time early, so the switch spreads quickly. Keep the old servers until nothing reaches them.",
              },
              {
                id: "night-switch",
                label: "Do the same, but at night",
                quality: OKAY,
                outcome: "Fewer users notice. Those who do still can't reach you for a day.",
                principle: "good-enough",
                senior: "A quieter time reduces the damage but not the 24-hour cache.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "sick-instance",
    lens: "infrastructure",
    title: "One copy keeps failing",
    roles: {
      lb: { kinds: ["loadbalancer"] },
      runtime: { kinds: ["container", "cluster"] },
      db: { kinds: ["database"], optional: true },
    },
    wire: ["lb", "runtime"],
    steps: [
      {
        events: [
          {
            id: "one-bad",
            highlight: { runtime: SLOW },
            title: "Tuesday",
            body: "1 of 4 copies in {runtime} has a full disk and returns errors on every request. {lb} keeps sending it a quarter of the traffic, because its health check only asks 'is the process running?'",
            options: [
              {
                id: "real-health-check",
                label: "Remove that copy now, and change the health check to do a small real request",
                quality: STRONG,
                flags: ["realCheck"],
                outcome: "Errors stop at once. Next time {lb} will remove a sick copy by itself.",
                principle: "observe-first",
                senior: "'The process is running' isn't the same as 'it works'. A health check should test the thing users need.",
              },
              {
                id: "restart-copy",
                label: "Restart that copy",
                quality: OKAY,
                outcome: "It's fine for today. Next week another copy fills its disk and the same thing happens.",
                principle: "observe-first",
                senior: "Fixes this copy, but {lb} still can't tell a working copy from a broken one.",
              },
              {
                id: "add-copies",
                label: "Add more copies so the bad one gets less traffic",
                quality: WEAK,
                outcome: "Errors drop from 25% to 20%.",
                principle: "observe-first",
                senior: "The broken copy still gets its share. Remove it.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "check-too-deep",
            requires: ["realCheck"],
            highlight: { lb: DOWN, runtime: DOWN, db: SLOW },
            title: "The next week",
            body: "Your new health check also checks the database. The database has a slow minute, every copy fails its health check, and {lb} removes all of them. The whole site goes down.",
            options: [
              {
                id: "split-checks",
                label: "Health check only what's inside each copy. Watch shared parts like the database separately",
                quality: STRONG,
                outcome: "The next slow database minute makes some pages slow, but the site stays up.",
                principle: "blast-radius",
                senior: "If a shared part is in every copy's health check, its problem takes every copy out at once. Check each copy's own health only.",
              },
              {
                id: "remove-check",
                label: "Go back to the old 'is it running' check",
                quality: WEAK,
                outcome: "Next full disk, the same old problem.",
                principle: "observe-first",
                senior: "The idea was right, the check was too broad. Narrow it, don't drop it.",
              },
            ],
          },
          {
            id: "disk-fix",
            highlight: {},
            title: "Root cause",
            body: "Why did the disk fill up? Logs were written to it and never cleaned up.",
            options: [
              {
                id: "logs-out",
                label: "Send logs out of the copies and alert when any disk is over 80% full",
                quality: STRONG,
                outcome: "Disks stay empty, and you'll hear long before one fills.",
                principle: "observe-first",
                senior: "Fix the cause (logs piling up) and watch the symptom (disk space), so the next cause is caught early too.",
              },
              {
                id: "bigger-disk",
                label: "Give each copy a bigger disk",
                quality: OKAY,
                outcome: "It fills more slowly, and still fills.",
                principle: "cost-now-vs-later",
                senior: "A bigger disk only delays it.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "registry-down",
    lens: "infrastructure",
    title: "Can't start new copies",
    roles: {
      registry: { kinds: ["registry"] },
      cluster: { kinds: ["cluster", "container"] },
    },
    wire: ["registry", "cluster"],
    steps: [
      {
        events: [
          {
            id: "cant-pull",
            highlight: { registry: DOWN, cluster: OVERLOADED },
            title: "Peak hour",
            body: "Traffic doubles. {cluster} tries to start more copies, but {registry}, where the app images are stored, is down. No new copies can start, and the running ones are overloaded.",
            options: [
              {
                id: "shed-and-cache",
                label: "Turn off heavy features to reduce load on the copies you have, and look for a copy of the image already on a machine",
                quality: STRONG,
                outcome: "The site stays up with fewer features. Two machines have the image, and you start copies there.",
                principle: "blast-radius",
                senior: "When you can't add capacity, reduce demand. Then look for what still works.",
              },
              {
                id: "wait-registry",
                label: "Wait for {registry} to come back",
                quality: OKAY,
                outcome: "It's back in 40 minutes. The site is slow and erroring the whole time.",
                principle: "blast-radius",
                senior: "Waiting is out of your control. Reducing load is in it.",
              },
              {
                id: "restart-nodes",
                label: "Restart the overloaded copies",
                quality: WEAK,
                outcome: "They can't start again, because starting needs the image from {registry}.",
                principle: "observe-first",
                senior: "Restarting needs the very thing that's down. You just lost the copies you had.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "registry-redundancy",
            highlight: {},
            title: "Next week",
            body: "How do you keep {registry} from blocking you again?",
            options: [
              {
                id: "mirror",
                label: "Keep a copy of the images in a second place, and keep the current image on every machine",
                quality: STRONG,
                outcome: "The next outage of {registry} goes unnoticed.",
                principle: "blast-radius",
                senior: "Anything you need in order to recover (like the images) must not depend on one place.",
              },
              {
                id: "pay-registry",
                label: "Upgrade to a paid plan with better uptime",
                quality: OKAY,
                outcome: "Fewer outages, still one place to fail.",
                principle: "cost-now-vs-later",
                senior: "Better uptime helps, but it's still one point of failure.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "config-drift",
    lens: "infrastructure",
    title: "Works in staging, fails in production",
    roles: {
      cicd: { kinds: ["cicd"] },
      runtime: { kinds: ["container", "cluster"] },
      client: { kinds: ["client"], optional: true },
    },
    wire: ["cicd", "runtime"],
    steps: [
      {
        events: [
          {
            id: "prod-only-failure",
            highlight: { runtime: DOWN },
            title: "Release day",
            body: "The new version passed every test in staging. {cicd} deploys it to {runtime} in production, and it crashes on start: 'PAYMENT_URL is not set'. Someone set it by hand in staging months ago.",
            options: [
              {
                id: "rollback-then-config",
                label: "Roll back, add the setting to the deploy config for every environment, then deploy again",
                quality: STRONG,
                outcome: "Production is back in minutes and the next deploy works.",
                principle: "one-way-doors",
                senior: "Roll back first. Then put the setting in the config, where every environment gets it.",
              },
              {
                id: "set-by-hand",
                label: "Set PAYMENT_URL by hand in production",
                quality: OKAY,
                flags: ["handConfig"],
                outcome: "It starts. Now both environments have a setting nobody wrote down.",
                principle: "one-way-doors",
                senior: "It works now, and adds to the drift that caused this.",
              },
              {
                id: "debug-live",
                label: "Debug in production to find the problem",
                quality: WEAK,
                outcome: "Production is down while you debug.",
                principle: "blast-radius",
                senior: "The error message already says what's wrong. Roll back and fix it calmly.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "next-missing",
            requires: ["handConfig"],
            highlight: { runtime: DOWN },
            title: "A month later",
            body: "A new region is set up from the deploy config. It crashes on start: PAYMENT_URL is missing again.",
            options: [
              {
                id: "config-as-code",
                label: "Put every setting in the deploy config and fail the deploy if one is missing",
                quality: STRONG,
                outcome: "No more settings that only exist on one machine.",
                principle: "safe-to-repeat",
                senior: "If a setting isn't in the config, it doesn't exist for the next environment.",
              },
              {
                id: "set-again",
                label: "Set it by hand in the new region too",
                quality: WEAK,
                outcome: "Three environments now depend on a setting nobody wrote down.",
                principle: "safe-to-repeat",
                senior: "Each manual fix makes the next one more likely.",
              },
            ],
          },
          {
            id: "find-drift",
            highlight: {},
            title: "Next week",
            body: "Are there other differences between staging and production?",
            options: [
              {
                id: "diff-envs",
                label: "Compare the settings of both environments, move every difference into the config, and check for new differences on each deploy",
                quality: STRONG,
                outcome: "You find 4 more hand-made differences and remove them.",
                principle: "observe-first",
                senior: "Where there's one hand-made difference, there are usually more. Find them all, then stop new ones.",
              },
              {
                id: "only-this-one",
                label: "This one's fixed. Move on",
                quality: WEAK,
                outcome: "Another hand-made setting breaks the next release.",
                principle: "observe-first",
                senior: "One difference found by a crash means there are more waiting.",
              },
            ],
          },
        ],
      },
    ],
  },
];
