export const EXECUTION_LIMITS = {
  MAX_CODE_SIZE: 50_000,
  MAX_OUTPUT_SIZE: 1_000_000,

  TIMEOUTS: {
    COMPILE: 5000,
    RUN: 3000,
  },
} as const;
