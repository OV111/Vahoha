// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-files-io",
  title: "NIO.2 and the Files utility class",
  mystery: "A program works with FileInputStream but fails when a path contains a symbolic link. The replacement uses Path and Files. What changed in how the path is treated?",
  minutes: 30,
  lang: "java",
  requires: ["java-exceptions"],

  shortAnswer:
    "Old IO is stream-based and treats java.io.File as a string-like name. NIO.2 models a path with Path and adds channels, buffers and Unix-style file attributes. The Files class is the everyday entry point: readString and writeString arrived in Java 11, and copy, move, walk and delete work on any FileSystem.",

  ideas: [
    { id: "old-io", text: "java.io streams read bytes or characters sequentially; java.io.File is only a path name, not the file itself" },
    { id: "nio", text: "NIO.2 uses Path, channels and buffers, and can express links and attributes that File cannot" },
    { id: "files", text: "Files is a utility class with static operations such as readString, writeString, copy, move and walk" },
    { id: "paths", text: "Path.resolve, normalize and relativize build paths safely without string concatenation" },
    { id: "options", text: "Copy and move need explicit options such as REPLACE_EXISTING; links and attributes have their own options" },
  ],

  misconceptions: [
    {
      id: "file-object",
      belief: "A java.io.File object represents the contents of a file",
      correction: "It represents a path name. The file may not exist, and File offers no way to inspect links or most filesystem attributes.",
    },
    {
      id: "copy-overwrite",
      belief: "Files.copy overwrites the destination by default",
      correction: "It throws FileAlreadyExistsException unless REPLACE_EXISTING is passed explicitly.",
    },
    {
      id: "nio-fast",
      belief: "NIO.2 is always faster than old IO for reading a file",
      correction: "The main gain is a better API: paths, attributes, links and directory trees. For simple sequential reading, a buffered stream is often just as good.",
    },
  ],

  sections: [
    {
      id: "old-io",
      title: "Streams and File",
      simpler:
        "Old IO is a hose: bytes flow out one after another. java.io.File is just the address written on the hose, not the water inside.",
      blocks: [
        text(
          "old-text",
          "The original API is built around streams. `FileInputStream` reads bytes, `FileReader` reads characters using the platform encoding, and wrappers such as `BufferedReader` and `DataInputStream` add behaviour. A stream is sequential: to reach byte 1000 you read the first 999.\n\n`java.io.File` can test existence, list a directory and create folders, but it is a path name rather than a handle to file contents. It cannot tell you whether a path is a symbolic link or read permissions reliably across platforms.\n\nStreams are still valid and widely used, especially with try-with-resources. NIO.2 did not remove them; it added a better model for paths and filesystem operations.",
        ),
        question(
          "q-old",
          "old-io",
          "What does a java.io.File object represent?",
          {
            path: "A path name, not the file contents",
            contents: ["The contents of the file", "file-object"],
            stream: "An open channel to the file",
          },
          "path",
          "The file may not even exist when the File object is created.",
        ),
      ],
    },
    {
      id: "nio",
      title: "Path, channels and buffers",
      simpler:
        "NIO.2 gives the address a proper type. It also adds a direct line to the file and a staging area for bytes, so operations can say what to do with links and attributes.",
      blocks: [
        text(
          "nio-text",
          "A `Path` is a sequence of names with a `FileSystem`. `Path.of(...)` creates one, and `Paths.get(...)` is the older spelling. Paths can be relative or absolute, and a FileSystem knows the rules of the platform, including the separator.\n\nNIO stands for New Input/Output. Alongside Path it introduced **channels**, which can read into **buffers**, and selectors that let one thread watch many network channels. For ordinary file work you rarely touch channels directly; `Files` does it for you.\n\nThe important difference from `File` is expressiveness. You can ask whether a path is a symbolic link, read timestamps and permissions as attributes, and walk a tree without writing recursion yourself.",
        ),
        compare(
          "nio-compare",
          `File f = new File("data" + File.separator + "in.txt");
if (f.exists()) { /* exists says nothing about links or kind */ }`,
          `Path p = Path.of("data", "in.txt");
boolean isLink = Files.isSymbolicLink(p);
boolean isDir  = Files.isDirectory(p);`,
          "Path keeps the segments separate and Files can inspect properties that File cannot express.",
        ),
        question(
          "q-nio",
          "nio",
          "Which type models a filesystem path in NIO.2?",
          {
            path: "Path",
            file: ["java.io.File", "nio-fast"],
            uri: "URL",
          },
          "path",
          "Path belongs to a FileSystem and handles platform-specific details.",
        ),
      ],
    },
    {
      id: "files",
      title: "The Files utility class",
      simpler:
        "Files is a single shelf of ready-made operations. Most file jobs need one call instead of a loop around a stream.",
      blocks: [
        text(
          "files-text",
          "`Files` is a class of static methods. `Files.readString(path)` and `Files.writeString(path, text)` were added in Java 11 and handle encoding for you. `Files.readAllLines(path)` returns lines as a List, while `Files.lines(path)` returns a Stream that must be closed.\n\n`Files.copy`, `Files.move` and `Files.delete` perform single operations. `Files.createDirectories` creates a whole missing chain. `Files.walk` returns a stream of Paths for a directory tree, and `Files.list` lists one directory.\n\nThese methods throw `IOException`, so they fit naturally inside try-with-resources or a method that declares it. They work on any FileSystem, including one you supply yourself, which is why tests can use an in-memory filesystem.",
        ),
        {
          id: "files-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Common file operations in a few calls",
          source: `import java.nio.file.*;
import java.io.IOException;
import java.util.stream.Stream;

Path dir = Path.of("reports");
Files.createDirectories(dir);
Files.writeString(dir.resolve("today.txt"), "total: 42");
String text = Files.readString(dir.resolve("today.txt"));
System.out.println(text);  // prints: total: 42

try (Stream<Path> paths = Files.walk(dir)) {
    paths.filter(Files::isRegularFile).forEach(System.out::println);
}`,
        },
        realCase(
          "files-case",
          "The stream that leaked file handles",
          "A service used Files.walk to scan a directory on every request. Under load it began failing with 'too many open files'.",
          "The scan worked in isolation but exhausted handles in production.",
          "Files.walk returns a Stream backed by directory handles. The stream was never closed, so the handles stayed open until garbage collection.",
          "Wrap the stream in try-with-resources, or collect the paths inside a try block before doing further work.",
        ),
        question(
          "q-files",
          "files",
          "Which call reads a whole small UTF-8 file into a String on Java 21?",
          {
            read: "Files.readString(path)",
            old: ["new BufferedReader(new FileReader(path))", "nio-fast"],
            channel: "Files.newByteChannel(path)",
          },
          "read",
          "readString was added in Java 11 and handles the encoding.",
        ),
      ],
    },
    {
      id: "paths-options",
      title: "Path arithmetic and explicit options",
      simpler:
        "Build an address by adding street to city, not by gluing two strings. And say out loud whether replacing an existing file is allowed.",
      blocks: [
        text(
          "path-text",
          "`Path.resolve` appends a name or another path. `normalize` removes redundant `.` and `..` segments. `relativize` finds the path from one location to another, and `toAbsolutePath` adds the current working directory. These operations understand the platform's separator and root, unlike string concatenation.\n\nMost `Files` methods take options to make risky behaviour explicit. `Files.copy` fails when the target exists unless you pass `StandardCopyOption.REPLACE_EXISTING`. `COPY_ATTRIBUTES` copies metadata. `LinkOption.NOFOLLOW_LINKS` asks an operation to inspect the link itself rather than its target.\n\n`Files.move` is usually atomic within one filesystem. Moving across filesystems may become a copy and delete, so code that needs a guarantee should stay on one filesystem or use `ATOMIC_MOVE` and handle the failure.",
        ),
        compare(
          "path-compare",
          `Path bad = Path.of(dir + "/" + name);  // breaks on Windows
Files.copy(source, bad);  // throws if bad exists`,
          `Path good = Path.of(dir).resolve(name).normalize();
Files.copy(source, good, StandardCopyOption.REPLACE_EXISTING);`,
          "resolve handles separators and roots; the option makes overwriting an explicit decision.",
        ),
        realCase(
          "path-case",
          "The overwritten configuration file",
          "A startup routine copied a default config over the user's config on every launch, using REPLACE_EXISTING copied from an example.",
          "User settings disappeared after each upgrade, with no error reported.",
          "The option was added without considering the destination, so a deliberate overwrite happened silently.",
          "Check Files.exists first, or copy to a temporary path and only replace after validating the result.",
        ),
        question(
          "q-options",
          "options",
          "What happens when Files.copy's destination already exists and no options are passed?",
          {
            throws: "FileAlreadyExistsException",
            overwrite: ["It overwrites the file", "copy-overwrite"],
            skip: "It silently skips the copy",
          },
          "throws",
          "Overwriting must be requested with REPLACE_EXISTING.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Path.resolve instead of string concatenation",
      "Files.readString and writeString for small files on Java 11+",
      "try-with-resources around Files.walk and Files.lines",
    ],
    avoid: [
      "assuming File describes file contents or symbolic links",
      "unintended REPLACE_EXISTING on user-owned files",
      "leaving streams from Files.walk or Files.list unclosed",
    ],
  },

  explain: {
    prompt: "Compare java.io with NIO.2, and explain what the Files class adds and which options matter.",
    modelAnswer:
      "Old IO uses sequential streams for bytes and characters, and java.io.File is only a path name. NIO.2 models paths with Path, which belongs to a FileSystem and understands its separators and rules. It also adds channels, buffers and selectors, though most file code uses the Files utility class instead. Files provides static operations: readString and writeString arrived in Java 11, copy and move handle files in one call, and walk and list return streams that must be closed. Operations are explicit: copy throws when the destination exists unless REPLACE_EXISTING is passed, and link handling requires LinkOption.NOFOLLOW_LINKS. Build paths with resolve and normalize rather than string concatenation.",
  },

  reviewQuestions: [
    reviewQuestion("r-file", "old-io", "What is java.io.File?", { path: "A path name", contents: ["A handle to file contents", "file-object"], stream: "A byte stream" }, "path", "The underlying file may not exist."),
    reviewQuestion("r-path", "nio", "Which NIO.2 type represents a path?", { path: "Path", buffer: ["Buffer", "nio-fast"], channel: "Channel" }, "path", "Path belongs to a FileSystem."),
    reviewQuestion("r-read", "files", "Which Java version added Files.readString?", { eleven: "Java 11", eight: ["Java 8", "nio-fast"], seven: "Java 7" }, "eleven", "It was added in JDK 11."),
    reviewQuestion("r-replace", "options", "Which option allows Files.copy to overwrite?", { replace: "REPLACE_EXISTING", atomic: ["ATOMIC_MOVE", "copy-overwrite"], attrs: "COPY_ATTRIBUTES" }, "replace", "Without it, copy throws FileAlreadyExistsException."),
  ],

  summary: [
    "java.io streams read sequentially; File is only a path name",
    "NIO.2 uses Path, channels and buffers",
    "Files is the everyday utility class for file operations",
    "readString and writeString were added in Java 11",
    "Build paths with resolve and normalize, not string concatenation",
    "Copy and move need explicit options; streams from walk need closing",
  ],

  sources: [
    { label: "Oracle: File I/O with NIO.2", url: "https://docs.oracle.com/javase/tutorial/essential/io/nio.html" },
    { label: "Oracle: Files", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Files.html" },
    { label: "Oracle: Path", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Path.html" },
    { label: "dev.java: Reading and writing files", url: "https://dev.java/learn/java-io/" },
  ],
};
