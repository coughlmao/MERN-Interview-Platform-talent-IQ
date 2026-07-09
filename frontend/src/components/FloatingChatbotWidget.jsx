import { useEffect, useMemo, useRef, useState } from "react";
import {
  BotMessageSquare,
  GripVertical,
  Minus,
  RotateCcw,
  Send,
} from "lucide-react";

import { askAIAssistant } from "../api/assistant";
import MarkdownMessage from "./MarkdownMessage";

const createWelcomeMessage = (problem) => ({
  id: `welcome-${problem.id}`,
  role: "assistant",
  content: `I’m your coding instructor. How can I help you with ${problem.title}?`,
  createdAt: Date.now(),
});

const createSuggestedMessage = (problem) => ({
  id: `suggest-${problem.id}`,
  role: "assistant",
  content: `Try asking for a hint, the optimal approach, or edge cases for ${problem.title}.`,
  createdAt: Date.now(),
});

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const getInitialPosition = (widgetWidth = 372, widgetHeight = 480) => {
  if (typeof window === "undefined") {
    return {
      x: 24,
      y: 24,
    };
  }

  return {
    x: Math.max(12, window.innerWidth - widgetWidth - 24),

    y: Math.max(12, window.innerHeight - widgetHeight - 24),
  };
};

const getInitialMessages = (problem) => [
  createWelcomeMessage(problem),
  createSuggestedMessage(problem),
];

const parseSSEChunk = (buffer, incomingChunk) => {
  const combined = buffer + incomingChunk;

  const events = combined.split("\n\n");

  const remaining = events.pop();

  const tokens = events
    .map((event) => {
      const line = event.split("\n").find((line) => line.startsWith("data:"));

      if (!line) return "";

      return line.replace(/^data:\s*/, "");
    })
    .filter(Boolean);

  return {
    tokens,
    buffer: remaining,
  };
};

