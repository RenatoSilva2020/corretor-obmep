/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Gabarito, ScanResult } from "./types";

export const DEFAULT_GABARITOS: Gabarito[] = [
  {
    id: "obmep-nivel1",
    name: "OBMEP 2026 — Nível 1 (Amarelo)",
    questionCount: 20,
    createdAt: new Date("2026-05-30T10:00:00Z").toISOString(),
    answers: {
      1: "A", 2: "C", 3: "B", 4: "E", 5: "D",
      6: "C", 7: "A", 8: "D", 9: "E", 10: "B",
      11: "A", 12: "C", 13: "D", 14: "C", 15: "B",
      16: "E", 17: "A", 18: "E", 19: "D", 20: "B"
    }
  },
  {
    id: "obmep-nivel2",
    name: "OBMEP 2026 — Nível 2 (Rosa)",
    questionCount: 20,
    createdAt: new Date("2026-05-30T10:01:00Z").toISOString(),
    answers: {
      1: "B", 2: "D", 3: "A", 4: "C", 5: "E",
      6: "B", 7: "D", 8: "C", 9: "A", 10: "E",
      11: "D", 12: "B", 13: "A", 14: "E", 15: "C",
      16: "C", 17: "B", 18: "D", 19: "E", 25: "A", // let's map exactly 1-20
      20: "A"
    }
  },
  {
    id: "obmep-nivel3",
    name: "OBMEP 2026 — Nível 3 (Azul)",
    questionCount: 20,
    createdAt: new Date("2026-05-30T10:02:00Z").toISOString(),
    answers: {
      1: "E", 2: "A", 3: "D", 4: "B", 5: "C",
      6: "E", 7: "A", 8: "B", 9: "D", 10: "C",
      11: "B", 12: "E", 13: "C", 14: "A", 15: "D",
      16: "A", 17: "C", 18: "B", 19: "D", 20: "E"
    }
  }
];

export const INITIAL_HISTORY: ScanResult[] = [
  {
    id: "history-1",
    gabaritoId: "obmep-nivel1",
    gabaritoName: "OBMEP 2026 — Nível 1 (Amarelo)",
    totalQuestions: 20,
    score: 18,
    scannedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    confidence: 0.96,
    answers: {
      1: "A", 2: "C", 3: "B", 4: "E", 5: "D", 
      6: "C", 7: "A", 8: "D", 9: "E", 10: "B", 
      11: "A", 12: "C", 13: "D", 14: "B", 15: "B", 
      16: "E", 17: "A", 18: "E", 19: "C", 20: "B"
    },
    originalAnswers: {
      1: "A", 2: "C", 3: "B", 4: "E", 5: "D", 
      6: "C", 7: "A", 8: "D", 9: "E", 10: "B", 
      11: "A", 12: "C", 13: "D", 14: "B", 15: "B", 
      16: "E", 17: "A", 18: "E", 19: "C", 20: "B"
    }
  },
  {
    id: "history-2",
    gabaritoId: "obmep-nivel2",
    gabaritoName: "OBMEP 2026 — Nível 2 (Rosa)",
    totalQuestions: 20,
    score: 15,
    scannedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    confidence: 0.92,
    answers: {
      1: "B", 2: "D", 3: "A", 4: "C", 5: "B", 
      6: "B", 7: "D", 8: "C", 9: "A", 10: "E", 
      11: "C", 12: "B", 13: "A", 14: "E", 15: "C", 
      16: "C", 17: "E", 18: "D", 19: "E", 20: "A" 
    },
    originalAnswers: {
      1: "B", 2: "D", 3: "A", 4: "C", 5: "B", 
      6: "B", 7: "D", 8: "C", 9: "A", 10: "E", 
      11: "C", 12: "B", 13: "A", 14: "E", 15: "C", 
      16: "C", 17: "E", 18: "D", 19: "E", 20: "A"
    }
  }
];
