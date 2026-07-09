import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy } from "lucide-react";
import { useState } from "react";

const CodeBlock = ({ children, language }) => {
  const [copied, setCopied] = useState(false);

  const code = String(children).replace(/\n$/, "");

  const copyCode = async () => {
    await navigator.clipboard.writeText(code);

    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  return (
    <div className="relative my-3 overflow-hidden rounded-xl border border-base-300">
      <button
        onClick={copyCode}
        className="
          absolute
          right-2
          top-2
          z-10
          flex
          items-center
          gap-1
          rounded-md
          bg-base-300
          px-2
          py-1
          text-xs
          hover:bg-base-content/20
        "
      >
        <Copy size={13} />

        {copied ? "Copied" : "Copy"}
      </button>

      <SyntaxHighlighter
        language={language || "javascript"}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: "1rem",
          fontSize: "0.85rem",
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
};

const MarkdownMessage = ({ content }) => {
  return (
    <div
      className="
        prose
        prose-sm
        max-w-none
        prose-pre:p-0
        prose-code:text-primary
        dark:prose-invert
      "
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || "");

            if (match) {
              return <CodeBlock language={match[1]}>{children}</CodeBlock>;
            }

            return (
              <code
                className="rounded bg-base-300 px-1 py-0.5 text-sm"
                {...props}
              >
                {children}
              </code>
            );
          },

          a({ children, href }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="link link-primary"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownMessage;
