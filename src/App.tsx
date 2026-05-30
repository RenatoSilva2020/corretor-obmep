/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Gabarito, ScanResult } from "./types";
import { DEFAULT_GABARITOS, INITIAL_HISTORY } from "./data";
import GabaritoManager from "./components/GabaritoManager";
import ScannerTab from "./components/ScannerTab";
import ScanReview from "./components/ScanReview";
import HistoryTab from "./components/HistoryTab";
import { 
  Plus, CheckCircle, FileCheck, ClipboardList, History, 
  HelpCircle, AlertTriangle, Sparkles, BookOpen, Layers
} from "lucide-react";

export default function App() {
  // State
  const [gabaritos, setGabaritos] = useState<Gabarito[]>(() => {
    const saved = localStorage.getItem("gabaritos_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Gabarito[];
        const merged = [...parsed];
        // Ensure the official default levels always exist in the list
        DEFAULT_GABARITOS.forEach((def) => {
          if (!merged.some((g) => g.id === def.id)) {
            merged.push(def);
          }
        });
        return merged;
      } catch (e) {
        return DEFAULT_GABARITOS;
      }
    }
    return DEFAULT_GABARITOS;
  });

  const [activeGabaritoId, setActiveGabaritoId] = useState<string>(() => {
    const saved = localStorage.getItem("active_gabarito_id_v1");
    if (saved) return saved;
    return DEFAULT_GABARITOS[0].id;
  });

  const [history, setHistory] = useState<ScanResult[]>(() => {
    const saved = localStorage.getItem("history_v1");
    return saved ? JSON.parse(saved) : INITIAL_HISTORY;
  });

  const [userRole, setUserRole] = useState<"coordenador" | "corretor">(() => {
    const saved = localStorage.getItem("user_role_v1");
    return (saved === "corretor" || saved === "coordenador") ? saved : "corretor";
  });

  // Authentication states
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState<"scan" | "gabaritos" | "history">("scan");
  
  // Review/Inspect states
  const [selectedScanForReview, setSelectedScanForReview] = useState<ScanResult | null>(null);
  const [isNewScanReview, setIsNewScanReview] = useState(false);
  const [autoStartCamera, setAutoStartCamera] = useState(false);

  // Health / API active indicators
  const [apiHealth, setApiHealth] = useState<{ status: string; hasApiKey: boolean } | null>(null);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem("gabaritos_v1", JSON.stringify(gabaritos));
  }, [gabaritos]);

  useEffect(() => {
    localStorage.setItem("active_gabarito_id_v1", activeGabaritoId);
  }, [activeGabaritoId]);

  useEffect(() => {
    localStorage.setItem("history_v1", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem("user_role_v1", userRole);
  }, [userRole]);

  // Read backend status
  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => setApiHealth(data))
      .catch((err) => {
        console.warn("API health check failed:", err);
        setApiHealth({ status: "error", hasApiKey: false });
      });
  }, []);

  const activeGabarito = gabaritos.find((g) => g.id === activeGabaritoId) || gabaritos[0];

  const getLevelDetails = () => {
    const nameLower = activeGabarito.name.toLowerCase();
    if (activeGabarito.id === "obmep-nivel1" || nameLower.includes("nível 1") || nameLower.includes("nivel 1") || nameLower.includes("amarelo")) {
      return {
        level: 1,
        colorName: "Amarelo",
        bannerBg: "bg-amber-50 border border-amber-200/85 text-amber-950",
        textColor: "text-amber-950 font-extrabold",
        textBody: "text-amber-800",
        sparkleTagBg: "bg-amber-100/70 border border-amber-200/60",
        sparkleTagText: "text-amber-800",
        sparkleIconColor: "text-amber-600",
        badgeBg: "bg-white/95 border border-amber-200/85 text-amber-950",
        badgeLabel: "text-amber-700/80",
        borderTheme: "border-amber-400",
        ringTheme: "ring-amber-300"
      };
    }
    if (activeGabarito.id === "obmep-nivel2" || nameLower.includes("nível 2") || nameLower.includes("nivel 2") || nameLower.includes("rosa")) {
      return {
        level: 2,
        colorName: "Rosa",
        bannerBg: "bg-rose-50 border border-rose-200/85 text-rose-950",
        textColor: "text-rose-950 font-extrabold",
        textBody: "text-rose-800",
        sparkleTagBg: "bg-rose-100/70 border border-rose-200/60",
        sparkleTagText: "text-rose-800",
        sparkleIconColor: "text-rose-600",
        badgeBg: "bg-white/95 border border-rose-200/85 text-rose-950",
        badgeLabel: "text-rose-700/80",
        borderTheme: "border-rose-400",
        ringTheme: "ring-rose-300"
      };
    }
    // Default to Level 3 / Azul
    return {
      level: 3,
      colorName: "Azul",
      bannerBg: "bg-sky-50 border border-sky-200/85 text-sky-950",
      textColor: "text-sky-950 font-extrabold",
      textBody: "text-sky-800",
      sparkleTagBg: "bg-sky-100/70 border border-sky-200/60",
      sparkleTagText: "text-sky-800",
      sparkleIconColor: "text-sky-600",
      badgeBg: "bg-white/95 border border-sky-200/85 text-sky-950",
      badgeLabel: "text-sky-700/80",
      borderTheme: "border-sky-400",
      ringTheme: "ring-sky-300"
    };
  };

  const levelDetails = getLevelDetails();

  // Callback triggers
  const handleSelectGabarito = (id: string) => {
    setActiveGabaritoId(id);
  };

  // Dual Role Switch Handlers
  const handleRequestCoordenador = () => {
    if (userRole === "coordenador") return;
    setAuthUsername("");
    setAuthPassword("");
    setAuthError("");
    setIsAuthModalOpen(true);
  };

  const handleConfirmAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (authUsername === "admin" && authPassword === "obmep2026") {
      setUserRole("coordenador");
      setIsAuthModalOpen(false);
      setAuthError("");
    } else {
      setAuthError("Usuário ou senha incorretos.");
    }
  };

  const handleSaveGabarito = (newGab: Gabarito) => {
    setGabaritos((prev) => [newGab, ...prev]);
  };

  const handleDeleteGabarito = (id: string) => {
    setGabaritos((prev) => prev.filter((g) => g.id !== id));
    // If the active one gets deleted, fall back
    if (activeGabaritoId === id) {
      const remaining = gabaritos.filter((g) => g.id !== id);
      if (remaining.length > 0) {
        setActiveGabaritoId(remaining[0].id);
      }
    }
  };

  // Trigger review modal after OMR scanned completed
  const handleScanCompleted = (scanResult: ScanResult) => {
    setSelectedScanForReview(scanResult);
    setIsNewScanReview(true);
  };

  // Commit scanned/edited card to list
  const handleSaveReviewToHistory = (committedResult: ScanResult) => {
    setHistory((prev) => {
      const exists = prev.some((item) => item.id === committedResult.id);
      if (exists) {
        return prev.map((item) => (item.id === committedResult.id ? committedResult : item));
      } else {
        return [committedResult, ...prev];
      }
    });
    
    setSelectedScanForReview(null);
    if (isNewScanReview) {
      setIsNewScanReview(false);
      setActiveTab("scan"); // Return to scanner screen
      setAutoStartCamera(true); // Initiate the next reading with countdown automatically
    } else {
      setIsNewScanReview(false);
      setActiveTab("history"); // Historical edits go back to list
      setAutoStartCamera(false);
    }
  };

  const handleDeleteScan = (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleInspectHistoricalScan = (result: ScanResult) => {
    setSelectedScanForReview(result);
    setIsNewScanReview(false);
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex flex-col font-sans">
      
      {/* Header Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        {/* Dynamic Level Active Indicator Top Bar Ribbon */}
        <div className={`h-1.5 w-full transition-all duration-300 ${
          levelDetails.level === 1 ? "bg-amber-400" :
          levelDetails.level === 2 ? "bg-rose-500" : "bg-sky-400"
        }`} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex justify-between items-center gap-4">
            
            {/* Logo Group */}
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm border transition-all duration-300 ${
                levelDetails.level === 1 ? "bg-amber-500 border-amber-400" :
                levelDetails.level === 2 ? "bg-rose-500 border-rose-400" :
                "bg-indigo-600 border-indigo-500"
              }`}>
                <FileCheck className="w-5 h-5" />
              </div>
              <div className="text-left font-sans">
                <h1 className="text-sm font-black text-slate-800 tracking-tight leading-none uppercase">Corretor OBMEP</h1>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">Sistema e-Escolar</span>
              </div>
            </div>

            {/* Middle Nav Bar tabs (Only visible when not deep-diving scan review) */}
            {!selectedScanForReview && (
              <nav className="flex gap-1.5 bg-slate-150 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab("scan")}
                  className={`flex items-center gap-1.5 py-1.5 px-4 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    activeTab === "scan"
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Corrigir Cartão
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (userRole !== "coordenador") {
                      handleRequestCoordenador();
                    } else {
                      setActiveTab("gabaritos");
                    }
                  }}
                  className={`flex items-center gap-1.5 py-1.5 px-4 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    activeTab === "gabaritos"
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Gabaritos Oficiais
                </button>
              </nav>
            )}

            {/* Simple status badge */}
            <div className="flex items-center gap-3 shrink-0">
              {userRole === "coordenador" ? (
                <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black px-2.5 py-1 rounded-full">
                  COORDENADOR ATIVO
                  <button 
                    onClick={() => {
                      setUserRole("corretor");
                      setActiveTab("scan");
                    }} 
                    className="text-[9px] text-indigo-500 hover:text-indigo-850 underline ml-1"
                    title="Sair do modo coordenador"
                  >
                    Sair
                  </button>
                </div>
              ) : (
                <span className="text-[10px] text-slate-400 font-bold font-mono">MODO LEITOR</span>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Main Container Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Warning banner regarding non-configured Secrets API key */}
        {apiHealth && !apiHealth.hasApiKey && (
          <div className="mb-6 p-4 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-3.5 shadow-2xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-left text-sm text-amber-800">
              <h4 className="font-bold">Chave de API do Gemini ausente na plataforma</h4>
              <p className="mt-0.5 text-xs text-amber-700 leading-relaxed">
                Adicione a sua chave de acesso <strong>GEMINI_API_KEY</strong> no painel de segredos para habilitar o processamento tridimensional inteligente de OMR das imagens e fotos de cartões-resposta enviadas. Para fins de testes imediatos, você também pode gerenciar gabaritos ou simular e revisar cartões antigos já inseridos no diário.
              </p>
            </div>
          </div>
        )}

        {/* Deep Dive Scan Review layout */}
        {selectedScanForReview ? (
          <ScanReview
            scanResult={selectedScanForReview}
            activeGabarito={gabaritos.find((g) => g.id === selectedScanForReview.gabaritoId) || activeGabarito}
            onSaveToHistory={handleSaveReviewToHistory}
            onCancel={() => {
              setSelectedScanForReview(null);
              setIsNewScanReview(false);
              setActiveTab("scan");
              setAutoStartCamera(false);
            }}
            isNewScan={isNewScanReview}
          />
        ) : (
          /* Normal workspace tabs switcher */
          <div className="space-y-6">
            
            {activeTab === "scan" && (
              <div className="space-y-8">
                {/* Core Scanner module layout */}
                <ScannerTab
                  activeGabarito={activeGabarito}
                  gabaritos={gabaritos}
                  onSelectGabarito={handleSelectGabarito}
                  onScanCompleted={handleScanCompleted}
                  history={history}
                  userRole={userRole}
                  autoStartCamera={autoStartCamera}
                  onCameraStarted={() => setAutoStartCamera(false)}
                />
              </div>
            )}

            {activeTab === "gabaritos" && (
              <GabaritoManager
                gabaritos={gabaritos}
                activeGabaritoId={activeGabaritoId}
                onSelectGabarito={handleSelectGabarito}
                onSaveGabarito={handleSaveGabarito}
                onDeleteGabarito={handleDeleteGabarito}
                userRole={userRole}
              />
            )}

          </div>
        )}

      </main>

      {/* Footer footer */}
      <footer className="bg-white border-t border-slate-205 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-400">
          <p>© 2026 Corretor OMR Inteligente. Todos os direitos reservados.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-600 transition-colors">Português (BR)</span>
            <span>•</span>
            <span className="hover:text-slate-600 transition-colors">Suporte ao Professor</span>
          </div>
        </div>
      </footer>

      {/* Authentication Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-slate-800 text-left relative animate-in fade-in zoom-in duration-200">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="p-1.5 bg-indigo-50 rounded-xl text-indigo-600 inline-block">
                <Layers className="w-5 h-5" />
              </span>
              Área de Coordenação
            </h3>
            <p className="text-xs text-slate-500 mt-2">
              Identifique-se com suas credenciais de coordenador para habilitar a edição e o cadastro das chaves de resposta oficiais:
            </p>

            <form onSubmit={handleConfirmAuth} className="mt-4 space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Usuário
                </label>
                <input
                  type="text"
                  required
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50 text-slate-800 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50 text-slate-800 outline-hidden"
                />
              </div>

              {authError && (
                <p className="text-[11px] text-rose-600 font-medium bg-rose-50 p-2.5 rounded-xl border border-rose-100 flex items-center gap-1.5 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  {authError}
                </p>
              )}

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(false)}
                  className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-600 transition-colors cursor-pointer text-center"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-750 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer text-center shadow-xs"
                >
                  Autenticar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
