import Editor from "@monaco-editor/react";
import { Loader2Icon, PlayIcon, SparklesIcon } from "lucide-react";

import { LANGUAGE_CONFIG } from "../data/problems";

const CodeEditorPanel = ({
  selectedLanguage,
  code,
  isRunning,
  onLanguageChange,
  onCodeChange,
  onRunCode,
  isAiOpen,
  onToggleAi,
}) => {
  return (
    <div className="h-full bg-base-300 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 bg-base-100 border-t border-base-300">
        <div className="flex items-center gap-3">
          <img
            src={LANGUAGE_CONFIG[selectedLanguage].icon}
            alt={LANGUAGE_CONFIG[selectedLanguage].name}
            className="size-6"
          />
          <select
            className="select select-sm select-bordered"
            value={selectedLanguage}
            onChange={onLanguageChange}
          >
            {Object.entries(LANGUAGE_CONFIG).map(([key, lang]) => (
              <option value={key} key={key}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle Button for the Split-Pane Panel */}
          <button
            onClick={onToggleAi}
            aria-pressed={isAiOpen}
            className={`btn btn-sm h-9 rounded-full gap-2 px-3.5 transition-all ${
              isAiOpen
                ? "btn-primary shadow-sm"
                : "btn-outline border-base-300 bg-base-100 text-base-content/80 hover:bg-base-200"
            }`}
          >
            <SparklesIcon
              className={`size-4 ${isAiOpen ? "animate-pulse" : ""}`}
            />
            <span>{isAiOpen ? "Hide AI" : "Ask AI"}</span>
          </button>

          <button
            className="btn btn-primary btn-sm gap-2"
            disabled={isRunning}
            onClick={onRunCode}
          >
            {isRunning ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <PlayIcon className="size-4" />
                <span>Run Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <Editor
          height={"100%"}
          language={LANGUAGE_CONFIG[selectedLanguage].monacoLang}
          value={code}
          onChange={onCodeChange}
          theme="vs-dark"
          options={{
            fontSize: 16,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true, // Key: recalculates width accurately when layout panels snap
            minimap: { enabled: false },
          }}
        />
      </div>
    </div>
  );
};

export default CodeEditorPanel;
