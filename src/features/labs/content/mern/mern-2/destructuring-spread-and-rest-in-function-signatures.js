// Lab for the mern-2 lesson "Destructuring, spread and rest in function signatures".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "destructuring-fix-shallow-copy",
      type: "fix",
      title: "Moving the copy moved the original",
      prompt:
        "`moveUser` should return a **new** user who lives in another city, and leave the original alone. The returned user is right, but after the call the original user has moved too. Find out why the copy and the original share a city, then fix it.",
      goals: ["The returned user has the new city", "The original user keeps its old city", "Name the bug in one line"],
      file: "moveUser.js",
      starter: `function moveUser(user, city) {
  const copy = { ...user };
  copy.address.city = city;
  return copy;
}

module.exports = moveUser;
`,
      tests: `const moveUser = require("./moveUser");

const makeUser = () => ({ name: "Ada", address: { city: "London", zip: "N1" } });

test("the returned user has the new city", () => {
  expect(moveUser(makeUser(), "Paris").address.city).toBe("Paris");
});

test("the rest of the address is kept", () => {
  expect(moveUser(makeUser(), "Paris").address.zip).toBe("N1");
});

test("the original user keeps its city", () => {
  const user = makeUser();
  moveUser(user, "Paris");
  expect(user.address.city).toBe("London");
});

test("the copy has its own address object", () => {
  const user = makeUser();
  expect(moveUser(user, "Paris").address).not.toBe(user.address);
});
`,
      solution: `function moveUser(user, city) {
  return { ...user, address: { ...user.address, city } };
}

module.exports = moveUser;
`,
      cause:
        "Spread makes a shallow copy: `copy` is a new object, but `copy.address` is the same object as `user.address`. Changing its city changes it for both. Copy the nested level too: `{ ...user, address: { ...user.address, city } }`.",
      hints: [
        "`{ ...user }` is a new object. Is `copy.address` a new object as well?",
        "Spread copies one level. Both users point at the same `address` object, so writing to it changes both.",
        "Build the new address too: `return { ...user, address: { ...user.address, city } };`",
      ],
    },
    {
      id: "destructuring-write-merge-settings",
      type: "write",
      title: "Merge settings without side effects",
      prompt:
        "Write `mergeSettings(defaults, overrides)`. It returns the user's settings: anything in `overrides` wins, anything missing comes from `defaults`. `notifications` is a nested object and is merged **one level deeper**, so turning on `sms` doesn't turn off `email`. Neither input may change.",
      goals: [
        "Overrides win over defaults",
        "Missing settings come from defaults",
        "`notifications` is merged key by key",
        "`defaults` and `overrides` are never changed",
      ],
      file: "settings.js",
      starter: `function mergeSettings(defaults, overrides) {
  // your code here
}

module.exports = mergeSettings;
`,
      tests: `const mergeSettings = require("./settings");

const makeDefaults = () => ({
  theme: "dark",
  language: "en",
  notifications: { email: true, sms: false },
});

test("overrides win", () => {
  expect(mergeSettings(makeDefaults(), { theme: "light" }).theme).toBe("light");
});

test("missing settings come from defaults", () => {
  expect(mergeSettings(makeDefaults(), { theme: "light" }).language).toBe("en");
});

test("notifications are merged key by key", () => {
  const result = mergeSettings(makeDefaults(), { notifications: { sms: true } });
  expect(result.notifications).toEqual({ email: true, sms: true });
});

test("no notifications in overrides keeps the defaults", () => {
  expect(mergeSettings(makeDefaults(), {}).notifications).toEqual({ email: true, sms: false });
});

test("defaults are not changed", () => {
  const defaults = makeDefaults();
  const result = mergeSettings(defaults, { notifications: { sms: true } });
  expect(defaults.notifications.sms).toBe(false);
  expect(result.notifications).not.toBe(defaults.notifications);
});
`,
      solution: `function mergeSettings(defaults, overrides) {
  return {
    ...defaults,
    ...overrides,
    notifications: { ...defaults.notifications, ...overrides.notifications },
  };
}

module.exports = mergeSettings;
`,
      hints: [
        "When you spread two objects into one, which one wins a shared key: the first or the last?",
        "`{ ...defaults, ...overrides }` gets the top level right, but `overrides.notifications` replaces the whole nested object.",
        "Add a third line after the two spreads: `notifications: { ...defaults.notifications, ...overrides.notifications }`. Spreading `undefined` is fine.",
      ],
    },
    {
      id: "destructuring-review-mass-assignment",
      type: "review",
      title: "The AI's profile update trusts the body",
      request: "Write a helper for PATCH /me that applies the request body to the user's profile.",
      prompt:
        "An AI wrote `updateProfile(user, changes)`. `changes` is `req.body`, straight from the client. Its own tests pass and the code is one clean line. Your team's rule: **a user may change only their `name` and `bio`.** Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what a hostile client can send in the body" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "updateProfile.js",
      starter: `function updateProfile(user, changes) {
  return { ...user, ...changes };
}

module.exports = updateProfile;
`,
      happyTests: `const updateProfile = require("./updateProfile");

const makeUser = () => ({ id: 7, name: "Ada", bio: "Hi", role: "user" });

test("updates the name", () => {
  expect(updateProfile(makeUser(), { name: "Grace" }).name).toBe("Grace");
});

test("keeps the other fields", () => {
  expect(updateProfile(makeUser(), { bio: "Hello" })).toEqual({ id: 7, name: "Ada", bio: "Hello", role: "user" });
});

test("does not change the original user", () => {
  const user = makeUser();
  updateProfile(user, { name: "Grace" });
  expect(user.name).toBe("Ada");
});
`,
      tests: `const updateProfile = require("./updateProfile");

const makeUser = () => ({ id: 7, name: "Ada", bio: "Hi", role: "user" });

test("the role can't be changed", () => {
  expect(updateProfile(makeUser(), { role: "admin" }).role).toBe("user");
});

test("the id can't be changed", () => {
  expect(updateProfile(makeUser(), { id: 1 }).id).toBe(7);
});

test("unknown fields are dropped", () => {
  expect(updateProfile(makeUser(), { isVerified: true }).isVerified).toBe(undefined);
});

test("name and bio still update together", () => {
  const result = updateProfile(makeUser(), { name: "Grace", bio: "Hello", role: "admin" });
  expect([result.name, result.bio, result.role]).toEqual(["Grace", "Hello", "user"]);
});
`,
      solution: `function updateProfile(user, changes) {
  // Take only the fields a user may edit; everything else in the body is ignored.
  const { name = user.name, bio = user.bio } = changes;
  return { ...user, name, bio };
}

module.exports = updateProfile;
`,
      testFile: "updateProfile.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const updateProfile = require("./updateProfile");

test("a user can't make themselves an admin", () => {
  // your test here
});
`,
      proofTest: `const updateProfile = require("./updateProfile");

test("a user can't make themselves an admin", () => {
  const user = { id: 7, name: "Ada", bio: "Hi", role: "user" };
  expect(updateProfile(user, { role: "admin" }).role).toBe("user");
});
`,
      risk: "security",
      riskNote:
        "Spreading the request body copies every key the client sends, and the later spread wins. Anyone can send `{ \"role\": \"admin\" }` and promote themselves. This is mass assignment. Destructure only the fields a user may edit, and ignore the rest.",
      hints: [
        "`changes` comes from the client. What if the client sends a key you didn't plan for?",
        "The later spread wins, so `{ role: \"admin\" }` in the body overwrites the real role. Test exactly that: send it and check the role.",
        "Pick the allowed fields with destructuring and defaults: `const { name = user.name, bio = user.bio } = changes;` then `return { ...user, name, bio };`.",
      ],
    },
  ],
};
