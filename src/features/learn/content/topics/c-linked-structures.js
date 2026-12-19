import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id, type: "code", lang, source, runnable: false, ...(caption ? { caption } : {}),
});
const jsModel = (id, caption, source, output) => ({
  id, type: "code", lang: "js", runnable: true, caption, source, output,
});

export default {
  topicId: "c-linked-structures",
  title: "Linked structures in C: lists, trees, graphs",
  mystery:
    "A dynamic array wastes memory copying on every insert; a fixed array can't grow. A linked list allocates each node on the heap and links them with pointers — insert anywhere in O(1) if you have the predecessor. How do you build lists, trees, and graphs with raw pointers in C?",
  minutes: 35,
  lang: "c",
  requires: ["c-malloc", "c-pointer-types", "c-struct-patterns"],

  shortAnswer:
    "C has no built-in containers — you build them from structs and pointers. Intrusive linked lists embed the link node inside your data struct. Binary search trees use left/right child pointers for O(log n) search. Graph adjacency lists store an array of linked lists — one per vertex. All require manual malloc/free and careful pointer management.",

  ideas: [
    { id: "intrusive-list", text: "Intrusive lists embed the link node in the data struct — one allocation per element" },
    { id: "bst", text: "Binary search trees order nodes left<node<right for O(log n) search/insert/delete" },
    { id: "adjacency", text: "Graph adjacency lists: array of linked lists, one per vertex" },
    { id: "manual-mem", text: "Every node is malloc'd; every removal must free — leaks are easy" },
    { id: "sentinel", text: "Sentinel head nodes simplify edge cases — empty list isn't NULL" },
  ],

  misconceptions: [
    {
      id: "list-array",
      belief: "Linked lists are always better than arrays",
      correction: "Lists have O(1) insert but O(n) search and poor cache locality — arrays are faster for most access patterns.",
    },
    {
      id: "free-auto",
      belief: "Removing a node from a list frees its memory",
      correction: "You must call free() yourself — unlinking only changes pointers; the node stays allocated (leak).",
    },
    {
      id: "bst-balanced",
      belief: "BSTs are always O(log n)",
      correction: "Unbalanced BSTs degrade to O(n) — sorted inserts create a linked list. Self-balancing trees (AVL, red-black) fix this.",
    },
    {
      id: "graph-matrix",
      belief: "Graphs need adjacency matrices",
      correction: "Adjacency lists (array of lists) use O(V+E) memory vs O(V²) for matrices — better for sparse graphs.",
    },
  ],

  sections: [
    {
      id: "slist",
      title: "Intrusive linked lists",
      simpler: "An intrusive list puts the 'next' pointer inside your data struct — each element carries its own link, so inserting doesn't allocate a separate node.",
      blocks: [
        text(
          "list-text",
          "The Linux kernel style: struct list_head { struct list_head *next, *prev; } embedded in your struct. list_add/list_del manipulate pointers — no allocation for links. head is a sentinel (never NULL). Traversal uses container_of to get from link back to the containing struct. Alternatively, a simple singly-linked list with a head pointer works for simpler cases.",
        ),
        code(
          "list-code",
          "c",
          `struct Node {
    int value;
    struct Node *next;
};

struct Node *head = NULL;

void push_front(int v) {
    struct Node *n = malloc(sizeof *n);
    n->value = v;
    n->next = head;
    head = n;
}

void push_back(int v) {
    struct Node *n = malloc(sizeof *n);
    n->value = v; n->next = NULL;
    if (!head) { head = n; return; }
    struct Node *cur = head;
    while (cur->next) cur = cur->next;
    cur->next = n;
}

void free_list(void) {
    while (head) {
        struct Node *tmp = head;
        head = head->next;
        free(tmp);
    }
}`,
          "Singly-linked list with manual memory",
        ),
        jsModel(
          "list-model",
          "Linked list as pointer chain",
          `// Model: each node holds value + next pointer.
class Node {
  constructor(v) { this.value = v; this.next = null; }
}
let head = null;
function pushFront(v) { head = { value: v, next: head }; }
pushFront(1); pushFront(2); pushFront(3);
// traverse
let out = [];
for (let n = head; n; n = n.next) out.push(n.value);
console.log("list:", out.join(" -> "));
console.log("head:", head.value, "| tail next:", head.next.next.next);`,
          ["list: 3 -> 2 -> 1", "head: 3 | tail next: null"],
        ),
        question(
          "q-intrusive",
          "intrusive-list",
          "Intrusive lists differ from regular lists because…",
          { alloc: "They allocate less", embed: "The link pointer lives inside the data struct — no separate node allocation", fast: "They're faster", std: "They're standard" },
          "embed",
          "The next/prev pointers are fields of your struct — the element IS the node, saving an allocation.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-list-search",
          "intrusive-list",
          "Searching a linked list is O(n) because…",
          { ptr: "Pointers are slow", walk: "You must follow each next pointer — no random access", mem: "Memory is slow", std: "It's standard" },
          "walk",
          "Lists only support sequential traversal — unlike arrays, you can't index directly to element k.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "bst",
      title: "Binary search trees",
      simpler: "A BST keeps nodes ordered: left child < node < right child. Search follows the ordering — go left if smaller, right if bigger — giving O(log n) for balanced trees.",
      blocks: [
        text(
          "bst-text",
          "Each node has left/right child pointers. Insert: compare with current node, go left if smaller, right if bigger, until NULL — insert there. Search: same path. Delete is harder — three cases (leaf, one child, two children → replace with successor). Unbalanced trees degrade to O(n) — sorted input creates a linked list. Self-balancing variants (AVL, red-black) keep height O(log n) automatically.",
        ),
        code(
          "bst-code",
          "c",
          `struct BST {
    int key;
    struct BST *left, *right;
};

struct BST *insert(struct BST *root, int key) {
    if (!root) {
        struct BST *n = malloc(sizeof *n);
        n->key = key; n->left = n->right = NULL;
        return n;
    }
    if (key < root->key) root->left = insert(root->left, key);
    else if (key > root->key) root->right = insert(root->right, key);
    return root;
}

int contains(struct BST *root, int key) {
    while (root) {
        if (key == root->key) return 1;
        root = (key < root->key) ? root->left : root->right;
    }
    return 0;
}

/* sorted input (1,2,3,4,5) creates a degenerate
   right-leaning tree — O(n) search, not O(log n)! */`,
          "BST insert and search",
        ),
        jsModel(
          "bst-model",
          "BST search follows ordering",
          `// Model: BST nodes with left/right; search goes by comparison.
function makeNode(k) { return { key: k, left: null, right: null }; }
function insert(root, k) {
  if (!root) return makeNode(k);
  if (k < root.key) root.left = insert(root.left, k);
  else if (k > root.key) root.right = insert(root.right, k);
  return root;
}
function contains(root, k) {
  let steps = 0;
  while (root) {
    steps++;
    if (k === root.key) return { found: true, steps };
    root = k < root.key ? root.left : root.right;
  }
  return { found: false, steps };
}
let t = null;
for (const k of [50, 30, 70, 20, 40, 60, 80]) t = insert(t, k);
console.log("find 40:", JSON.stringify(contains(t, 40)));
console.log("find 99:", JSON.stringify(contains(t, 99)));`,
          ["find 40: {\"found\":true,\"steps\":3}", "find 99: {\"found\":false,\"steps\":3}"],
        ),
        question(
          "q-bst-order",
          "bst",
          "BST search is O(log n) because…",
          { ptr: "Pointers", order: "Each comparison eliminates half the remaining nodes — left < node < right ordering", fast: "It's fast", hash: "It hashes" },
          "order",
          "The ordering invariant means each step discards half the tree — like binary search on sorted data.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-bst-degenerate",
          "bst",
          "Inserting sorted data into a BST creates…",
          { balanced: "A balanced tree", degenerate: "A degenerate linked-list-like tree — O(n) operations", error: "Error", empty: "Empty" },
          "degenerate",
          "Always going right (or left) produces max height — the tree degenerates to a list. Self-balancing trees prevent this.",
          { kind: "find-bug", difficulty: 2 },
        ),
      ],
    },
    {
      id: "graph",
      title: "Graph adjacency lists",
      simpler: "A graph is vertices + edges. The adjacency list stores, for each vertex, a linked list of its neighbors — memory proportional to actual edges, perfect for sparse graphs.",
      blocks: [
        text(
          "graph-text",
          "struct Graph { int n; struct List *adj; } where adj[i] is the neighbor list of vertex i. Add edge (u,v): append v to adj[u], u to adj[v] (undirected). BFS/DFS traverse by walking neighbor lists with a visited array. Adjacency matrix uses n² memory but O(1) edge lookup — lists win for sparse graphs (few edges). Weighted edges store weight in the edge node.",
        ),
        code(
          "graph-code",
          "c",
          `#define MAXV 100
struct Edge { int to; struct Edge *next; };
struct Graph {
    int n;
    struct Edge *adj[MAXV];   /* adj[v] = neighbor list */
};

void add_edge(struct Graph *g, int u, int v) {
    struct Edge *e = malloc(sizeof *e);
    e->to = v; e->next = g->adj[u];
    g->adj[u] = e;
    /* for undirected, add reverse too */
    struct Edge *e2 = malloc(sizeof *e2);
    e2->to = u; e2->next = g->adj[v];
    g->adj[v] = e2;
}

/* DFS */
void dfs(struct Graph *g, int v, int *visited) {
    visited[v] = 1;
    for (struct Edge *e = g->adj[v]; e; e = e->next)
        if (!visited[e->to]) dfs(g, e->to, visited);
}`,
          "Adjacency list graph",
        ),
        compare(
          "graph-compare",
          `int adj[MAXV][MAXV];   // adjacency matrix: O(V²) memory`,
          `struct Edge *adj[MAXV]; // adjacency list: O(V+E) memory`,
          "Matrices suit dense graphs and O(1) edge lookup; lists suit sparse graphs — most real graphs are sparse.",
        ),
        jsModel(
          "graph-model",
          "Adjacency list BFS traversal",
          `// Model: graph as array of neighbor lists.
const adj = { 0: [1, 2], 1: [0, 3], 2: [0, 3], 3: [1, 2] };
function bfs(start) {
  const visited = new Set([start]);
  const queue = [start];
  const order = [];
  while (queue.length) {
    const v = queue.shift();
    order.push(v);
    for (const n of adj[v] || []) {
      if (!visited.has(n)) { visited.add(n); queue.push(n); }
    }
  }
  return order;
}
console.log("BFS from 0:", bfs(0).join(" -> "));`,
          ["BFS from 0: 0 -> 1 -> 2 -> 3"],
        ),
        question(
          "q-adj-list",
          "adjacency",
          "Adjacency lists beat matrices for…",
          { dense: "Dense graphs", sparse: "Sparse graphs — O(V+E) memory vs O(V²)", fast: "Speed", std: "Standard" },
          "sparse",
          "Most real graphs are sparse — adjacency lists use memory proportional to edges, not vertices squared.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-bfs-visited",
          "adjacency",
          "BFS/DFS need a visited array because…",
          { speed: "Speed", loop: "Graphs have cycles — without it you'd revisit nodes forever", mem: "Memory", std: "Standard" },
          "loop",
          "Cycles mean a node can be reached multiple ways — visited prevents infinite loops and redundant work.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "memory",
      title: "Memory management for structures",
      simpler: "Every node is a separate malloc — you must free each one exactly once. Recursive free for trees, careful unlink-then-free for lists. Leaks are the #1 bug in C data structures.",
      blocks: [
        text(
          "mem-text",
          "free_list walks the chain freeing each node. free_tree recurses: free left, free right, free node. When removing a node from a list: save next pointer, unlink, then free — order matters. Double-free crashes; leaks waste memory. Valgrind/ASan catch both. For production, consider arena/pool allocators (see c-memory-pools) to reduce malloc overhead.",
        ),
        code(
          "mem-code",
          "c",
          `void free_tree(struct BST *root) {
    if (!root) return;
    free_tree(root->left);
    free_tree(root->right);
    free(root);
}

void remove_node(struct Node **head, int value) {
    struct Node **pp = head;
    while (*pp && (*pp)->value != value) pp = &(*pp)->next;
    if (*pp) {
        struct Node *victim = *pp;
        *pp = victim->next;   /* unlink first */
        free(victim);         /* then free */
    }
}

/* double-free: freeing same pointer twice = crash
   leak: unlinking without free = memory lost */`,
          "Correct deallocation patterns",
        ),
        jsModel(
          "mem-model",
          "Unlink-then-free order matters",
          `// Model: must unlink before freeing to keep list intact.
let head = { value: 1, next: { value: 2, next: { value: 3, next: null } } };
function remove(value) {
  let prev = null, cur = head;
  while (cur && cur.value !== value) { prev = cur; cur = cur.next; }
  if (!cur) return "not found";
  if (prev) prev.next = cur.next; else head = cur.next;
  cur.next = null;   // unlink
  // free(cur) in C — here just drop reference
  return "removed " + value;
}
console.log(remove(2));
let out = []; for (let n = head; n; n = n.next) out.push(n.value);
console.log("list now:", out.join(" -> "));`,
          ["removed 2", "list now: 1 -> 3"],
        ),
        question(
          "q-free-tree",
          "manual-mem",
          "free_tree for a BST works by…",
          { loop: "Looping", recurse: "Recursively freeing left, right, then the node", iter: "Iterating", none: "It doesn't" },
          "recurse",
          "Post-order traversal: free children before parent — recursion handles arbitrary depth naturally.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-double-free",
          "manual-mem",
          "Double-free happens when…",
          { leak: "Memory leaks", twice: "free() is called twice on the same pointer — heap corruption/crash", once: "Once", never: "Never" },
          "twice",
          "free() twice on one pointer corrupts the heap allocator's metadata — ASan/Valgrind catch it.",
          { kind: "find-bug", difficulty: 1 },
        ),
        realCase(
          "list-case",
          "The server that slowly ran out of memory",
          "A long-running server leaks ~1MB/hour — restart required daily.",
          "Removed nodes from a linked list weren't freed — unlinking changed pointers but the nodes stayed allocated.",
          "remove_node updated head/prev pointers but never called free() on the removed node.",
          "Add free(victim) after unlinking; verify with Valgrind that 'definitely lost' drops to zero.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Dynamic collections with frequent insertions/deletions",
      "Sparse graphs — adjacency lists save memory",
      "Ordered data needing O(log n) search — BSTs (or better, balanced trees)",
    ],
    avoid: [
      "Random access patterns — arrays are faster",
      "Unbalanced BSTs with sorted input — use self-balancing trees",
      "Forgetting free() — every node is a leak waiting to happen",
    ],
  },

  explain: {
    prompt: "Explain how to build linked lists, BSTs, and graphs in C using structs and pointers, including memory management.",
    modelAnswer:
      "C has no built-in containers — you compose structs with pointers. Linked lists chain nodes via next pointers; intrusive lists embed the link inside the data struct. BSTs order nodes left<node<right for O(log n) search, but unbalanced trees degrade to O(n) — use self-balancing variants for production. Graphs use adjacency lists (array of linked lists per vertex) for O(V+E) memory on sparse graphs. Every node is malloc'd — removal must unlink then free exactly once; recursive free handles trees. Leaks and double-frees are the main hazards — Valgrind/ASan verify correctness.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-intrusive",
      "intrusive-list",
      "Intrusive lists…",
      { alloc: "Allocate less", embed: "Embed link pointer in data struct", fast: "Faster", std: "Standard" },
      "embed",
      "The element IS the node — no separate allocation for links.",
    ),
    reviewQuestion(
      "rq-list-search",
      "intrusive-list",
      "List search is O(n) because…",
      { ptr: "Pointers slow", walk: "Sequential traversal only", mem: "Memory", std: "Standard" },
      "walk",
      "No random access — must follow each next pointer.",
    ),
    reviewQuestion(
      "rq-bst",
      "bst",
      "BST search is O(log n) due to…",
      { ptr: "Pointers", order: "Ordering eliminates half per step", fast: "Speed", hash: "Hashing" },
      "order",
      "left<node<right means each comparison discards half the tree.",
    ),
    reviewQuestion(
      "rq-degenerate",
      "bst",
      "Sorted inserts into BST create…",
      { bal: "Balanced", degen: "Degenerate O(n) tree", err: "Error", empty: "Empty" },
      "degen",
      "Always-right inserts maximize height — self-balancing trees fix this.",
    ),
    reviewQuestion(
      "rq-adj",
      "adjacency",
      "Adjacency lists suit…",
      { dense: "Dense graphs", sparse: "Sparse graphs — O(V+E) memory", fast: "Speed", std: "Standard" },
      "sparse",
      "Memory proportional to edges, not V².",
    ),
    reviewQuestion(
      "rq-visited",
      "adjacency",
      "Visited array prevents…",
      { speed: "Slowness", loop: "Infinite loops on cycles", mem: "Leaks", std: "Errors" },
      "loop",
      "Cycles allow revisiting — visited marks processed nodes.",
    ),
    reviewQuestion(
      "rq-free",
      "manual-mem",
      "Double-free causes…",
      { leak: "Leaks", crash: "Heap corruption/crash", once: "Nothing", safe: "Safe" },
      "crash",
      "free() twice corrupts allocator metadata.",
    ),
  ],

  summary: [
    "Intrusive lists embed links in data structs — no separate node alloc",
    "BSTs: O(log n) when balanced, O(n) when degenerate",
    "Adjacency lists: O(V+E) memory for sparse graphs",
    "Every node malloc'd — unlink then free exactly once",
    "Recursive free for trees; visited arrays for graph traversal",
  ],

  sources: [
    { label: "cppreference: linked lists", url: "https://en.cppreference.com/w/c/language" },
    { label: "Linux kernel list.h", url: "https://github.com/torvalds/linux/blob/master/include/linux/list.h" },
    { label: "Beej's Guide: more data structures", url: "https://beej.us/guide/bgnet/html/" },
  ],
};
