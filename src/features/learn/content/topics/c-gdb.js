import { text, question, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id, type: "code", lang, source, runnable: false, ...(caption ? { caption } : {}),
});
const jsModel = (id, caption, source, output) => ({
  id, type: "code", lang: "js", runnable: true, caption, source, output,
});
const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "c-gdb",
  title: "GDB: debugging C programs",
  mystery:
    "Your program crashes only in production — no core dump, no repro. With GDB you can pause the running process, inspect every variable and stack frame, step instruction by instruction, and even examine raw memory. How does it see inside a compiled binary?",
  minutes: 30,
  lang: "c",
  requires: ["c-tooling", "c-compilation"],

  shortAnswer:
    "GDB debugs compiled binaries by reading DWARF debug info (-g flag) that maps machine code back to source lines, variables, and types. Core commands: break, run, next, step, print, backtrace, examine. You can inspect memory, change variables, set watchpoints, and debug core dumps post-mortem. Compile with -g -O0 for reliable debugging.",

  ideas: [
    { id: "dwarf", text: "-g embeds DWARF debug info mapping addresses to source lines and variables" },
    { id: "breakpoints", text: "break/next/step control execution; print/examine inspect state" },
    { id: "backtrace", text: "bt shows the call stack — where the crash happened and who called it" },
    { id: "memory-inspect", text: "x examines raw memory; p prints variables; watch catches changes" },
    { id: "core-dump", text: "Core dumps capture crash state for post-mortem debugging without reproducing" },
  ],

  misconceptions: [
    {
      id: "gdb-source",
      belief: "GDB reads your .c source file to debug",
      correction: "GDB reads DWARF debug info embedded in the binary by -g — the source file is only for display.",
    },
    {
      id: "opt-debug",
      belief: "Optimized builds debug the same as -O0",
      correction: "Optimizations inline, reorder, and eliminate code — variables may be optimized away. Debug with -O0 -g.",
    },
    {
      id: "gdb-only",
      belief: "GDB is the only debugger",
      correction: "LLDB is the LLVM equivalent; IDE debuggers (VS Code, CLion) use GDB/LLDB under the hood.",
    },
    {
      id: "core-auto",
      belief: "Core dumps are always generated on crash",
      correction: "Core dumps depend on ulimit -c and system config — often disabled or piped to systemd-coredump/apport.",
    },
  ],

  sections: [
    {
      id: "mechanism",
      title: "How GDB sees your code",
      simpler: "GDB is a translator between machine code and your C source. The -g flag embeds a map (DWARF) in the binary — every instruction knows which line and variable it came from.",
      blocks: [
        text(
          "mech-text",
          "Compile with gcc -g -O0 for best debugging — -g embeds DWARF debug info (line tables, variable locations, type info), -O0 disables optimizations that would obscure the mapping. Without -g, GDB shows assembly only. DWARF records where each variable lives (register, stack, memory) at each point. GDB reads this to show source lines, evaluate expressions, and inspect memory.",
        ),
        code(
          "mech-code",
          "c",
          `// compile: gcc -g -O0 -o app main.c
// without -g: GDB can only show assembly addresses
// with -g: GDB maps addresses to source lines + variables

int buggy(int *p) {
    return *p + 1;   // if p is NULL, crash here
}

int main(void) {
    int x = buggy(NULL);  // passing NULL — bug
    return x;
}`,
          "Debug info makes the crash locatable",
        ),
        jsModel(
          "mech-model",
          "DWARF as an address-to-source map",
          `// Model: debug info maps machine addresses to source locations.
const dwarf = new Map([
  ["0x401000", { file: "main.c", line: 3, var: "p" }],
  ["0x401004", { file: "main.c", line: 3, var: "p" }],
  ["0x401008", { file: "main.c", line: 4, var: "x" }],
]);
function lookup(addr) {
  return dwarf.get(addr) || { file: "??", line: "?", var: "?" };
}
for (const a of ["0x401000", "0x401008", "0x401100"]) {
  const info = lookup(a);
  console.log(a + " -> " + info.file + ":" + info.line + " (" + info.var + ")");
}`,
          ["0x401000 -> main.c:3 (p)", "0x401008 -> main.c:4 (x)", "0x401100 -> ??:? (?)"],
        ),
        question(
          "q-g-flag",
          "dwarf",
          "The -g compiler flag…",
          { opt: "Optimizes", debug: "Embeds DWARF debug info mapping code to source", strip: "Strips symbols", fast: "Speeds up" },
          "debug",
          "-g adds debug info — line tables, variable locations, type info — that GDB uses to show source-level debugging.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-why-o0",
          "dwarf",
          "Debug builds use -O0 because…",
          { fast: "Faster", clear: "Optimizations inline/reorder/eliminate code, making variables untrackable", size: "Smaller", std: "Standard" },
          "clear",
          "Optimized code doesn't map cleanly to source — variables may be in registers, reordered, or eliminated entirely.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "commands",
      title: "Essential GDB commands",
      simpler: "GDB commands control a paused program: break stops at a line, next/step move through code, print shows values, backtrace shows the call stack, continue resumes.",
      blocks: [
        text(
          "cmd-text",
          "Core workflow: gdb ./app, break main.c:10 (or break function), run, then next (step over), step (into), print var (p var), backtrace (bt), continue (c). examine (x) inspects raw memory: x/4xw $rsp shows 4 words. info locals/args lists variables. set var = value changes state. watch var breaks when it changes. quit exits.",
        ),
        code(
          "cmd-code",
          "gdb",
          `gdb ./myapp
(gdb) break buggy          # break at function
(gdb) run                  # start, hits breakpoint
(gdb) print p              # $1 = (int *) 0x0
(gdb) next                 # step over next line
(gdb) backtrace            # bt — call stack
(gdb) x/4xw $rsp           # examine 4 words on stack
(gdb) set p = &x           # fix the pointer live
(gdb) continue             # resume`,
          "The debugging session",
        ),
        terminal(
          "cmd-term",
          "A crash investigation",
          [
            "$ gcc -g -O0 -o app main.c",
            "$ gdb ./app",
            "(gdb) run",
            "Program received signal SIGSEGV",
            "#0  buggy (p=0x0) at main.c:3",
            "(gdb) bt",
            "#0 buggy (p=0x0) at main.c:3",
            "#1 main () at main.c:8",
            "(gdb) print p",
            "$1 = (int *) 0x0",
          ],
          "bt shows the crash site and its caller; frame switches context",
        ),
        jsModel(
          "cmd-model",
          "Breakpoint + step as execution control",
          `// Model: a debugger pauses at breakpoints and steps line by line.
const lines = ["int main(){", "  int x=1;", "  buggy(NULL);", "  return 0;", "}"];
let pc = 0, running = true;
const breakpoints = new Set([2]);   // break at line index 2
const stack = [];
function step() {
  if (breakpoints.has(pc)) { stack.push("paused at line " + (pc+1)); return; }
  pc++;
  if (pc >= lines.length) running = false;
}
while (running && stack.length < 10) step();
console.log("execution paused:", stack[0]);
console.log("current line:", lines[pc]);`,
          ["execution paused: paused at line 3", "current line:   buggy(NULL);"],
        ),
        question(
          "q-next-vs-step",
          "breakpoints",
          "next vs step in GDB…",
          { same: "Same", next: "next steps over function calls; step enters them", fast: "next is faster", std: "step is standard" },
          "next",
          "next executes the whole line (skipping into called functions); step enters the function call.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-bt",
          "backtrace",
          "backtrace (bt) shows…",
          { vars: "Variables", stack: "The call stack — which functions called the current one", mem: "Memory", time: "Time" },
          "stack",
          "bt lists frames from innermost (crash site) to outermost (main) — essential for finding who called the buggy code.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "memory",
      title: "Inspecting memory and watchpoints",
      simpler: "x examines raw memory like a hex editor inside the program; watch breaks when a variable changes — catching bugs where the wrong code writes to your data.",
      blocks: [
        text(
          "mem-text",
          "x/FMT ADDRESS examines memory: x/4xw shows 4 hex words, x/s shows a string, x/16bx shows bytes. p prints variables with types; p *ptr dereferences; p &var shows address. watch var breaks on any change — invaluable for 'who modified my variable?' bugs. info registers shows CPU state. disassemble shows the assembly GDB is executing.",
        ),
        code(
          "mem-code",
          "gdb",
          `int buffer[4] = {1, 2, 3, 4};
int *p = buffer;

(gdb) print buffer
$1 = {1, 2, 3, 4}
(gdb) print *p
$2 = 1
(gdb) x/4dw buffer
0x7fff: 0x00000001 0x00000002 0x00000003 0x00000004
(gdb) x/s buffer    # interpret as string
(gdb) watch buffer[2]   # break when element 2 changes
(gdb) info registers rip rsp`,
          "Memory examination commands",
        ),
        jsModel(
          "mem-model",
          "x/ examines memory at an address",
          `// Model: memory is a byte array; x/Nxw reads N words.
const mem = new Uint8Array(16);
const view = new DataView(mem.buffer);
for (let i = 0; i < 4; i++) view.setInt32(i * 4, i + 1, true);
function examine(addr, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push("0x" + (addr + i * 4).toString(16) + ": 0x" +
      view.getInt32(addr + i * 4, true).toString(16).padStart(8, "0"));
  }
  return out;
}
console.log(examine(0, 4).join("\\n"));`,
          ["0x0: 0x00000001", "0x4: 0x00000002", "0x8: 0x00000003", "0xc: 0x00000004"],
        ),
        question(
          "q-x-format",
          "memory-inspect",
          "x/4xw $rsp examines…",
          { bytes: "4 bytes", words: "4 hex words (4 bytes each) starting at $rsp", lines: "4 lines", strs: "4 strings" },
          "words",
          "x/FMT: /4 = count, x = hex, w = word (4 bytes). Shows memory as the debugger sees it.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-watch",
          "memory-inspect",
          "watch variable breaks when…",
          { read: "It's read", change: "Its value changes — catches who writes to it", call: "It's called", scope: "It goes out of scope" },
          "change",
          "watch sets a hardware watchpoint — GDB breaks the instant the variable's memory changes.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "core",
      title: "Core dumps and post-mortem debugging",
      simpler: "A core dump is a photograph of the crashed process — all memory, registers, and stack — saved to disk. You debug it later with gdb without reproducing the crash.",
      blocks: [
        text(
          "core-text",
          "When a program crashes, the OS can dump the process's memory to a core file. Enable with ulimit -c unlimited (bash) or configure /proc/sys/kernel/core_pattern. Debug with gdb ./app core — same commands as live debugging, but the process is frozen at crash time. systemd-coredump and apport capture cores automatically on many distros. Core dumps are essential for production crashes you can't reproduce locally.",
        ),
        code(
          "core-code",
          "bash",
          `# enable core dumps
ulimit -c unlimited
./myapp              # crashes

# find the core (location varies by system)
ls core* /var/lib/apport/coredump/

# debug the core dump — process is frozen at crash
gdb ./myapp core
(gdb) bt              # same as live debugging
(gdb) frame 0
(gdb) info locals`,
          "Post-mortem debugging",
        ),
        terminal(
          "core-term",
          "Catch a production crash",
          [
            "$ ulimit -c unlimited",
            "$ ./server &   # crashes in production",
            "$ coredumpctl list   # systemd-coredump",
            "TIME PID UID GID SIG COREFILE",
            "$ coredumpctl debug 1234",
            "# opens gdb on the captured core",
            "(gdb) bt   # full crash context",
          ],
          "systemd-coredump captures crashes automatically on modern distros",
        ),
        jsModel(
          "core-model",
          "Core dump as frozen process state",
          `// Model: a core file stores registers + memory at crash time.
function captureCore(regs, mem) {
  return { rip: regs.rip, rsp: regs.rsp, rbp: regs.rbp, memory: [...mem] };
}
const crashState = captureCore(
  { rip: 0x401000, rsp: 0x7fff0000, rbp: 0x7fff0100 },
  [1, 2, 3, 4, 5]
);
// debug later — inspect frozen state
console.log("crashed at rip: 0x" + crashState.rip.toString(16));
console.log("stack top:", crashState.memory.slice(0, 3).join(","));
console.log("frames preserved:", crashState.rbp !== 0);`,
          ["crashed at rip: 0x401000", "stack top: 1,2,3", "frames preserved: true"],
        ),
        question(
          "q-core-purpose",
          "core-dump",
          "Core dumps are valuable because…",
          { fast: "They're fast", post: "They capture crash state for debugging without reproducing", small: "They're small", auto: "They're automatic" },
          "post",
          "A core file freezes the crashed process — debug it anytime with gdb, even for production crashes you can't repro.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-core-enable",
          "core-dump",
          "Core dumps require…",
          { gdb: "GDB running", ulimit: "ulimit -c or system config to enable capture", flag: "-g flag", none: "Nothing" },
          "ulimit",
          "The OS must be configured to write cores — ulimit -c unlimited or systemd-coredump/apport handles it.",
          { kind: "choice", difficulty: 2 },
        ),
        realCase(
          "core-case",
          "The crash that only happened in production",
          "A server segfaults under load — impossible to reproduce locally. No logs explain why.",
          "The process dies silently; without a core dump there's no way to inspect the crash state.",
          "Core dumps weren't enabled — the OS discarded the crashed process's memory.",
          "Enable core dumps (ulimit -c unlimited or systemd-coredump), then debug the captured core with gdb to see the exact crash state.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any C debugging — compile with -g -O0 first",
      "Production crashes — enable core dumps for post-mortem",
      "Memory bugs — x and watch expose what source can't",
    ],
    avoid: [
      "Optimized builds for debugging — use -O0 -g",
      "Reading source instead of DWARF — GDB needs -g",
      "Ignoring core dumps — they're your only window into production crashes",
    ],
  },

  explain: {
    prompt: "Explain how GDB debugs C programs: DWARF debug info, breakpoints/stepping, memory inspection, and core dumps.",
    modelAnswer:
      "GDB debugs compiled binaries using DWARF debug info embedded by -g — a map from machine addresses to source lines, variables, and types. Compile with -g -O0 for reliable debugging (optimizations obscure the mapping). Core commands: break/next/step control execution, print/examine inspect variables and raw memory, backtrace shows the call stack, watch catches variable changes. Core dumps capture the crashed process's full state for post-mortem debugging — essential for production crashes that can't be reproduced. GDB reads DWARF, not source — the .c file is only for display.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-g",
      "dwarf",
      "-g flag embeds…",
      { opt: "Optimizations", dwarf: "DWARF debug info for source mapping", strip: "Stripped symbols", fast: "Speed" },
      "dwarf",
      "-g adds debug info mapping machine code to source lines/variables.",
    ),
    reviewQuestion(
      "rq-o0",
      "dwarf",
      "Debug with -O0 because…",
      { fast: "Faster", clear: "Optimizations obscure variable locations", size: "Smaller", std: "Standard" },
      "clear",
      "Optimized code inlines/reorders/eliminates — variables become untrackable.",
    ),
    reviewQuestion(
      "rq-next",
      "breakpoints",
      "next vs step…",
      { same: "Same", next: "next steps over calls; step enters", fast: "next faster", std: "step standard" },
      "next",
      "next executes whole lines; step enters function calls.",
    ),
    reviewQuestion(
      "rq-bt",
      "backtrace",
      "backtrace shows…",
      { vars: "Variables", stack: "Call stack — who called whom", mem: "Memory", time: "Time" },
      "stack",
      "bt lists frames from crash site to main.",
    ),
    reviewQuestion(
      "rq-x",
      "memory-inspect",
      "x/4xw examines…",
      { bytes: "4 bytes", words: "4 hex words at address", lines: "4 lines", strs: "4 strings" },
      "words",
      "x/FMT: count/format/unit — raw memory inspection.",
    ),
    reviewQuestion(
      "rq-watch",
      "memory-inspect",
      "watch breaks when…",
      { read: "Read", change: "Variable changes", call: "Called", scope: "Scope ends" },
      "change",
      "Hardware watchpoint on variable memory.",
    ),
    reviewQuestion(
      "rq-core",
      "core-dump",
      "Core dumps enable…",
      { fast: "Speed", post: "Post-mortem debugging of crashes", small: "Small size", auto: "Automatic" },
      "post",
      "Frozen crash state debuggable anytime with gdb.",
    ),
  ],

  summary: [
    "-g embeds DWARF debug info; -O0 keeps variables trackable",
    "break/next/step control execution; print/examine inspect state",
    "backtrace reveals the call stack at crash",
    "x examines raw memory; watch catches variable changes",
    "Core dumps enable post-mortem debugging of production crashes",
  ],

  sources: [
    { label: "sourceware.org: GDB documentation", url: "https://sourceware.org/gdb/current/onlinedocs/gdb/" },
    { label: "GDB: examining memory", url: "https://sourceware.org/gdb/current/onlinedocs/gdb/Memory.html" },
    { label: "GCC: debug options", url: "https://gcc.gnu.org/onlinedocs/gcc/Debugging-Options.html" },
  ],
};
