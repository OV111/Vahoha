import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-method-missing",
  title: "method_missing and respond_to_missing?",
  mystery: "An object answers a method that is nowhere in its class. respond_to? says false for the same name, and a library skips that method. What hook is being used, and what must be declared with it?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-method-lookup", "ruby-object-model-basics"],

  shortAnswer:
    "Ruby calls method_missing(name, *args) when lookup finds no method. A class can override it to handle dynamic names, but it must also override respond_to_missing?(name, include_private) so respond_to? stays honest. Call super for names you do not handle, or use BasicObject style proxies when you need a blank slate.",

  ideas: [
    { id: "hook", text: "method_missing receives the missing name and arguments after normal lookup fails" },
    { id: "dynamic", text: "Dynamic APIs use the name to build behavior, for example find_by_status" },
    { id: "respond", text: "respond_to_missing? teaches respond_to? about methods handled by method_missing" },
    { id: "fallback", text: "Unhandled names must call super so Ruby still raises NoMethodError" },
    { id: "cost", text: "Every miss allocates argument arrays and runs code; define real methods for hot paths" },
  ],

  misconceptions: [
    {
      id: "missing-silent",
      belief: "Overriding method_missing means missing methods never raise",
      correction: "Only the names you handle are answered. Calling super for the rest preserves the normal NoMethodError and keeps debugging possible.",
    },
    {
      id: "respond-automatic",
      belief: "respond_to? automatically sees method_missing",
      correction: "It does not. You must override respond_to_missing? as well; otherwise callers and libraries skip your dynamic methods.",
    },
    {
      id: "missing-faster",
      belief: "method_missing is a faster way to define many methods",
      correction: "It runs on every unresolved call and creates arrays for the arguments. define_method builds real methods that normal lookup can find.",
    },
  ],

  sections: [
    {
      id: "hook",
      title: "The last step of lookup",
      simpler: "When Ruby cannot find a method in any instruction book, it asks the object one more question: do you know what to do with this name?",
      blocks: [
        text(
          "hook-1",
          `After the ancestors are searched, Ruby calls \`method_missing(name, *args, &block)\` on the receiver. The default implementation raises \`NoMethodError\`. An override can inspect \`name\` and answer instead.\n\nThis is the hook behind dynamic finders such as \`find_by_status\`: the prefix and suffix are fixed, and the middle of the name carries data.\n\nKeep the override small. Handle the names you own, then call \`super\` for everything else.`,
        ),
        {
          id: "hook-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A tiny dynamic finder",
          source: `class Query
  def initialize(rows)
    @rows = rows
  end

  def method_missing(name, *args, &block)
    if name.to_s.start_with?("find_by_")
      field = name.to_s.delete_prefix("find_by_").to_sym
      value = args.first
      return @rows.find { |row| row[field] == value }
    end
    super
  end
end

q = Query.new([{ status: "draft" }, { status: "live" }])
puts q.find_by_status("live")  # => {:status=>"live"}
q.no_such_method               # => NoMethodError`,
        },
        question(
          "q-hook",
          "hook",
          "When is method_missing called?",
          {
            after: "After normal lookup finds no method",
            before: ["Before lookup starts", "missing-silent"],
            only: "Only for methods ending in ?",
          },
          "after",
          "It is the final fallback in method dispatch.",
        ),
        question(
          "q-fallback",
          "fallback",
          "What should an override do with a name it does not handle?",
          { super: "Call super", nilvalue: "Return nil", raise: "Raise TypeError" },
          "super",
          "super keeps the normal NoMethodError for unknown names.",
        ),
      ],
    },
    {
      id: "dynamic",
      title: "Names that carry meaning",
      simpler: "Some method names are like form fields: the fixed words say what the action is, and the changing part says which field to use.",
      blocks: [
        text(
          "dynamic-1",
          `A dynamic API turns the method name into data. \`find_by_email("a@b.c")\` can become a lookup on the \`email\` column without writing one method per column.\n\nThat flexibility has a cost. A typo becomes a valid name, so \`find_by_emial\` quietly asks for a column that does not exist unless you validate the field.\n\nWhen the set of names is known at load time, \`define_method\` creates real methods with real source locations. Use \`method_missing\` when the set is genuinely open.`,
        ),
        {
          id: "dynamic-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Validate the name before using it",
          source: `class Filters
  FIELDS = %i[status role].freeze

  def initialize(rows)
    @rows = rows
  end

  def method_missing(name, *args)
    field = name.to_s.delete_prefix("by_").to_sym
    return super unless name.to_s.start_with?("by_") && FIELDS.include?(field)
    @rows.select { |row| row[field] == args.first }
  end
end

f = Filters.new([{ role: "admin" }, { role: "user" }])
puts f.by_role("admin")  # => {:role=>"admin"}
f.by_emial("x")          # => NoMethodError`,
        },
        realCase(
          "dynamic-case",
          "The silent typo in a report",
          "A report used find_by_ plus a column name from method_missing without checking the field list.",
          "A misspelled column returned no rows, and the dashboard looked healthy with an empty chart.",
          "Any name with the right prefix was accepted, so a typo never reached an error path.",
          "The hook now checks a fixed field list and calls super for anything else, so typos fail loudly.",
        ),
        question(
          "q-dynamic",
          "dynamic",
          "Why should a dynamic finder validate the field name?",
          { typo: "A typo otherwise becomes a valid but empty query", speed: ["It makes method_missing faster", "missing-faster"], private: "Field names are private" },
          "typo",
          "The name is data, so unknown data must be rejected.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "respond",
      title: "respond_to? must agree",
      simpler: "If an object claims it can do something in a special way, it also has to tell the outside world about it when asked.",
      blocks: [
        text(
          "respond-1",
          `Frameworks call \`respond_to?\` before they call a method. If your object answers \`foo\` only through \`method_missing\` but \`respond_to?(:foo)\` is false, that framework will skip it.\n\nOverride \`respond_to_missing?(name, include_private)\` next to \`method_missing\`. Return true for the same names and call \`super\` for the rest. Include private methods only when \`include_private\` is true.\n\nThe two methods are a pair: changing one without the other makes the object lie about its interface.`,
        ),
        {
          id: "respond-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One rule shared by both hooks",
          source: `class Filters
  FIELDS = %i[status role].freeze

  def method_missing(name, *args)
    field = name.to_s.delete_prefix("by_").to_sym
    return super unless name.to_s.start_with?("by_") && FIELDS.include?(field)
    [field, args.first]
  end

  def respond_to_missing?(name, include_private = false)
    name.to_s.start_with?("by_") && FIELDS.include?(name.to_s.delete_prefix("by_").to_sym) || super
  end
end

f = Filters.new([])
puts f.respond_to?(:by_role)   # => true
puts f.respond_to?(:by_emial)  # => false`,
        },
        question(
          "q-respond",
          "respond",
          "A method works through method_missing but respond_to? returns false. What is missing?",
          { pair: "respond_to_missing?", extra: ["An attr_reader", "respond-automatic"], visibility: "A public setter" },
          "pair",
          "The two hooks must describe the same set of names.",
        ),
      ],
    },
    {
      id: "cost",
      title: "Use the right amount of magic",
      simpler: "A custom doorbell is useful for unexpected guests. If you expect a thousand visitors a second, build a regular door instead.",
      blocks: [
        text(
          "cost-1",
          `Every unresolved call goes through \`method_missing\` with a Symbol, an argument array and a block. That is more work than an ordinary method lookup, and the method has no source location for tools to show.\n\nIf the possible names are known, generate real methods with \`define_method\` in a loop. Keep \`method_missing\` for open-ended proxies and DSLs where the names come from outside data.\n\nIf you need an object with almost no inherited methods, subclass \`BasicObject\` so \`class\`, \`inspect\` and \`puts\` no longer collide with dynamic names.`,
        ),
        compare(
          "cost-compare",
          `def method_missing(name, *args)
  @attributes[name] || super
end`,
          `FIELDS.each do |field|
  define_method(field) { @attributes[field] }
end`,
          "The generated methods are found by normal lookup, checked by respond_to?, and visible to debuggers. Use method_missing only when FIELDS is not known ahead of time.",
        ),
        question(
          "q-cost",
          "cost",
          "The field list is fixed at boot. Which approach is usually better?",
          { defined: "define_method for each field", missing: ["method_missing for every call", "missing-faster"], eval: "String eval at runtime" },
          "defined",
          "Real methods are faster and easier to inspect.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "method_missing for open-ended dynamic names such as find_by_*",
      "respond_to_missing? next to every method_missing override",
      "super for names the object does not handle",
      "BasicObject when inherited methods would collide with dynamic names",
      "define_method when the possible names are known in advance",
    ],
    avoid: [
      "Returning nil for every missing name; that hides typos",
      "Hot paths where a generated method would do",
      "Letting untrusted input choose method names without validation",
      "Forgetting to keep respond_to? and method_missing in sync",
    ],
  },

  explain: {
    prompt: "Explain when Ruby calls method_missing, why respond_to_missing? must be overridden with it, and when define_method is the better choice.",
    modelAnswer:
      "Ruby calls method_missing(name, *args, &block) after normal lookup fails. The default raises NoMethodError. A dynamic finder can inspect the name and answer, but it should call super for names it does not own so typos still fail. respond_to? does not inspect method_missing, so I must override respond_to_missing? with the same rule; otherwise frameworks skip the dynamic methods. The hook is slower than normal dispatch and hides the method from debuggers, so when the set of names is known I generate real methods with define_method instead. BasicObject helps when inherited names like class or inspect would conflict with dynamic ones.",
  },

  reviewQuestions: [
    reviewQuestion("r-when", "hook", "method_missing runs:", { after: "After lookup fails", first: "Before lookup", never: "Only for private methods" }, "after", "It is the final fallback."),
    reviewQuestion("r-super", "fallback", "An unhandled name should:", { sup: "Call super", nilv: "Return nil", skip: "Return false" }, "sup", "super raises the normal NoMethodError."),
    reviewQuestion("r-pair", "respond", "respond_to? learns about dynamic methods through:", { rtm: "respond_to_missing?", mm: "method_missing alone", attr: "attr_reader" }, "rtm", "The hooks must agree."),
    reviewQuestion("r-fixed", "cost", "With a fixed set of names, prefer:", { define: "define_method", miss: "method_missing", eval: "eval" }, "define", "Generated methods use normal lookup."),
  ],

  summary: [
    "method_missing runs after normal lookup fails",
    "Handle only known names and call super for the rest",
    "Dynamic names carry data, so they must be validated",
    "respond_to_missing? makes respond_to? agree with method_missing",
    "method_missing costs more than normal dispatch and hides source locations",
    "Use define_method when the set of names is fixed",
  ],

  sources: [
    { label: "Ruby docs: BasicObject#method_missing", url: "https://docs.ruby-lang.org/en/4.0/BasicObject.html#method-i-method_missing" },
    { label: "Ruby docs: Object#respond_to_missing?", url: "https://docs.ruby-lang.org/en/4.0/Object.html#method-i-respond_to_missing-3F" },
    { label: "Ruby docs: Module#define_method", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-define_method" },
    { label: "Ruby docs: BasicObject", url: "https://docs.ruby-lang.org/en/4.0/BasicObject.html" },
  ],
};
