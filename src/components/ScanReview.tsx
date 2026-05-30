/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ScanResult, Gabarito } from "../types";
import { 
  Check, X, AlertTriangle, Save, ArrowLeft, Award, 
  HelpCircle, Sparkles, RefreshCw
} from "lucide-react";

interface ScanReviewProps {
  scanResult: ScanResult;
  activeGabarito: Gabarito;
  onSaveToHistory: (updatedResult: ScanResult) => void;
  onCancel: () => void;
  isNewScan?: boolean;
}

export default function ScanReview({
  scanResult,
  activeGabarito,
  onSaveToHistory,
  onCancel,
  isNewScan = false,
}: ScanReviewProps) {
  // Local state for answers so they can be modified
  const [editedAnswers, setEditedAnswers] = useState<Record<number, string>>({});
  useEffect(() => {
    if (scanResult) {
      setEditedAnswers({ ...scanResult.answers });
    }
  }, [scanResult]);

  // Recalculate score on bubble select override
  const calculateScore = (answersDict: Record<number, string>) => {
    let scoreCount = 0;
    for (let i = 1; i <= activeGabarito.questionCount; i++) {
      const correct = activeGabarito.answers[i];
      const studentAns = answersDict[i];
      if (correct && studentAns && studentAns === correct) {
        scoreCount++;
      }
    }
    return scoreCount;
  };

  const handleUpdateBubble = (qNum: number, letter: string) => {
    const updated = {
      ...editedAnswers,
      [qNum]: letter,
    };
    setEditedAnswers(updated);
  };

  const currentScore = calculateScore(editedAnswers);
  const totalQs = activeGabarito.questionCount;
  const percentage = Math.round((currentScore / totalQs) * 100);

  // Score feedback thresholds
  const getBadgeStyling = () => {
    if (percentage >= 80) return { bg: "bg-emerald-50 text-emerald-800 border-emerald-100", label: "Excelente Desempenho", iconColor: "text-emerald-500" };
    if (percentage >= 50) return { bg: "bg-blue-50 text-blue-800 border-blue-100", label: "Bom Desempenho", iconColor: "text-blue-500" };
    return { bg: "bg-amber-50 text-amber-800 border-amber-100", label: "Abaixo da Média", iconColor: "text-amber-500" };
  };

  const badge = getBadgeStyling();

  const handleCommitSave = () => {
    const updated: ScanResult = {
      ...scanResult,
      answers: editedAnswers,
      score: currentScore,
      totalQuestions: totalQs,
    };
    onSaveToHistory(updated);
  };
  return (
    <div id="scan-review" className="max-w-2xl mx-auto space-y-6">
      
      {/* Extremely Clean Header */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1 text-slate-500 hover:text-slate-800 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
          Voltar ao Leitor
        </button>

        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
          Hora da Leitura: {new Date(scanResult.scannedAt).toLocaleTimeString("pt-BR")}
        </span>
      </div>

      {/* Giant Minimal Score Display */}
      <div className="bg-emerald-600 text-white rounded-3xl p-8 text-center shadow-lg relative overflow-hidden transition-all duration-300">
        <div className="absolute right-0 top-0 bottom-0 opacity-[0.03] pointer-events-none">
          <Award className="w-48 h-48 translate-x-12 translate-y-6" />
        </div>
        
        <p className="text-[10px] text-emerald-100 font-black uppercase tracking-widest block font-mono">
          QUANTIDADE INDIVIDUAL DE ACERTOS
        </p>
        
        <h2 className="text-6xl md:text-7xl font-black mt-2 leading-none block tracking-tighter">
          {currentScore} <span className="text-2xl font-normal opacity-70">/ {totalQs}</span>
        </h2>
        
        <p className="text-xs text-emerald-150 mt-2 font-semibold">
          Nível Escolhido: {scanResult.gabaritoName}
        </p>

        <div className="mt-5">
          <span className="inline-block bg-emerald-700/80 text-emerald-100 font-bold text-xs px-4 py-1.5 rounded-full border border-emerald-500/25">
            {fractionPercentage(currentScore, totalQs)}% de acertos na prova
          </span>
        </div>
      </div>

      {/* Prominent Action save/confirm row */}
      <button
        type="button"
        onClick={handleCommitSave}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold p-4.5 rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer text-sm shadow-md hover:scale-[1.01] active:scale-95"
      >
        <Save className="w-4 h-4 text-white/90" />
        {isNewScan ? "CONFIRMAR E PRÓXIMA LEITURA" : "CONCLUIR AJUSTE DE MARCAÇÃO"}
      </button>

      {/* Simplified Bubble Check review card */}
      <div className="bg-white rounded-2xl border border-slate-250 p-6 shadow-xs">
        <div className="border-b border-slate-100 pb-3 mb-4 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Respostas Escaneadas</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Se necessário, toque nas letras para ajustar alguma bolha.</p>
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Confiança da IA: {(scanResult.confidence * 100).toFixed(0)}%</span>
        </div>

        {/* Dense questions scroll container */}
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {Array.from({ length: totalQs }, (_, i) => i + 1).map((qNum) => {
            const expected = activeGabarito.answers[qNum];
            const registered = editedAnswers[qNum] || "BLANK";
            const isCorrect = expected === registered;

            return (
              <div
                key={qNum}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-colors ${
                  isCorrect
                    ? "bg-emerald-50/20 border-emerald-100"
                    : registered === "BLANK"
                    ? "bg-amber-50/25 border-amber-100"
                    : "bg-rose-50/20 border-rose-100"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-600 text-xs w-9">Q. {qNum}</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${isCorrect ? "bg-emerald-500 animate-pulse" : "bg-rose-400"}`} />
                  <span className={`text-[10px] font-bold ${isCorrect ? "text-emerald-700" : "text-rose-700"}`}>
                    {isCorrect ? "Correta" : registered === "BLANK" ? "Em Branco" : `Incorreta`}
                  </span>
                  
                  <span className="text-[10px] text-slate-400 font-medium ml-1.5">
                    Gabarito: <span className="font-bold text-slate-700">{expected}</span>
                  </span>
                </div>

                {/* Direct bubble override choices */}
                <div className="flex items-center gap-1">
                  {["A", "B", "C", "D", "E"].map((letter) => {
                    const isChecked = registered === letter;
                    const style = isChecked
                      ? isCorrect 
                        ? "bg-slate-800 text-white border-slate-800 font-black scale-105" 
                        : "bg-rose-600 text-white border-rose-600 font-black scale-105"
                      : "bg-white text-slate-400 border-slate-200 text-[10px] hover:bg-slate-50";

                    return (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => handleUpdateBubble(qNum, letter)}
                        className={`w-6.5 h-6.5 rounded-full flex items-center justify-center text-[10px] font-bold border cursor-pointer transition-transform ${style}`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}

// Simple percentage helper inside components
function fractionPercentage(num: number, den: number): number {
  if (!den) return 0;
  return Math.round((num / den) * 100);
}
