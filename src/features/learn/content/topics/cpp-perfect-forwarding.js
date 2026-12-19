// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-perfect-forwarding",
  title: "C++ perfect forwarding",
  mystery: "A logging wrapper takes `const T&` and stores a copy — fine. But a move-only type can't bind to const&, and forwarding it as `T&&` would always move even lvalues. How do you write a function that accepts ANY argument and forwards it with its original 'lvalue-ness' intact?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-value-categories", "cpp-move-constructor"],

  shortAnswer:
    "Perfect forwarding = forwarding reference (T&& with deduced T) + std::forward<T>. The reference collapses: T deduces to U& for lvalues (making it U&), U for rvalues (U&&). Inside, std::forward<T> restores the original category — lvalues stay lvalues, rvalues stay rvalues — so downstream overloads see the true argument type. Used in make_unique, emplace, and any wrapper that passes arguments through.",

  ideas: [
    { id: "forwarding-ref", text: "T&& with deduced T is a forwarding reference — binds to lvalues AND rvalues, collapses via reference collapsing rules" },
    { id: "ref-collapse", text: "T& + && → T&; T + && → T&& — deduction decides based on argument category" },
    { id: "std-forward", text: "std::forward<T>(x) casts back to the deduced category — lvalue stays lvalue, rvalue stays rvalue" },
    { id: "perfect-use", text: "Perfect forwarding in make_unique/emplace/wrappers — preserves copy-vs-move through layers" },
    { id: "named-is-lvalue", text: "Inside the function, the parameter is a named variable = lvalue — must std::forward to restore rvalueness" },
    { id: "limits", text: "const T&& is not a forwarding reference; don't forward the same arg twice or store forwarded params" },
  ],

  misconceptions: [
    {
      id: "forward-moves",
      belief: "std::forward always moves",
      correction: "std::forward preserves the ORIGINAL category — lvalues are forwarded as lvalues (copied), only rvalues move.",
    },
    {
      id: "t-and-rvalue",
      belief: "T&& parameter is always an rvalue reference",
      correction: "With deduced T it's a forwarding reference — binds to both; T deduces to U& for lvalues.",
    },
    {
      id: "forward-same-move",
      belief: "std::forward is the same as std::move",
      correction: "std::move always casts to &&; std::forward<T> casts to T's deduced category — preserves lvalueness.",
    },
  ],

  sections: [
    {
      id: "fwd-ref",
      title: "Forwarding references",
      simpler: "A normal T&& only binds to rvalues. But `template<class T> void f(T&&)` — when T is deduced — becomes a 'forwarding reference' that binds to anything: lvalues, rvalues, const, non-const.",
      blocks: [
        text("fr-1", `**Forwarding reference**: \`template<class T> void f(T&& arg)\` — T is deduced from the argument:\n\n- lvalue \`U\` → T deduces to \`U&\` → param type \`U& &\` collapses to \`U&\`\n- rvalue \`U\` → T deduces to \`U\` → param type \`U&&\`\n\nReference collapsing: \`& &\`, \`& &&\`, \`&& &\` → \`&\`; only \`&& &&\` → \`&&\`. This is how one signature accepts everything.`),
        { id: "fr-code", type: "code", lang: "cpp", runnable: false, source: `template<class T> void f(T&& arg);

int x = 1;
f(x);        // T = int&  — lvalue ref
f(42);       // T = int   — rvalue ref
f(std::move(x));  // T = int — rvalue ref` },
        question("q-fr", "forwarding-ref", "In `template<class T> void f(T&&)`, passing an lvalue makes T deduce to...", {
          ref: "U& — reference collapses to lvalue ref",
          val: "U — rvalue ref",
          error: "Error",
        }, "ref", "Lvalue argument → T deduces to U& → U& && collapses to U&.", { difficulty: 3 }),
      ],
    },
    {
      id: "std-forward",
      title: "std::forward restores the category",
      simpler: "Inside the function, `arg` is a named variable — technically an lvalue regardless of what was passed. std::forward<T>(arg) casts it back to T's original category: lvalue stays lvalue, rvalue stays rvalue.",
      blocks: [
        text("sf-1", `Inside \`f\`, \`arg\` is a **named variable = lvalue** — even if an rvalue was passed. Passing it to another function would copy, not move.\n\n\`std::forward<T>(arg)\` casts back: if T was \`U&\` (lvalue), forwards as lvalue; if T was \`U\` (rvalue), forwards as rvalue. This preserves the original category through the wrapper.`),
        { id: "sf-code", type: "code", lang: "cpp", runnable: false, source: `template<class T>
void wrapper(T&& arg) {
  callee(arg);                    // lvalue — COPIES always!
  callee(std::forward<T>(arg));   // original category — moves if rvalue
}` },
        question("q-sf", "std-forward", "Why is std::forward needed inside a forwarding function?", {
          named: "Named params are lvalues — forward restores original rvalueness",
          move: "To force moves",
          copy: "To force copies",
        }, "named", "arg is named → lvalue → would copy. std::forward<T> restores the deduced category.", { difficulty: 2 }),
        question("q-fwd-vs-move", "std-forward", "std::forward vs std::move...", {
          preserve: "forward preserves original category; move always casts to &&",
          same: "They're identical",
          reverse: "forward is move backwards",
        }, "preserve", "std::move unconditionally makes rvalue; std::forward<T> restores what T deduced.", { difficulty: 2 }),
      ],
    },
    {
      id: "perfect-use",
      title: "Perfect forwarding in practice",
      simpler: "make_unique, vector::emplace, and any pass-through wrapper use perfect forwarding so arguments arrive with their original copy/move semantics intact — no extra copies, no lost moves.",
      blocks: [
        text("pu-1", `Perfect forwarding appears in:\n\n- \`std::make_unique<T>(args...)\` — forwards to T's ctor\n- \`vector::emplace_back(args...)\` — constructs in place with forwarded args\n- Any wrapper: \`template<class... Args> void log_and_call(Args&&... args)\`\n\nEach layer preserves categories — an lvalue deep in the chain stays an lvalue (copied), an rvalue stays an rvalue (moved).`),
        { id: "pu-code", type: "code", lang: "cpp", runnable: false, source: `template<class T, class... Args>
std::unique_ptr<T> my_make(Args&&... args) {
  return std::unique_ptr<T>(new T(std::forward<Args>(args)...));
}

std::string s = "x";
my_make<std::string>(s);        // copies s
my_make<std::string>("lit");    // moves/copies literal
my_make<std::string>(std::move(s));  // moves` },
        question("q-pu", "perfect-use", "Perfect forwarding in wrappers ensures...", {
          preserve: "Original value categories survive through layers",
          move: "Everything moves",
          copy: "Everything copies",
        }, "preserve", "lvalue→copy, rvalue→move at every layer — zero surprise copies.", { difficulty: 2 }),
        realCase("pf-case", "The logger that copied everything", "A `log_and_call` wrapper took `const Args&...` — every argument was copied into the wrapper even when the callee could have moved.", "const& params forced copies — move-only types couldn't even bind.", "Wrapper signature couldn't express 'forward this argument unchanged'.", "Changed to Args&&... + std::forward — moves preserved, move-only types work."),
      ],
    },
    {
      id: "limits",
      title: "Limits and pitfalls",
      simpler: "Perfect forwarding isn't magic — forwarding a variable twice, forwarding a named member, or forgetting std::forward all silently change semantics. const T&& doesn't collapse the same way.",
      blocks: [
        text("lim-1", `Pitfalls:\n\n- \`const T&&\` does NOT collapse — it's always rvalue ref, binds only to rvalues\n- Forwarding the same arg twice — second forward sees moved-from state\n- \`std::forward\` on an lvalue-only context loses the move\n- Template deduction fails for braced-init-lists\n\nPerfect forwarding is for function PARAMETERS — not for storing or returning.`),
        { id: "lim-code", type: "code", lang: "cpp", runnable: false, source: `template<class T> void f(const T&&);  // NOT forwarding ref!
// binds only to rvalues, const — no collapse

template<class T> void g(T&&);  // forwarding ref — collapses` },
        question("q-lim", "limits", "`const T&&` as a parameter is...", {
          nor: "NOT a forwarding reference — always rvalue ref",
          fwd: "A forwarding reference",
          lref: "An lvalue ref",
        }, "nor", "const breaks the collapse — T&& with const doesn't deduce to lvalue refs.", { difficulty: 3 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Args&&... + std::forward for pass-through wrappers",
      "make_unique/emplace-style factories forwarding to constructors",
      "Perfect forwarding to preserve copy-vs-move through layers",
      "std::forward<T> exactly matching the deduced T",
      "const T& for simple borrowed params — no forwarding needed",
    ],
    avoid: [
      "std::forward without checking T — wrong category silently",
      "const T&& — not a forwarding reference",
      "Forwarding the same argument twice — moved-from on second use",
      "Perfect forwarding for storage — parameters only",
      "Braced-init-lists — template deduction fails",
    ],
  },

  explain: {
    prompt: "Explain perfect forwarding: forwarding references, reference collapsing, what std::forward does, and where it's used.",
    modelAnswer: "A forwarding reference is `T&&` with deduced T — it binds to lvalues and rvalues. Reference collapsing: lvalue arg → T=U& → param U&; rvalue → T=U → param U&&. Inside, the named parameter is an lvalue, so std::forward<T>(arg) restores the original category — lvalues forward as lvalues (copy), rvalues as rvalues (move). Used in make_unique, emplace_back, and pass-through wrappers to preserve value categories through layers. const T&& is NOT a forwarding reference — it binds only to rvalues.",
  },

  reviewQuestions: [
    reviewQuestion("r-fr", "forwarding-ref", "Forwarding reference binds to...", { both: "Lvalues AND rvalues via T deduction", rvalue: "Rvalues only", lvalue: "Lvalues only" }, "both", "T deduces U& for lvalues, U for rvalues — collapses accordingly."),
    reviewQuestion("r-collapse", "ref-collapse", "T=U& with T&& param gives...", { lref: "U& — collapses to lvalue ref", rref: "U&&", error: "Error" }, "lref", "& && collapses to &."),
    reviewQuestion("r-sf", "std-forward", "std::forward needed because...", { named: "Named params are lvalues — forward restores category", move: "Force move", copy: "Force copy" }, "named", "Without it, everything copies."),
    reviewQuestion("r-vs", "std-forward", "std::forward vs std::move...", { preserve: "forward preserves; move forces &&", same: "Same", reverse: "Opposite" }, "preserve", "forward<T> restores deduced category."),
    reviewQuestion("r-const", "limits", "const T&& is...", { nor: "Not a forwarding ref — rvalue only", fwd: "Forwarding ref", lref: "Lvalue ref" }, "nor", "const breaks collapse."),
    reviewQuestion("r-pu", "perfect-use", "Perfect forwarding used in...", { factories: "make_unique, emplace, wrappers", nowhere: "Nowhere", rare: "Rarely" }, "factories", "Preserves categories through pass-through layers."),
  ],

  summary: [
    "T&& with deduced T = forwarding reference — binds to everything",
    "Reference collapsing: lvalue→U&, rvalue→U&&",
    "std::forward<T> restores original category inside the function",
    "Named params are lvalues — without forward, everything copies",
    "Used in make_unique/emplace/wrappers — zero surprise copies",
    "const T&& is NOT a forwarding reference",
  ],

  sources: [
    { label: "cppreference: std::forward", url: "https://en.cppreference.com/w/cpp/utility/forward" },
    { label: "cppreference: Value categories", url: "https://en.cppreference.com/w/cpp/language/value_category" },
    { label: "cppreference: std::make_unique", url: "https://en.cppreference.com/w/cpp/memory/make_unique" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
