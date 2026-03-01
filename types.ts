export enum Language {
  ZH = 'ZH', // Chinese (Target)
  EN = 'EN', // English
  FR = 'FR', // French
  AR = 'AR', // Arabic
}

export interface Sentence {
  id: string;
  speaker: string; // New field to categorize sentences by user
  pinyin: string;
  characters: string;
  translation: Record<Language, string>;
  ref_f0_sequence: number[]; // Normalized 0-100 pitch contour
}

export interface DiagnosisResult {
  score: number;
  feedback: string;
  isPerfect: boolean;
}

export interface IncorrectDetail {
  char: string;
  pinyin: string;
  score: number;
}

export interface ExportData {
  userId: string;
  sentenceId: string;
  speaker: string; // Added speaker to export
  language: Language;
  score: number;
  timestamp: string;
  f0_trajectory: string; // JSON string of the number array
  segment_scores: string; // JSON string of individual character scores
  incorrect_details: IncorrectDetail[]; // Structured error data
  audio_data: string; // Base64 encoded audio string
}