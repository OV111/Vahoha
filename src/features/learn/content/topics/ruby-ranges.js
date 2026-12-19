import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-ranges",
  title: "Range objects: inclusive, exclusive, endless and beginless",
  mystery: "A score of 59.5 passes a grade check, and a range with no start works in a case statement but raises when you call each. A Range is not a list — so what is it?",
  minutes: 20,
  lang: "ruby",
  requires: ["ruby-object-model-basics", "ruby-enumerable"],

  shortAnswer:
    "A Range stores two endpoints and an exclude_end? flag. It does not store the values between them. Two dots include the end, three dots exclude it. An endless range such as (1..) has a nil end and arrived in Ruby 2.6; a beginless range such as (..5) has a nil begin and arrived in Ruby 2.7. cover? compares endpoints, include? iterates.",

  ideas: [
    { id: "object", text: "Range is an object with begin, end and exclude_end?; it holds endpoints, not values" },
    { id: "inclusive", text: "a..b includes b; a...b excludes it; to_a materializes the values" },
    { id: "membership", text: "cover? compares endpoints; include? iterates every value" },
    { id: "endless", text: "(1..) has a nil end, added in Ruby 2.6, and works with take_while and case" },
    { id: "beginless", text: "(..5) has a nil begin, added in Ruby 2.7, and works in case and slicing but raises on each" },
  ],

  misconceptions: [
    {
      id: "range-is-array",
      belief: "A Range stores every value between its endpoints",
      correction: "It stores only begin, end and a flag. Iteration produces values one at a time; to_a is the call that builds the whole array.",
    },
    {
      id: "cover-same",
      belief: "cover? and include? always give the same answer",
      correction: "cover? compares endpoints, so (1..3).cover?(2.5) is true. include? iterates, so (1..3).include?(2.5) is false.",
    },
    {
      id: "beginless-each",
      belief: "A beginless range can be iterated like any other range",
      correction: "each on a beginless range raises TypeError because there is no starting value. Slicing and case equality still work.",
    },
  ],

  sections: [
    {
      id: "object",
      title: "Two endpoints and a flag",
      simpler:
        "A range is a note that says where a span starts and ends. It does not list everything inside the span; that is why a huge span costs almost nothing to write down.",
      blocks: [
        text(
          "object-1",
          `A \`Range\` object has \`begin\`, \`end\` and \`exclude_end?\`. The literal \`1..3\` is inclusive; \`1...3\` excludes the end. Nothing is stored between the endpoints — \`to_a\` is what materializes the sequence.\n\nBecause of that, \`(1..1_000_000)\` is a small object. Iterating it one item at a time is cheap; converting it to an array is not.\n\n\`each\` on an endless range would never finish, so use it with \`take\`, \`first\` or \`take_while\` instead.`,
        ),
        {
          id: "object-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The endpoints are visible",
          source: `r = (1..3)
puts r.begin           # => 1
puts r.end             # => 3
puts r.exclude_end?    # => false
puts r.to_a            # => [1, 2, 3]

s = (1...3)
puts s.exclude_end?    # => true
puts s.to_a            # => [1, 2]
puts ("a".."c").to_a   # => ["a", "b", "c"]`,
        },
        question(
          "q-object",
          "object",
          "What does a Range hold between its endpoints?",
          {
            nothing: "Nothing; values are produced on iteration",
            array: ["An array of all values", "range-is-array"],
            count: "Only the count of values",
          },
          "nothing",
          "A Range stores begin, end and exclude_end? only.",
        ),
        question(
          "q-dots",
          "inclusive",
          "What does (1...3).to_a return?",
          { a: "[1, 2]", b: "[1, 2, 3]", c: "[2, 3]" },
          "a",
          "Three dots exclude the end value.",
        ),
      ],
    },
    {
      id: "membership",
      title: "cover? compares, include? walks",
      simpler:
        "cover? looks at the two fence posts and says whether a point lies between them. include? walks every step inside the fence and looks for an exact match.",
      blocks: [
        text(
          "membership-1",
          `\`cover?\` checks whether the value lies between \`begin\` and \`end\` using comparison. It is fast and does not iterate.\n\n\`include?\` calls \`each\` and compares every element. That is slower, but it gives the right answer for values that are not in the sequence — a float such as 2.5 is inside \`1..3\` yet is not one of its integer elements.\n\nUse \`cover?\` for continuous ranges such as times and prices. Use \`include?\` when membership means "is one of the values this range yields".`,
        ),
        {
          id: "membership-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A float exposes the difference",
          source: `r = (1..3)
puts r.cover?(2.5)     # => true
puts r.include?(2.5)   # => false
puts r.cover?(4)       # => false

prices = (10.0..20.0)
puts prices.cover?(15.5)   # => true
puts (1..1_000_000).cover?(500_000)  # => true, no iteration`,
        },
        question(
          "q-cover",
          "membership",
          "Which method answers 'is this timestamp inside the window?' without walking the range?",
          { cover: "cover?", include: ["include?", "cover-same"], member: "to_a.include?" },
          "cover",
          "cover? compares endpoints; it is the right tool for continuous values.",
        ),
        realCase(
          "membership-case",
          "The discount that applied to the wrong cent",
          "A pricing rule used include? to check whether an amount of 19.995 fell in the 10..20 discount band.",
          "The discount was silently denied, and support could not reproduce it with whole numbers.",
          "include? walks the integer sequence, so a float is never one of its elements; cover? compares endpoints.",
          "The rule switched to cover? and added a test with a fractional amount.",
        ),
      ],
    },
    {
      id: "endless",
      title: "Endless ranges: (1..)",
      simpler:
        "A range with a starting post and no end post. You can walk along it as far as you like, but you must decide when to stop.",
      blocks: [
        text(
          "endless-1",
          `An **endless range** has \`end == nil\`. The literal \`(1..)\` was added in Ruby 2.6 and means "from 1 onward". \`(1...)\` is also endless and differs only in the exclude flag.\n\nIt is useful for slicing (\`items[2..]\`), for \`case\` branches such as \`when 80..\`, and for streams you consume with \`take\` or \`take_while\`. Calling \`to_a\` on one never returns.\n\nRuby 4.0 fixed several edge cases for unbounded ranges, including \`Range#max\` on beginless integer ranges and \`Range#overlap?\` on infinite ranges.`,
        ),
        {
          id: "endless-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Stop deliberately",
          source: `r = (1..)
puts r.begin   # => 1
puts r.end     # => nil
puts r.take(4) # => [1, 2, 3, 4]
puts r.lazy.map { |n| n * n }.find { |n| n > 50 }  # => 64

puts [1, 2, 3, 4, 5][2..]   # => [3, 4, 5]
puts r.size                # => Infinity`,
        },
        question(
          "q-endless",
          "endless",
          "Why must an endless range be paired with take or find?",
          {
            stop: "Nothing else tells the iteration to stop",
            invalid: ["An endless range is invalid in Ruby", "beginless-each"],
            sorted: "It is automatically sorted",
          },
          "stop",
          "There is no end value, so a terminal method decides how far to go.",
        ),
      ],
    },
    {
      id: "beginless",
      title: "Beginless ranges: (..5)",
      simpler:
        "A range with an end post but no start post. You cannot walk it from the beginning, but you can ask whether something is before the end.",
      blocks: [
        text(
          "beginless-1",
          `A **beginless range** has \`begin == nil\`. The literal \`(..5)\` arrived in Ruby 2.7 and reads as "up to 5". \`(..5)\` includes 5; \`(...5)\` excludes it.\n\n\`case\` equality and array slicing are its common uses. Calling \`each\` raises \`TypeError\` because there is no starting value to increment. This is why a beginless range is not a drop-in replacement for \`0..5\`.`,
        ),
        {
          id: "beginless-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "It works in case and in slices",
          source: `r = (..5)
puts r.begin   # => nil
puts r.end     # => 5
puts r.cover?(4)   # => true

score = 42
grade = case score
        when ..59 then "F"
        when 60..79 then "C"
        when 80.. then "A"
        end
puts grade             # => F

puts [1, 2, 3, 4, 5][...2]   # => [1, 2]`,
        },
        compare(
          "beginless-compare",
          `(..5).each { |n| puts n }`,
          `(0..5).each { |n| puts n }`,
          "The first raises TypeError: can't iterate from NilClass. The second has a start, so each can produce 0 through 5.",
        ),
        question(
          "q-beginless",
          "beginless",
          "Which operation fails on a beginless range?",
          {
            each: "each",
            cover: ["cover?", "beginless-each"],
            slice: "Using it as an array slice",
          },
          "each",
          "There is no starting value, so iteration cannot begin.",
          { difficulty: 2 },
        ),
        realCase(
          "beginless-case",
          "The range that worked in case and crashed in a job",
          "A rule used (..cutoff) in a case statement and later passed the same object to a worker that called each.",
          "The worker crashed on every item with a TypeError about NilClass.",
          "Beginless ranges support comparison but cannot be iterated; the case branch never exposed that limit.",
          "The worker changed the value to (0..cutoff), and a shared helper now documents which ranges are iterable.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      ".. for inclusive ends and ... when the end must be excluded",
      "cover? for continuous values such as times, prices and measurements",
      "(1..) for slices, upper-less case branches and bounded lazy streams",
      "(..5) for lower-less case branches and array slices",
    ],
    avoid: [
      "to_a on a huge range or an endless one",
      "each on a beginless range; it raises TypeError",
      "include? on a continuous range when cover? expresses the check",
      "Assuming (1..) and (1...) are interchangeable; they carry different flags",
    ],
  },

  explain: {
    prompt: "Describe what a Range stores, how .. differs from ..., when cover? differs from include?, and what endless and beginless ranges can and cannot do.",
    modelAnswer:
      "A Range stores only begin, end and exclude_end?. Values are generated during iteration, so a large range is a small object until you call to_a. Two dots include the end; three dots exclude it. cover? compares endpoints and is fast, while include? iterates and checks each element, so (1..3).cover?(2.5) is true but include?(2.5) is false. An endless range such as (1..) has a nil end and was added in Ruby 2.6; it is useful for slices, case branches and lazy streams, but it must be bounded with take or find. A beginless range such as (..5) has a nil begin and was added in Ruby 2.7; it works in case and in slices but each raises TypeError because there is no starting value.",
  },

  reviewQuestions: [
    reviewQuestion("r-store", "object", "A Range stores:", { ends: "Two endpoints and a flag", all: "Every value in the span", count: "Only a count" }, "ends", "to_a is the call that builds the array."),
    reviewQuestion("r-dots", "inclusive", "(1...3).to_a is:", { two: "[1, 2]", three: "[1, 2, 3]", empty: "[]" }, "two", "Three dots exclude the end."),
    reviewQuestion("r-check", "membership", "For (1..3) and the value 2.5:", { diff: "cover? is true and include? is false", same: "both are true", neither: "both are false" }, "diff", "cover? compares endpoints; include? walks integer elements."),
    reviewQuestion("r-endless", "endless", "An endless range has:", { noend: "A nil end", nobegin: "A nil begin", noflag: "No exclude flag" }, "noend", "(1..) is endless; (..5) is beginless."),
    reviewQuestion("r-beginless", "beginless", "Calling each on (..5):", { raises: "Raises TypeError", works: "Yields 0 through 5", empty: "Yields nothing" }, "raises", "There is no start to iterate from."),
  ],

  summary: [
    "A Range holds begin, end and exclude_end?, not the values between them",
    "a..b includes b; a...b excludes it",
    "cover? compares endpoints; include? iterates elements",
    "Endless ranges (1..) arrived in Ruby 2.6 and need take or find to terminate",
    "Beginless ranges (..5) arrived in Ruby 2.7 and work in case and slices, not in each",
    "to_a materializes a range and can be very expensive",
  ],

  sources: [
    { label: "Ruby docs: Range", url: "https://docs.ruby-lang.org/en/4.0/Range.html" },
    { label: "Ruby docs: Range literals", url: "https://docs.ruby-lang.org/en/4.0/syntax/literals_rdoc.html" },
    { label: "Ruby 2.6 release notes: endless range", url: "https://www.ruby-lang.org/en/news/2018/12/25/ruby-2-6-0-released/" },
    { label: "Ruby 2.7 release notes: beginless range", url: "https://www.ruby-lang.org/en/news/2019/12/25/ruby-2-7-0-released/" },
  ],
};
