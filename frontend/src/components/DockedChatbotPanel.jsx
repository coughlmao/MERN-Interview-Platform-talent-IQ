import { useEffect, useRef, useState } from "react";
import { BotIcon, SendIcon, SparklesIcon, UserIcon } from "lucide-react";

import { askAIAssistant } from "../api/assistant";
import MarkdownMessage from "./MarkdownMessage";

const createWelcomeMessage = (problem, language) => ({
  id: "welcome",
  role: "assistant",
  content: `I’m your AI coding assistant for **${problem?.title || "this challenge"}**.\n\nAsk me for a hint, a breakdown of the approach, edge cases, or help debugging your **${language}** solution.`,
});

const getOutputSummary = (compilerOutput) => {
  if (!compilerOutput) return "No run output yet";

  if (compilerOutput.success) {
    return "Last run completed";
  }

  return compilerOutput.error ? "Last run failed" : "Last run returned output";
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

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

const isSseChunk = (chunkText) =>
  /(^|\n)data:\s*/.test(chunkText) ||
  chunkText.includes("\n\n") ||
  chunkText.includes("event:");

const DockedChatbotPanel = ({
  currentProblem,
  selectedLanguage,
  currentCode,
  compilerOutput,
}) => {
  const [messages, setMessages] = useState(() => [
    createWelcomeMessage(currentProblem, selectedLanguage),
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const resizeStateRef = useRef(null);

  useEffect(() => {
    setMessages([createWelcomeMessage(currentProblem, selectedLanguage)]);
    setInput("");
    setLoading(false);
  }, [currentProblem?.id, selectedLanguage]);

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) return;

    textarea.style.height = "0px";
    const nextHeight = clamp(textarea.scrollHeight, 44, 180);
    textarea.style.height = `${nextHeight}px`;
  }, [input]);

  // Auto-scroll inside layout constraints whenever context drops
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const renderAssistantStream = (content) => {
    return (
      <div className="space-y-3 whitespace-pre-wrap wrap-break-word text-[0.95rem] leading-7 text-base-content/85">
        <div>{content}</div>
        <div className="flex items-center gap-1 text-xs text-primary/80">
          <span className="inline-block h-3.5 w-1.5 animate-pulse rounded-full bg-primary/80" />
          <span>Streaming</span>
        </div>
      </div>
    );
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    const trimmedInput = input.trim();

    if (!trimmedInput || loading || !currentProblem) return;

    const userMessage = {
      id: Date.now().toString(),
      role: "user",
      content: trimmedInput,
    };

    const history = [...messages, userMessage];
    const assistantMessageId = `assistant-${Date.now()}`;

    const assistantPlaceholder = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      streaming: true,
    };

    setMessages([...history, assistantPlaceholder]);
    setInput("");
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
        compiler_output: compilerOutput?.output || "Code has not been executed yet",
      },
      chat_history: history
        .filter((message) => !message.id.startsWith("welcome-"))
        .map((message) => ({
          role: message.role,
          content: message.content,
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

        const chunk = decoder.decode(value, { stream: true });
        if (isSseChunk(chunk) || sseBuffer) {
          const parsed = parseSSEChunk(sseBuffer, chunk);

          sseBuffer = parsed.buffer;

          for (const token of parsed.tokens) {
            if (token === "done") continue;

            accumulated += token;

            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantMessageId
                  ? {
                      ...message,
                      content: accumulated,
                    }
                  : message,
              ),
            );
          }
        } else {
          accumulated += chunk;

          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantMessageId
                ? {
                    ...message,
                    content: accumulated,
                  }
                : message,
            ),
          );
        }
      }

      if (sseBuffer.trim()) {
        const finalToken = sseBuffer.replace(/^data:\s*/, "");

        if (finalToken && finalToken !== "done") {
          accumulated += finalToken;

          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantMessageId
                ? {
                    ...message,
                    content: accumulated,
                  }
                : message,
            ),
          );
        }
      }

      setMessages((prev) =>
        prev.map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                streaming: false,
              }
            : message,
        ),
      );
    } catch (error) {
      console.error(error);

      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: "⚠️ I couldn't reach the AI assistant. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-base-100 text-sm text-base-content/90">
      <div className="border-b border-base-300 bg-base-200/80 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary shadow-sm">
            <BotIcon className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-base-content">
              AI Assistant
            </p>
            <p className="truncate text-xs text-base-content/60">
              Chat about {currentProblem?.title || "this problem"}
            </p>
          </div>

          <div className="rounded-full border border-base-300 bg-base-100 px-2.5 py-1 text-[11px] font-medium text-base-content/70 shadow-sm">
            <span className="inline-flex items-center gap-1.5">
              <SparklesIcon className="size-3.5 text-primary" />
              Coding Coach
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-base-content/70">
          <span className="rounded-full border border-base-300 bg-base-100 px-2.5 py-1 shadow-sm">
            {selectedLanguage}
          </span>
          <span className="rounded-full border border-base-300 bg-base-100 px-2.5 py-1 shadow-sm">
            {currentCode ? `${currentCode.split("\n").length} lines` : "0 lines"}
          </span>
          <span className="rounded-full border border-base-300 bg-base-100 px-2.5 py-1 shadow-sm">
            {getOutputSummary(compilerOutput)}
          </span>
        </div>
      </div>

      {/* Scrollable Message Box Panel */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-base-50 px-3 py-4 text-sm leading-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`mb-4 flex items-end gap-2.5 ${
              msg.role === "user" ? "flex-row-reverse justify-start" : "justify-start"
            }`}
          >
            <div
              className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold shadow-sm ${
                msg.role === "user"
                  ? "bg-base-300 text-base-content"
                  : "bg-primary/15 text-primary"
              }`}
            >
              {msg.role === "user" ? "You" : <BotIcon className="size-4" />}
            </div>

            <div
              className={`max-w-[90%] rounded-3xl px-4 py-3 shadow-sm ${
                msg.role === "user"
                  ? "rounded-br-sm bg-primary text-primary-content"
                  : "rounded-bl-sm border border-base-300 bg-base-100 text-base-content"
              }`}
            >
              <div className="mb-2 flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.18em] opacity-70">
                {msg.role === "user" ? "You" : "AI Assistant"}
              </div>
              {msg.role === "assistant" ? (
                msg.streaming ? (
                  renderAssistantStream(msg.content || "")
                ) : (
                  <MarkdownMessage content={msg.content} />
                )
              ) : (
                <p className="whitespace-pre-wrap wrap-break-word leading-7">
                  {msg.content}
                </p>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Persistent Message Input Zone */}
      <form
        onSubmit={handleSendMessage}
        className="border-t border-base-300 bg-base-200 p-3 text-sm"
      >
        <div className="mb-2 flex items-center gap-2 text-xs text-base-content/60">
          <SparklesIcon className="size-3.5 text-primary" />
          Ask for hints, code review, or test-case debugging.
        </div>

        <div className="flex items-end gap-2 rounded-2xl border border-base-300 bg-base-100 px-2 py-2 shadow-sm">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleSendMessage(event);
              }
            }}
            placeholder="Ask a question..."
            className="textarea textarea-ghost min-h-12 flex-1 resize-none overflow-hidden border-0 bg-transparent px-3 py-2 text-sm leading-7 placeholder:translate-y-0.5 placeholder:text-base-content/45 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="btn btn-primary btn-sm min-h-12 rounded-full px-4 shadow-sm"
          >
            <SendIcon className="size-3.5" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default DockedChatbotPanel;
