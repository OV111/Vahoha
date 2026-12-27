import { useState, useRef, useEffect } from "react";
import { ArrowUp, Mic, MicOff, AudioLines, FileText, Square, X } from "lucide-react";
import {
  DROPDOWN_ITEMS,
  ATTACHMENT_ACCEPTED_EXTENSIONS,
} from "@/constants/mentor";
import { readAttachments, formatBytes } from "@/features/mentor/lib/readAttachment";
import { useSpeechDictation } from "@/features/mentor/lib/useSpeechDictation";
import AgentMenu from "./AgentMenu";
import { captureEvent } from "@/lib/posthog";

const ACCEPT_ATTR = ATTACHMENT_ACCEPTED_EXTENSIONS.map((e) => `.${e}`).join(
  ",",
);

/**
 * The single composer for the agent shell.
 *
 * `value`/`onValueChange` are controlled by the parent because the hero's
 * prompt chips live OUTSIDE this component and need to fill the box. Keeping
 * the draft here would mean two sources of truth for the same text.
 */
export default function ChatInput({
  isStreaming,
  onSend,
  onStop,
  value,
  onValueChange,
  focusToken = 0,
  // Layout-only: the empty state shows a taller, roomier card; in a conversation
  // the composer stays compact so it doesn't eat transcript space.
  spacious = false,
  // Narrow hosts (the mentor panel over another page): the field gets the full
  // width with the controls on a row beneath, instead of sharing one row with
  // five buttons and wrapping every few words.
  stacked: stackedProp = false,
}) {
  const stacked = spacious || stackedProp;
  const input = value;
  const setInput = onValueChange;
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [attachErrors, setAttachErrors] = useState([]);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const { isSupported: speechSupported, isListening, toggleListening } = useSpeechDictation(input, setInput);

  // The parent can now set the text (prompt chips, menu shortcuts), so the
  // auto-resize has to react to `value` rather than only to typing.
  // `spacious` is a dependency because the hero layout's min-h-12 inflates
  // scrollHeight; without re-measuring, that 48px height leaked into the
  // compact conversation row after the first message.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    // Empty box: let rows={1} + CSS size it instead of a measured pixel value.
    if (!value) return;
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [value, spacious, stacked]);

  // Parent bumps focusToken when it injects a prompt, so the caret lands at the
  // end of the inserted text ready for the user to keep typing.
  useEffect(() => {
    if (!focusToken) return;
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [focusToken]);

  const handleFilesPicked = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;

    const { attachments: read, errors } = await readAttachments(
      files,
      attachments.length,
    );
    if (read.length) setAttachments((prev) => [...prev, ...read]);
    setAttachErrors(errors);

    // Reset so picking the same file again still fires onChange.
    e.target.value = "";
  };

  const removeAttachment = (name) => {
    setAttachments((prev) => prev.filter((a) => a.name !== name));
    setAttachErrors([]);
  };

  const canSend = Boolean(input.trim()) && !isStreaming;

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    captureEvent("ai_agent_message_sent", {
      has_attachments: attachments.length > 0,
      composer_layout: spacious ? "hero" : "conversation",
    });
    onSend(input.trim(), attachments);
    setInput("");
    setAttachments([]);
    setAttachErrors([]);
    if (inputRef.current) inputRef.current.style.height = "auto";
  };

  const handleDropdownItem = (label) => {
    setDropdownOpen(false);

    if (label === "Attach file") {
      fileInputRef.current?.click();
      return;
    }

    // Everything else is a prompt shortcut: drop the question into the composer
    // and focus it, so the user can edit before sending rather than firing blind.
    const item = DROPDOWN_ITEMS.flatMap((g) => g.items).find(
      (i) => i.label === label,
    );
    if (!item?.prompt) return;

    setInput(item.prompt);
    // Resize is handled by the effect on `value`; just place the caret at the
    // end — "Find me platform posts about " expects typing to continue there.
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const handleKeyDown = (e) => {
    // Ctrl+U opens the file picker — the shortcut advertised in the menu.
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "u") {
      e.preventDefault();
      fileInputRef.current?.click();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    /* Same column as the transcript (MessageList): px-4 sm:px-8 OUTSIDE a
       max-w-3xl (48rem) column. The max-width adds the padding back on, so the
       composer edges line up exactly with the messages at every width. */
    <div
      className={`w-full px-4 sm:px-8 shrink-0 mx-auto ${
        spacious
          ? "max-w-[calc(42rem+2rem)] sm:max-w-[calc(42rem+4rem)] pb-0 pt-0"
          : "max-w-[calc(48rem+2rem)] sm:max-w-[calc(48rem+4rem)] pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-2"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPT_ATTR}
        onChange={handleFilesPicked}
        className="hidden"
      />

      {attachErrors.length > 0 && (
        <div className="mb-2 space-y-1">
          {attachErrors.map((err, i) => (
            <p key={i} className="text-[12px] text-amber-400/90 px-1">
              {err}
            </p>
          ))}
        </div>
      )}

      <div
        className={`rounded-2xl border border-white/10 bg-white/3 ${
          spacious ? "px-3 py-2.5" : "px-2.5 py-2"
        }`}
      >
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1 pt-1 pb-2">
            {attachments.map((a) => (
              <div
                key={a.name}
                className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-lg border border-white/10 bg-white/5 max-w-[220px]"
                title={a.truncated ? `${a.name} (truncated to fit)` : a.name}
              >
                <FileText size={13} className="shrink-0 text-purple-400" />
                <span className="text-[12px] text-white/80 truncate">
                  {a.name}
                </span>
                <span className="text-[11px] text-white/30 shrink-0">
                  {formatBytes(a.bytes)}
                  {a.truncated ? " ·cut" : ""}
                </span>
                <button
                  onClick={() => removeAttachment(a.name)}
                  className="w-8 h-8 md:w-5 md:h-5 relative max-md:after:absolute max-md:after:-inset-1.5 rounded flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
                  title="Remove"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Empty state stacks: the message field sits ABOVE the controls, so the
            card reads as a writing surface. In a conversation everything stays
            on one inline row to keep the composer short.
            items-end keeps the buttons anchored as the textarea grows. */}
        <div
          className={
            stacked ? "flex flex-col gap-1" : "flex items-end gap-1.5"
          }
        >
          {!stacked && (
            <AgentMenu
              open={dropdownOpen}
              onOpenChange={setDropdownOpen}
              onSelect={handleDropdownItem}
              isEnabled={() => true}
            />
          )}

          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              spacious ? "How can I help you today?" : "Write a message..."
            }
            disabled={isStreaming}
            className={`thin-scrollbar min-w-0 bg-transparent outline-none resize-none leading-6 text-white placeholder:text-[#555] disabled:opacity-40 max-h-40 overflow-y-auto overscroll-contain ${
              // In the stacked column, flex-1 would override the measured height and pin the field to one row.
              stacked ? "flex-none" : "flex-1"
            } ${
              // Sub-16px is safe on iOS only because index.html sets maximum-scale=1.
              // Conversation row: 24px line + py-1 = 32px, same as the buttons.
              spacious
                ? "text-[14px] md:text-[15px] py-0.5 pl-2 min-h-12"
                : stacked
                  ? "text-[14px] py-1 px-1.5"
                  : "text-[14px] py-1"
            }`}
          />

          <div
            className={
              stacked
                ? "flex items-center justify-between w-full"
                : "flex items-center gap-0.5 shrink-0"
            }
          >
            {/* In the stacked layout the menu moves down here, so the controls
                form one row beneath the message field. */}
            {stacked && (
              <AgentMenu
                open={dropdownOpen}
                onOpenChange={setDropdownOpen}
                onSelect={handleDropdownItem}
                isEnabled={() => true}
              />
            )}

            <div
              className={stacked ? "flex items-center gap-0.5" : "contents"}
            >
              {/* Dictation into the same textarea — everything downstream
                  (send, teach-back grading, attachments) is unchanged, only
                  the input method differs. Hidden entirely if the browser
                  doesn't support SpeechRecognition rather than showing a dead
                  control (same reasoning the old placeholder comment used for
                  aria-disabled, but here there's truly nothing to offer). */}
              {speechSupported && (
                <button
                  onClick={toggleListening}
                  title={isListening ? "Stop dictation" : "Dictate message"}
                  aria-label={isListening ? "Stop dictation" : "Dictate message"}
                  className={`w-8 h-8 md:w-8 md:h-8 relative max-md:after:absolute max-md:after:-inset-1 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                    isListening ? "text-red-400 bg-red-950/30 animate-pulse" : "text-white hover:bg-white/5"
                  }`}
                >
                  {isListening ? <MicOff size={18} strokeWidth={1.5} /> : <Mic size={18} strokeWidth={1.5} />}
                </button>
              )}
              <button
                aria-disabled="true"
                onClick={(e) => e.preventDefault()}
                title="Voice conversation — coming soon"
                aria-label="Voice conversation"
                className="w-8 h-8 md:w-8 md:h-8 relative max-md:after:absolute max-md:after:-inset-1 rounded-md flex items-center justify-center text-white  hover:bg-white/5 transition-colors cursor-not-allowed"
              >
                <AudioLines size={18} strokeWidth={1.5} />
              </button>

              {isStreaming && onStop && (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop answer"
                  title="Stop"
                  className="w-8 h-8 relative max-md:after:absolute max-md:after:-inset-1 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer ml-0.5"
                >
                  <Square size={13} fill="currentColor" aria-hidden="true" />
                </button>
              )}

              {/* Send only appears once there's something to send, so the resting
                state stays uncluttered. */}
              {canSend && (
                <button
                  onClick={handleSend}
                  aria-label="Send message"
                  title="Send"
                  className="w-8 h-8 md:w-8 md:h-8 relative max-md:after:absolute max-md:after:-inset-1 rounded-lg flex items-center justify-center bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer ml-0.5"
                >
                  <ArrowUp size={17} strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hidden in the empty state so greeting → composer → chips stay one tight
          block; the disclaimer would otherwise wedge itself between them. */}
      {!spacious && (
        <div className="flex items-center justify-center mt-1.5 px-1">
          <p className="text-center text-[10px] text-white/40 md:text-[11px]">
            Agent can make mistakes. Double-check important answers.
          </p>
        </div>
      )}
    </div>
  );
}