const FloatingChatbotWidget = ({
  currentProblem,
  selectedLanguage,
  currentCode,
  compilerOutput,
}) => {
  const widgetRef = useRef(null);

  const dragStateRef = useRef(null);

  const messageEndRef = useRef(null);

  const [isOpen, setIsOpen] = useState(true);

  const [draft, setDraft] = useState("");

  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState(() =>
    currentProblem ? getInitialMessages(currentProblem) : [],
  );

  const [position, setPosition] = useState(() => getInitialPosition());

  const assistantName = useMemo(
    () => currentProblem?.title ?? "the current problem",

    [currentProblem],
  );

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    const resizeHandler = () => {
      const width = widgetRef.current?.offsetWidth ?? 360;
      const height = widgetRef.current?.offsetHeight ?? 480;

      setPosition((current) => ({
        x: clamp(current.x, 12, window.innerWidth - width - 12),
        y: clamp(current.y, 12, window.innerHeight - height - 12),
      }));
    };

    window.addEventListener("resize", resizeHandler);

    return () => window.removeEventListener("resize", resizeHandler);
  }, []);

  useEffect(() => {
    const move = (event) => {
      if (!dragStateRef.current) return;

      const { offsetX, offsetY } = dragStateRef.current;

      setPosition({
        x: clamp(event.clientX - offsetX, 12, window.innerWidth - 360),

        y: clamp(event.clientY - offsetY, 12, window.innerHeight - 120),
      });
    };

    const release = () => {
      dragStateRef.current = null;
    };

    window.addEventListener("pointermove", move);

    window.addEventListener("pointerup", release);

    return () => {
      window.removeEventListener("pointermove", move);

      window.removeEventListener("pointerup", release);
    };
  }, []);

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;

    if (event.target.closest("button,input,textarea")) return;

    const rect = widgetRef.current?.getBoundingClientRect();

    if (!rect) return;

    dragStateRef.current = {
      offsetX: event.clientX - rect.left,

      offsetY: event.clientY - rect.top,
    };
  };

  const submitMessage = async (messageText) => {
    const trimmedMessage = messageText.trim();

    if (!trimmedMessage || loading) return;

    const newUserMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmedMessage,
      createdAt: Date.now(),
    };

    const history = [...messages, newUserMessage];

    const assistantMessageId = `assistant-${Date.now()}`;

    const assistantPlaceholder = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      createdAt: Date.now(),
      streaming: true,
    };

    setMessages([...history, assistantPlaceholder]);

    setDraft("");
    setLoading(true);
    const requestPayload = {
      problem_id: currentProblem.id,

      problem_context: {
        title: currentProblem.title,
        description: currentProblem.description?.text || "",
        constraints: currentProblem.constraints || [],
      },

      execution_context: {
        language: selectedLanguage,
        user_code: currentCode,
        compiler_output:
          compilerOutput?.output || "Code has not been executed yet",
      },

      chat_history: history
        .filter(
          (m) => !m.id.startsWith("welcome-") && !m.id.startsWith("suggest-"),
        )
        .map((m) => ({
          role: m.role,
          content: m.content,
        })),
    };

    try {
      const response = await askAIAssistant(requestPayload);

      if (!response.ok) throw new Error("Streaming failed.");

      const reader = response.body.getReader();

      const decoder = new TextDecoder();

      let accumulated = "";

      let sseBuffer = "";

      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        const chunk = decoder.decode(value, {
          stream: true,
        });

        const parsed = parseSSEChunk(sseBuffer, chunk);

        sseBuffer = parsed.buffer;

        for (const token of parsed.tokens) {
          if (token === "done") continue;

          accumulated += token;

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? {
                    ...msg,
                    content: accumulated,
                  }
                : msg,
            ),
          );
        }
      }

      // Flush unfinished SSE buffer
      if (sseBuffer.trim()) {
        const finalToken = sseBuffer.replace(/^data:\s*/, "");

        if (finalToken && finalToken !== "done") {
          accumulated += finalToken;

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? {
                    ...msg,
                    content: accumulated,
                  }
                : msg,
            ),
          );
        }
      }

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? {
                ...msg,
                streaming: false,
              }
            : msg,
        ),
      );
    } catch (error) {
      console.error(error);

      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          createdAt: Date.now(),
          content: "⚠️ I couldn't reach the AI assistant. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitMessage(draft);
  };

  if (!currentProblem) return null;

  return (
    <div
      ref={widgetRef}
      className={`fixed z-50 select-none ${isOpen ? "w-[min(92vw,23.25rem)]" : "w-80"}`}
      style={{
        left: position.x || undefined,
        top: position.y || undefined,
        right: position.x ? "auto" : 24,
        bottom: position.y ? "auto" : 24,
      }}
    >
      {isOpen ? (
        <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100/95 shadow-2xl backdrop-blur-sm">
          <div
            className="flex cursor-grab items-center justify-between gap-3 border-b border-base-300 bg-base-200/90 px-4 py-3 active:cursor-grabbing touch-none"
            onPointerDown={handlePointerDown}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                <BotMessageSquare className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-base-content">
                  Coding Instructor
                </p>
                <p className="truncate text-xs text-base-content/60">
                  Helping with {assistantName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                className="btn btn-ghost btn-xs"
                type="button"
                onClick={() => {
                  if (loading) return;

                  setMessages(getInitialMessages(currentProblem));
                }}
                aria-label="Reset chat"
              >
                <RotateCcw className="size-3.5" />
              </button>
              <button
                className="btn btn-ghost btn-xs"
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Minimize chat"
              >
                <Minus className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-3 px-4 py-4">
            <div className="flex items-center gap-2 text-xs text-base-content/50">
              <GripVertical className="size-3.5" />
              Drag the header to reposition this assistant.
            </div>

            {/* Scrollable Dialogue List view track */}
            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      message.role === "user"
                        ? "bg-primary text-primary-content"
                        : "bg-base-200 text-base-content"
                    }`}
                  >
                    <>
                      <MarkdownMessage content={message.content} />

                      {message.streaming ? (
                        <div className="whitespace-pre-wrap">
                          {message.content}
                          <span>▌</span>
                        </div>
                      ) : (
                        <MarkdownMessage content={message.content} />
                      )}
                    </>
                  </div>
                </div>
              ))}
            </div>
            <div ref={messageEndRef} />

            <form className="flex gap-2" onSubmit={handleSubmit}>
              <textarea
                className="textarea textarea-bordered textarea-sm flex-1 resize-none"
                rows={1}
                placeholder={
                  loading
                    ? "Tutor is typing..."
                    : "Ask for a hint,approach,or edge case"
                }
                value={draft}
                disabled={loading}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
              />
              <button
                className="btn btn-primary btn-sm btn-square"
                type="submit"
                disabled={loading || !draft.trim()} // Prevents blank or duplicate message spam
                aria-label="Send message"
              >
                <Send className="size-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <button
          className="ml-auto flex items-center gap-3 rounded-full border border-base-300 bg-base-100/95 px-4 py-3 text-left shadow-2xl backdrop-blur-sm"
          type="button"
          onClick={() => setIsOpen(true)}
        >
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary">
            <BotMessageSquare className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-base-content">
              Coding Instructor
            </p>
            <p className="truncate text-xs text-base-content/60">
              Ask for a hint anytime
            </p>
          </div>
        </button>
      )}
    </div>
  );
};
export default FloatingChatbotWidget;
