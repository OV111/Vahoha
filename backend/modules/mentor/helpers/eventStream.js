/**
 * Opens a server-sent events response. `signal` aborts when the learner presses
 * stop or closes the tab, so the model stops too.
 */
export const openEventStream = (res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const controller = new AbortController();
  // "close" also fires after a normal end.
  const onClose = () => {
    if (!res.writableEnded) controller.abort();
  };
  res.on("close", onClose);

  const isOpen = () => !controller.signal.aborted && !res.writableEnded;

  return {
    signal: controller.signal,
    isOpen,
    send: (event) => {
      if (isOpen()) res.write(`data: ${JSON.stringify(event)}\n\n`);
    },
    finish: () => {
      if (!isOpen()) return;
      res.write("data: [DONE]\n\n");
      res.end();
    },
    close: () => {
      if (!res.writableEnded) res.end();
    },
    stopListening: () => res.off("close", onClose),
  };
};
