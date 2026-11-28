export type PoemPayload = {
  title: string;
  author?: string;
  poem: string;
};

export type Scenario = "normal" | "tampered" | "wrongKey";

export type StepStatus = "pending" | "next" | "done" | "failed";

export type StepFailure = {
  stepIndex: number;
  name: string;
  message: string;
};
