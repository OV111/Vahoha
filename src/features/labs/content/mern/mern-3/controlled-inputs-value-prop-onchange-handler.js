// Lab for the mern-3 lesson "Controlled inputs: the value prop and the onChange handler".
// The runner has no React or JSX, so each file has a tiny h() that does what
// JSX compiles to. Calling an input's props.onChange(event) stands in for typing.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

const H = `// What JSX compiles to: <input value={v} /> is h("input", { value: v }).
const h = (type, props, ...children) => ({ type, props: { ...props, children } });`;

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "forms-fix-missing-onchange",
      type: "fix",
      title: "You type, and nothing appears",
      prompt:
        "`NameInput` gets `value` and `onChange(text)` from the form. The field shows the right starting name, but when you type, **nothing appears**. Find out why the input ignores typing, then fix it.",
      goals: ["The input shows the value from state", "Typing passes the new text to onChange", "Name the bug in one line"],
      file: "NameInput.js",
      starter: `${H}

function NameInput({ value, onChange }) {
  return h("input", { type: "text", value });
}

module.exports = { NameInput, h };
`,
      tests: `const { NameInput } = require("./NameInput");

test("shows the value from state", () => {
  expect(NameInput({ value: "Ada", onChange: () => {} }).props.value).toBe("Ada");
});

test("typing passes the new text to onChange", () => {
  const onChange = jest.fn();
  const input = NameInput({ value: "Ad", onChange });
  input.props.onChange && input.props.onChange({ target: { value: "Ada" } });
  expect(onChange).toHaveBeenCalledWith("Ada");
});
`,
      solution: `${H}

function NameInput({ value, onChange }) {
  return h("input", { type: "text", value, onChange: (event) => onChange(event.target.value) });
}

module.exports = { NameInput, h };
`,
      cause:
        "With a `value` prop, React controls the input: it always shows exactly `value`. Without an `onChange` that updates the state, each key press is undone at once. Pass `onChange` and send `event.target.value` up to the state.",
      hints: [
        "A controlled input always shows its `value` prop. When you type, who changes that value?",
        "Nobody does: there is no `onChange`, so the state never changes and React puts the old text back.",
        "Add `onChange: (event) => onChange(event.target.value)` to the input's props.",
      ],
    },
    {
      id: "forms-write-validate-signup",
      type: "write",
      title: "Validate the signup form",
      prompt:
        "Write `validateSignup(values)`. Form values are **always strings**, even from a number input. Return an object of error messages, `{}` when everything is fine:\n\n- `name`: `\"Name is required\"` when it's empty or only spaces.\n- `email`: `\"Enter a valid email\"` unless there's text before and after an `@`.\n- `age`: `\"Age must be a number\"` when it's empty or not a number; otherwise `\"You must be 13 or older\"` when it's below 13.",
      goals: ["Valid values give {}", "Spaces-only names are empty", "Emails need text around @", "Age is checked as a number"],
      file: "validateSignup.js",
      starter: `function validateSignup(values) {
  // your code here
}

module.exports = validateSignup;
`,
      tests: `const validateSignup = require("./validateSignup");

const valid = { name: "Ada", email: "ada@example.test", age: "36" };

test("valid values have no errors", () => {
  expect(validateSignup(valid)).toEqual({});
});

test("a name of only spaces is missing", () => {
  expect(validateSignup({ ...valid, name: "   " })).toEqual({ name: "Name is required" });
});

test("an email needs text around the @", () => {
  expect(validateSignup({ ...valid, email: "ada" }).email).toBe("Enter a valid email");
  expect(validateSignup({ ...valid, email: "@example.test" }).email).toBe("Enter a valid email");
});

test("an empty or non-numeric age is not a number", () => {
  expect(validateSignup({ ...valid, age: "" }).age).toBe("Age must be a number");
  expect(validateSignup({ ...valid, age: "abc" }).age).toBe("Age must be a number");
});

test("under 13 is too young", () => {
  expect(validateSignup({ ...valid, age: "12" }).age).toBe("You must be 13 or older");
});
`,
      solution: `function validateSignup(values) {
  const errors = {};
  if (values.name.trim() === "") errors.name = "Name is required";

  const at = values.email.indexOf("@");
  if (at < 1 || at === values.email.length - 1) errors.email = "Enter a valid email";

  const age = Number(values.age);
  if (values.age.trim() === "" || Number.isNaN(age)) errors.age = "Age must be a number";
  else if (age < 13) errors.age = "You must be 13 or older";

  return errors;
}

module.exports = validateSignup;
`,
      hints: [
        "Start with `const errors = {}` and add a message for each field that fails. Return it at the end.",
        "`trim()` handles names of only spaces. For the email, `indexOf(\"@\")` must be at least 1 and not the last position.",
        "`Number(\"\")` is 0, not NaN, so check for an empty age first, then `Number.isNaN(Number(values.age))`, then `< 13`.",
      ],
    },
    {
      id: "forms-review-trusts-client",
      type: "review",
      title: "The server trusts the form",
      request: "Write the server function that creates an account from the signup form.",
      prompt:
        "An AI wrote `createAccount(body)` for the server. It says the form already validates everything, so it just saves the fields. Its own tests pass. **Anyone can send this request with curl**, skipping the form. Our rules: a name is required, the email needs an `@`, users are 13 or older, and age is stored as a number. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what arrives when nobody used the form" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "createAccount.js",
      starter: `// The form already validates everything, so we can save what we get.
function createAccount(body) {
  return { name: body.name, email: body.email, age: body.age };
}

module.exports = createAccount;
`,
      happyTests: `const createAccount = require("./createAccount");

test("saves a valid signup", () => {
  expect(createAccount({ name: "Ada", email: "ada@example.test", age: 36 })).toEqual({
    name: "Ada",
    email: "ada@example.test",
    age: 36,
  });
});
`,
      tests: `const createAccount = require("./createAccount");

test("a missing name is rejected", () => {
  expect(() => createAccount({ email: "ada@example.test", age: 36 })).toThrow();
});

test("a 12 year old is rejected", () => {
  expect(() => createAccount({ name: "Kid", email: "kid@example.test", age: "12" })).toThrow();
});

test("an email without @ is rejected", () => {
  expect(() => createAccount({ name: "Ada", email: "ada", age: 36 })).toThrow();
});

test("age is stored as a number", () => {
  expect(createAccount({ name: "Ada", email: "ada@example.test", age: "36" }).age).toBe(36);
});
`,
      solution: `function createAccount(body) {
  // Never trust the browser: anyone can send this request without the form.
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "");
  const age = Number(body.age);

  if (!name) throw new Error("Name is required");
  if (!email.includes("@")) throw new Error("Enter a valid email");
  if (!Number.isInteger(age) || age < 13) throw new Error("You must be 13 or older");

  return { name, email, age };
}

module.exports = createAccount;
`,
      testFile: "createAccount.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const createAccount = require("./createAccount");

test("the server rejects what the form would have rejected", () => {
  // your test here
});
`,
      proofTest: `const createAccount = require("./createAccount");

test("the server rejects what the form would have rejected", () => {
  expect(() => createAccount({ name: "Kid", email: "kid@example.test", age: "12" })).toThrow();
});
`,
      risk: "security",
      riskNote:
        "Validation in the browser only helps honest users. Anyone can skip the form and send any body, so the server saved accounts with no name, a 12 year old, or `age` as text. Validate again on the server, which is the only check an attacker can't skip.",
      hints: [
        "The form checks everything. Does a request sent with curl go through the form?",
        "Call `createAccount` directly with what the form would refuse, like `age: \"12\"`, and expect it to throw.",
        "Check every rule on the server: trim the name, look for `@`, turn age into a number and require `>= 13`. Throw an Error when one fails.",
      ],
    },
  ],
};
