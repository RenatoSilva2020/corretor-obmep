/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Gabarito } from "../types";
import { Plus, Trash, Check, Eye, HelpCircle } from "lucide-react";

interface GabaritoManagerProps {
  gabaritos: Gabarito[];
  activeGabaritoId: string;
  onSelectGabarito: (id: string) => void;
  onSaveGabarito: (gabarito: Gabarito) => void;
  onDeleteGabarito: (id: string) => void;
  userRole: "coordenador" | "corretor";
}

export default function GabaritoManager({
  gabaritos,
  activeGabaritoId,
  onSelectGabarito,
  onSaveGabarito,
  onDeleteGabarito,
  userRole,
}: GabaritoManagerProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyLength, setNewKeyLength] = useState(20);
  const [newAnswers, setNewAnswers] = useState<Record<number, string>>({});

  // When starting creation, prefill answers with 'A'
  const handleStartCreate = () => {
    setIsCreating(true);
    setNewKeyName(`Gabarito #${gabaritos.length + 1}`);
    const initial: Record<number, string> = {};
    for (let i = 1; i <= newKeyLength; i++) {
      initial[i] = "A";
    }
    setNewAnswers(initial);
  };

  const handleLengthChange = (length: number) => {
    setNewKeyLength(length);
    const updated = { ...newAnswers };
    // Fill up to new lengths
    for (let i = 1; i <= length; i++) {
      if (!updated[i]) {
        updated[i] = "A";
      }
    }
    setNewAnswers(updated);
  };

  const setAnswerLetter = (questionNumber: number, letter: string) => {
    setNewAnswers((prev) => ({
      ...prev,
      [questionNumber]: letter,
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    // Filter answers according to actual length chosen
    const finalAnswers: Record<number, string> = {};
    for (let i = 1; i <= newKeyLength; i++) {
      finalAnswers[i] = newAnswers[i] || "A";
    }

    const created: Gabarito = {
      id: "gab_" + Date.now().toString(),
      name: newKeyName,
      questionCount: newKeyLength,
      answers: finalAnswers,
      createdAt: new Date().toISOString(),
    };

    onSaveGabarito(created);
    setIsCreating(false);
    onSelectGabarito(created.id);
  };

  const activeGabarito = gabaritos.find((g) => g.id === activeGabaritoId);

  return (
    <div id="gabarito-manager" className="space-y-6">
      {userRole === "corretor" && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-250/70 flex items-start gap-3 shadow-2xs text-left">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0 mt-1 animate-pulse" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider">Modo Corretor Ativo (Somente Leitura)</h4>
            <p className="text-xs text-amber-700 leading-relaxed">
              Você pode selecionar o nível desejado e visualizar as chaves de respostas oficiais para fins de conferência, mas a alteração ou inserção de gabaritos é restrita aos <strong>Coordenadores</strong>. Mude o papel no topo de tela se precisar criar gabaritos customizados.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
        <div className="text-left">
          <h2 className="text-xl font-semibold text-slate-800">
            Chaves de Resposta (Gabaritos)
          </h2>
          <p className="text-sm text-slate-500">
            Configure as respostas oficiais das provas para correção automática.
          </p>
        </div>
        {!isCreating && userRole === "coordenador" && (
          <button
            id="btn-new-gabarito"
            onClick={handleStartCreate}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer text-sm shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Novo Gabarito
          </button>
        )}
      </div>

      {isCreating ? (
        <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-lg font-medium text-slate-800">Criar Nova Chave de Respostas</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gabarito-name" className="block text-sm font-medium text-slate-700 mb-1">
                Nome do Gabarito / Prova
              </label>
              <input
                id="gabarito-name"
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Ex: Prova de Cânon - 6º Ano"
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
              />
            </div>
            <div>
              <label htmlFor="question-count" className="block text-sm font-medium text-slate-700 mb-1">
                Quantidade de Questões
              </label>
              <div className="flex gap-2">
                {[10, 20, 30].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleLengthChange(num)}
                    className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg border cursor-pointer transition-colors ${
                      newKeyLength === num
                        ? "bg-indigo-50 border-indigo-500 text-indigo-700"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {num} Q
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Core Bubble selection grid */}
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-3">
              Configure as alternativas corretas clicando abaixo:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {Array.from({ length: newKeyLength }, (_, i) => i + 1).map((qNum) => (
                <div
                  key={qNum}
                  className="flex flex-col p-3 bg-slate-50 border border-slate-100 rounded-xl items-center"
                >
                  <span className="font-semibold text-slate-700 text-xs mb-2">Questão {qNum}</span>
                  <div className="flex gap-1.5 justify-center">
                    {["A", "B", "C", "D", "E"].map((letter) => {
                      const isSelected = newAnswers[qNum] === letter;
                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => setAnswerLetter(qNum, letter)}
                          className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold transition-all cursor-pointer border ${
                            isSelected
                              ? "bg-slate-800 text-white border-slate-800 scale-105 shadow-xs"
                              : "bg-white text-slate-500 hover:bg-slate-100 border-slate-200"
                          }`}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer shadow-xs"
            >
              Gravar Gabarito
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* List side */}
          <div className="md:col-span-1 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block px-1">
              Gabaritos Disponíveis
            </span>
            <div className="space-y-1">
              {gabaritos.map((gab) => {
                const isActive = gab.id === activeGabaritoId;
                return (
                  <div
                    key={gab.id}
                    className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors group ${
                      isActive
                        ? "bg-indigo-50/70 border-l-4 border-indigo-600"
                        : "hover:bg-slate-50 border-l-4 border-transparent"
                    }`}
                    onClick={() => onSelectGabarito(gab.id)}
                  >
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold truncate ${isActive ? "text-indigo-800" : "text-slate-800"}`}>
                        {gab.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {gab.questionCount} questões • {new Date(gab.createdAt).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    {gabaritos.length > 1 && userRole === "coordenador" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Tem certeza que deseja remover o gabarito "${gab.name}"?`)) {
                            onDeleteGabarito(gab.id);
                          }
                        }}
                        className="text-slate-300 hover:text-rose-500 p-1 rounded-sm opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                        title="Remover Gabarito"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Details side */}
          <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
            {activeGabarito ? (
              <div className="space-y-6">
                <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-semibold text-slate-800 text-lg">{activeGabarito.name}</h3>
                    <p className="text-sm text-slate-400">
                      Total de Questões: <span className="font-medium text-slate-700">{activeGabarito.questionCount}</span>
                    </p>
                  </div>
                  <div className="bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Gabarito Ativo para Correção
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Respostas Corretas Esperadas
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-5 gap-3 font-mono text-sm">
                    {Array.from({ length: activeGabarito.questionCount }, (_, i) => i + 1).map((num) => (
                      <div
                        key={num}
                        className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg hover:bg-slate-100/50 transition-colors"
                      >
                        <span className="text-slate-400 text-xs">Q{String(num).padStart(2, "0")}:</span>
                        <span className="font-bold text-slate-800 bg-slate-200 rounded-full w-6 h-6 flex items-center justify-center leading-none">
                          {activeGabarito.answers[num] || "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <HelpCircle className="w-12 h-12 text-slate-300 mb-3" />
                <p>Nenhum gabarito ativo selecionado.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
