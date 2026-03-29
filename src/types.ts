export interface AnalogousQuestion {
  question: string;
  answer: string;
  analysis: string;
}

export interface WrongQuestion {
  id?: string;
  userId: string;
  originalText: string;
  originalImage?: string;
  knowledgePoint: string;
  analogousQuestions: AnalogousQuestion[];
  createdAt: string;
}
