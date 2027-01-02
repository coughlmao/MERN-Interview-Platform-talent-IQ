export type Language = "python" | "javascript" | "java";

export interface ExecuteResult {
  stdout: string;
  stderr: string;
  success: boolean;
}
