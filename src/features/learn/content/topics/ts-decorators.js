// Same shape as ts-classes.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-decorators",
  title: "Decorators: standard, legacy and NestJS",
  mystery: "The @Cacheable decorator looked like magic: methods were wrapped, timed and logged without the class knowing. Six months later a framework upgrade broke every decorator in the app at once. What had they actually been calling?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-classes"],

  shortAnswer:
    "Decorators are functions that receive a class or member and return a modified version — syntax for cross-cutting concerns like logging, caching, DI and validation. TC39 standard decorators (TS 5.0+) and legacy experimental decorators have different signatures and semantics; decorator factories return the decorator. NestJS and Angular-style frameworks are built on the legacy model plus reflect-metadata for runtime type information.",

  ideas: [
    { id: "what-decorator", text: "A decorator is a function applied to a class or member at definition time" },
    { id: "standard-vs-legacy", text: "TC39 standard decorators and TS experimental decorators have different signatures and return conventions" },
    { id: "factory", text: "A decorator factory is a function that returns a decorator, enabling @WithArgs(...) configuration" },
    { id: "cross-cutting", text: "Decorators centralize logging, caching, auth, DI and validation without touching business logic" },
    { id: "reflect-metadata", text: "reflect-metadata exposes runtime type info that legacy decorators and DI frameworks rely on" },
    { id: "nestjs", text: "NestJS decorators declare routes, injectables and params; the framework reads them via reflect-metadata" },
  ],

  misconceptions: [
    {
      id: "decorator-is-syntax",
      belief: "@Decorator is special syntax the runtime understands",
      correction: "It is syntactic sugar for a function call the compiler inserts. Standard and legacy decorators call different signatures — the same @ syntax means different things depending on tsconfig.",
    },
    {
      id: "types-at-runtime",
      belief: "decorators can read TypeScript types at run time",
      correction: "Types are erased. Legacy decorators get design:type metadata only because reflect-metadata emits it; standard decorators get no type info at all.",
    },
    {
      id: "nest-plain-ts",
      belief: "NestJS decorators work in any TypeScript project with no setup",
      correction: "They require experimentalDecorators, emitDecoratorMetadata and reflect-metadata imported at bootstrap. Without them the decorators are inert or fail.",
    },
  ],

  sections: [
    {
      id: "what",
      title: "What a decorator actually is",
      simpler:
        "A decorator is a customs stamp applied as the document is filed. The filing clerk (compiler) applies your stamp function to the class or method before anyone else sees it.",
      blocks: [
        text(
          "what-1",
          `A decorator is a **function** that receives a class or class member and returns a replacement (or mutates it). The \`@Name\` syntax is sugar the compiler lowers to a call:

\`\`\`ts
function Logged(target: any, key: string, descriptor: PropertyDescriptor) {
  const original = descriptor.value;
  descriptor.value = function (...args: unknown[]) {
    console.log(\`calling \${key}\`);
    return original.apply(this, args);
  };
  return descriptor;
}

class Service {
  @Logged
  save() { /* ... */ }
}
\`\`\`\`

Decorators run **once at class definition time**, not per instance or per call (except the wrapped method body, which runs per call). They are the TypeScript answer to cross-cutting concerns: logging, timing, caching, auth checks, dependency injection, validation — applied declaratively at the declaration site instead of wrapped by hand everywhere.`,
        ),
        {
          id: "what-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// roughly what the compiler emits for @Logged on save():
class Service {}
Service.prototype.save = Logged(
  Service.prototype, "save",
  Object.getOwnPropertyDescriptor(Service.prototype, "save")
).value;

// decorator kinds by placement:
@Component        // class decorator: receives the constructor
class Ctrl {}

class Repo {
  @Inject(TOKEN)  // parameter/property decorator: DI metadata
  db!: Database;

  @Get("/users")  // method decorator: route registration
  list() {}
}`,
        },
        question(
          "q-when-runs",
          "what-decorator",
          "When does a method decorator's wrapping function run?",
          {
            once: "Once, at class definition time — it returns the wrapped method",
            percall: "On every method call",
            instance: "On every instantiation",
          },
          "once",
          "The decorator itself runs once; the wrapper it installs runs per call.",
        ),
        question(
          "q-sugar",
          "what-decorator",
          "What is @Logged actually?",
          {
            fn: "Syntactic sugar for a function call the compiler inserts",
            keyword: "A reserved keyword",
            runtime: "A runtime built-in",
          },
          "fn",
          "Decorators are functions invoked by compiler-generated code; nothing special exists at run time.",
        ),
      ],
    },
    {
      id: "models",
      title: "Standard vs legacy decorators",
      simpler:
        "Two customs offices use the same stamp but different forms. The legacy form (experimentalDecorators) hands you the target and descriptor; the TC39 standard form hands you a context object and an accessor — and returns differently.",
      blocks: [
        text(
          "models-1",
          `TypeScript supports two decorator models, controlled by tsconfig:

**Legacy / experimental** (\`experimentalDecorators: true\`): the old Angular/NestJS model. Signatures like \`(target, propertyKey, descriptor)\` for methods, \`(target, propertyKey)\` for fields. Returns replace the descriptor. Requires \`emitDecoratorMetadata\` for type metadata. This is what most frameworks still use.

**Standard / TC39** (TS 5.0+, no flag needed): the new ECMAScript proposal. Decorators receive a **context object** (\`{ kind, name, access, ... }\`) and return an initializer or replacement. Cleaner semantics — decorators compose properly, fields are real, no descriptor hackery.

\`\`\`ts
// legacy
function Log(target: any, key: string, desc: PropertyDescriptor) { ... }

// standard (TS 5)
function Log(value: Function, context: ClassMethodDecoratorContext) {
  return function (this: unknown, ...args: unknown[]) {
    console.log(context.name);
    return value.apply(this, args);
  };
}
\`\`\`\n\nYou cannot mix them freely: the tsconfig flag decides which signature your decorators get. Migrating a codebase means rewriting every decorator, not flipping a flag.`,
        ),
        {
          id: "models-code",
          type: "code",
          lang: "json",
          runnable: false,
          source: `{
  "compilerOptions": {
    // legacy model — required by NestJS, Angular, TypeORM:
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,

    // standard model is the default in TS 5+; to opt OUT of
    // experimental and use TC39 decorators, simply omit the flags
    // (or set experimentalDecorators: false)
  }
}

// the same @ syntax calls different functions depending on the flag:
//   experimentalDecorators: true  -> (target, key, descriptor)
//   false / omitted               -> (value, context)`,
        },
        compare(
          "models-compare",
          `// legacy signature
function Log(target: any, key: string, desc: PropertyDescriptor) { ... }`,
          `// standard signature (TS 5+)
function Log(value: Function, ctx: ClassMethodDecoratorContext) { ... }`,
          "Same @Log syntax, different function signature — the tsconfig flag decides which contract your decorator must satisfy.",
        ),
        question(
          "q-flag",
          "standard-vs-legacy",
          "Which tsconfig flags enable the legacy decorator model?",
          {
            both: "experimentalDecorators: true (and emitDecoratorMetadata for type info)",
            standard: "No flags; it is the default",
            target: "target: ESNext only",
          },
          "both",
          "experimentalDecorators opts into the old model; emitDecoratorMetadata adds the runtime type metadata DI frameworks need.",
        ),
        question(
          "q-migrate",
          "standard-vs-legacy",
          "What does migrating a NestJS codebase from legacy to standard decorators require?",
          {
            rewrite: "Rewriting every decorator to the new signature — the flag alone is not enough",
            flag: "Flipping experimentalDecorators to false",
            nothing: "Nothing; they are interchangeable",
          },
          "rewrite",
          "The two models call decorators differently; the framework's decorators are written for one model.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "factory",
      title: "Decorator factories: @Dec(args)",
      simpler:
        "A decorator factory is a vending machine that dispenses a stamp. You put coins in (arguments), it gives you the stamp (the decorator) — which is then applied to your class.",
      blocks: [
        text(
          "factory-1",
          `Plain \`@Dec\` gives the decorator no arguments. To configure it — \`@Cacheable({ ttl: 60 })\`, \`@Get("/users")\`, \`@UseGuards(AuthGuard)\` — you need a **decorator factory**: a function that returns a decorator.

\`\`\`ts
function Cacheable(options: { ttl: number }) {
  return function (target: any, key: string, desc: PropertyDescriptor) {
    const original = desc.value;
    const cache = new Map<string, unknown>();
    desc.value = function (...args: unknown[]) {
      const k = JSON.stringify(args);
      if (!cache.has(k)) cache.set(k, original.apply(this, args));
      return cache.get(k);
    };
    return desc;
  };
}

class Api {
  @Cacheable({ ttl: 60 })
  getUser(id: number) { /* ... */ }
}
\`\`\`\`

Evaluation order: \`Cacheable({ttl:60})\` runs **first** and returns the decorator; then the decorator runs on the method. The factory pattern is how every configurable decorator in NestJS/Angular works — @Get(path), @Body(), @Inject(token) are all factories.`,
        ),
        {
          id: "factory-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// factory: returns the decorator
function Role(...roles: string[]) {
  return function (target: any, key: string, desc: PropertyDescriptor) {
    // attach metadata the guard will read later
    Reflect.defineMetadata("roles", roles, target, key);
    return desc;
  };
}

class Admin {
  @Role("admin", "owner")   // factory called with args, then decorator applied
  deleteAll() {}
}

// NestJS built-ins are the same shape:
//   @Get("/users")        -> factory(path) -> decorator
//   @UseGuards(AuthGuard) -> factory(guard) -> decorator
//   @Body()               -> factory() -> decorator (no args)`,
        },
        question(
          "q-factory",
          "factory",
          "In `@Cacheable({ ttl: 60 })`, what runs first?",
          {
            factory: "Cacheable({ttl:60}) — it returns the decorator, which is then applied to the method",
            decorator: "The decorator applies first, then the factory",
            same: "Both run simultaneously",
          },
          "factory",
          "Decorator factories evaluate outermost-first: arguments produce the decorator, which then decorates the target.",
        ),
        question(
          "q-no-parens",
          "factory",
          "Why does `@Cacheable` (no parentheses) fail when Cacheable is a factory?",
          {
            wrong: "The decorator receives the factory function itself, not the configured decorator",
            syntax: "It is a syntax error",
            nothing: "It works fine",
          },
          "wrong",
          "Without (), the factory function is applied as the decorator — its return (a decorator) is ignored or misused. You must call it to get the decorator.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "crosscut",
      title: "Cross-cutting concerns and reflect-metadata",
      simpler:
        "Logging, timing, caching and auth are the same worry wrapped around every method. A decorator wraps them once, at the declaration, so the business logic stays clean.",
      blocks: [
        text(
          "crosscut-1",
          `The classic use: **method decorators** that wrap the original with cross-cutting behavior — log entry/exit, measure duration, cache results, check permissions, validate arguments.

\`\`\`ts
function Timed(target: any, key: string, desc: PropertyDescriptor) {
  const original = desc.value;
  desc.value = async function (...args: unknown[]) {
    const t = performance.now();
    try {
      return await original.apply(this, args);
    } finally {
      console.log(\`\${key} took \${performance.now() - t}ms\`);
    }
  };
  return desc;
}
\`\`\`\n\n**Class decorators** receive the constructor and can replace or wrap it — registering the class in a container, freezing it, adding static metadata.\n\n**reflect-metadata** is the companion library: \`import 'reflect-metadata'\` plus \`emitDecoratorMetadata\` emits \`design:type\`, \`design:paramtypes\` and \`design:returntype\` metadata that DI frameworks read to know what to inject. It is how NestJS knows a constructor param is a \`UserService\` when types are erased. Without it, decorators still run but have no type information to work with.`,
        ),
        {
          id: "crosscut-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `import "reflect-metadata";

function Injectable() {
  return function (target: Function) {
    Reflect.defineMetadata("injectable", true, target);
  };
}

@Injectable()
class UserService {
  constructor(private db: Database) {} // emitDecoratorMetadata records Database
}

// framework bootstrap reads the metadata:
const deps = Reflect.getMetadata("design:paramtypes", UserService);
// deps = [Database] — enough to construct it with the right args`,
        },
        question(
          "q-metadata",
          "reflect-metadata",
          "What does emitDecoratorMetadata + reflect-metadata provide that plain decorators don't?",
          {
            types: "Runtime access to the erased TypeScript types (design:paramtypes etc.)",
            speed: "Faster decorators",
            syntax: "New decorator syntax",
          },
          "types",
          "Types are erased; the metadata flags re-emit just enough type info for DI frameworks to wire dependencies.",
        ),
        question(
          "q-class-dec",
          "cross-cutting",
          "What can a class decorator do that a method decorator cannot?",
          {
            ctor: "Receive and replace/wrap the constructor itself — register, freeze, add statics",
            methods: "Wrap every method automatically",
            fields: "Type the fields",
          },
          "ctor",
          "Class decorators see the constructor; method decorators see one member. Registration and construction-time concerns belong at class level.",
          { difficulty: 2 },
        ),
        realCase(
          "crosscut-case",
          "The API that logged nothing",
          "An Express-style API wanted request logging on every handler. Devs wrapped each handler in a log() call by hand.",
          "New endpoints kept shipping without logging; two handlers logged twice because someone wrapped an already-wrapped function.",
          "Cross-cutting behavior duplicated per call site drifts — some get it, some don't, some twice.",
          "A @Logged() method decorator (or NestJS interceptor) wrapped handlers once at declaration. Every endpoint logged uniformly and double-wrapping became impossible.",
        ),
      ],
    },
    {
      id: "nestjs",
      title: "NestJS decorators in practice",
      simpler:
        "NestJS is a city built on decorator street signs: @Controller marks the building, @Get marks the doors, @Injectable marks the staff, and reflect-metadata is the registry that reads all the signs.",
      blocks: [
        text(
          "nestjs-1",
          `NestJS is the largest consumer of legacy decorators. Its whole architecture is metadata-driven:

\`\`\`ts
@Injectable()                    // class decorator: register as provider
export class UsersService {
  constructor(private db: Database) {}  // DI via design:paramtypes metadata

  @Get(":id")                   // method decorator: HTTP route
  findOne(@Param("id") id: string) { ... }
}

@Controller("users")            // class decorator: route prefix
export class UsersController {
  constructor(private users: UsersService) {}

  @Get()                       // GET /users
  list() { return this.users.findAll(); }

  @Post()                      // POST /users
  @UseGuards(AuthGuard)        // stacked decorators compose
  create(@Body() dto: CreateUserDto) { ... }
}
\`\`\`\`

Every decorator is a **factory** producing metadata the Nest runtime reads at bootstrap: routes, guards, pipes, interceptors, injected providers. This is why the tsconfig trio (\`experimentalDecorators\`, \`emitDecoratorMetadata\`, \`reflect-metadata\` import) is mandatory — remove any and the framework goes blind. The same pattern powers Angular (components, DI) and TypeORM (entities).`,
        ),
        {
          id: "nestjs-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// the metadata flow, simplified:
// 1. decorators run at import time, storing metadata via Reflect
// 2. NestFactory.create() scans the metadata
// 3. routes, guards and providers are wired from what it finds

// without emitDecoratorMetadata, constructor injection fails:
constructor(private users: UsersService) {}
// design:paramtypes is never emitted -> Nest can't know to inject UsersService
// -> runtime error: can't resolve dependencies`,
        },
        question(
          "q-nest-metadata",
          "nestjs",
          "Why does NestJS constructor injection fail without emitDecoratorMetadata?",
          {
            erased: "Types are erased; the metadata flag is what re-emits param types for the DI container",
            syntax: "The decorators need it for syntax",
            speed: "It is faster with it",
          },
          "erased",
          "DI needs runtime type info; emitDecoratorMetadata is the bridge from erased types to Reflect metadata.",
        ),
        question(
          "q-stack",
          "nestjs",
          "What does stacking @Post() and @UseGuards(AuthGuard) on one method do?",
          {
            both: "Registers the POST route AND attaches the auth guard to it",
            last: "Only the last decorator applies",
            error: "A conflict error",
          },
          "both",
          "Decorators compose: each contributes its own metadata to the same method.",
        ),
        realCase(
          "nestjs-case",
          "The service that injected undefined",
          "A NestJS service injected a repository via constructor(private repo: Repo). It worked locally; in the Docker deploy every request 500'd with 'cannot read property of undefined'.",
          "The whole API was down until rollback; local dev never reproduced it.",
          "The production build ran tsc with emitDecoratorMetadata accidentally off (a shared tsconfig override), so design:paramtypes was never emitted and Nest injected undefined.",
          "The tsconfig was fixed, a startup smoke test asserted every provider resolved, and the metadata flags are now verified in CI.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Cross-cutting concerns — logging, timing, caching, auth — as method decorators",
      "Decorator factories for configurable behavior (@Get(path), @Cacheable({ttl}))",
      "Class decorators for registration, metadata and construction-time wiring",
      "reflect-metadata + emitDecoratorMetadata when building or using DI frameworks",
    ],
    avoid: [
      "Mixing standard and legacy decorator models in one project",
      "Expecting decorators to see TypeScript types without reflect-metadata",
      "Deep decorator stacks that hide control flow — prefer explicit middleware when logic gets complex",
    ],
  },

  explain: {
    prompt: "What is a decorator under the hood, how do standard and legacy decorators differ, what is a decorator factory, and why does NestJS need reflect-metadata?",
    modelAnswer:
      "A decorator is a function the compiler calls at class-definition time, with @Name as sugar for that call; it can wrap methods, register classes or attach metadata. TypeScript supports two models: legacy experimentalDecorators uses (target, key, descriptor) signatures and powers NestJS/Angular/TypeORM, while the TC39 standard model in TS 5+ passes a context object and has different return conventions — migrating means rewriting decorators, not flipping a flag. A decorator factory is a function returning a decorator, enabling @Dec(args) configuration; the factory evaluates first, then the returned decorator applies. reflect-metadata plus emitDecoratorMetadata re-emits erased type info (design:paramtypes etc.) that DI containers read to wire constructor dependencies — without it NestJS cannot resolve providers, which is why the tsconfig trio is mandatory.",
  },

  reviewQuestions: [
    reviewQuestion("r-what", "what-decorator", "A decorator is...", { fn: "A function applied to a class or member at definition time", syntax: "Reserved syntax", runtime: "A runtime builtin" }, "fn", "The @ syntax is sugar for a compiler-inserted call."),
    reviewQuestion("r-models", "standard-vs-legacy", "What decides which decorator signature your code gets?", { flag: "The tsconfig experimentalDecorators flag", syntax: "The @ syntax used", version: "The TS version alone" }, "flag", "Legacy vs standard is a config choice, not syntax."),
    reviewQuestion("r-factory", "factory", "@Cacheable({ttl: 60}) works because...", { returns: "Cacheable(args) returns the decorator that is then applied", direct: "Decorators accept arguments natively", parse: "The parser handles it" }, "returns", "Factories produce configured decorators."),
    reviewQuestion("r-metadata", "reflect-metadata", "emitDecoratorMetadata exists because...", { erased: "Types are erased; it re-emits param/return type info for DI", speed: "It speeds decorators", syntax: "It enables syntax" }, "erased", "DI frameworks need runtime type info that erasure removed."),
    reviewQuestion("r-nest", "nestjs", "NestJS constructor injection depends on...", { metadata: "design:paramtypes metadata emitted by emitDecoratorMetadata", names: "Parameter names", order: "Argument order" }, "metadata", "The DI container reads Reflect metadata to know what to inject."),
    reviewQuestion("r-crosscut", "cross-cutting", "The main benefit of method decorators is...", { centralize: "Cross-cutting behavior applied once at declaration instead of per call site", speed: "Faster methods", types: "Better types" }, "centralize", "Logging/caching/auth wrap uniformly without touching business logic."),
  ],

  summary: [
    "Decorators are functions the compiler applies at definition time; @ is sugar",
    "Legacy (experimentalDecorators) and TC39 standard models have different signatures",
    "Decorator factories enable @Dec(args) configuration",
    "Cross-cutting concerns — logging, caching, auth, DI — belong in decorators",
    "reflect-metadata + emitDecoratorMetadata expose erased types to DI frameworks",
    "NestJS/Angular/TypeORM are built on the legacy model and its metadata",
  ],

  sources: [
    { label: "TypeScript Handbook: Decorators", url: "https://www.typescriptlang.org/docs/handbook/decorators.html" },
    { label: "TypeScript 5.0 release notes: standard decorators", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html" },
    { label: "TC39: Decorators proposal", url: "https://github.com/tc39/proposal-decorators" },
    { label: "reflect-metadata on npm", url: "https://www.npmjs.com/package/reflect-metadata" },
    { label: "NestJS docs: Decorators", url: "https://docs.nestjs.com/custom-decorators" },
    { label: "TypeScript docs: experimentalDecorators", url: "https://www.typescriptlang.org/tsconfig/#experimentalDecorators" },
  ],
};
