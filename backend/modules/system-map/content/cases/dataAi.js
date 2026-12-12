import { DOWN, OKAY, OVERLOADED, SLOW, STRONG, WEAK } from "./constants.js";

export default [
  {
    id: "training-serving-skew",
    lens: "data-ai",
    title: "Great in testing, bad in production",
    roles: {
      model: { kinds: ["model"] },
      endpoint: { kinds: ["endpoint"] },
      features: { kinds: ["featurestore"], optional: true },
    },
    wire: ["model", "endpoint"],
    steps: [
      {
        events: [
          {
            id: "bad-predictions",
            highlight: { endpoint: SLOW },
            title: "Two weeks after launch",
            body: "{model} scored 92% in testing. In production, through {endpoint}, its predictions are clearly worse and complaints are rising.",
            options: [
              {
                id: "compare-features",
                label: "Log the inputs {endpoint} sends to {model} and compare them with the training inputs for the same users",
                quality: STRONG,
                flags: ["foundSkew"],
                outcome: "You find it in a day: 'days since signup' is computed in a different time zone in production.",
                principle: "observe-first",
                senior: "When a model is good in testing and bad live, check that it gets the same inputs in both places first. Usually it doesn't.",
              },
              {
                id: "roll-back-model",
                label: "Roll back to the previous model while you look into it",
                quality: OKAY,
                outcome: "Complaints drop, but you still don't know what went wrong.",
                principle: "blast-radius",
                senior: "Rolling back limits the damage, which is fine. But the same problem will hit the next model unless you find it.",
              },
              {
                id: "retrain-more",
                label: "Retrain {model} on more data",
                quality: WEAK,
                outcome: "The new model scores 93% in testing and is just as bad in production.",
                principle: "observe-first",
                senior: "More data doesn't help if production feeds the model different inputs than training did.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "prevent-skew",
            highlight: {},
            title: "The fix",
            body: "Training computes features in SQL. {endpoint} computes the same features again in its own code. They drift apart.",
            options: [
              {
                id: "shared-features",
                label: "Compute each feature in one place, used by both training and {endpoint}",
                quality: STRONG,
                outcome: "Training and production can't disagree any more.",
                principle: "blast-radius",
                senior: "Two copies of the same logic will drift apart. One copy can't disagree with itself.",
              },
              {
                id: "use-feature-store",
                needs: ["features"],
                label: "Have both training and {endpoint} read features from {features}",
                quality: STRONG,
                outcome: "One definition of every feature, used everywhere.",
                principle: "blast-radius",
                senior: "This is exactly what {features} is for: one place where features are defined and computed.",
              },
              {
                id: "test-match",
                label: "Keep both, and add a test that compares their results on sample users",
                quality: OKAY,
                outcome: "It catches this bug, until a new feature is added without a test.",
                principle: "safe-to-repeat",
                senior: "A test helps, but two copies still means twice the places to get it wrong.",
              },
              {
                id: "fix-timezone",
                label: "Fix the time zone bug",
                quality: WEAK,
                outcome: "This feature is fixed. Next month a different feature drifts.",
                principle: "observe-first",
                senior: "You fixed the bug, not the reason it happened.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "data-drift",
    lens: "data-ai",
    title: "The world changed, the model didn't",
    roles: {
      model: { kinds: ["model"] },
      source: { kinds: ["datasource"] },
    },
    wire: ["source", "model"],
    steps: [
      {
        events: [
          {
            id: "slow-decline",
            highlight: { model: SLOW },
            title: "Quarterly review",
            body: "{model} catches fraud. Over three months it got slowly worse. Meanwhile the company launched a new payment method, and the data from {source} looks different now.",
            options: [
              {
                id: "monitor-retrain",
                label: "Compare current inputs with the training data, check accuracy on recent labelled cases, and retrain on recent data",
                quality: STRONG,
                outcome: "You find that new payments look nothing like the training data. The retrained model recovers.",
                principle: "observe-first",
                senior: "Models are trained on the past. When the data changes (data drift), measure how far it moved and retrain on data that looks like today.",
              },
              {
                id: "lower-threshold",
                label: "Lower the threshold so {model} flags more transactions",
                quality: OKAY,
                outcome: "It catches more fraud, and blocks many more honest customers.",
                principle: "cost-now-vs-later",
                senior: "Moving the threshold trades one kind of error for another. It doesn't make the model understand new data.",
              },
              {
                id: "wait-drift",
                label: "Wait and see if it recovers",
                quality: WEAK,
                outcome: "It doesn't. Fraud losses double the next quarter.",
                principle: "observe-first",
                senior: "A model doesn't recover by itself. Its data keeps changing away from what it learned.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "catch-earlier",
            highlight: {},
            title: "Next quarter",
            body: "How do you notice the next drift in a week instead of three months?",
            options: [
              {
                id: "drift-alerts",
                label: "Track input distributions and weekly accuracy on fresh labels, and alert when either moves too far",
                quality: STRONG,
                outcome: "The next change is flagged in five days.",
                principle: "observe-first",
                senior: "Watch both the inputs (did the data change?) and the results (did accuracy drop?). Either one can move first.",
              },
              {
                id: "monthly-retrain",
                label: "Retrain automatically every month",
                quality: OKAY,
                outcome: "It keeps up with slow changes, but a sudden one still goes unnoticed for weeks.",
                principle: "observe-first",
                senior: "Regular retraining helps, but you still need to know when something changed suddenly.",
              },
              {
                id: "yearly-review",
                label: "Review the model once a year",
                quality: WEAK,
                outcome: "Next year's review finds three drifts.",
                principle: "observe-first",
                senior: "A year is far too long for data that changes every time the product does.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "too-good-score",
    lens: "data-ai",
    title: "99% accuracy",
    roles: {
      evaluation: { kinds: ["evaluation"] },
      source: { kinds: ["datasource", "pipeline"] },
      model: { kinds: ["model"], optional: true },
    },
    steps: [
      {
        events: [
          {
            id: "suspicious-score",
            highlight: { evaluation: OVERLOADED },
            title: "Demo day",
            body: "The new model that predicts which customers will cancel scores 99% in {evaluation}. The previous one scored 74%. Your manager wants to ship it today.",
            options: [
              {
                id: "check-leak",
                label: "Check every input for information that only exists after a customer cancels, and check the test data is from a later period than the training data",
                quality: STRONG,
                flags: ["foundLeak"],
                outcome: "You find 'account closed date' among the inputs. Without it, the score is 78%.",
                principle: "measure-honestly",
                senior: "A huge jump usually means the model saw the answer. Look for inputs that are only known after the event (leakage).",
              },
              {
                id: "ship-small",
                label: "Ship it to 5% of users first and watch",
                quality: OKAY,
                outcome: "In production it scores 71%. You found out, but slowly.",
                principle: "measure-honestly",
                senior: "A small release limits the damage, but you could have found this before shipping anything.",
              },
              {
                id: "ship-it",
                label: "Ship it. 99% is 99%",
                quality: WEAK,
                outcome: "In production it's worse than the old model, and the team spends a month on customers it got wrong.",
                principle: "measure-honestly",
                senior: "A number that looks too good usually is. Find out why before you trust it.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "after-leak",
            requires: ["foundLeak"],
            highlight: {},
            title: "The next day",
            body: "Without the leaked input the model scores 78%. Your manager is disappointed: 'Yesterday it was 99%.'",
            options: [
              {
                id: "explain-honestly",
                label: "Explain the leak plainly and show 78% is a real improvement over 74%",
                quality: STRONG,
                outcome: "Your manager is happier with a true 78% than a fake 99%, and trusts your numbers from now on.",
                principle: "communicate",
                senior: "Say plainly what went wrong and what the real number is. A small real gain beats a big fake one.",
              },
              {
                id: "find-more",
                label: "Keep the leaked input. It's 'technically available'",
                quality: WEAK,
                outcome: "In production that input is only filled in after customers cancel, so the model can't use it.",
                principle: "measure-honestly",
                senior: "If the input isn't known at prediction time, the score is fiction.",
              },
            ],
          },
          {
            id: "fix-eval",
            highlight: {},
            title: "The next model",
            body: "How do you stop this from happening again?",
            options: [
              {
                id: "time-split",
                label: "Always test on a later period than you train on, and list for each input when it becomes known",
                quality: STRONG,
                outcome: "The next leak is caught in review, before anyone sees a fake score.",
                principle: "measure-honestly",
                senior: "Testing on the future and checking when each input is known catches most leakage before it fools anyone.",
              },
              {
                id: "second-reviewer",
                label: "Have someone else review high scores",
                quality: OKAY,
                outcome: "Helpful, if they know what to look for.",
                principle: "measure-honestly",
                senior: "A second pair of eyes is good. A rule that prevents the mistake is better.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "bad-model-release",
    lens: "data-ai",
    title: "The new model makes things worse",
    roles: {
      model: { kinds: ["model"] },
      endpoint: { kinds: ["endpoint"] },
    },
    wire: ["model", "endpoint"],
    steps: [
      {
        events: [
          {
            id: "clicks-drop",
            highlight: { model: DOWN, endpoint: SLOW },
            title: "10:00, Tuesday",
            body: "A new version of {model} went live on {endpoint} for all users at 09:00. Clicks on recommendations are down 30%.",
            options: [
              {
                id: "rollback-model",
                label: "Switch {endpoint} back to the previous version of {model}, then investigate",
                quality: STRONG,
                outcome: "Clicks recover within minutes. You investigate without pressure.",
                principle: "blast-radius",
                senior: "Undo first, understand second. Keeping the previous version ready to switch back to is what makes this one click.",
              },
              {
                id: "hotfix-model",
                label: "Quickly retrain with a fix",
                quality: WEAK,
                outcome: "The rushed model is worse in a different way, and clicks stay down all day.",
                principle: "observe-first",
                senior: "You don't know the cause yet, and users suffer while you guess.",
              },
              {
                id: "wait-learn",
                label: "Wait a day. Users may be adjusting to new recommendations",
                quality: OKAY,
                outcome: "Clicks stay down. You lose a day of sales finding out.",
                principle: "observe-first",
                senior: "Sometimes there is an adjustment period, but a 30% drop is a signal. Roll back and test.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "safer-release",
            highlight: {},
            title: "The next release",
            body: "How do you release the next version of {model}?",
            options: [
              {
                id: "canary",
                label: "Send 5% of traffic to the new version, compare clicks with the old one, and increase it only if it does better",
                quality: STRONG,
                outcome: "The next version turns out 2% worse on 5% of traffic. You catch it before it reaches everyone.",
                principle: "blast-radius",
                senior: "Release to a small slice first and compare against the old version. A bad model then hurts a few users for an hour, not everyone for a day.",
              },
              {
                id: "offline-only",
                label: "Test it more carefully offline first",
                quality: OKAY,
                outcome: "Better offline numbers, and still surprises in production.",
                principle: "measure-honestly",
                senior: "Offline tests help, but only real users show how real users react.",
              },
              {
                id: "same-way",
                label: "Same as before, just double-check it first",
                quality: WEAK,
                outcome: "The next bad model reaches everyone again.",
                principle: "blast-radius",
                senior: "Releasing to everyone at once means every mistake reaches everyone.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "pipeline-rerun",
    lens: "data-ai",
    title: "The rerun doubled the numbers",
    roles: {
      pipeline: { kinds: ["pipeline"] },
      target: { kinds: ["warehouse", "database", "storage"] },
      sched: { kinds: ["scheduler"], optional: true },
    },
    wire: ["pipeline", "target"],
    steps: [
      {
        events: [
          {
            id: "doubled",
            highlight: { pipeline: OVERLOADED, target: SLOW },
            title: "Monday morning",
            body: "Sunday's run of {pipeline} failed halfway, so someone ran it again. Now Sunday's revenue in {target} is twice what it should be.",
            options: [
              {
                id: "replace-day",
                label: "Delete Sunday's rows from {target} and run {pipeline} once for Sunday",
                quality: STRONG,
                outcome: "Sunday is correct in 20 minutes.",
                principle: "safe-to-repeat",
                senior: "Clear the broken day completely and load it once. Don't try to work out which half is the duplicate.",
              },
              {
                id: "find-duplicates",
                label: "Find and delete the duplicate rows one by one",
                quality: OKAY,
                outcome: "It takes a day, and you can't be sure you got them all.",
                principle: "safe-to-repeat",
                senior: "Works, but slow and uncertain. Replacing the whole day is simpler and certain.",
              },
              {
                id: "note-it",
                label: "Add a note on the dashboard that Sunday is wrong",
                quality: WEAK,
                outcome: "Three teams use Sunday's number without reading the note.",
                principle: "measure-honestly",
                senior: "People use numbers, not notes. Fix the data.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "make-rerunnable",
            highlight: {},
            title: "The fix",
            body: "{pipeline} adds rows each time it runs. Any rerun adds them again.",
            options: [
              {
                id: "overwrite-partition",
                label: "Make each run replace the whole day it loads, instead of adding to it",
                quality: STRONG,
                outcome: "Runs can now be repeated any number of times with the same result.",
                principle: "safe-to-repeat",
                senior: "Pipelines will be rerun: after failures, for backfills, by mistake. Replacing a day instead of adding to it makes reruns harmless.",
              },
              {
                id: "sched-no-retry",
                needs: ["sched"],
                label: "Stop {sched} from ever retrying {pipeline}",
                quality: WEAK,
                outcome: "No automatic duplicates, and now a failed run stays failed until someone notices.",
                principle: "safe-to-repeat",
                senior: "Turning off retries hides the problem. The pipeline is still unsafe to rerun by hand.",
              },
              {
                id: "dont-rerun",
                label: "Tell the team never to rerun it",
                quality: WEAK,
                outcome: "Someone reruns it during the next failure.",
                principle: "safe-to-repeat",
                senior: "A rule people must remember will be broken under pressure.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "stale-knowledge",
    lens: "data-ai",
    title: "The assistant gives outdated answers",
    roles: {
      vectors: { kinds: ["vectordb"] },
      model: { kinds: ["model", "endpoint"] },
      source: { kinds: ["datasource"], optional: true },
    },
    wire: ["vectors", "model"],
    steps: [
      {
        events: [
          {
            id: "old-answers",
            highlight: { vectors: SLOW },
            title: "Support complaints",
            body: "Your help assistant, {model}, answers from documents stored in {vectors}. It keeps quoting last year's refund policy, which changed a month ago.",
            options: [
              {
                id: "reindex-docs",
                label: "Find which documents changed, replace them in {vectors}, and remove the old versions",
                quality: STRONG,
                outcome: "The assistant quotes the new policy within the hour.",
                principle: "observe-first",
                senior: "The model only knows what it's given. If old documents are still stored, it will keep finding them.",
              },
              {
                id: "prompt-fix",
                label: "Add 'the refund policy is now 30 days' to the assistant's instructions",
                quality: OKAY,
                outcome: "Refunds are right. Every other changed document is still wrong.",
                principle: "observe-first",
                senior: "A patch in the instructions fixes one fact. The stored documents are still out of date.",
              },
              {
                id: "bigger-model",
                label: "Switch to a bigger model",
                quality: WEAK,
                outcome: "The bigger model quotes the old policy more fluently.",
                principle: "observe-first",
                senior: "The model wasn't the problem. It answered correctly from the wrong documents.",
              },
            ],
          },
        ],
      },
      {
        events: [
          {
            id: "keep-fresh",
            highlight: {},
            title: "Keeping it current",
            body: "How do you keep {vectors} in step with the documents from now on?",
            options: [
              {
                id: "sync-on-change",
                label: "Update {vectors} whenever a document is changed or deleted, and alert if the two lists of documents differ",
                quality: STRONG,
                outcome: "The next policy change reaches the assistant the same day.",
                principle: "safe-to-repeat",
                senior: "Copies must follow the original automatically, and something should notice when they don't.",
              },
              {
                id: "sync-from-source",
                needs: ["source"],
                label: "Rebuild {vectors} from {source} every night, replacing everything",
                quality: OKAY,
                outcome: "Always at most a day old, with growing cost as documents grow.",
                principle: "cost-now-vs-later",
                senior: "Simple and correct, but updating only what changed is cheaper and faster.",
              },
              {
                id: "quarterly",
                label: "Rebuild it every few months",
                quality: WEAK,
                outcome: "Customers get outdated answers for months at a time.",
                principle: "observe-first",
                senior: "Policies change more often than every few months.",
              },
            ],
          },
        ],
      },
    ],
  },
];
