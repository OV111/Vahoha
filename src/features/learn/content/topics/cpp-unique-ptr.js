// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-unique-ptr",
  title: "C++ unique_ptr and exclusive ownership",
  mystery: "Two pointers to the same heap object — one deletes it, the other keeps using it. Crash. unique_ptr makes this impossible: only ONE owner can exist, enforced at compile time. How does a smart pointer guarantee single ownership?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-rule-of-five"],

  shortAnswer:
    "unique_ptr<T> is exclusive ownership — move-only, can't be copied, deletes on destruction. make_unique is the safe factory (no leak on exception). Custom deleters handle files, sockets, or arrays. File-handle RAII wraps resources so they close on scope exit. unique_ptr makes ownership explicit and compile-time checked.",

  ideas: [
    { id: "exclusive", text: "unique_ptr = sole owner — move-only (no copy), deletes pointee on destruction" },
    { id: "make-unique", text: "make_unique<T>(args) allocates+constructs safely — exception-safe, no raw new/delete" },
    { id: "make-shared", text: "make_shared allocates control block+object together — one allocation, better cache locality" },
    { id: "custom-deleter", text: "unique_ptr<T, Deleter> supports custom cleanup — fclose, closesocket, custom free" },
    { id: "raii-handle", text: "RAII file handle: unique_ptr<FILE, decltype(&fclose)> — closes automatically on scope exit" },
    { id: "array-deleter", text: "unique_ptr<T[]> uses delete[] — for arrays; unique_ptr<T> uses delete — single objects" },
  ],

  misconceptions: [
    {
      id: "unique-copies",
      belief: "unique_ptr can be copied like shared_ptr",
      correction: "unique_ptr is move-only — copying would create two owners. Use std::move to transfer ownership.",
    },
    {
      id: "make-vs-new",
      belief: "new + unique_ptr is as safe as make_unique",
      correction: "new T() then unique_ptr can leak if constructor throws between them; make_unique is atomic — prefer it.",
    },
    {
      id: "shared-for-one",
      belief: "Use shared_ptr when you might need sharing later",
      correction: "Start with unique_ptr — it's cheaper and can convert to shared_ptr if needed later. shared_ptr has atomic refcount overhead.",
    },
  ],

  sections: [
    {
      id: "ownership",
      title: "Exclusive ownership model",
      simpler: "unique_ptr is a key that can only be held by ONE person. You can give it away (move), but you can't photocopy it (copy). When the holder goes out of scope, the key is destroyed and the door locks forever.",
      blocks: [
        text("own-1", `**unique_ptr** models exclusive ownership:\n\n- Move-only — \`std::unique_ptr<T> p = std::move(q)\` transfers ownership\n- Copy is deleted — \`auto r = p;\` won't compile\n- Destructor deletes pointee — automatic cleanup\n- \`get()\` for raw access without transferring ownership\n\nThis makes ownership explicit — the compiler enforces single ownership.`),
        { id: "own-code", type: "code", lang: "cpp", runnable: false, source: `auto p = std::make_unique<Widget>(42);
auto q = std::move(p);   // ownership transferred
// p is now nullptr — q owns the Widget
// auto r = p;           // ERROR — unique_ptr is move-only` },
        question("q-own", "exclusive", "unique_ptr enforces...", {
          single: "Single ownership — move-only, can't copy",
          shared: "Shared ownership",
          raw: "Raw pointer semantics",
        }, "single", "Move-only design guarantees exactly one owner — compile-time enforced.", { difficulty: 1 }),
        realCase("own-case", "The double-free that unique_ptr prevented", "A resource manager held raw pointers to connections — cleanup code freed them, but error paths also freed them. Double-free crashes in production.", "Manual memory management — multiple cleanup paths could free the same resource.", "Raw pointers with manual delete — no ownership tracking.", "unique_ptr per connection — single owner, automatic cleanup, no double-free possible."),
      ],
    },
    {
      id: "factories",
      title: "make_unique and make_shared",
      simpler: "make_unique and make_shared are factory functions that allocate AND construct in one call — exception-safe, no raw new/delete needed. make_shared also allocates the control block together (one allocation, better locality).",
      blocks: [
        text("fac-1", `**make_unique / make_shared** are the preferred factories:\n\n\`auto p = std::make_unique<T>(args);\` — allocates + constructs, exception-safe\n\`auto p = std::make_shared<T>(args);\` — same + shared control block in one allocation\n\nAlways prefer over \`new T()\` wrapped in smart pointer — the two-step version can leak if construction throws.`),
        { id: "fac-code", type: "code", lang: "cpp", runnable: false, source: `auto w = std::make_unique<Widget>(42, "name");
auto s = std::make_shared<Widget>(42, "name");

// vs dangerous:
std::unique_ptr<Widget> p(new Widget(42));  // leak if ctor throws
// between new and unique_ptr construction` },
        question("q-fac", "make-unique", "Why prefer make_unique over new + unique_ptr?", {
          safe: "Exception-safe — atomic alloc+construct, no leak window",
          fast: "Faster",
          style: "Style only",
        }, "safe", "new T() then wrapping can leak if T's constructor throws — make_unique does both atomically.", { difficulty: 2 }),
        realCase("fac-case", "The leak on exception", "A factory did `unique_ptr<T> p(new T(args))` — if T's constructor threw, the allocated memory leaked before the unique_ptr could take ownership.", "Two-step alloc+wrap isn't atomic — exception between them leaks.", "new expression separated from smart pointer construction.", "Switched to make_unique — single atomic operation, no leak window."),
      ],
    },
    {
      id: "deleters",
      title: "Custom deleters and RAII handles",
      simpler: "Custom deleters let unique_ptr manage any resource — files, sockets, handles — with automatic cleanup on scope exit, like a key that unlocks the door when you leave.",
      blocks: [
        text("del-1", `**Custom deleters** let unique_ptr manage non-heap resources:\n\n\`std::unique_ptr<FILE, decltype(&fclose)> f(fopen(...), &fclose);\` — file closes automatically.\n\n**RAII handle pattern**: wrap resource in unique_ptr with custom deleter — resource released on scope exit, exception-safe.\n\n**Array deleter**: \`unique_ptr<T[]>\` uses delete[]; \`unique_ptr<T>\` uses delete — don't mix.`),
        { id: "del-code", type: "code", lang: "cpp", runnable: false, source: `using FilePtr = std::unique_ptr<FILE, decltype(&fclose)>;
FilePtr f(fopen("data.txt", "r"), &fclose);  // closes on scope exit

// Array:
std::unique_ptr<int[]> arr(new int[100]);  // delete[] — correct` },
        question("q-del", "custom-deleter", "unique_ptr with custom deleter enables...", {
          raai: "RAII for any resource — files, sockets, handles",
          fast: "Faster",
          copy: "Copying",
        }, "raai", "Custom deleter makes unique_ptr manage ANY resource with proper cleanup — the RAII pattern.", { difficulty: 2 }),
        realCase("del-case", "The file that stayed open", "A function opened files with fopen and returned early on errors — file handles leaked on error paths.", "Manual fclose missed on early returns — resource leak.", "No RAII — cleanup depended on remembering fclose on every path.", "unique_ptr<FILE, fclose> — file closes automatically on ALL exits including exceptions."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "unique_ptr as default smart pointer — start here",
      "make_unique/make_shared factories — never raw new+wrap",
      "Custom deleters for files, sockets, handles — RAII",
      "unique_ptr<T[]> for arrays — correct delete[]",
      "Pass unique_ptr by value for ownership transfer",
      "Release() when you need raw pointer without ownership",
    ],
    avoid: [
      "Copying unique_ptr — it's move-only by design",
      "new + unique_ptr — use make_unique (exception safety)",
      "shared_ptr when unique_ptr suffices — atomic overhead",
      "unique_ptr<T> for arrays — use unique_ptr<T[]>",
      "get() then deleting — defeats the purpose",
    ],
  },

  explain: {
    prompt: "Explain unique_ptr: exclusive ownership, make_unique/make_shared, custom deleters for RAII, and array handling.",
    modelAnswer: "unique_ptr<T> models exclusive ownership — move-only (copy deleted), deletes pointee on destruction. make_unique/make_shared are exception-safe factories (prefer over new+wrap — no leak window). make_shared allocates control block+object together (one alloc, better locality). Custom deleters (unique_ptr<T, Deleter>) enable RAII for files/sockets/handles — automatic cleanup on all exits. unique_ptr<T[]> uses delete[] for arrays. Pass by value for ownership transfer; get() for non-owning access; release() to surrender ownership.",
  },

  reviewQuestions: [
    reviewQuestion("r-own", "exclusive", "unique_ptr ownership is...", { single: "Single — move-only", shared: "Shared", copyable: "Copyable" }, "single", "Compile-time enforced single owner."),
    reviewQuestion("r-fac", "make-unique", "make_unique preferred because...", { safe: "Exception-safe atomic alloc+construct", fast: "Faster", style: "Style" }, "safe", "No leak window between new and wrap."),
    reviewQuestion("r-del", "custom-deleter", "Custom deleter enables...", { raai: "RAII for any resource type", fast: "Speed", copy: "Copy" }, "raai", "FILE*, sockets, handles — automatic cleanup."),
    reviewQuestion("r-arr", "array-deleter", "unique_ptr<T[]> uses...", { deletearr: "delete[] for arrays", delete: "delete", free: "free" }, "deletearr", "Array form needs matching delete[]."),
    reviewQuestion("r-shared", "make-shared", "make_shared advantage...", { together: "Control block + object in one allocation", faster: "Faster", safer: "Safer" }, "together", "Single allocation, better cache locality."),
    reviewQuestion("r-move", "exclusive", "Transferring unique_ptr uses...", { move: "std::move — ownership transfer", copy: "Copy", share: "Share" }, "move", "Move-only — std::move required."),
  ],

  summary: [
    "unique_ptr = exclusive ownership, move-only",
    "Deletes pointee automatically on destruction",
    "make_unique/make_shared = exception-safe factories",
    "Custom deleters = RAII for any resource",
    "unique_ptr<T[]> for arrays — delete[] correct",
    "Default smart pointer — upgrade to shared_ptr if needed",
  ],

  sources: [
    { label: "cppreference: unique_ptr", url: "https://en.cppreference.com/w/cpp/memory/unique_ptr" },
    { label: "cppreference: make_unique", url: "https://en.cppreference.com/w/cpp/memory/unique_ptr/make_unique" },
    { label: "cppreference: make_shared", url: "https://en.cppreference.com/w/cpp/memory/shared_ptr/make_shared" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
