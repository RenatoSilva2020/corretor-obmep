/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { ScanResult, Gabarito } from "../types";
import { 
  Users, Award, TrendingUp, Search, Trash, Eye, 
  Download, FileSpreadsheet, Sparkles, Filter
} from "lucide-react";

interface HistoryTabProps {
  history: ScanResult[];
  gabaritos: Gabarito[];
  onInspectScan: (result: ScanResult) => void;
  onDeleteScan: (id: string) => void;
  onClearHistory: () => void;
}

export default function HistoryTab({
  history,
  gabaritos,
  onInspectScan,
  onDeleteScan,
  onClearHistory,
}: HistoryTabProps) {
  const [filterGabarito, setFilterGabarito] = useState("ALL");

  // Filter lists based on inputs
  const filteredHistory = history.filter((item) => {
    const matchesGabarito = filterGabarito === "ALL" || item.gabaritoId === filterGabarito;
    return matchesGabarito;
  });

  // Calculate statistics
  const totalCorrected = filteredHistory.length;
  
  const scores = filteredHistory.map((h) => h.score);
  const avgScore = totalCorrected > 0 
    ? (scores.reduce((a, b) => a + b, 0) / totalCorrected).toFixed(1) 
    : "0.0";

  const highestScore = totalCorrected > 0 
    ? Math.max(...scores) 
    : 0;

  // Generate grade intervals for statistics analysis
  // e.g. [0-35%] [36-65%] [66-89%] [90-100%]
  const distributionBuckets = {
    low: { count: 0, label: "0% - 30% acertos (Recuperação)" },
    med: { count: 0, label: "31% - 60% acertos (Regular)" },
    high: { count: 0, label: "61% - 85% acertos (Bom)" },
    top: { count: 0, label: "86% - 100% acertos (Excelente)" }
  };

  filteredHistory.forEach((item) => {
    const ratio = item.score / (item.totalQuestions || 20);
    if (ratio <= 0.3) distributionBuckets.low.count++;
    else if (ratio <= 0.6) distributionBuckets.med.count++;
    else if (ratio <= 0.85) distributionBuckets.high.count++;
    else distributionBuckets.top.count++;
  });

  // Export corrected to CSV workbook
  const handleExportCSV = () => {
    if (filteredHistory.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID Leitura,Gabarito,Questoes Totais,Acertos,Percentual de Acertos,Data Correcao\n";

    filteredHistory.forEach((item, index) => {
      const percentage = Math.round((item.score / item.totalQuestions) * 100);
      const row = [
        `"Leitura_n_${filteredHistory.length - index}"`,
        `"${item.gabaritoName}"`,
        item.totalQuestions,
        item.score,
        `"${percentage}%"`,
        `"${new Date(item.scannedAt).toLocaleDateString("pt-BR")} ${new Date(item.scannedAt).toLocaleTimeString("pt-BR")}"`
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Notas_Leituras_OMR_${new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="history-tab" className="space-y-6">
      
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Total Correções</span>
            <span className="font-bold text-2xl text-slate-800">{totalCorrected}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">folhas salvas nesta turma</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Média de Acertos</span>
            <span className="font-bold text-2xl text-slate-800">{avgScore} <span className="text-sm font-normal text-slate-400">questões</span></span>
            <span className="text-[10px] text-slate-400 block mt-0.5">desempenho geral ponderado</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-lg flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Nota Máxima</span>
            <span className="font-bold text-2xl text-slate-800">{highestScore} <span className="text-sm font-normal text-slate-400">questões</span></span>
            <span className="text-[10px] text-slate-400 block mt-0.5">melhor resultado no gabarito</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Table Workspace Column */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          
          {/* Filters shelf */}
          <div className="p-5 bg-slate-50 border-b border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
              <span className="font-semibold text-slate-700 text-sm block">Histórico de Correções</span>

              <div className="flex gap-2.5">
                {totalCorrected > 0 && (
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2 rounded-lg text-xs cursor-pointer shadow-2xs transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Exportar Planilha (CSV)
                  </button>
                )}

                {totalCorrected > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("Deseja realmente limpar permanentemente todo o histórico de leituras desta sessão?")) {
                        onClearHistory();
                      }
                    }}
                    className="text-rose-600 hover:text-rose-800 border border-slate-300 hover:border-rose-300 bg-white font-medium px-3.5 py-2 rounded-lg text-xs transition-colors cursor-pointer"
                  >
                    Limpar Tudo
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 max-w-md">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={filterGabarito}
                onChange={(e) => setFilterGabarito(e.target.value)}
                className="w-full py-1.5 px-3 border border-slate-200 rounded-lg text-xs bg-white font-medium text-slate-700 focus:ring-1 focus:ring-indigo-500"
              >
                <option value="ALL">Visualizar todas as chaves de prova</option>
                {gabaritos.map((gab) => (
                  <option key={gab.id} value={gab.id}>{gab.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* List display */}
          <div className="overflow-x-auto">
            {filteredHistory.length > 0 ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-3">Leitura</th>
                    <th className="px-6 py-3">Prova Gabarito</th>
                    <th className="px-6 py-3">Data da Correção</th>
                    <th className="px-6 py-3 text-center">Acertos</th>
                    <th className="px-6 py-3 text-center">Aproveitamento</th>
                    <th className="px-6 py-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                  {filteredHistory.map((item, index) => {
                    const pct = Math.round((item.score / item.totalQuestions) * 100);
                    let stateColor = "text-rose-600 bg-rose-50";
                    if (pct >= 80) stateColor = "text-emerald-700 bg-emerald-50";
                    else if (pct >= 50) stateColor = "text-indigo-700 bg-indigo-50";

                    // Showing correction sequence
                    const scanIndexDisplay = filteredHistory.length - index;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4.5">
                          <div className="font-bold text-slate-800">Leitura #{scanIndexDisplay}</div>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">ID: {item.id.slice(-6).toUpperCase()}</div>
                        </td>
                        <td className="px-6 py-4.5 min-w-[140px]">
                          <span className="text-slate-700 font-semibold line-clamp-1" title={item.gabaritoName}>
                            {item.gabaritoName}
                          </span>
                        </td>
                        <td className="px-6 py-4.5 font-medium text-slate-500">
                          {new Date(item.scannedAt).toLocaleDateString("pt-BR")} às {new Date(item.scannedAt).toLocaleTimeString("pt-BR", {hour: '2-digit', minute:'2-digit'})}
                        </td>
                        <td className="px-6 py-4.5 text-center font-bold text-slate-850">
                          {item.score} <span className="text-slate-450 font-normal border-amber-950">/ {item.totalQuestions}</span>
                        </td>
                        <td className="px-6 py-4.5 text-center">
                          <span className={`inline-block font-bold text-xs px-2.5 py-1 rounded-full ${stateColor}`}>
                            {pct}%
                          </span>
                        </td>
                        <td className="px-6 py-4.5 text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectScan(item)}
                              className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 p-2.5 rounded-lg transition-colors cursor-pointer"
                              title="Revisar e Corrigir marcações"
                            >
                              <Eye className="w-4.5 h-4.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Deseja remover esta leitura nº ${scanIndexDisplay} do histórico?`)) {
                                  onDeleteScan(item.id);
                                }
                              }}
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2.5 rounded-lg transition-colors cursor-pointer"
                              title="Excluir Registro"
                            >
                              <Trash className="w-4.5 h-4.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                <div className="w-12 h-12 bg-slate-50 text-slate-300 rounded-full border border-slate-100 flex items-center justify-center">
                  <Search className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold text-slate-700 text-sm">Nenhum resultado corresponde à busca.</p>
                  <p className="text-xs text-slate-400 mt-1">Escaneie um cartão para iniciar a leitura de um cartão.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CSS-based Beautiful Visual Distribution histogram (Right) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-xs">
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">Distribuição de Aproveitamento</h3>
              <p className="text-xs text-slate-400 mt-0.5">Percentil das notas registradas nesta sessão.</p>
            </div>

            <div className="space-y-4 pt-2">
              {Object.entries(distributionBuckets).map(([key, bucket]) => {
                const totalCount = history.length;
                const ratio = totalCount > 0 ? (bucket.count / totalCount) * 100 : 0;
                
                let barColor = "bg-rose-500";
                if (key === "high") barColor = "bg-indigo-500";
                else if (key === "top") barColor = "bg-emerald-500";
                else if (key === "med") barColor = "bg-amber-400";

                return (
                  <div key={key} className="space-y-1.5 text-left">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-700">{bucket.label}</span>
                      <span className="font-bold text-slate-500">{bucket.count} Aluno(s)</span>
                    </div>

                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${ratio}%` }}
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <p>Exportando os acertos da leitura OMR em CSV fica fácil transferir as notas direto para a sua planilha escolar ou diário.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
