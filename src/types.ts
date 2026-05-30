/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Gabarito {
  id: string;
  name: string;
  questionCount: number; // e.g., 20
  answers: Record<number, string>; // { 1: "A", 2: "C", ... }
  createdAt: string;
}

export interface ScanResult {
  id: string;
  student?: {
    name: string;
    className: string;
    studentId: string;
  };
  gabaritoId: string;
  gabaritoName: string;
  answers: Record<number, string>; // { 1: "A", 2: "C", ... } - detected answers or manual corrections
  originalAnswers: Record<number, string>; // original readings detected by AI
  score: number; // correct count
  totalQuestions: number;
  scannedAt: string;
  confidence: number;
}
