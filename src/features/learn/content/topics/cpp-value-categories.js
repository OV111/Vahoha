// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-value-categories",
  title: "C++ value categories",
  mystery: "`std::move(x)` doesn't move anything — it just changes a label. A 'moved-from' vector isn't empty, it's valid-but-unspecified. And the same expression can be an lvalue in one context and an rvalue in another. What's actually happening?",
  minutes: 45,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-rule-of-five"],

  shortAnswer:
    "Every expression has a value category: lvalue (named object, can be addressed), prvalue (temporary, will be materialized), xvalue (expiring value — result of move). std::move is a CAST to xvalue — it doesn't move; it enables move construction. Overload resolution prefers rvalue refs (&&) for xvalues/prvalues. Moved-from objects are valid but unspecified — don't rely on their contents.",

  ideas: [
    { id: "lvalue-prvalue", text: "lvalue = named/has address (x, *p); prvalue = temporary materialized at use (42, f(), T{})" },
    { id: "xvalue", text: "xvalue = 'expiring' value — result of std::move or other casts; binds to && but is an lvalue inside" },
    { id: "std-move-cast", text: "std::move is static_cast<T&&> — changes category, moves nothing; enables move ctor/assign selection" },
    { id: "moved-from", text: "Moved-from objects are valid but unspecified — source may be empty, unchanged, or anything; don't rely on contents" },
    { id: "overload-pref", text: "Overload resolution: prvalue/xvalue prefer T&&, lvalue prefers T&/const T& — that's how moves get selected" },
    { id: "forwarding", text: "Forwarding references (T&& deduced) + std::forward preserve the original value category through wrappers" },
  ],

  misconceptions: [
    {
      id: "move-does",
      belief: "std::move actually moves the object",
      correction: "std::move is just a cast — the MOVE happens when the result binds to a move ctor/assign. Nothing moves until then.",
    },
    {
      id: "moved-empty",
      belief: "After std::move the source is guaranteed empty",
      correction: "Moved-from is valid-but-unspecified — source could be empty, unchanged, or partial. Never rely on its contents.",
    },
    {
      id: "rvalue-var",
      belief: "A variable declared as T&& is always an rvalue",
      correction: "Named rvalue references are lvalues — the && is part of the declaration, not the expression's category.",
    },
  ],

  sections: [
    {
      id: "lvalue-prvalue",
      title: "lvalue, prvalue, xvalue",
      simpler: "Think of expressions as either 'things with addresses you can name' (lvalues), 'fresh temporaries' (prvalues), or 'things about to expire' (xvalues). Overload resolution uses these to pick copy vs move.",
      blocks: [
        text("cat-1", `**Value categories** classify every expression:\n\n- **lvalue**: named object with address — \`x\`, \`*p\`, \`obj.member\`. Can appear on left of \`=\`.\n- **prvalue**: temporary materialized at point of use — \`42\`, \`f()\`, \`T{}\`. No address.\n- **xvalue**: 'expiring' value — result of \`std::move(x)\`, \`std::move\` on member. Binds to \`&&\`.\n\n(prvalue + xvalue = rvalue — anything that can bind to \`T&&\`.)`),
        { id: "cat-code", type: "code", lang: "cpp", runnable: false, source: `int x = 5;
x;              // lvalue — named, has address
42;             // prvalue — temporary
std::move(x);   // xvalue — 'expiring'

void f(int&);        // lvalue only
void f(int&&);       // rvalue only
f(x);                // calls f(int&)
f(std::move(x));     // calls f(int&&)` },
        question("q-cat", "lvalue-prvalue", "`std::move(x)` produces...", {
          xvalue: "xvalue — binds to && but doesn't move yet",
          prvalue: "prvalue",
          lvalue: "lvalue",
        }, "xvalue", "std::move casts to xvalue — enables move overload; the move itself happens on binding.", { difficulty: 2 }),
        realCase("cat-case", "The move that wasn't", "A function took `std::string&&` and stored it. Callers passed named variables — which are lvalues, not rvalues.", "Named variables can't bind to && — compiler picked a different overload or failed; the 'move' never happened.", "Callers didn't std::move their arguments — lvalues can't bind to rvalue refs.", "Fixed call sites with std::move where transfer was intended — or changed signature to const& for borrow."),
      ],
    },
    {
      id: "std-move",
      title: "std::move is a cast, not a move",
      simpler: "std::move doesn't move anything — it's just a label change saying 'this is about to expire'. The actual move happens when the result is passed to a move constructor or assignment operator.",
      blocks: [
        text("smv-1", `**std::move** is \`static_cast<T&&>\` — it changes the value category to xvalue, nothing more. The MOVE happens later, when the xvalue binds to a move ctor/assignment.\n\n\`\`\`cpp\nstd::string a = "hi", b;\nb = std::move(a);  // cast → xvalue → move-assign steals buffer\n// a is now moved-from — valid but unspecified\n\`\`\`cpp\n\nNever write \`std::move\` on something you'll use again — you promised it expires.`),
        { id: "smv-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v{1,2,3};
auto w = std::move(v);  // v is moved-from — likely empty
v.push_back(4);         // LEGAL — moved-from is valid state
// but contents unspecified — could be empty, old, anything` },
        question("q-move", "std-move-cast", "std::move actually does...", {
          cast: "Casts to xvalue — enables move; moves nothing itself",
          move: "Moves the object immediately",
          copy: "Copies",
        }, "cast", "It's static_cast<T&&> — the move happens when the result binds to && overloads.", { difficulty: 2 }),
        question("q-mf", "moved-from", "After std::move, the source object is...", {
          valid: "Valid but unspecified — don't rely on contents",
          empty: "Guaranteed empty",
          dead: "Destroyed",
        }, "valid", "Moved-from objects are in a valid but unspecified state — may be empty or anything.", { difficulty: 1 }),
      ],
    },
    {
      id: "overloads",
      title: "Overload resolution and rvalue refs",
      simpler: "When you have both f(T&) and f(T&&), the compiler picks based on the argument's category: lvalue → &, rvalue/xvalue → &&. This is how move semantics get selected automatically.",
      blocks: [
        text("ov-1", `Overload resolution prefers **rvalue refs for rvalues, lvalue refs for lvalues**:\n\n- prvalue/xvalue → \`T&&\` preferred\n- lvalue → \`T&\` or \`const T&\`\n\nThis is how \`vector.push_back(std::move(x))\` selects the move overload while \`push_back(x)\` copies. Named variables are lvalues — \`std::move\` is needed to 'un-name' them for move selection.`),
        { id: "ov-code", type: "code", lang: "cpp", runnable: false, source: `void take(std::string& s)  { /* copy */ }
void take(std::string&& s) { /* move */ }

std::string name = "x";
take(name);              // lvalue → take(&)
take(std::move(name));   // xvalue → take(&&) — MOVES
// name is now moved-from` },
        question("q-ov", "overload-pref", "`take(std::move(name))` selects...", {
          rref: "The && overload — moves from name",
          lref: "The & overload — copies",
          error: "Error",
        }, "rref", "std::move makes it an xvalue — binds to &&, triggering the move overload.", { difficulty: 1 }),
      ],
    },
    {
      id: "forwarding",
      title: "Forwarding references and std::forward",
      simpler: "A `T&&` where T is deduced becomes a 'forwarding reference' — it can bind to anything. Inside, `std::forward<T>(x)` restores the original category so lvalues stay lvalues and rvalues stay rvalues.",
      blocks: [
        text("fwd-1", `**Forwarding reference**: \`template<class T> void f(T&&)\` — when T deduces to \`U&\` it's an lvalue ref, when \`U\` it's an rvalue ref. Binds to anything.\n\nInside, \`std::forward<T>(x)\` casts back to the original category — lvalues stay lvalues (copy), rvalues stay rvalues (move). This is how perfect forwarding preserves value category through wrappers.`),
        { id: "fwd-code", type: "code", lang: "cpp", runnable: false, source: `template<class T>
void forwarder(T&& arg) {
  callee(std::forward<T>(arg));  // restores category
}

int x = 1;
forwarder(x);              // T=int& — lvalue → copy
forwarder(42);             // T=int — rvalue → move
forwarder(std::move(x));   // T=int — rvalue → move` },
        question("q-fwd", "forwarding", "Forwarding references + std::forward enable...", {
          perfect: "Perfect forwarding — preserve lvalue/rvalue through wrappers",
          move: "Always move",
          copy: "Always copy",
        }, "perfect", "Category preserved end-to-end — the wrapper is transparent to overload resolution.", { difficulty: 3 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::move only when you intend to transfer — never on things you'll reuse",
      "Moved-from objects: valid but unspecified — assign or destruct, don't read",
      "&& overloads for sink parameters that take ownership",
      "const& for borrowed parameters — most flexible",
      "std::forward in perfect-forwarding wrappers",
      "noexcept move ops — required for vector reallocation optimization",
    ],
    avoid: [
      "std::move on const objects — binds to const&& which usually copies",
      "Assuming moved-from is empty — it's unspecified",
      "Moving from objects still in use — dangling references",
      "Returning std::move(local) — inhibits NRVO, pessimizes",
      "Rvalue refs as member types — they don't 'store' rvalueness",
    ],
  },

  explain: {
    prompt: "Explain C++ value categories: lvalue/prvalue/xvalue, what std::move actually does, how overload resolution selects copy vs move, and moved-from object guarantees.",
    modelAnswer: "Every expression is an lvalue (named, addressable), prvalue (temporary), or xvalue (expiring). std::move is just static_cast<T&&> — changes category to xvalue, moves nothing itself. Overload resolution prefers T&& for rvalues/xvalues, T&/const T& for lvalues — this selects move vs copy. Moved-from objects are valid but unspecified — contents may be anything; don't rely on them. Forwarding references (T&& with deduced T) + std::forward preserve the original category through wrapper functions — 'perfect forwarding'.",
  },

  reviewQuestions: [
    reviewQuestion("r-cat", "lvalue-prvalue", "std::move(x) yields...", { xvalue: "xvalue — binds to &&", lvalue: "lvalue", prvalue: "prvalue" }, "xvalue", "Cast to expiring value — enables move selection."),
    reviewQuestion("r-move", "std-move-cast", "std::move does...", { cast: "Casts category — moves nothing", move: "Moves immediately", copy: "Copies" }, "cast", "static_cast<T&&> — move happens on binding."),
    reviewQuestion("r-mf", "moved-from", "Moved-from object is...", { valid: "Valid but unspecified", empty: "Empty", dead: "Destroyed" }, "valid", "Don't rely on contents — assign or destruct."),
    reviewQuestion("r-ov", "overload-pref", "f(std::move(x)) with f(T&)/f(T&&)...", { rref: "Selects && — moves", lref: "Selects & — copies", error: "Error" }, "rref", "xvalue binds to rvalue ref."),
    reviewQuestion("r-fwd", "forwarding", "Perfect forwarding preserves...", { category: "Original value category through wrappers", move: "Always moves", copy: "Always copies" }, "category", "std::forward restores lvalue/rvalue."),
    reviewQuestion("r-const", "overload-pref", "std::move on const object...", { copy: "Binds to const&& — usually copies", move: "Moves", error: "Error" }, "copy", "const prevents moving — surprising pitfall."),
  ],

  summary: [
    "lvalue = named/addressable; prvalue = temporary; xvalue = expiring",
    "std::move is a cast to xvalue — moves nothing itself",
    "Overload resolution: rvalues → &&, lvalues → &",
    "Moved-from = valid but unspecified — never rely on contents",
    "Forwarding references + std::forward = perfect forwarding",
    "std::move on const objects usually still copies",
  ],

  sources: [
    { label: "cppreference: Value categories", url: "https://en.cppreference.com/w/cpp/language/value_category" },
    { label: "cppreference: std::move", url: "https://en.cppreference.com/w/cpp/utility/move" },
    { label: "cppreference: std::forward", url: "https://en.cppreference.com/w/cpp/utility/forward" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
