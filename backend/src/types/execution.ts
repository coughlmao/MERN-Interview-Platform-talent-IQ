export type Language = "python" | "javascript" | "java";

export interface ExecuteRequest {
  language: Language;
  code: string;
  input?: string;
}

export interface ExecuteResult {
  stdout: string;
  stderr: string;
  success: boolean;
}
