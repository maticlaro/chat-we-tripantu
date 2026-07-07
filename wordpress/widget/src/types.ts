export interface FaqItem {
  id: string;
  question: string;
}

export interface FaqAnswer {
  id: string;
  question: string;
  answer: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatWtpConfig {
  apiUrl: string;
}

export interface StreamHandlers {
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
}
