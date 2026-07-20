import { useState } from "react";

import { Copy } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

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
    <div className="relative my-4 overflow-hidden rounded-2xl border border-base-300 bg-base-200/70 shadow-sm">
      <button
        onClick={copyCode}
        className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-full border border-base-300 bg-base-100/90 px-2.5 py-1 text-xs text-base-content/80 shadow-sm hover:bg-base-200"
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
          paddingTop: "2.4rem",
          fontSize: "0.85rem",
          background: "transparent",
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
};

const MarkdownMessage = ({ content }) => {
  return (
    <div className="prose prose-sm max-w-none prose-neutral dark:prose-invert prose-headings:mb-2 prose-headings:mt-4 prose-p:my-2 prose-p:leading-7 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-blockquote:border-l-2 prose-blockquote:border-primary/50 prose-blockquote:pl-4 prose-blockquote:italic prose-code:rounded prose-code:bg-base-200 prose-code:px-1 prose-code:py-0.5 prose-code:text-[0.82rem] prose-code:font-medium prose-pre:p-0 prose-pre:my-4">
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
                className="rounded-md bg-base-300 px-1.5 py-0.5 text-[0.82rem] font-medium text-base-content"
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
