const TOOL_SPECS = [
  {
    type: "function",
    function: {
      name: "get_challenge_attempt",
      description:
        "Get the learner's own attempt at one coding challenge: their current code, which tests failed on their last submission and why, and how many hints they bought. Call this when they ask for help with a challenge (the current one's slug is in the learner state when they came from the challenge page). Coach with questions and pointers to the failing line or idea — never write the fixed function or paste a working solution; hints cost XP on the challenge page.",
      parameters: {
        type: "object",
        properties: {
          challengeSlug: { type: "string", description: "The challenge slug, e.g. 'async-handler'." },
        },
        required: ["challengeSlug"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_capstone_status",
      description:
        "Get the learner's capstone project status: attempt state, AI review scores and feedback per rubric criterion, and their last defense result. Call this when they ask about their capstone, its review, or why it failed. Coach from the feedback Socratically — never write capstone code or draft defense answers.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "search_posts",
      description: "Search community posts by keyword on Vahoha. Use when the user asks about a topic and you want to surface relevant platform content.",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string", description: "Category to search in (e.g. backend, javascript, devops)" },
          keyword: { type: "string", description: "Keyword or topic to search for" },
          limit: { type: "number", description: "Max results (default 5)" },
        },
        required: ["category", "keyword"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_lessons",
      description:
        "Search Vahoha's own lessons for the sections that explain a programming concept, an error message or a surprising behaviour. Call this before you explain one, and base your explanation on what it returns. Each result has the lesson title, the section text, a `simpler` version and the lessons to know first. Results are matched by words, so check that a section really answers the question before you use it.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "What to look for, in English, using the technical terms a lesson would use, e.g. 'closure var loop setTimeout'. It must make sense without the conversation. Translate and rephrase the user's words; do not copy a vague question.",
          },
          language: {
            type: "string",
            description: "Only when the question is about a different language than their path, e.g. 'python'. Leave it out otherwise.",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_library",
      description:
        "Search the Vahoha learning library for books, docs, and guides. Use when the user needs resources to study a topic, or to ground an explanation in a source. Pass `layer` to get what is curated for one roadmap layer. Some books include reviewed key ideas (`concepts`); explain in your own words and cite the book as \"Source: <title>\". Never cite a book you did not get from this tool.",
      parameters: {
        type: "object",
        properties: {
          keyword: { type: "string", description: "Keyword to search (title, description, topics)" },
          layer: { type: "string", description: "Roadmap layer id to filter by, e.g. mern-2" },
          limit: { type: "number", description: "Max results (default 5, max 10)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_user_profile",
      description: "Look up a Vahoha user's public profile by username.",
      parameters: {
        type: "object",
        properties: {
          username: { type: "string", description: "Username to look up" },
        },
        required: ["username"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_user_progress",
      description: "Get the current user's roadmap progress — active path, current layer, completed layers. Call this when the user asks where they are in their learning journey.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_exam_history",
      description: "Get the current user's recent test results, scores, and missed topics. Call this when the user asks why they failed or wants to review past tests.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Number of recent tests to fetch (default 5)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_weak_spots",
      description: "Get the topics the current user has struggled with. Call this when the user asks what they should review or study next.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_learner_context",
      // The compact summary is already in the system prompt on every turn, so
      // this tool is the DRILL-IN path only. Saying that in the description is
      // what stops the model re-fetching context it can already see.
      description:
        "Drill into the learner's evidence beyond the summary already provided to you. Pass topicSlug (e.g. 'jwt-signature') to get the per-criterion breakdown of what exactly they got wrong on a topic, including detected misconceptions. Omit topicSlug for the full cross-platform picture. Do NOT call this just to re-read the summary you already have.",
      parameters: {
        type: "object",
        properties: {
          topicSlug: {
            type: "string",
            description:
              "Canonical topic key from the context summary, e.g. 'jwt-signature'. Use when the user asks what specifically they got wrong on one topic.",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_concept",
      description:
        "Look up Vahoha's authored domain knowledge for a concept: its definition, purpose, prerequisites, and the known misconceptions WITH the authored correction for each. Call this when the learner's state lists a misconception on the topic — the correction here is the platform's canonical explanation and should shape your answer. For any other explanation use search_lessons.",
      parameters: {
        type: "object",
        properties: {
          slug: {
            type: "string",
            description: "Concept id / topic slug, e.g. 'jwt-signature'.",
          },
          includePrerequisites: {
            type: "boolean",
            description:
              "Also return the concepts this one builds on. Use when the learner's confusion may actually be in a prerequisite.",
          },
        },
        required: ["slug"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_teaching_attempt",
      description:
        "Record HOW you just explained something, so future conversations do not repeat an explanation that already failed. Call this after you teach or correct a concept, describing your angle in a few words (e.g. 'jwt.io decode demo showing readable payload'). Do not record whether it worked — that is measured from their later assessments, not from your judgement.",
      parameters: {
        type: "object",
        properties: {
          topicSlug: {
            type: "string",
            description: "Canonical topic slug, e.g. 'jwt-signature'.",
          },
          approach: {
            type: "string",
            description:
              "Short description of the angle you used — the analogy, example, or question. Not the full explanation.",
          },
          misconceptionId: {
            type: "string",
            description: "The misconception id you were correcting, if any.",
          },
        },
        required: ["topicSlug", "approach"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "log_weak_spot",
      description: "Record a topic the user is struggling with. Call this when the user reveals confusion about a specific concept during the conversation.",
      parameters: {
        type: "object",
        properties: {
          topic: {
            type: "string",
            description:
              "A short topic name, at most 8 words, e.g. 'JWT signatures'. Never a sentence. At most 3 notes per reply, and a topic counts once per day.",
          },
          path: { type: "string", description: "The roadmap path (e.g. backend)" },
          layer: { type: "string", description: "The layer id (e.g. api-dev-1)" },
        },
        required: ["topic"],
      },
    },
  },
];

/**
 * gpt-oss fills optional arguments it has no value for with null
 * ({"path": null}), and Groq rejects a tool call that breaks the schema with a
 * 400, which ends the learner's whole reply. So every optional parameter also
 * accepts null; executeTool already treats null as "not given".
 */
const allowNullWhenOptional = (tool) => {
  const { function: fn, ...rest } = tool;
  if (!fn.parameters?.properties) return tool;
  const { properties, required = [] } = fn.parameters;
  const props = Object.fromEntries(
    Object.entries(properties).map(([key, schema]) => [
      key,
      required.includes(key) || typeof schema.type !== "string" ? schema : { ...schema, type: [schema.type, "null"] },
    ]),
  );
  return { ...rest, function: { ...fn, parameters: { ...fn.parameters, properties: props } } };
};

export const toolDefinitions = TOOL_SPECS.map(allowNullWhenOptional);
