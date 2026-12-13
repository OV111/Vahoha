// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-json-csv",
  title: "JSON and CSV: the two data formats everyone meets",
  mystery: "An export wrote CSV with commas inside quoted fields, then a 'fix' split every line on ',' — and customer names with commas became phantom columns. Which stdlib reader was designed for exactly this?",
  minutes: 30,
  lang: "python",
  requires: ["py-core-collections"],

  shortAnswer:
    "json.loads/dumps convert between Python objects and JSON text — dicts to objects, lists to arrays, with strict type rules (no tuples, no sets, NaN is not valid JSON). csv.DictReader/DictWriter handle quoted fields, embedded commas and newlines correctly; csv.reader/writer are the lower-level pair.",

  ideas: [
    { id: "json-roundtrip", text: "json.loads parses JSON text to Python objects; json.dumps serializes back — the mapping is dict↔object, list↔array" },
    { id: "json-type-rules", text: "JSON has no tuple/set/datetime — tuples become arrays, datetimes need str() or a custom encoder" },
    { id: "dumps-options", text: "indent=2 pretty-prints; sort_keys orders; ensure_ascii=False keeps unicode readable" },
    { id: "csv-dictreader", text: "csv.DictReader maps each row to a dict keyed by the header — handles quoting automatically" },
    { id: "csv-newline", text: "Always open CSVs with newline='' — the csv module requires it for correct line-ending handling" },
  ],

  misconceptions: [
    {
      id: "json-is-python",
      belief: "JSON is just Python syntax — any Python object serializes",
      correction: "JSON is a strict subset: dicts, lists, strings, numbers, true/false/null only. Tuples→arrays silently, sets/datetimes raise TypeError. NaN/Infinity serialize by default but aren't valid JSON.",
    },
    {
      id: "split-csv",
      belief: "Splitting a CSV line on ',' gives you the fields",
      correction: "Quoted fields can contain commas, quotes and newlines — 'Smith, John' is ONE field. Only the csv module parses this correctly; split() corrupts real-world data.",
    },
    {
      id: "csv-no-newline",
      belief: "open(path) is fine for csv.reader",
      correction: "The csv docs require newline='' when opening CSV files — without it, embedded newlines in quoted fields and \r\n endings get mangled on some platforms.",
    },
  ],

  sections: [
    {
      id: "json-basics",
      title: "json: dumps and loads",
      simpler:
        "json.dumps turns a Python object into a JSON string; json.loads turns JSON text back into Python objects. The mapping is almost one-to-one — except Python has types JSON doesn't.",
      blocks: [
        {
          id: "json-1",
          type: "text",
          body: `The mapping between Python and JSON:

| Python | JSON |
|---|---|
| dict | object |
| list, tuple | array |
| str | string |
| int, float | number |
| True / False | true / false |
| None | null |

\`json.dumps(obj)\` → str; \`json.loads(text)\` → obj. Useful dumps options: \`indent=2\` (pretty), \`sort_keys=True\`, \`ensure_ascii=False\` (keep unicode), \`default=str\` (fallback for dates — calls str() on unknown types).

What FAILS: sets, bytes, datetime, custom objects → TypeError: Object of type X is not JSON serializable. Tuples silently become arrays. NaN/Infinity serialize by default (allow_nan=True) but produce invalid JSON — set \`allow_nan=False\` for strict output.`,
        },
        {
          id: "json-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import json
from datetime import datetime

user = {"name": "Ada", "age": 36, "admin": True, "tags": ("math", "code")}

s = json.dumps(user, indent=2)
print(s)
# {
#   "name": "Ada",
#   "age": 36,
#   "admin": true,
#   "tags": ["math", "code"]    <- tuple became array
# }

back = json.loads(s)
print(back["tags"])   # prints: ['math', 'code'] — now a LIST, not tuple`,
        },
        {
          id: "json-dates",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from datetime import datetime

# datetimes aren't JSON-serializable — convert explicitly
event = {"at": datetime(2026, 3, 14).isoformat()}
print(json.dumps(event))        # prints: {"at": "2026-03-14T00:00:00"}

# or use default=str for a quick fallback:
print(json.dumps({"at": datetime.now()}, default=str))
# prints: {"at": "2026-..."} — str() of the datetime`,
        },
        {
          id: "q-json-types",
          type: "question",
          ideaId: "json-type-rules",
          kind: "find-bug",
          prompt: "AI serialized a set. What happens?",
          code: `json.dumps({"tags": {"a", "b"}})`,
          options: [
            { id: "typeerr", text: "TypeError: Object of type set is not JSON serializable" },
            { id: "array", text: "Serializes as an array" },
            { id: "object", text: "Serializes as an object" },
          ],
          answerId: "typeerr",
          why: "Sets have no JSON equivalent — convert to sorted list first: sorted(tags). Tuples DO serialize (as arrays); sets do not.",
          difficulty: 1,
        },
        {
          id: "q-tuple-list",
          type: "question",
          ideaId: "json-roundtrip",
          kind: "predict",
          prompt: "json.loads(json.dumps((1, 2))) returns?",
          options: [
            { id: "list", text: "[1, 2] — a list, not a tuple" },
            { id: "tuple", text: "(1, 2) — round-trips as tuple" },
            { id: "err", text: "TypeError" },
          ],
          answerId: "list",
          why: "Tuples serialize as JSON arrays; arrays always parse back as lists. The type doesn't survive the round trip.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "json-files",
      title: "JSON files and API payloads",
      simpler:
        "json.dump writes directly to a file object; json.load reads from one. For APIs you'll mostly see loads/dumps on strings — the file variants are the same with a file in between.",
      blocks: [
        {
          id: "jsonfile-1",
          type: "text",
          body: `For files, skip the intermediate string:

\`\`\`python
with open("data.json", "w", encoding="utf-8") as f:
    json.dump(obj, f, indent=2)

with open("data.json", encoding="utf-8") as f:
    obj = json.load(f)
\`\`\`

For APIs and most real use, the string forms dominate: \`response.json()\` in HTTP clients, \`json.loads(body)\` on received text, \`json.dumps(payload)\` to send.

Parsing huge JSON: \`ijson\` or \`json.JSONDecoder().raw_decode()\` stream-parse; the stdlib json loads everything into memory. For line-delimited JSON (JSONL) — one object per line — iterate the file and loads() each line.`,
        },
        {
          id: "jsonfile-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import json

# JSONL: one JSON object per line — stream it
count = 0
with open("events.jsonl", encoding="utf-8") as f:
    for line in f:
        if line.strip():
            event = json.loads(line)
            count += event.get("n", 1)
print(count)   # O(1) memory per line — no giant list`,
        },
        {
          id: "json-parse-errors",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import json

try:
    data = json.loads(user_input)
except json.JSONDecodeError as e:
    print(f"bad JSON at line {e.lineno}, col {e.colno}: {e.msg}")
# JSONDecodeError is a ValueError subclass — has lineno/colno/msg`,
        },
        {
          id: "q-jsonl",
          type: "question",
          ideaId: "json-roundtrip",
          kind: "choice",
          prompt: "A file has one JSON object per line (JSONL). How do you process it memory-efficiently?",
          options: [
            { id: "lines", text: "Iterate lines and json.loads each non-empty line" },
            { id: "all", text: "json.load the whole file as one array" },
            { id: "split", text: "Split on '}{' and parse pieces" },
          ],
          answerId: "lines",
          why: "JSONL isn't a single JSON document — per-line loads streams it with O(1) memory per record.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "csv",
      title: "csv: quoted fields done right",
      simpler:
        "CSV looks simple until a field contains a comma, quote or newline. csv.DictReader handles all of it — open with newline='' and get dicts keyed by the header row.",
      blocks: [
        {
          id: "csv-1",
          type: "text",
          body: `The \`csv\` module exists because CSV is NOT 'split on commas': fields can be quoted (\`"Smith, John"\`), contain escaped quotes (\`"say ""hi"""\`), and even span newlines inside quotes.

\`csv.DictReader(f)\` uses the first row as field names and yields each row as a dict — \`row['name']\`. \`csv.DictWriter(f, fieldnames=[...])\` writes dicts back with proper quoting via \`writerow(row)\` / \`writerows(rows)\`.

**Always open CSV files with \`newline=''\`** — the csv docs require it so the module controls line endings; without it \`\\r\\n\` handling breaks on some platforms.

Delimiter variants: \`delimiter=';'\` or \`delimiter='\\t'\` for semicolon/tab files. \`csv.Sniffer().sniff(sample)\` can guess the dialect.`,
        },
        {
          id: "csv-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import csv

with open("users.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row["name"], row["email"])
        # 'Smith, John' arrives as ONE field — quotes handled

with open("out.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["name", "email"])
    w.writeheader()
    w.writerow({"name": "Ada, Lovelace", "email": "a@x.com"})
    # writes "Ada, Lovelace" quoted automatically`,
        },
        {
          id: "csv-compare",
          type: "compare",
          wrong: `for line in open("users.csv"):
    name, email = line.strip().split(",")   # 'Smith, John' -> 3 parts -> crash`,
          right: `with open("users.csv", newline="") as f:
    for row in csv.DictReader(f):
        name, email = row["name"], row["email"]`,
          why: "split(',') breaks on quoted commas. DictReader parses the CSV grammar — quoting, escapes, embedded newlines.",
        },
        {
          id: "q-dictreader",
          type: "question",
          ideaId: "csv-dictreader",
          kind: "choice",
          prompt: "The correct open() call for csv.DictReader is:",
          options: [
            { id: "newline", text: "open(path, newline='', encoding='utf-8')" },
            { id: "plain", text: "open(path)" },
            { id: "binary", text: "open(path, 'rb')" },
          ],
          answerId: "newline",
          why: "csv requires newline='' so it can handle \r\n and embedded newlines correctly; text mode with explicit encoding.",
          difficulty: 2,
        },
        {
          id: "q-quoted",
          type: "question",
          ideaId: "csv-dictreader",
          kind: "predict",
          prompt: "A CSV field is `\"say \"\"hi\"\"\"`. What does DictReader give you?",
          options: [
            { id: "unescaped", text: "say \"hi\"" },
            { id: "raw", text: "\"say \"\"hi\"\"\"" },
            { id: "err", text: "Parse error" },
          ],
          answerId: "unescaped",
          why: "Double quotes inside quoted fields are the CSV escape for a literal quote — the reader unescapes to say \"hi\".",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "json.loads/dumps for JSON text; json.load/dump for files",
      "indent=2 + sort_keys for readable config files; ensure_ascii=False for unicode",
      "default=str or explicit conversion for dates/non-JSON types",
      "csv.DictReader/DictWriter with newline='' for tabular data",
      "Per-line json.loads for JSONL streams",
    ],
    avoid: [
      "json.dumps on sets, bytes, datetimes without conversion",
      "split(',') on CSV lines — quoting breaks it",
      "open() without newline='' for csv module files",
      "json.load on multi-GB files — stream or use ijson",
    ],
  },

  explain: {
    prompt: "Explain the Python↔JSON type mapping, why sets fail to serialize, and why csv needs newline='' and DictReader.",
    modelAnswer:
      "JSON supports only objects, arrays, strings, numbers, booleans and null — Python's dict/list/str/int/float/bool/None map directly, tuples become arrays (and parse back as lists), but sets, bytes and datetimes have no JSON form and raise TypeError unless converted (sorted list, isoformat, or default=str). For CSV, fields can contain commas, quotes and newlines when quoted, so naive split(',') corrupts data — csv.DictReader parses the grammar and yields dicts keyed by header. The csv module requires files opened with newline='' so it controls line-ending translation; DictWriter handles quoting automatically on write.",
  },

  reviewQuestions: [
    {
      id: "r-json-types",
      ideaId: "json-type-rules",
      kind: "choice",
      prompt: "Which Python type FAILS json.dumps?",
      options: [
        { id: "set", text: "set" },
        { id: "tuple", text: "tuple" },
        { id: "none", text: "None" },
      ],
      answerId: "set",
      why: "Tuples serialize as arrays and None as null; sets have no JSON equivalent.",
      difficulty: 1,
    },
    {
      id: "r-roundtrip",
      ideaId: "json-roundtrip",
      kind: "predict",
      prompt: "json.loads(json.dumps({'a': (1,2)}))['a'] is?",
      options: [
        { id: "list", text: "[1, 2]" },
        { id: "tuple", text: "(1, 2)" },
        { id: "err", text: "TypeError" },
      ],
      answerId: "list",
      why: "Tuples → JSON arrays → lists on parse. Types don't round-trip.",
      difficulty: 1,
    },
    {
      id: "r-csv-open",
      ideaId: "csv-newline",
      kind: "choice",
      prompt: "csv.DictReader requires the file opened with:",
      options: [
        { id: "newline", text: "newline=''" },
        { id: "rb", text: "'rb' mode" },
        { id: "append", text: "'a' mode" },
      ],
      answerId: "newline",
      why: "The csv docs mandate newline='' so the module handles line endings itself.",
      difficulty: 2,
    },
    {
      id: "r-dictwriter",
      ideaId: "csv-dictreader",
      kind: "choice",
      prompt: "DictWriter quotes fields containing commas automatically because:",
      options: [
        { id: "quoting", text: "It applies CSV quoting rules — that's the module's job" },
        { id: "manual", text: "You must pre-quote them" },
        { id: "never", text: "It doesn't; commas break output" },
      ],
      answerId: "quoting",
      why: "csv.writer/DictWriter quote fields containing delimiter, quotechar or newline automatically.",
      difficulty: 1,
    },
  ],

  summary: [
    "json.loads/dumps: dict↔object, list↔array; tuples→arrays→lists",
    "Sets, bytes, datetimes fail serialization — convert explicitly",
    "json.dump/load for files; per-line loads for JSONL streams",
    "csv.DictReader/Writer with newline='' handles quoting correctly",
    "Never split(',') a CSV — quoted commas and newlines break it",
  ],

  sources: [
    { label: "Python docs: json — JSON encoder and decoder", url: "https://docs.python.org/3/library/json.html" },
    { label: "Python docs: csv — CSV file reading and writing", url: "https://docs.python.org/3/library/csv.html" },
    { label: "Real Python: Python JSON: A Comprehensive Guide", url: "https://realpython.com/python-json/" },
    { label: "Real Python: CSV Processing in Python", url: "https://realpython.com/python-csv/" },
  ],
};
