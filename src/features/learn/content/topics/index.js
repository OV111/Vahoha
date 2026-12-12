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
  "js-promises": { load: () => import("./js-promises"), minutes: 35, mystery: "The error was caught. Why did the app go on as if all was fine?" },
  "js-private-statics": { load: () => import("./js-private-statics"), minutes: 35, mystery: "An object has state that no outside code can read, not even a subclass. The language enforces it." },
  "js-prototypes": { load: () => import("./js-prototypes"), minutes: 35, mystery: "You read a method from an object that never defined it. Where did it come from?" },
  "js-runtimes": { load: () => import("./js-runtimes"), minutes: 30, mystery: "The same code runs on a server and crashes in a browser. The language is the same. What changed?" },
  "js-this-binding": { load: () => import("./js-this-binding"), minutes: 30, mystery: "A method works, but the same function passed as a callback loses this. Why?" },
  "js-variables-scope": { load: () => import("./js-variables-scope"), minutes: 30, mystery: "A name is printed on line 1, before it is ever assigned. Why is the result undefined instead of an error?" },
  "web-box-model": { load: () => import("./web-box-model"), minutes: 25, mystery: "Two boxes are 50% wide. Why don't they fit side by side?" },
  "web-devtools": { load: () => import("./web-devtools"), minutes: 25, mystery: "The CSS is there, but it has no effect. How do you find out why in 10 seconds?" },
  "web-dom": { load: () => import("./web-dom"), minutes: 30, mystery: "A comment on the page stole the users' accounts. How can text do that?" },
  "web-events": { load: () => import("./web-events"), minutes: 30, mystery: "New rows have no working delete button. Why do the old ones work?" },
  "web-flex-grid": { load: () => import("./web-flex-grid"), minutes: 30, mystery: "One long word broke the whole layout. How?" },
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
  "llm-structured-outputs": { load: () => import("./llm-structured-outputs"), minutes: 20, mystery: "The ticket router worked for a month. One morning it crashed on every ticket. Nobody had changed the code, the prompt or the model." },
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
