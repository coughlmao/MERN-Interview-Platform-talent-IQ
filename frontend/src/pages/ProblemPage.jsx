import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { Panel, Group, Separator } from "react-resizable-panels";
import { toast } from "react-hot-toast";
import confetti from "canvas-confetti";
import { BotIcon, XIcon } from "lucide-react";

import { PROBLEMS } from "../data/problems";
import Navbar from "../components/Navbar.jsx";
import ProblemDescription from "../components/ProblemDescription.jsx";
import CodeEditorPanel from "../components/CodeEditorPanel.jsx";
import OutputPanel from "../components/OutputPanel.jsx";
import DockedChatbotPanel from "../components/DockedChatbotPanel.jsx";
import { executeCode } from "../lib/executionService.js";

const DEFAULT_AI_WIDTH = 384;
const MIN_AI_WIDTH = 320;
const MAX_AI_WIDTH = 560;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const ProblemPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [selectedLanguage, setselectedLanguage] = useState("javascript");
  const [isRunning, setIsRunning] = useState(false);

  // Derive problem from URL param; reset editor when problem changes
  const currentProblemId = id || "two-sum";
  const currentProblem = PROBLEMS[currentProblemId];

  const [code, setCode] = useState(
    currentProblem?.starterCode?.javascript || "",
  );
  const [output, setOutput] = useState(null);

  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiWidth, setAiWidth] = useState(DEFAULT_AI_WIDTH);
  const [isResizingAi, setIsResizingAi] = useState(false);

  const aiResizeRef = useRef(null);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setselectedLanguage(newLang);
    const starterCode = currentProblem?.starterCode?.[newLang] || "";
    setCode(starterCode);
    setOutput(null);
  };

  const handleProblemChange = (problemId) => {
    navigate(`/problems/${problemId}`);
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 250,
      origin: { x: 0.2, y: 0.6 },
    });

    confetti({
      particleCount: 80,
      spread: 250,
      origin: { x: 0.8, y: 0.6 },
    });
  };

  const normalizeOutput = (output) => {
    if (typeof output !== "string") return "";

    return output
      .trim()
      .split("\n")
      .map((line) =>
        line
          .trim()
          .replace(/\[\s+/g, "[")
          .replace(/\s+\]/g, "]")
          .replace(/\s*,\s*/g, ","),
      )
      .filter((line) => line.length > 0)
      .join("\n");
  };

  const checkIfTestsPassed = (actualOutput, expectedOutput) => {
    const normalizedActual = normalizeOutput(actualOutput);
    const normalizedExpected = normalizeOutput(expectedOutput);

    return normalizedActual == normalizedExpected;
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput(null);
    const result = await executeCode(selectedLanguage, code);
    setOutput(result);
    setIsRunning(false);

    if (result.success) {
      const expectedOutput = currentProblem.expectedOutput[selectedLanguage];
      const testsPassed = checkIfTestsPassed(result.output, expectedOutput);

      if (testsPassed) {
        triggerConfetti();
        toast.success("All tests passed! Great job!");
      } else {
        toast.error("Tests failed. Check your output!");
      }
    } else {
      toast.error("Code execution failed!");
    }
  };

  const handleToggleAi = () => {
    setIsAiOpen((current) => {
      const next = !current;

      if (next) {
        setAiWidth((currentWidth) =>
          clamp(currentWidth || DEFAULT_AI_WIDTH, MIN_AI_WIDTH, MAX_AI_WIDTH),
        );
      }

      return next;
    });
  };

  const handleCloseAi = () => {
    setIsAiOpen(false);
  };

  const handleAiResizePointerDown = (event) => {
    if (event.button !== 0) return;

    event.preventDefault();
    setIsAiOpen(true);
    setIsResizingAi(true);

    aiResizeRef.current = {
      startX: event.clientX,
      startWidth: aiWidth,
    };
  };

  useEffect(() => {
    if (!isResizingAi) return undefined;

    const handlePointerMove = (event) => {
      if (!aiResizeRef.current) return;

      const { startX, startWidth } = aiResizeRef.current;

      const nextWidth = clamp(
        startWidth + (startX - event.clientX),
        MIN_AI_WIDTH,
        MAX_AI_WIDTH,
      );

      setAiWidth(nextWidth);
    };

    const handlePointerUp = () => {
      aiResizeRef.current = null;
      setIsResizingAi(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      setIsResizingAi(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingAi]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-base-100">
      <Navbar />
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div
          className={`h-full min-h-0 pr-0 transition-[padding-right] duration-300 ease-out ${
            isAiOpen ? "pr-0" : "pr-0"
          }`}
          style={{ paddingRight: isAiOpen ? `${aiWidth}px` : 0 }}
        >
          <Group className="h-full min-h-0" orientation="horizontal">
            {/* Left Panel - Problem Description */}
            <Panel
              id="description-panel"
              order={1}
              defaultSize={30}
              minSize={22}
            >
              <ProblemDescription
                currentProblem={currentProblem}
                currentProblemId={currentProblemId}
                onProblemChange={handleProblemChange}
                allProblems={Object.values(PROBLEMS)}
              />
            </Panel>

            <Separator className="w-1.5 bg-base-300 hover:bg-primary transition-colors cursor-col-resize" />

            {/* Center Panel - Code Editor & Output */}
            <Panel
              id="main-content-panel"
              order={2}
              defaultSize={44}
              minSize={32}
            >
              <Group className="h-full min-h-0" orientation="vertical">
                {/* Top Panel - Code Editor */}
                <Panel
                  id="editor-panel"
                  order={1}
                  defaultSize={70}
                  minSize={32}
                >
                  <CodeEditorPanel
                    selectedLanguage={selectedLanguage}
                    code={code}
                    isRunning={isRunning}
                    onLanguageChange={handleLanguageChange}
                    onCodeChange={setCode}
                    onRunCode={handleRunCode}
                    isAiOpen={isAiOpen}
                    onToggleAi={handleToggleAi}
                  />
                </Panel>

                <Separator className="h-1.5 bg-base-300 hover:bg-primary transition-colors cursor-row-resize" />

                {/* Bottom Panel - Output */}
                <Panel
                  id="output-panel"
                  order={2}
                  defaultSize={30}
                  minSize={18}
                >
                  <OutputPanel output={output} />
                </Panel>
              </Group>
            </Panel>

            <Separator className="w-1.5 bg-base-300 hover:bg-primary transition-colors cursor-col-resize" />
          </Group>
        </div>

        <aside
          className={`absolute inset-y-0 right-0 z-30 w-[24rem] transform border-l border-base-300 bg-base-100 shadow-2xl transition-transform duration-300 ease-out ${
            isAiOpen ? "translate-x-0" : "translate-x-full"
          }`}
          style={{ width: `${aiWidth}px` }}
          aria-hidden={!isAiOpen}
        >
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize AI Assistant panel"
            className="absolute inset-y-0 left-0 z-10 w-2 cursor-col-resize touch-none bg-transparent hover:bg-primary/20"
            onPointerDown={handleAiResizePointerDown}
          />

          <div className="flex h-full min-h-0 flex-col overflow-hidden text-sm text-base-content/90">
            <div className="flex items-center justify-between border-b border-base-300 bg-base-200 px-4 py-3 text-sm">
              <div className="flex items-center gap-2">
                <BotIcon className="size-4 text-primary" />
                <span>AI Assistant</span>
              </div>

              <button
                onClick={handleCloseAi}
                className="btn btn-ghost btn-xs btn-circle"
                aria-label="Close AI Assistant"
              >
                <XIcon className="size-3.5" />
              </button>
            </div>

            <div className="flex-1 min-h-0">
              <DockedChatbotPanel
                key={currentProblemId}
                currentProblem={currentProblem}
                selectedLanguage={selectedLanguage}
                currentCode={code}
                compilerOutput={output}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ProblemPage;
