import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import { executeCode } from "../src/execution/index.js";

const hasJavac = spawnSync("javac", ["-version"]).status === 0;

describe("executeCode", () => {
  it("rejects code over the size limit", async () => {
    const result = await executeCode("javascript", "const a = 1;".repeat(20000));
    expect(result.success).toBe(false);
    expect(result.stderr).toBe("Code too large.");
  });

  it("runs JavaScript and captures stdout", async () => {
    const result = await executeCode("javascript", 'console.log("hello");');
    expect(result.success).toBe(true);
    expect(result.stdout.trim()).toBe("hello");
    expect(result.stderr).toBe("");
  });

  it("passes stdin to JavaScript", async () => {
    const result = await executeCode(
      "javascript",
      "process.stdin.on('data', (c) => process.stdout.write(c));",
      "piped-input",
    );
    expect(result.success).toBe(true);
    expect(result.stdout).toBe("piped-input");
  });

  it("runs Python and captures stdout", async () => {
    const result = await executeCode("python", "print('py-hello')");
    expect(result.success).toBe(true);
    expect(result.stdout.trim()).toBe("py-hello");
  });

  it("reports a nonzero exit as failure", async () => {
    const result = await executeCode("javascript", "process.exit(3)");
    expect(result.success).toBe(false);
  });

  it("kills a process that runs too long", async () => {
    const result = await executeCode("javascript", "while (true) {}");
    expect(result.success).toBe(false);
    expect(result.stderr).toMatch(/timed out/i);
  });

  it.runIf(hasJavac)("runs Java and captures stdout", async () => {
    const result = await executeCode(
      "java",
      'public class Main { public static void main(String[] args) { System.out.println("java-hello"); } }',
    );
    expect(result.success).toBe(true);
    expect(result.stdout.trim()).toBe("java-hello");
    expect(result.stderr).toBe("");
  });
});
