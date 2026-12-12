import { DOWN, OKAY, OVERLOADED, SLOW, STRONG, WEAK } from "./constants.js";

export default [
  {
    id: "primary-fails",
    lens: "data-storage",
    title: "The primary goes down",
    roles: {
      primary: { kinds: ["primary"] },
      replica: { kinds: ["replica"] },
    },
    wire: ["primary", "replica"],
    steps: [
      {
        events: [
          {
            id: "primary-down",
            highlight: { primary: DOWN, replica: SLOW },
            title: "02:00, Sunday",
            body: "{primary} stops responding. {replica} is running but is 40 seconds behind. Nothing can be written until one of them accepts writes.",
            options: [
              {
                id: "promote",
                label: "Promote {replica} to be the new primary, accept that up to 40 seconds of writes may be lost, and note the time",
                quality: STRONG,
                outcome: "Writes work again in 5 minutes. You know exactly which 40 seconds to check later.",
                principle: "one-way-doors",
                senior: "Some loss is the price of being back quickly. The important part is knowing how much and exactly when, so you can check it afterwards.",
              },
              {
                id: "wait-primary",
                label: "Wait for {primary} to come back, so nothing is lost",
                quality: OKAY,
                outcome: "Nothing is lost, but the app can't save anything for 3 hours.",
                principle: "cost-now-vs-later",
                senior: "Sometimes waiting is right, but you should decide in advance how long an outage is acceptable compared with how much data loss is.",
              },
              {
                id: "promote-keep-old",
                label: "Promote {replica}, and let {primary} rejoin as it is when it comes back",
                quality: WEAK,
                flags: ["splitBrain"],
                outcome: "Writes work again quickly. An hour later {primary} comes back, and it still thinks it's the primary.",
                principle: "one-way-doors",
                senior: "Two parts that both think they are the primary will both accept writes. Make sure the old one can't come back as primary before promoting a new one.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "split-brain",
            requires: ["splitBrain"],
            highlight: { primary: OVERLOADED, replica: OVERLOADED },
            title: "03:10",
            body: "{primary} came back and some app servers wrote to it. Now there are two different versions of the last hour of data.",
            options: [
              {
                id: "fence-merge",
                label: "Stop all writes to the old {primary} now, then compare the two copies and merge the differences by hand",
                quality: STRONG,
                outcome: "It takes the day, but every order is kept.",
                principle: "one-way-doors",
                senior: "Stop the split from growing first. Merging by hand is slow, but deleting either side loses real customer data.",
              },
              {
                id: "keep-newer",
                label: "Keep whichever copy has more data and delete the other",
                quality: WEAK,
                outcome: "Quick, and 200 orders vanish.",
                principle: "one-way-doors",
                senior: "Both copies have real writes. Deleting one deletes real customers' work.",
              },
            ],
          },
          {
            id: "after-failover",
            highlight: {},
            title: "Monday",
            body: "Things are running. Your manager asks: 'How much data can we lose, and how long can we be down?' Nobody has an answer.",
            options: [
              {
                id: "targets-drill",
                label: "Agree on targets (lose at most 1 minute, be back within 15) and practise a failover every month",
                quality: STRONG,
                outcome: "The next drill finds that the failover script was broken. You fix it while nothing is on fire.",
                principle: "test-recovery",
                senior: "These targets have names, RPO (how much data you can lose) and RTO (how long you can be down). Write them down, then prove them with drills.",
              },
              {
                id: "document",
                label: "Write down today's steps for next time",
                quality: OKAY,
                outcome: "Useful notes, but nobody knows if they still work in six months.",
                principle: "test-recovery",
                senior: "Notes are good. Notes that were never tried are a guess.",
              },
              {
                id: "it-worked",
                label: "'It worked this time, so we're fine.'",
                quality: WEAK,
                outcome: "The next failover happens on a day it doesn't work.",
                principle: "test-recovery",
                senior: "One lucky night tells you nothing about the next one.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "replica-lag",
    lens: "data-storage",
    title: "Users see their old data",
    roles: {
      primary: { kinds: ["primary"] },
      replica: { kinds: ["replica"] },
      app: { kinds: ["server"], optional: true },
    },
    wire: ["primary", "replica"],
    steps: [
      {
        events: [
          {
            id: "stale-profile",
            highlight: { replica: SLOW },
            title: "Tuesday",
            body: "Users change their profile, refresh, and see the old version. All reads go to {replica}, which is up to 5 seconds behind {primary}.",
            options: [
              {
                id: "read-your-writes",
                label: "For a few seconds after a user saves something, read that user's data from {primary}",
                quality: STRONG,
                outcome: "Users always see their own changes, and {primary} barely notices the extra reads.",
                principle: "good-enough",
                senior: "Most people only care about seeing their own changes immediately. Send just those reads to the primary (read-your-writes).",
              },
              {
                id: "all-primary",
                label: "Send all reads to {primary}",
                quality: OKAY,
                flags: ["primaryLoad"],
                outcome: "Profiles are always current, and {primary} now handles all the traffic.",
                principle: "blast-radius",
                senior: "It fixes the symptom, but the replica was there to share the load. Now one part does everything.",
              },
              {
                id: "tell-wait",
                label: "Add 'changes may take a few seconds to appear'",
                quality: WEAK,
                outcome: "Users still think saving failed and save again.",
                principle: "good-enough",
                senior: "A note doesn't change the experience. People trust what they see.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "primary-overloaded",
            requires: ["primaryLoad"],
            highlight: { primary: OVERLOADED, replica: SLOW },
            title: "Friday evening",
            body: "With every read on {primary}, it reaches 90% CPU at peak time and saving gets slow for everyone.",
            options: [
              {
                id: "split-reads",
                label: "Send reads back to {replica}, except a user's own reads just after they save",
                quality: STRONG,
                outcome: "{primary} drops to 40% and users still see their own changes.",
                principle: "blast-radius",
                senior: "Only some reads need the very latest data. Find them and leave the rest on the replica.",
              },
              {
                id: "bigger-primary",
                label: "Upgrade {primary}",
                quality: OKAY,
                outcome: "It holds, at twice the cost.",
                principle: "cost-now-vs-later",
                senior: "Paying works, but you already have a replica sitting idle.",
              },
            ],
          },
          {
            id: "night-lag",
            highlight: { replica: SLOW },
            title: "Two weeks later",
            body: "During the nightly backup, {replica} falls 10 minutes behind. Reports run at night show yesterday's numbers.",
            options: [
              {
                id: "lag-alert",
                label: "Alert when {replica} is more than 30 seconds behind, and send reads to {primary} while it is",
                quality: STRONG,
                outcome: "The next lag is noticed in a minute and users never see old data.",
                principle: "observe-first",
                senior: "Lag is normal. Not knowing about lag is the problem. Watch it and decide what to do when it grows.",
              },
              {
                id: "move-backup",
                label: "Move the backup to a different time",
                quality: OKAY,
                outcome: "The reports are fine, until something else causes lag.",
                principle: "observe-first",
                senior: "This fixes one cause. Without a lag alert, you'll find the next one the same way.",
              },
              {
                id: "ignore-lag",
                label: "It's only at night. Leave it",
                quality: WEAK,
                outcome: "Finance makes a decision on yesterday's numbers.",
                principle: "observe-first",
                senior: "Somebody always uses the data at the 'unimportant' time.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "restore-from-backup",
    lens: "data-storage",
    title: "Restoring after a mistake",
    roles: {
      primary: { kinds: ["primary"] },
      backup: { kinds: ["backup"] },
    },
    wire: ["primary", "backup"],
    steps: [
      {
        events: [
          {
            id: "bad-delete",
            highlight: { primary: DOWN },
            title: "16:00, Thursday",
            body: "A developer ran a delete without a filter on {primary}, and the orders table is empty. The last copy in {backup} is from 03:00 this morning.",
            options: [
              {
                id: "restore-aside",
                label: "Restore {backup} into a separate database, then copy only the orders table back into {primary}",
                quality: STRONG,
                outcome: "Orders up to 03:00 are back in 30 minutes, and everything else written since then is untouched.",
                principle: "blast-radius",
                senior: "Restoring over production would throw away 13 hours of other writes. Restore next to it and copy back only what was lost.",
              },
              {
                id: "restore-over",
                label: "Restore {backup} over {primary}",
                quality: OKAY,
                flags: ["lostDay"],
                outcome: "Orders are back, and so is everything else, as it was at 03:00.",
                principle: "blast-radius",
                senior: "It brings orders back, but replaces everything written since 03:00 too: new users, payments, changes.",
              },
              {
                id: "rebuild-orders",
                label: "Rebuild orders from the payment provider's records",
                quality: WEAK,
                outcome: "Two days of work, and orders that weren't paid yet are gone for good.",
                principle: "test-recovery",
                senior: "You have a backup. This is exactly what it's for.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "lost-day",
            requires: ["lostDay"],
            highlight: { primary: SLOW },
            title: "17:00",
            body: "Customers who signed up or paid today can't find their accounts or orders. Everything after 03:00 is gone.",
            options: [
              {
                id: "recover-gap",
                label: "Get today's payments from the payment provider and new signups from the logs, and add them back",
                quality: STRONG,
                outcome: "By midnight almost everything is back. You email the few you couldn't recover.",
                principle: "communicate",
                senior: "Other systems often hold a copy of what you lost. Use them, and be honest with anyone you can't help.",
              },
              {
                id: "ask-signup-again",
                label: "Ask today's users to sign up and order again",
                quality: WEAK,
                outcome: "Many don't come back.",
                principle: "communicate",
                senior: "Asking customers to redo your mistake loses most of them.",
              },
            ],
          },
          {
            id: "prevent-delete",
            highlight: {},
            title: "Friday",
            body: "Everything is back. How do you make this smaller next time?",
            options: [
              {
                id: "pitr-access",
                label: "Turn on point-in-time recovery, test a restore every month, and remove direct write access to {primary} for everyday work",
                quality: STRONG,
                outcome: "Next time you can restore to one minute before a mistake, and fewer people can make one.",
                principle: "test-recovery",
                senior: "Point-in-time recovery shrinks the loss to seconds. Monthly restore tests prove it works. Less write access makes it rarer.",
              },
              {
                id: "more-backups",
                label: "Take backups every hour",
                quality: OKAY,
                outcome: "Losses are smaller, but nobody has checked that the backups restore.",
                principle: "test-recovery",
                senior: "More backups help only if they work. Test restoring them.",
              },
              {
                id: "be-careful",
                label: "Tell everyone to be more careful",
                quality: WEAK,
                outcome: "It happens again in four months.",
                principle: "least-privilege",
                senior: "People make mistakes. Limit who can make this one, and make it easy to undo.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "migration-locks",
    lens: "data-storage",
    title: "A migration freezes the app",
    roles: {
      migration: { kinds: ["migration"] },
      primary: { kinds: ["primary"] },
    },
    wire: ["migration", "primary"],
    steps: [
      {
        events: [
          {
            id: "locked-table",
            highlight: { migration: OVERLOADED, primary: DOWN },
            title: "11:00, Wednesday",
            body: "{migration} adds a column with a default value to the orders table on {primary}. The table has 50 million rows. It's locked, and every checkout is waiting.",
            options: [
              {
                id: "cancel",
                label: "Cancel the migration so the lock is released",
                quality: STRONG,
                outcome: "Checkout works again within a minute. The column can wait.",
                principle: "one-way-doors",
                senior: "The migration is the change you can undo. Take it back and plan a safer one.",
              },
              {
                id: "wait-migration",
                label: "Let it finish. It must be nearly done",
                quality: OKAY,
                flags: ["longLock"],
                outcome: "It takes another 40 minutes. Checkout is down the whole time.",
                principle: "observe-first",
                senior: "'Nearly done' is a guess. You could have checked its progress, or cancelled.",
              },
              {
                id: "restart-primary",
                label: "Restart {primary}",
                quality: WEAK,
                flags: ["longLock"],
                outcome: "After the restart the database spends 20 minutes undoing the half-done migration, still locked.",
                principle: "observe-first",
                senior: "A restart doesn't skip the work. The database has to undo what was done before it can open the table.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "long-lock",
            requires: ["longLock"],
            highlight: { primary: SLOW },
            title: "12:00",
            body: "Checkout was down for most of an hour. Some users abandoned their carts, and some were charged without an order being saved.",
            options: [
              {
                id: "reconcile-orders",
                label: "Match the hour's payments with saved orders, fix the gaps and email the affected customers",
                quality: STRONG,
                outcome: "Every charged customer gets their order or a refund today.",
                principle: "communicate",
                senior: "When money and orders disagree, check them against each other and tell the people affected.",
              },
              {
                id: "move-on",
                label: "It's working now. Move on",
                quality: WEAK,
                outcome: "Charged customers without orders open disputes over the next week.",
                principle: "cost-now-vs-later",
                senior: "The outage is over, but its damage isn't.",
              },
            ],
          },
          {
            id: "safe-migration",
            highlight: {},
            title: "Planning the retry",
            body: "You still need the column. How do you add it safely?",
            options: [
              {
                id: "expand-backfill",
                label: "Add the column with no default, fill it in small batches, then add the default. Try it first on a copy of production",
                quality: STRONG,
                outcome: "It runs over an afternoon and nobody notices.",
                principle: "blast-radius",
                senior: "Big tables need small steps. Each step holds locks only briefly, and a production-sized copy shows how long it really takes.",
              },
              {
                id: "night-migration",
                label: "Run the same migration at 3am",
                quality: OKAY,
                outcome: "Fewer users notice, and it's still a 40-minute outage.",
                principle: "good-enough",
                senior: "A quieter time reduces the damage but doesn't fix the cause.",
              },
              {
                id: "edit-by-hand",
                label: "Skip migrations and change the table by hand in production",
                quality: WEAK,
                outcome: "Production now differs from every other environment.",
                principle: "one-way-doors",
                senior: "Changes by hand are invisible to the next person and impossible to repeat or roll back.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "hot-shard",
    lens: "data-storage",
    title: "One shard does all the work",
    roles: {
      shard: { kinds: ["shard"] },
      app: { kinds: ["server"], optional: true },
    },
    steps: [
      {
        events: [
          {
            id: "hot-spot",
            highlight: { shard: OVERLOADED },
            title: "Launch week",
            body: "Data is split across shards by country. 70% of users are in one country, so the {shard} holding it is at 100% while the others sit idle.",
            options: [
              {
                id: "better-key",
                label: "Choose a key that spreads evenly, such as user id, and move data to it gradually",
                quality: STRONG,
                outcome: "Over two weeks the load evens out across all shards.",
                principle: "cost-now-vs-later",
                senior: "A shard key must spread the load evenly. A key with a few big values (like country) always creates a hot shard.",
              },
              {
                id: "bigger-shard",
                label: "Give that shard a much bigger machine",
                quality: OKAY,
                outcome: "It holds for now, and grows hotter as that country grows.",
                principle: "cost-now-vs-later",
                senior: "A bigger machine buys time. The key is still uneven.",
              },
              {
                id: "more-shards",
                label: "Add more shards, still split by country",
                quality: WEAK,
                outcome: "The new shards sit idle. The hot one is still hot.",
                principle: "observe-first",
                senior: "With the same key, all of that country still lands on one shard. The key is the problem, not the number of shards.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "move-data",
            highlight: { shard: SLOW },
            title: "The move",
            body: "You have a better key. Now 400 GB has to move between shards while the app is running.",
            options: [
              {
                id: "double-write",
                label: "Write to both the old and new places, copy old data across in the background, check they match, then switch reads",
                quality: STRONG,
                outcome: "The move takes a week with no downtime, and you can switch back at any point.",
                principle: "one-way-doors",
                senior: "Writing to both keeps the old copy correct until you've proven the new one. That's what makes the move reversible.",
              },
              {
                id: "downtime-day",
                label: "Take the app offline for a day and move it all",
                quality: OKAY,
                outcome: "It works, and you lose a day of business.",
                principle: "cost-now-vs-later",
                senior: "Simple and safe, but expensive. A gradual move avoids the downtime.",
              },
              {
                id: "move-unverified",
                label: "Move everything overnight and switch over without checking",
                quality: WEAK,
                outcome: "In the morning 3% of users have missing data and there's no old copy to go back to.",
                principle: "one-way-doors",
                senior: "A move you can't check and can't undo is a one-way door. Always keep a way back.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "warehouse-mismatch",
    lens: "data-storage",
    title: "The numbers don't match",
    roles: {
      warehouse: { kinds: ["warehouse"] },
      primary: { kinds: ["primary"] },
    },
    wire: ["primary", "warehouse"],
    steps: [
      {
        events: [
          {
            id: "two-totals",
            highlight: { warehouse: SLOW },
            title: "The day before the board meeting",
            body: "The revenue dashboard, built on {warehouse}, says $120,000 for last month. Finance, querying {primary}, says $134,000.",
            options: [
              {
                id: "find-gap",
                label: "Compare daily order counts in both, find the days that differ, and look at which orders are missing",
                quality: STRONG,
                outcome: "In an hour you find it: orders changed after midnight never reach {warehouse}.",
                principle: "observe-first",
                senior: "Narrow it down step by step: which days, then which orders. Then the cause is usually obvious.",
              },
              {
                id: "both-numbers",
                label: "Show both numbers with a note that they're being checked",
                quality: OKAY,
                outcome: "Honest, but the board asks which one is right, and nobody knows.",
                principle: "communicate",
                senior: "Being open is good, but an hour of digging could have given an answer.",
              },
              {
                id: "pick-bigger",
                label: "Use the bigger number",
                quality: WEAK,
                outcome: "Next month the board asks why revenue 'fell' $14,000.",
                principle: "measure-honestly",
                senior: "Picking the number you like isn't an answer. Find out which one is true.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "fix-load",
            highlight: {},
            title: "The fix",
            body: "The nightly copy into {warehouse} only takes orders created that day. Orders updated later (refunds, edits) are never copied again.",
            options: [
              {
                id: "updated-at",
                label: "Copy every order that changed since the last run, reload last month, and add a daily check that totals match",
                quality: STRONG,
                outcome: "The numbers match, and the daily check will catch the next difference.",
                principle: "safe-to-repeat",
                senior: "Copy by 'changed since' rather than 'created on', make the copy safe to rerun, and check totals so a gap is caught in a day.",
              },
              {
                id: "full-reload",
                label: "Reload everything into {warehouse} every night",
                quality: OKAY,
                outcome: "Correct, but the job gets slower every month as the data grows.",
                principle: "cost-now-vs-later",
                senior: "Simple and correct for now. It won't scale, and it still has no check that the totals match.",
              },
              {
                id: "fix-manually",
                label: "Fix last month's numbers by hand",
                quality: WEAK,
                outcome: "This month is wrong in exactly the same way.",
                principle: "observe-first",
                senior: "You corrected the result, not the cause.",
              },
            ],
          },
        ],
      },
    ],
  },
];
