import { buildLessons } from "@/features/learn/lib/curriculum";

// Every docs-style topic page. Each loads as its own chunk; the minutes and
// mystery are repeated here so lists don't have to download it.
const TOPICS = {
  "js-array-methods": { load: () => import("./js-array-methods"), minutes: 35, mystery: "The list was sorted once. Why did the original change too?" },
  "js-basics": { load: () => import("./js-basics"), minutes: 35, mystery: "The shop added 5 and 5 and got 55. Why?" },
  "js-classes": { load: () => import("./js-classes"), minutes: 40, mystery: "A class looks like a new kind of thing, but typeof says it is a function. What is it really doing?" },
  "js-closures": { load: () => import("./js-closures"), minutes: 30, mystery: "Why does every button say 3?" },
  "js-coercion-equality": { load: () => import("./js-coercion-equality"), minutes: 35, mystery: "0 == false is true, but 0 === false is false. Same values, different answer. Why?" },
  "js-constructors": { load: () => import("./js-constructors"), minutes: 40, mystery: "One function builds objects with new, another returns one directly. They behave differently in ways that matter." },
  "js-control-flow": { load: () => import("./js-control-flow"), minutes: 35, mystery: "A loop looks like it should run three times, but it runs forever. What did the check miss?" },
  "js-data-types": { load: () => import("./js-data-types"), minutes: 30, mystery: "typeof null returns \"object\". Why does the language call an empty value an object?" },
  "js-destructuring": { load: () => import("./js-destructuring"), minutes: 30, mystery: "We copied the user. Why did the original change?" },
  "js-engine": { load: () => import("./js-engine"), minutes: 30, mystery: "The same function runs fast in one place and slow in another. Nothing in the source changed. Why?" },
  "js-event-loop": { load: () => import("./js-event-loop"), minutes: 35, mystery: "A 0 ms timer runs last. Why?" },
  "js-fetch": { load: () => import("./js-fetch"), minutes: 35, mystery: "The server answered 404. Why was there no error?" },
  "js-functions": { load: () => import("./js-functions"), minutes: 30, mystery: "The same function works when declared, but throws when stored in a const. The code looks almost identical. Why?" },
  "js-mixins": { load: () => import("./js-mixins"), minutes: 35, mystery: "Two objects share behavior without sharing a parent class. Which approach should you pick?" },
  "js-modules": { load: () => import("./js-modules"), minutes: 30, mystery: "Two files import each other. Why does one of them crash?" },
  "js-object-properties": { load: () => import("./js-object-properties"), minutes: 35, mystery: "A property exists, but it never shows up in a loop and cannot be deleted. Why?" },
  "js-promise-combinators": { load: () => import("./js-promise-combinators"), minutes: 35, mystery: "The user searched for \"react\". Why does the page show results for \"re\"?" },
  "js-promise-helpers": { load: () => import("./js-promise-helpers"), minutes: 25, mystery: "A request waited forever. The resolve function existed, but the code that needed it never received it. Why?" },
  "js-promises": { load: () => import("./js-promises"), minutes: 40, mystery: "The error was caught. Why did the app go on as if all was fine?" },
  "js-private-statics": { load: () => import("./js-private-statics"), minutes: 35, mystery: "An object has state that no outside code can read, not even a subclass. The language enforces it." },
  "js-prototypes": { load: () => import("./js-prototypes"), minutes: 35, mystery: "You read a method from an object that never defined it. Where did it come from?" },
  "js-runtimes": { load: () => import("./js-runtimes"), minutes: 30, mystery: "The same code runs on a server and crashes in a browser. The language is the same. What changed?" },
  "js-this-binding": { load: () => import("./js-this-binding"), minutes: 30, mystery: "A method works, but the same function passed as a callback loses this. Why?" },
  "js-timers": { load: () => import("./js-timers"), minutes: 30, mystery: "A 100 ms timer rang after 400 ms. Nothing was slow. Why?" },
  "js-variables-scope": { load: () => import("./js-variables-scope"), minutes: 30, mystery: "A name is printed on line 1, before it is ever assigned. Why is the result undefined instead of an error?" },
  "web-box-model": { load: () => import("./web-box-model"), minutes: 25, mystery: "Two boxes are 50% wide. Why don't they fit side by side?" },
  "web-devtools": { load: () => import("./web-devtools"), minutes: 25, mystery: "The CSS is there, but it has no effect. How do you find out why in 10 seconds?" },
  "web-dom": { load: () => import("./web-dom"), minutes: 35, mystery: "A comment on the page stole the users' accounts. How can text do that?" },
  "web-dom-performance": { load: () => import("./web-dom-performance"), minutes: 30, mystery: "A list of 5,000 rows was built one row at a time and the page froze for two seconds. The rows were cheap. What made it slow?" },
  "web-events": { load: () => import("./web-events"), minutes: 35, mystery: "New rows have no working delete button. Why do the old ones work?" },
  "web-flex-grid": { load: () => import("./web-flex-grid"), minutes: 30, mystery: "One long word broke the whole layout. How?" },
  "web-observers": { load: () => import("./web-observers"), minutes: 30, mystery: "The page loaded all 10,000 images at once, though the user could see five of them. Why did the browser fetch the rest?" },
  "web-rendering": { load: () => import("./web-rendering"), minutes: 30, mystery: "The page stays white for four seconds, though the HTML is already there. Why?" },
  "web-responsive": { load: () => import("./web-responsive"), minutes: 25, mystery: "The page is tiny on the phone, though the CSS is right. What is missing?" },
  "web-semantic-html": { load: () => import("./web-semantic-html"), minutes: 25, mystery: "The button looks perfect. Why can't some people press it?" },
  "react-jsx": { load: () => import("./react-jsx"), minutes: 30, mystery: "The component is written, but the page shows nothing and no error. Why?" },
  "react-props": { load: () => import("./react-props"), minutes: 30, mystery: "The child changed its prop. Why did nothing happen?" },
  "react-state": { load: () => import("./react-state"), minutes: 35, mystery: "The button adds 1 three times. Why does the counter go up by only 1?" },
  "react-lists": { load: () => import("./react-lists"), minutes: 30, mystery: "One row was deleted. Why did the text in another row disappear?" },
  "react-events": { load: () => import("./react-events"), minutes: 25, mystery: "The page renders again and again until it crashes. One pair of parentheses did it. Which?" },
  "react-forms": { load: () => import("./react-forms"), minutes: 30, mystery: "You type into the field, and nothing appears. Why?" },
  "react-lifting-state": { load: () => import("./react-lifting-state"), minutes: 25, mystery: "Two components show the same number, and they disagree. Who is right?" },
  "react-rendering": { load: () => import("./react-rendering"), minutes: 30, mystery: "Only one number changed, but 50 components ran. Is that bad?" },
  "react-effects": { load: () => import("./react-effects"), minutes: 35, mystery: "The timer runs twice as fast after a while. Who started the second one?" },
  "react-fetching": { load: () => import("./react-fetching"), minutes: 30, mystery: "You switch quickly between two users and see the wrong one. Why?" },
  "react-context": { load: () => import("./react-context"), minutes: 30, mystery: "The provider re-rendered, and every component that reads the context did too, though the data it read was the same. Why?" },
  "react-reducer": { load: () => import("./react-reducer"), minutes: 30, mystery: "A checkout showed \"paid\" and \"loading\" at the same time. Three setters were supposed to keep four fields in step. How did they disagree?" },
  "react-custom-hooks": { load: () => import("./react-custom-hooks"), minutes: 30, mystery: "Two components use the same custom hook, and one of them cleared the other's timer. They were supposed to be independent. Why one timer?" },
  "react-code-splitting": { load: () => import("./react-code-splitting"), minutes: 30, mystery: "The bundle was split into six chunks. The first page still takes four seconds, and the network tab shows it downloading almost everything. Why?" },
  "react-router": { load: () => import("./react-router"), minutes: 30, mystery: "Clicking a link works. Opening that same link in a new tab gives a 404 from the server. The route exists. Why does the server not know it?" },
  "react-memoization": { load: () => import("./react-memoization"), minutes: 30, mystery: "The row was wrapped in memo, and its label prop never changed. Every keystroke still re-rendered all 200 rows. The prop did not change. What did?" },
  "http-basics": { load: () => import("./http-basics"), minutes: 30, mystery: "The client sent a body. The server says it got nothing. Where did it go?" },
  "http-methods": { load: () => import("./http-methods"), minutes: 30, mystery: "A user double-clicked \"Pay\" and was charged twice. What in the request let that happen?" },
  "http-status-codes": { load: () => import("./http-status-codes"), minutes: 30, mystery: "Every error comes back as 200 with an error message inside. Why does monitoring say everything is fine?" },
  "rest-design": { load: () => import("./rest-design"), minutes: 35, mystery: "/getUsers, /createUser, /deleteUserById... The API has 40 endpoints for 5 things. What went wrong?" },
  "api-validation": { load: () => import("./api-validation"), minutes: 35, mystery: "A user made themselves an admin by adding one field to the signup request. How?" },
  "api-errors": { load: () => import("./api-errors"), minutes: 35, mystery: "The API sent the database's error message to the user. What did that tell an attacker?" },
  "db-schema-design": { load: () => import("./db-schema-design"), minutes: 35, mystery: "A customer changed their email, but half the app still shows the old one. How can one email be in two states?" },
  "sql-joins": { load: () => import("./sql-joins"), minutes: 35, mystery: "The report said revenue was $90,000. The bank said $30,000. The query had one JOIN. What happened?" },
  "db-indexes": { load: () => import("./db-indexes"), minutes: 35, mystery: "The same query took 2 ms in development and 9 seconds in production. Nothing in the code changed." },
  "db-transactions": { load: () => import("./db-transactions"), minutes: 35, mystery: "Money left one account but never arrived in the other. The server crashed between two lines." },
  "db-data-types": { load: () => import("./db-data-types"), minutes: 30, mystery: "A date stored as text sorted fine all January, then February's rows came back in the wrong order. The column had accepted every value." },
  "db-query-execution": { load: () => import("./db-query-execution"), minutes: 35, mystery: "A query with a WHERE clause read the whole table, while a nearly identical one used an index. Nobody changed the SQL. The planner made the choice." },
  "db-connections": { load: () => import("./db-connections"), minutes: 30, mystery: "During a traffic spike every request waited 30 seconds and then failed, while the database was healthy and almost idle." },
  "db-sql-vs-nosql": { load: () => import("./db-sql-vs-nosql"), minutes: 35, mystery: "The team moved to a document database for flexibility. Six months later, every important page needed a join the database was not designed to do well." },
  "sql-aggregates": { load: () => import("./sql-aggregates"), minutes: 35, mystery: "The leaderboard left out the best customer. The filter that should have removed unpaid rows removed their sales instead." },
  "sql-nulls": { load: () => import("./sql-nulls"), minutes: 30, mystery: "An open-tickets report said zero. The filter was status <> 'closed', and half the tickets had no status at all. The rows were not closed. They were invisible." },
  "sql-subqueries-ctes": { load: () => import("./sql-subqueries-ctes"), minutes: 35, mystery: "A report joined the same subquery three times. Each copy read the table again, and one page took a minute instead of a second. The SQL looked like it defined the subquery once." },
  "sql-window-functions": { load: () => import("./sql-window-functions"), minutes: 35, mystery: "Every row of the running total showed the month's full total. The window was missing its ORDER BY, so each row saw the whole partition instead of the rows before it." },
  "sql-set-operations": { load: () => import("./sql-set-operations"), minutes: 35, mystery: "Two queries returned the same order, and the combined report showed it twice. Both queries were right. UNION ALL kept both copies." },
  "db-normalization": { load: () => import("./db-normalization"), minutes: 40, mystery: "One customer moved city, and the shipping report still sent half their orders to the old address. The same city was stored on every order." },
  "db-keys-constraints": { load: () => import("./db-keys-constraints"), minutes: 35, mystery: "A customer was deleted, and four thousand orders were still pointing at them. The application joined the two tables and returned nothing for every order." },
  "pg-jsonb": { load: () => import("./pg-jsonb"), minutes: 35, mystery: "A settings column stored JSON as text. Every page parsed the whole blob, and a query for one key read every row in the table." },
  "pg-views": { load: () => import("./pg-views"), minutes: 35, mystery: "A dashboard got slower every month. The view it read was a saved query, so every page load recomputed a year of totals." },
  "pg-functions-triggers": { load: () => import("./pg-functions-triggers"), minutes: 35, mystery: "A bulk update of two hundred thousand rows took forty minutes. The row trigger on the table ran two hundred thousand times, and the application never mentioned it." },
  "pg-extensions": { load: () => import("./pg-extensions"), minutes: 35, mystery: "A product search used LIKE '%term%' and took three seconds. The team added an index and nothing changed, because the index was not the kind that answers a leading wildcard." },
  "pg-fulltext-search": { load: () => import("./pg-fulltext-search"), minutes: 35, mystery: "A search for 'running shoes' returned nothing, though the catalogue had hundreds of them. The column said 'run', and a substring match did not know the two words were the same." },
  "pg-vacuum": { load: () => import("./pg-vacuum"), minutes: 35, mystery: "A table held twenty thousand orders and used forty gigabytes. Every row had been updated a dozen times, and none of the old versions had ever been removed." },
  "mysql-innodb": { load: () => import("./mysql-innodb"), minutes: 35, mystery: "A server with sixty-four gigabytes of RAM served every read from disk. The buffer pool was still at its default size, and nobody had changed it." },
  "mysql-vs-postgres": { load: () => import("./mysql-vs-postgres"), minutes: 35, mystery: "A migration test passed on one engine and failed on the other. An ORDER BY returned tied rows in a different order, and a column that accepted an empty string was rejected." },
  "mysql-transactions": { load: () => import("./mysql-transactions"), minutes: 35, mystery: "A transaction counted the same rows twice and got two different numbers. It ran at READ COMMITTED, so each statement looked at a fresh snapshot." },
  "mysql-config": { load: () => import("./mysql-config"), minutes: 35, mystery: "A restart wiped every tuning change. The settings had been applied with SET GLOBAL, which changes the running server and nothing on disk." },
  "mysql-performance": { load: () => import("./mysql-performance"), minutes: 35, mystery: "The slow query log showed nothing over one second, yet the page took nine seconds to load. The worst query ran two million times at forty milliseconds each." },
  "db-n-plus-one": { load: () => import("./db-n-plus-one"), minutes: 30, mystery: "The page shows 50 posts and makes 51 database queries. Each query is fast. Why is the page slow?" },
  "sql-injection": { load: () => import("./sql-injection"), minutes: 30, mystery: "Someone logged in as the admin by typing a quote and two dashes into the email field. How?" },
  "document-modeling": { load: () => import("./document-modeling"), minutes: 35, mystery: "Every blog post stored its comments inside it. One popular post suddenly stopped saving new comments. Why?" },
  "db-migrations": { load: () => import("./db-migrations"), minutes: 30, mystery: "A deploy renamed one column. For four minutes, every request failed, though the migration took one second. Why?" },
  "password-hashing": { load: () => import("./password-hashing"), minutes: 30, mystery: "A site's database leaked. Its passwords were hashed, yet half of them were readable by the next morning. How?" },
  "jwt": { load: () => import("./jwt"), minutes: 30, mystery: "A user opened their token in a JWT viewer, changed \"role\": \"user\" to \"admin\", and the API let them in. What did the server do wrong?" },
  "auth-sessions": { load: () => import("./auth-sessions"), minutes: 35, mystery: "One injected script on a product page, and 2,000 users' accounts were taken over in an hour. The passwords were never leaked. How?" },
  "cookies-csrf": { load: () => import("./cookies-csrf"), minutes: 30, mystery: "A user opened a funny cat page. A minute later, their bank account had sent $500 to a stranger. They never clicked anything on the bank's site. How?" },
  "cors": { load: () => import("./cors"), minutes: 30, mystery: "The API works in Postman and with curl. From the React app on localhost:5173, the same request fails with a red CORS error. Is the API broken?" },
  "authorization": { load: () => import("./authorization"), minutes: 30, mystery: "A user changed /api/invoices/1041 to /api/invoices/1040 in the browser and downloaded a stranger's invoice. They were logged in. What was missing?" },
  "rate-limiting": { load: () => import("./rate-limiting"), minutes: 30, mystery: "The login route allowed 5 tries per minute per IP. An attacker still tried 200,000 passwords on one account in a day. How?" },
  "xss": { load: () => import("./xss"), minutes: 30, mystery: "A user wrote a profile bio. Everyone who opened their profile afterwards started following them and sharing their posts. Nobody clicked anything. How?" },
  "how-computers-work": { load: () => import("./how-computers-work"), minutes: 30, mystery: "A recursive function handles 100 items fine and crashes on a million with \"Maximum call stack size exceeded\". A plain loop does the same job without a problem. Why?" },
  "llm-structured-outputs": { load: () => import("./llm-structured-outputs"), minutes: 20, mystery: "The ticket router worked for a month. One morning it crashed on every ticket. Nobody had changed the code, the prompt or the model." },
  "py-annotations": { load: () => import("./py-annotations"), minutes: 25, mystery: "A function was annotated `-> int` and returned None on one path. It passed every manual test and mypy flagged it in four seconds. What did the annotation actually check?" },
  "py-asyncio-basics": { load: () => import("./py-asyncio-basics"), minutes: 35, mystery: "A script awaited asyncio.sleep(1) ten times 'in parallel' and took 10 seconds. The author swore the calls were concurrent. What was actually sequential about them?" },
  "py-asyncio-gather": { load: () => import("./py-asyncio-gather"), minutes: 30, mystery: "A crawler awaited each of 500 pages one after another — 8 minutes. Wrapping the same calls in gather() cut it to 9 seconds. Same code, same awaits — what did gather actually change?" },
  "py-asyncio-io": { load: () => import("./py-asyncio-io"), minutes: 30, mystery: "A scraper used requests inside asyncio.gather — 200 'concurrent' fetches ran one at a time anyway. The event loop was fine; the library wasn't. What property must an HTTP client have to be async?" },
  "py-ci-tooling": { load: () => import("./py-ci-tooling"), minutes: 30, mystery: "A test suite passed on the maintainer's laptop and failed on a teammate's Windows machine — same commit, same Python version. CI ran only Ubuntu. The bug was os.path.join vs hardcoded '/' — invisible until CI tested the platform that broke. What does a matrix actually buy you?" },
  "py-class-internals": { load: () => import("./py-class-internals"), minutes: 35, mystery: "A class inherited from two parents that both defined speak(). It printed the grandparent's version — a class neither parent mentioned. Python picked it anyway. How?" },
  "py-class-methods": { load: () => import("./py-class-methods"), minutes: 30, mystery: "A Date class needed to build instances from '2026-03-14' strings AND from timestamps — but __init__ only took year, month, day. The team added three positional args 'just in case'. What was the Pythonic answer?" },
  "py-closures": { load: () => import("./py-closures"), minutes: 30, mystery: "A button factory made 10 'Delete item 1..10' buttons. Every button deleted item 10. The loop variable was right there in the closure — so why did all ten share it?" },
  "py-collections-module": { load: () => import("./py-collections-module"), minutes: 30, mystery: "A task queue processed jobs in arrival order while 'urgent' jobs waited behind 10,000 routine ones. The fix imported one module and added two lines. Which data structure was hiding in the standard library all along?" },
  "py-comprehensions": { load: () => import("./py-comprehensions"), minutes: 30, mystery: "A reviewer asked why the codebase had zero for-loops building lists — and why one 'optimized' rewrite with map() ran slower. What does a comprehension actually do differently?" },
  "py-concurrency-models": { load: () => import("./py-concurrency-models"), minutes: 35, mystery: "A script spawned 8 threads to fetch 8 URLs and ran at the same speed as one thread. The CPU wasn't the bottleneck — Python itself was. What single lock made parallelism impossible?" },
  "py-context-managers": { load: () => import("./py-context-managers"), minutes: 30, mystery: "A test suite leaked 400 database connections because each test opened one and 'remembered' to close it — except the ones that failed. Who closed them? Nobody. What protocol was designed exactly for this?" },
  "py-core-collections": { load: () => import("./py-core-collections"), minutes: 30, mystery: "A report grouped 10,000 rows by country and ran in 40 seconds. The same job written with a dict took 0.1 seconds. What changed?" },
  "py-dataclasses": { load: () => import("./py-dataclasses"), minutes: 30, mystery: "A 'simple' data class had 60 lines of __init__, __repr__, __eq__ — all hand-written, all subtly different from each other. The bug was in __eq__, which forgot a field. What was the fix?" },
  "py-decorators": { load: () => import("./py-decorators"), minutes: 35, mystery: "@login_required sits one line above a view and suddenly it checks auth. No call site changed, no inheritance, no metaclass. What actually ran — and in what order?" },
  "py-docs-frameworks": { load: () => import("./py-docs-frameworks"), minutes: 25, mystery: "A library's README said 'see the docs' — the docs were a wiki last updated in 2019, built on a Sphinx theme from Python 2.7. Users filed issues about features that didn't exist in the documented API. What should the docs pipeline have guaranteed?" },
  "py-environments": { load: () => import("./py-environments"), minutes: 25, mystery: "The script worked on my machine and crashed on the server: `ModuleNotFoundError: No module named 'requests'`. Both ran Python 3.11." },
  "py-exceptions": { load: () => import("./py-exceptions"), minutes: 35, mystery: "A batch job wrapped everything in `except Exception` and logged 'failed'. When the database hiccuped, it logged the same message as a typo in a filename — and retried the typo forever. What should it have caught instead?" },
  "py-files-pathlib": { load: () => import("./py-files-pathlib"), minutes: 30, mystery: "A script built paths with f\"data/{user}/report.csv\". It worked on Linux, crashed on Windows with FileNotFoundError, and silently created 'C:\\\\data' on one machine. What single change fixes all three?" },
  "py-function-args": { load: () => import("./py-function-args"), minutes: 30, mystery: "A logging decorator wrapped every API call, but calls with keyword arguments crashed with 'got multiple values for argument'. The wrapper looked correct. What did *args/**kwargs actually receive?" },
  "py-functools": { load: () => import("./py-functools"), minutes: 30, mystery: "A recursive fibonacci ran in 40 seconds. Adding ONE decorator line made it instant — for inputs it had never seen. What did @lru_cache actually remember?" },
  "py-iterators-generators": { load: () => import("./py-iterators-generators"), minutes: 35, mystery: "A pipeline processed a 10-million-line log file using 40 MB of RAM. The 'impossible' part: it never loaded the file. What was actually flowing through memory?" },
  "py-itertools": { load: () => import("./py-itertools"), minutes: 30, mystery: "A script needed 'every 10th line of a 40GB log, forever'. The naive version did `lines[::10]` and the kernel killed it. The itertools version used 12 MB. Which two functions made the difference?" },
  "py-json-csv": { load: () => import("./py-json-csv"), minutes: 30, mystery: "An export wrote CSV with commas inside quoted fields, then a 'fix' split every line on ',' — and customer names with commas became phantom columns. Which stdlib reader was designed for exactly this?" },
  "py-mocking-coverage": { load: () => import("./py-mocking-coverage"), minutes: 35, mystery: "A test 'passed' while the payment API was down — it never touched the network. The mock made the test fast and meaningless at once. What should the mock have replaced, and what should it never replace?" },
  "py-modern-idioms": { load: () => import("./py-modern-idioms"), minutes: 25, mystery: "A parser had nine nested if/elif branches checking event['type'] — each branch re-testing the same dict lookups. A refactor replaced the whole ladder with one statement and made it exhaustive-checked. What did the replacement actually guarantee that the if-chain didn't?" },
  "py-modules": { load: () => import("./py-modules"), minutes: 30, mystery: "Two files were both named utils.py — one in the project, one in site-packages. `import utils` silently loaded the wrong one, and a helper 'disappeared'. Where does Python actually look?" },
  "py-mypy": { load: () => import("./py-mypy"), minutes: 30, mystery: "A refactor renamed a field from user_id to uid across 40 files. Tests passed — the app ran — and it crashed in production on a path no test covered. A type checker would have found every break in seconds. Why didn't anyone run one?" },
  "py-packaging": { load: () => import("./py-packaging"), minutes: 35, mystery: "A teammate cloned the repo, ran pip install -e ., and got 'error: Multiple top-level packages discovered'. setup.py had worked for years — until someone deleted it 'because it's legacy'. What file actually defines a modern Python package?" },
  "py-profiling": { load: () => import("./py-profiling"), minutes: 30, mystery: "A data pipeline took 6 minutes. A developer 'optimized' the obvious loop — saved 3 seconds. cProfile showed the real cost was 400 identical database queries inside a function called once. What was actually slow?" },
  "py-properties": { load: () => import("./py-properties"), minutes: 30, mystery: "user.name was a plain attribute for a year. Then it became a computed value backed by first_name and last_name — and not one caller changed. How?" },
  "py-publishing": { load: () => import("./py-publishing"), minutes: 30, mystery: "A maintainer's PyPI API token leaked in a public GitHub Actions log. Within hours, a typosquatted release of their package was live — same name, same version number, one added dependency. PyPI now offers a way to publish with NO stored token at all. What replaced it?" },
  "py-pytest-basics": { load: () => import("./py-pytest-basics"), minutes: 30, mystery: "A suite of 400 tests passed locally and failed in CI — same code, same commit. The difference: test order. One test mutated a shared list and the next one tripped over the leftovers. What rule did it break?" },
  "py-pytest-fixtures": { load: () => import("./py-pytest-fixtures"), minutes: 35, mystery: "Forty tests each opened a database connection, inserted a user, and closed it — 120 lines of identical setup copied into every test. One decorator and one conftest.py file deleted all of it. What did the fixture actually provide?" },
  "py-references-mutability": { load: () => import("./py-references-mutability"), minutes: 30, mystery: "Two users opened their settings pages and saw each other's theme. One was supposed to be a copy of the other." },
  "py-regex": { load: () => import("./py-regex"), minutes: 35, mystery: "A validator accepted 'user@' as an email because the regex was r'@' — it matched any string containing an @ anywhere. The 'fix' made it longer and still wrong. What does a real pattern actually specify?" },
  "py-scope": { load: () => import("./py-scope"), minutes: 30, mystery: "A config loader read settings['theme'] and got 'dark' even though the caller passed theme='light'. The variable was right there, two lines above the call. Where did Python actually look?" },
  "py-strings": { load: () => import("./py-strings"), minutes: 25, mystery: "A welcome email greeted every user as \"Hi {'name'}\". The braces shipped to production. What did the template engine actually receive?" },
  "py-type-advanced": { load: () => import("./py-type-advanced"), minutes: 35, mystery: "A function accepted 'anything with a .name and .save()' — no base class, no inheritance. Three unrelated classes worked. The type checker approved them all. What did the annotation actually describe?" },
  "py-typed-containers": { load: () => import("./py-typed-containers"), minutes: 30, mystery: "A JSON payload came in as dict[str, Any]. Code read payload['emial'] — typo included — and crashed in production. The dict had no schema; the typo was invisible to every tool. What container would have caught it at the keyboard?" },
  "py-types-truthiness": { load: () => import("./py-types-truthiness"), minutes: 25, mystery: "A settings flag stored the string \"false\". The feature stayed on for every user who ever touched the setting. Why?" },
  "py-unittest-doctest": { load: () => import("./py-unittest-doctest"), minutes: 30, mystery: "An old codebase's tests all live in classes ending in Test, methods starting with test_, and a main block calling unittest.main(). No pytest anywhere — yet CI runs them fine. What does unittest actually require?" },
};

// Which topic a lesson opens is authored on the lesson in the roadmap JSON
// (`topic` on a map child or on a steps entry), so tracks share a topic by naming
// the same id. scripts/checkTopics.js fails the build on an unknown id.
const topicIds = new WeakMap();

const topicIdOf = (layer, slug) => {
  if (!layer) return undefined;
  let ids = topicIds.get(layer);
  if (!ids) {
    ids = new Map(buildLessons(layer).filter((l) => l.topic).map((l) => [l.slug, l.topic]));
    topicIds.set(layer, ids);
  }
  return ids.get(slug);
};

const topicOf = (layer, slug) => TOPICS[topicIdOf(layer, slug)];

/** Whether the lesson has a written topic page. */
export const hasTopic = (layer, slug) => Boolean(topicOf(layer, slug));

export const topicLoader = (layer, slug) => topicOf(layer, slug)?.load ?? null;

/** `{ topicId, minutes, mystery }` without downloading the topic, or null when it isn't written. */
export const topicMeta = (layer, slug) => {
  const topic = topicOf(layer, slug);
  if (!topic) return null;
  return { topicId: topicIdOf(layer, slug), minutes: topic.minutes, mystery: topic.mystery };
};
