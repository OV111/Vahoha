// Same shape as js-fetch.js (learn_topics). A concept topic for document
// databases (MongoDB), shared by MERN, MEAN and backend tracks. Runnable
// examples model documents as plain JS objects.
export default {
  topicId: "document-modeling",
  title: "Modeling data in a document database",
  mystery: "Every blog post stored its comments inside it. One popular post suddenly stopped saving new comments. Why?",
  minutes: 35,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "In a document database you shape data around how it's read together. Embed what belongs to one parent, is read with it and stays small, like an order's items. Reference what grows without limit, is shared or is read on its own, like comments or authors. A write to one document is atomic, which is a reason to embed. If almost everything ends up referenced and joined, a relational database may fit better.",

  ideas: [
    { id: "shape-by-reads", text: "In a document database you shape data by what is read together, not only by what it is" },
    { id: "embed", text: "Embed what belongs to one parent, is read with it and stays small, like an address or an order's items" },
    { id: "reference", text: "Reference what grows without limit, is shared, or is read on its own, like comments or authors" },
    { id: "lookup-cost", text: "Reading references costs extra queries ($lookup, populate), so a design full of references may want SQL" },
    { id: "one-doc-atomic", text: "A write to one document is atomic, so data that must change together fits well in one document" },
  ],

  misconceptions: [
    {
      id: "schemaless",
      belief: "Schemaless means you don't need to design a schema",
      correction: "The database doesn't enforce one, so your code and your Mongoose schemas must. The design decisions, what to embed and what to reference, matter even more.",
    },
    {
      id: "embed-everything",
      belief: "Embedding everything is always faster",
      correction: "Embedded lists that keep growing make documents slow to read and write, and a document can't pass 16 MB. Shared data copied into many documents goes out of date.",
    },
    {
      id: "no-relations",
      belief: "MongoDB can't do relations",
      correction: "References, populate and $lookup all exist. The question is the cost: each one is extra work at read time, so you choose where it's worth it.",
    },
  ],

  sections: [
    {
      id: "reads",
      title: "Shape data by how it's read",
      simpler:
        "A relational database files things by kind: all addresses in one drawer, all orders in another. A document database lets you put the whole order, with its items and address, in one envelope, because you always open them together.",
      blocks: [
        {
          id: "reads-1",
          type: "text",
          body: `In a relational database, you split data by **what it is**, and JOINs bring it back together. In a document database like MongoDB, one **document** can hold nested objects and arrays, so you can store together what is **read together**:

\`\`\`json
{
  "_id": "ord_42",
  "userId": "usr_7",
  "status": "paid",
  "shippingAddress": { "street": "1 Main St", "city": "Rome" },
  "items": [
    { "sku": "pen", "qty": 2, "price": 3 },
    { "sku": "ink", "qty": 1, "price": 8 }
  ]
}
\`\`\`

One read gets the whole order. No join needed.

So design starts with questions: Which pages and API calls read this data? What do they need at the same time? What grows? What is shared between many documents? "Schemaless" only means the database doesn't enforce the shape. The design is still yours, and Mongoose schemas or validation enforce it in code.`,
        },
        { id: "reads-pic", type: "picture", diagram: "embed-vs-reference", alt: "An order embeds its items. A post references its author by id, and comments reference the post." },
        {
          id: "q-reads",
          type: "question",
          ideaId: "shape-by-reads",
          kind: "choice",
          prompt: "What's the first question to ask when designing a MongoDB collection?",
          options: [
            { id: "reads", text: "Which data is read together, and what grows over time?" },
            { id: "normal", text: "How to split everything into the smallest possible collections" },
            { id: "none", text: "None: MongoDB is schemaless, so you design as you go", misconceptionId: "schemaless" },
          ],
          answerId: "reads",
          why: "Document design follows the reads. Embedding what's read together saves queries; knowing what grows avoids huge documents.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "embed",
      title: "When to embed",
      simpler:
        "Your passport photo is glued into the passport. It belongs to that one passport, you always need it with the passport, and it doesn't grow.",
      blocks: [
        {
          id: "embed-1",
          type: "text",
          body: `**Embed** when the nested data:

- **belongs to one parent** and nothing else (an order's items, a user's settings),
- is **read with the parent** almost every time,
- stays **small and bounded** (a few addresses, not thousands of events).

Embedding gives you one read instead of several, and **atomic writes**: updating one document is all-or-nothing, so the order's items and its total can never disagree. That's why "what changes together" is a strong reason to embed.

Embedding a **copy** of something shared, like the author's name on every post, is a different decision. It's fast to read, but every copy must be updated when the original changes.`,
        },
        {
          id: "embed-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A shared value, copied into each document versus referenced",
          source: `// Embedded copy of the author in each post
const posts = [
  { title: "A", author: { id: 7, name: "Ada" } },
  { title: "B", author: { id: 7, name: "Ada" } },
];
posts[0].author.name = "Ada L."; // the rename reached one copy
console.log(posts.map((p) => p.author.name).join(", "));

// Reference: one author document, and posts keep its id
const authors = { 7: { name: "Ada" } };
const refPosts = [{ title: "A", authorId: 7 }, { title: "B", authorId: 7 }];
authors[7].name = "Ada L.";
console.log(refPosts.map((p) => authors[p.authorId].name).join(", "));`,
          output: ["Ada L., Ada", "Ada L., Ada L."],
        },
        {
          id: "embed-case",
          type: "realCase",
          title: "Old names on old posts",
          situation: "To skip a lookup, each post embedded a copy of its author: { name, avatarUrl }. Profile edits only updated the users collection.",
          problem: "After people changed their names or photos, their old posts kept showing the old ones. One user had changed their name for safety reasons and was upset to find the old name still public.",
          cause: "The author was shared data, copied into hundreds of documents, with no plan to keep the copies current.",
          fix: "Posts now keep only authorId and populate name and avatarUrl on the list query. Where a copy is kept for speed, a profile update also runs updateMany on the copies.",
        },
        {
          id: "q-address",
          type: "question",
          ideaId: "embed",
          kind: "choice",
          prompt: "An order has 1 to 20 line items, always shown with the order and never on their own. Embed or reference?",
          options: [
            { id: "embed", text: "Embed them in the order document" },
            { id: "ref", text: "A separate items collection with an orderId" },
            { id: "both", text: "Both, to be safe" },
          ],
          answerId: "embed",
          why: "They belong to one order, are read with it and stay small. One document also keeps the order and its items in step with atomic writes.",
          difficulty: 1,
        },
        {
          id: "q-atomic",
          type: "question",
          ideaId: "one-doc-atomic",
          kind: "choice",
          prompt: "An order's items and its total must never disagree. Why does embedding the items help?",
          options: [
            { id: "atomic", text: "An update to one document is atomic, so items and total change together" },
            { id: "faster", text: "Embedded data is validated automatically" },
            { id: "index", text: "Embedded arrays are always indexed" },
          ],
          answerId: "atomic",
          why: "MongoDB writes one document all-or-nothing. Across documents you'd need a transaction.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "reference",
      title: "When to reference",
      simpler:
        "You don't glue every letter you'll ever receive into your passport. Letters go in a box with your name on it, and you look in the box when you need them.",
      blocks: [
        {
          id: "reference-1",
          type: "text",
          body: `**Reference** (store an id and keep the data in its own collection) when the data:

- **grows without limit**: comments, messages, events, log entries,
- is **shared** by many documents: authors, products, categories,
- is **read on its own**: a page that lists a user's comments across all posts.

That's the mystery. A popular post had its comments in an array inside the post. Every new comment made the document bigger, and every save rewrote a larger document. Finally it hit MongoDB's **16 MB limit per document**, and new comments were refused.

An array that grows with user activity is the classic mistake. Move it to its own collection, with an index on the parent id:

\`\`\`js
// comments: { _id, postId, author, text, createdAt }
db.comments.createIndex({ postId: 1, createdAt: -1 });
\`\`\`

A middle way for feeds: keep the **latest few** comments embedded for the first screen, and all comments in their own collection.`,
        },
        {
          id: "reference-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "How far an embedded comments array can grow (JSON size, close to the stored size)",
          source: `const LIMIT = 16 * 1024 * 1024; // MongoDB's maximum document size, in bytes
const comment = { author: "ada", text: "Great post! ".repeat(20), at: "2026-12-12T10:00:00Z" };
const bytesPerComment = JSON.stringify(comment).length;

console.log(bytesPerComment, "bytes per comment");
console.log(Math.floor(LIMIT / bytesPerComment), "comments fit, then saving fails");`,
          output: ["294 bytes per comment", "57065 comments fit, then saving fails"],
        },
        {
          id: "reference-case",
          type: "realCase",
          title: "The post that couldn't take another comment",
          situation: "A blog stored comments as an array inside each post document, so a post and its comments loaded with one query.",
          problem: "A post went viral. Saving a comment took longer and longer, then failed with \"document exceeds maximum size\". Loading the post sent megabytes of comments to every reader.",
          cause: "The comments array grew without limit. Every new comment rewrote the whole, ever-larger document, until it hit 16 MB.",
          fix: "Comments moved to their own collection with an index on { postId, createdAt }. The post page loads the post and the first 20 comments, and more on scroll.",
        },
        {
          id: "q-comments",
          type: "question",
          ideaId: "reference",
          kind: "choice",
          prompt: "A chat app stores messages. Where do they go?",
          options: [
            { id: "collection", text: "A messages collection with a conversationId and an index on it" },
            { id: "array", text: "An array inside the conversation document", misconceptionId: "embed-everything" },
            { id: "user", text: "An array inside each user document" },
          ],
          answerId: "collection",
          why: "Messages grow without limit. Embedded, they'd make the conversation document huge and eventually hit the 16 MB limit.",
          difficulty: 1,
        },
        {
          id: "q-own-page",
          type: "question",
          ideaId: "reference",
          kind: "choice",
          prompt: "Reviews are embedded in each product. Now a page must show \"all reviews by this user\" across every product. What's the problem?",
          options: [
            { id: "scan", text: "Reviews are read on their own now, but they're buried inside products, so the query must search every product" },
            { id: "none", text: "None: MongoDB finds embedded data just as easily" },
            { id: "size", text: "The page needs a transaction" },
          ],
          answerId: "scan",
          why: "Data that is read on its own, outside its parent, is a reason to reference it: a reviews collection with userId and productId serves both pages.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "lookup",
      title: "The cost of references",
      simpler:
        "Every reference is a note that says \"see box 7\". Following one note is easy. A page that has to follow notes into ten boxes is slow, and that's the job a relational database was built for.",
      blocks: [
        {
          id: "lookup-1",
          type: "text",
          body: `Reading referenced data takes extra work:

- **Mongoose \`populate\`** runs a second query with all the ids (\`$in\`), then fills them in. Call it on the list query, not in a loop (see N+1).
- **\`$lookup\`** in an aggregation pipeline joins inside the database.

Both are fine for a few references. But if your design ends up with references everywhere, and most pages need several \`$lookup\`s, plus transactions across collections to keep them consistent, the data is **relational**. A relational database, with real JOINs, foreign keys and constraints, may fit better.

Document databases shine when each "thing" is naturally one self-contained document: an order, a product with its variants, a user profile with settings, an event.`,
        },
        {
          id: "lookup-compare",
          type: "compare",
          wrong: `const posts = await Post.find().limit(20);
for (const post of posts) {
  await post.populate("author");   // one query per post
}`,
          right: `const posts = await Post.find()
  .limit(20)
  .populate("author", "name avatarUrl"); // one extra query, only two fields`,
          why: "populate on the list loads all authors with one $in query. Selecting only the fields the page shows keeps it small.",
        },
        {
          id: "q-lookup",
          type: "question",
          ideaId: "lookup-cost",
          kind: "choice",
          prompt: "Almost every page in a new app needs data from 4 or 5 collections, joined with $lookup, and many writes need transactions across collections. What does that suggest?",
          options: [
            { id: "relational", text: "The data is relational; a relational database may fit better" },
            { id: "impossible", text: "MongoDB can't do this at all", misconceptionId: "no-relations" },
            { id: "embed", text: "Embed everything into one huge document", misconceptionId: "embed-everything" },
          ],
          answerId: "relational",
          why: "MongoDB can join, but if joins and cross-collection transactions are everywhere, you're paying for them on every read and write.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Embedding small, owned data that's read with its parent",
      "References for data that grows, is shared or is read on its own",
      "One document for data that must change together",
    ],
    avoid: [
      "Arrays that grow with user activity inside one document",
      "Copies of shared data without a plan to keep them current",
      "A document database for data that needs joins on almost every read",
    ],
  },

  explain: {
    prompt: "Design MongoDB collections for a blog with posts, authors and comments. Explain what you'd embed, what you'd reference, and why.",
    modelAnswer:
      "In a document database I shape data around what's read together and what grows. Authors are shared by many posts, so posts reference them by authorId, and I populate the name on the list query, which keeps one source of truth for a rename. Comments grow without limit and would eventually hit the 16 MB document limit, so they get their own collection with a postId and an index on postId and createdAt, loaded in pages. Small owned data like a post's tags or SEO settings is embedded, because it's read with the post, stays small, and a write to one document is atomic. If most pages needed many lookups and cross-collection transactions, I'd consider a relational database instead.",
  },

  reviewQuestions: [
    {
      id: "r-limit",
      ideaId: "reference",
      kind: "choice",
      prompt: "What's the maximum size of one MongoDB document?",
      options: [
        { id: "16", text: "16 MB" },
        { id: "1", text: "1 MB" },
        { id: "none", text: "There's no limit" },
      ],
      answerId: "16",
      why: "16 MB. Arrays that grow without limit are what usually hit it.",
      difficulty: 1,
    },
    {
      id: "r-settings",
      ideaId: "embed",
      kind: "choice",
      prompt: "A user's notification settings are 6 flags, read on every page. Embed or reference?",
      options: [
        { id: "embed", text: "Embed them in the user document" },
        { id: "ref", text: "A settings collection with a userId" },
        { id: "copy", text: "Copy them into every document the user creates" },
      ],
      answerId: "embed",
      why: "Small, owned by one user, read with the user: a textbook case for embedding.",
      difficulty: 1,
    },
    {
      id: "r-copy",
      ideaId: "embed",
      kind: "choice",
      prompt: "Posts embed a copy of the author's name. What must happen when an author renames themselves?",
      options: [
        { id: "update-all", text: "Every post with that author must be updated too, or they show the old name" },
        { id: "auto", text: "MongoDB updates the copies automatically" },
        { id: "nothing", text: "Nothing" },
      ],
      answerId: "update-all",
      why: "Copies don't know about each other. Either update them all, or reference the author.",
      difficulty: 2,
    },
  ],

  summary: [
    "Shape documents by what's read together and what grows",
    "Embed small, owned data that's read with its parent",
    "Reference data that grows without limit, is shared or read on its own",
    "One-document writes are atomic: embed what must change together",
    "References everywhere means joins everywhere; consider SQL then",
  ],

  sources: [
    { label: "MongoDB: Data modeling", url: "https://www.mongodb.com/docs/manual/data-modeling/" },
    { label: "MongoDB: Embedded data versus references", url: "https://www.mongodb.com/docs/manual/data-modeling/concepts/embedding-vs-references/" },
    { label: "MongoDB: Document size limit", url: "https://www.mongodb.com/docs/manual/reference/limits/" },
    { label: "Mongoose: Populate", url: "https://mongoosejs.com/docs/populate.html" },
  ],
};
