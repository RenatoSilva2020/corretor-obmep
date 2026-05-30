/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Gabarito, ScanResult } from "../types";
import { 
  Upload, Camera, Image as ImageIcon, Sparkles, AlertCircle, 
  RotateCw, RefreshCw, User
} from "lucide-react";

interface ScannerTabProps {
  activeGabarito: Gabarito;
  gabaritos: Gabarito[];
  onSelectGabarito: (id: string) => void;
  onScanCompleted: (result: ScanResult) => void;
  history: ScanResult[];
  userRole: "coordenador" | "corretor";
  autoStartCamera?: boolean;
  onCameraStarted?: () => void;
}

export default function ScannerTab({ 
  activeGabarito, 
  gabaritos, 
  onSelectGabarito, 
  onScanCompleted, 
  history,
  userRole,
  autoStartCamera = false,
  onCameraStarted
}: ScannerTabProps) {
  // Student Info
  const [studentName, setStudentName] = useState("");
  const [className, setClassName] = useState("6º Ano A");
  const [studentId, setStudentId] = useState("");

  // Scanner states
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Auto Countdown States
  const [countdown, setCountdown] = useState<number | null>(null);

  // Camera stream refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean values on activeGabarito change and reset count
  useEffect(() => {
    setScanError(null);
    if (cameraActive) {
      restartCountdown();
    }
  }, [activeGabarito]);

  // Cleanup camera stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setCountdown(null);
  };

  // Start Camera
  const startCamera = async () => {
    setScanError(null);
    setImageSrc(null);
    try {
      const constraints = {
        video: {
          facingMode: "environment", // Preferred rear camera
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      if (onCameraStarted) {
        onCameraStarted();
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setScanError(
        "Não foi possível acessar a câmera. Verifique se as permissões de câmera do navegador estão liberadas."
      );
      setCameraActive(false);
    }
  };

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Monitor autoStartCamera flag to start automatically
  useEffect(() => {
    if (autoStartCamera) {
      startCamera();
    }
  }, [autoStartCamera]);

  // Monitor camera status to start automatic countdown
  useEffect(() => {
    if (cameraActive) {
      // Start with a small buffer so the camera image warms up/focuses
      const delayTimer = setTimeout(() => {
        setCountdown(3);
      }, 1200);
      return () => clearTimeout(delayTimer);
    } else {
      setCountdown(null);
    }
  }, [cameraActive]);

  // Live ticking countdown action
  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const interval = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(interval);
    } else if (countdown === 0) {
      // Time is up! Capture and analyze!
      captureAndScanAutomatic();
    }
  }, [countdown]);

  const restartCountdown = () => {
    setScanError(null);
    setImageSrc(null);
    setCountdown(null);
    if (!cameraActive) {
      startCamera();
    } else {
      // Simply reset counting
      setTimeout(() => {
        setCountdown(3);
      }, 500);
    }
  };

  // Capture photo and directly execute OMR scan
  const captureAndScanAutomatic = async () => {
    if (!videoRef.current) return;
    try {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
        setImageSrc(dataUrl);
        stopCamera();
        
        // Trigger Scan OMR directly with the captured data url
        await handleScanOMRDirect(dataUrl);
      }
    } catch (err: any) {
      console.error("Auto capture error:", err);
      setScanError("Falha ao capturar imagem da câmera automaticamente.");
      setCountdown(null);
    }
  };

  // OMR Scan Execution via Backend API directly
  const handleScanOMRDirect = async (capturedImage: string) => {
    if (!capturedImage) return;
    setIsScanning(true);
    setScanError(null);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          image: capturedImage,
          questionCount: activeGabarito.questionCount
        })
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || data.details || "Erro desconhecido na leitura OMR.");
      }

      // Convert scanned array questions list to dynamic answers dictionary matching the gabarito
      const detectedAnswers: Record<number, string> = {};
      const actualQuestions = data.questions || [];

      // Map back answers dictionary
      for (let i = 1; i <= activeGabarito.questionCount; i++) {
        const found = actualQuestions.find((q: any) => q.number === i);
        detectedAnswers[i] = found ? found.selected : "BLANK";
      }

      // Calculate score based on activeGabarito answers
      let scoreCount = 0;
      for (let i = 1; i <= activeGabarito.questionCount; i++) {
        const correct = activeGabarito.answers[i];
        const studentAns = detectedAnswers[i];
        if (correct && studentAns && studentAns === correct) {
          scoreCount++;
        }
      }

      const scanObj: ScanResult = {
        id: "scan_" + Date.now().toString(),
        student: {
          name: studentName.trim() || `Aluno Anônimo`,
          className: className || "6º Ano A",
          studentId: studentId.trim() || `ID_${Math.floor(Math.random() * 900000 + 100050)}`
        },
        gabaritoId: activeGabarito.id,
        gabaritoName: activeGabarito.name,
        answers: detectedAnswers,
        originalAnswers: { ...detectedAnswers },
        score: scoreCount,
        totalQuestions: activeGabarito.questionCount,
        scannedAt: new Date().toISOString(),
        confidence: data.confidenceOverall !== undefined ? data.confidenceOverall : 0.9
      };

      // Reset info but keep class
      setStudentName("");
      setStudentId("");
      setImageSrc(null);

      // Trigger completion layout
      onScanCompleted(scanObj);
    } catch (err: any) {
      console.error("Error fetching OMR scanning api:", err);
      setScanError(
        err.message || 
        "Erro operacional ao fazer processamento do cartão. Tente alinhar o cartão e garantir boa iluminação."
      );
    } finally {
      setIsScanning(false);
    }
  };

  // Get latest scan result if any
  const latestResult = history && history.length > 0 ? history[0] : null;

  const isNivel1 = activeGabarito.id === "obmep-nivel1" || activeGabarito.name.toLowerCase().includes("nível 1") || activeGabarito.name.toLowerCase().includes("nivel 1");
  const isNivel2 = activeGabarito.id === "obmep-nivel2" || activeGabarito.name.toLowerCase().includes("nível 2") || activeGabarito.name.toLowerCase().includes("nivel 2");
  const isNivel3 = activeGabarito.id === "obmep-nivel3" || activeGabarito.name.toLowerCase().includes("nível 3") || activeGabarito.name.toLowerCase().includes("nivel 3");

  const selectorBg = isNivel1
    ? "bg-amber-50/85 border-amber-250 shadow-inner"
    : isNivel2
    ? "bg-rose-50/70 border-rose-200 shadow-inner"
    : isNivel3
    ? "bg-sky-50/80 border-sky-200 shadow-inner"
    : "bg-white border-slate-200 shadow-sm";

  const headerIndicatorColor = isNivel1
    ? "text-amber-800"
    : isNivel2
    ? "text-rose-800"
    : isNivel3
    ? "text-sky-800"
    : "text-slate-400";

  const headerIndicatorDot = isNivel1
    ? "bg-amber-500"
    : isNivel2
    ? "bg-rose-500"
    : isNivel3
    ? "bg-sky-500"
    : "bg-indigo-500";

  return (
    <div id="scanner-tab" className="max-w-2xl mx-auto space-y-6">
      
      {/* 1. Sleek Horizontal Selector for Levels */}
      <div className={`rounded-2xl p-5 border text-center transition-all duration-300 ${selectorBg}`}>
        <h3 className={`text-[10px] font-black uppercase tracking-widest mb-3 flex items-center justify-center gap-1.5 font-mono ${headerIndicatorColor}`}>
          <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${headerIndicatorDot}`} />
          Selecione o Nível do Cartão
        </h3>
        
        <div className="grid grid-cols-3 gap-3">
          {/* Level 1 Button */}
          <button
            type="button"
            onClick={() => {
              const found = gabaritos.find(g => g.id === "obmep-nivel1");
              if (found) {
                onSelectGabarito("obmep-nivel1");
              } else {
                const fallback = gabaritos.find(g => g.name.toLowerCase().includes("nível 1") || g.name.toLowerCase().includes("nivel 1"));
                if (fallback) onSelectGabarito(fallback.id);
              }
            }}
            className={`flex flex-col items-center justify-center py-2 px-2 rounded-xl text-center transition-all cursor-pointer border ${
              isNivel1
                ? "bg-white border-amber-400 text-amber-950 ring-2 ring-amber-300 ring-offset-1 font-bold scale-105 shadow-xs"
                : "bg-slate-50/90 border-slate-200 text-slate-700 hover:border-amber-300 hover:bg-white"
            }`}
          >
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400 mb-1 border border-amber-500/20" />
            <span className="text-[11px] font-bold leading-none">Nível 1</span>
            <span className="text-[9px] text-amber-700 font-mono mt-0.5">Amarelo</span>
            <span className="text-[8px] text-amber-900 mt-1.5 font-bold tracking-tight bg-amber-100/50 px-1 py-0.5 rounded leading-none">6° e 7° ANO</span>
          </button>

          {/* Level 2 Button */}
          <button
            type="button"
            onClick={() => {
              const found = gabaritos.find(g => g.id === "obmep-nivel2");
              if (found) {
                onSelectGabarito("obmep-nivel2");
              } else {
                const fallback = gabaritos.find(g => g.name.toLowerCase().includes("nível 2") || g.name.toLowerCase().includes("nivel 2"));
                if (fallback) onSelectGabarito(fallback.id);
              }
            }}
            className={`flex flex-col items-center justify-center py-2 px-2 rounded-xl text-center transition-all cursor-pointer border ${
              isNivel2
                ? "bg-white border-rose-400 text-rose-950 ring-2 ring-rose-300 ring-offset-1 font-bold scale-105 shadow-xs"
                : "bg-slate-50/90 border-slate-200 text-slate-700 hover:border-rose-300 hover:bg-white"
            }`}
          >
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 mb-1 border border-rose-500/20" />
            <span className="text-[11px] font-bold leading-none">Nível 2</span>
            <span className="text-[9px] text-rose-700 font-mono mt-0.5">Rosa</span>
            <span className="text-[8px] text-rose-900 mt-1.5 font-bold tracking-tight bg-rose-100/50 px-1 py-0.5 rounded leading-none">8° e 9° ANO</span>
          </button>

          {/* Level 3 Button */}
          <button
            type="button"
            onClick={() => {
              const found = gabaritos.find(g => g.id === "obmep-nivel3");
              if (found) {
                onSelectGabarito("obmep-nivel3");
              } else {
                const fallback = gabaritos.find(g => g.name.toLowerCase().includes("nível 3") || g.name.toLowerCase().includes("nivel 3"));
                if (fallback) onSelectGabarito(fallback.id);
              }
            }}
            className={`flex flex-col items-center justify-center py-2 px-2 rounded-xl text-center transition-all cursor-pointer border ${
              isNivel3
                ? "bg-white border-sky-400 text-sky-950 ring-2 ring-sky-300 ring-offset-1 font-bold scale-105 shadow-xs"
                : "bg-slate-50/90 border-slate-200 text-slate-700 hover:border-sky-300 hover:bg-white"
            }`}
          >
            <div className="w-2.5 h-2.5 rounded-full bg-sky-400 mb-1 border border-sky-500/20" />
            <span className="text-[11px] font-bold leading-none">Nível 3</span>
            <span className="text-[9px] text-sky-700 font-mono mt-0.5">Azul</span>
            <span className="text-[8px] text-sky-900 mt-1.5 font-bold tracking-tight bg-sky-100/50 px-1 py-0.5 rounded leading-none">ENSINO MÉDIO</span>
          </button>
        </div>
      </div>

      {/* 2. Captura do Cartão-Resposta (Full Width & Clean) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
          <span className="font-bold text-xs text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
            Leitor de Acertos
          </span>
          {cameraActive && (
            <button
              type="button"
              onClick={stopCamera}
              className="text-rose-500 hover:text-rose-700 font-extrabold text-[10px] uppercase tracking-wider cursor-pointer"
            >
              Parar Câmera
            </button>
          )}
        </div>

        <div className="p-6">
          {/* Visual Screen placeholder when camera is not initialized */}
          {!cameraActive && !imageSrc && (
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center bg-slate-50/50 min-h-[280px]">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-slate-150 text-slate-400 mb-4 animate-bounce">
                <Camera className="w-5 h-5 text-indigo-600" />
              </div>
              <h4 className="text-slate-800 font-bold text-sm">Leitor Inteligente</h4>
              <p className="text-xs text-slate-500 max-w-xs mt-1 mb-5">
                Segure o cartão-resposta de forma plana após ligar a câmera. O sistema detecta e conta as respostas em 3 segundos.
              </p>

              <button
                type="button"
                onClick={startCamera}
                className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-6 py-3 rounded-xl transition-all text-xs cursor-pointer shadow-md active:scale-95"
              >
                <Camera className="w-4 h-4 text-white/90" />
                ATIVAR CÂMERA DE LEITURA
              </button>
            </div>
          )}

          {/* Webcam Active capture Screen */}
          {cameraActive && !imageSrc && (
            <div className="relative bg-slate-950 rounded-2xl overflow-hidden aspect-video border-4 border-indigo-600/20 shadow-lg flex items-center justify-center max-h-[360px] w-full mx-auto">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Countdown overlay visual */}
              {countdown !== null && (
                <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex flex-col items-center justify-center z-20">
                  <div className="w-20 h-20 rounded-full border-4 border-indigo-400 flex items-center justify-center bg-indigo-950/90 shadow-2xl animate-pulse">
                    <span className="text-white text-4xl font-black font-mono">
                      {countdown > 0 ? countdown : "🔥"}
                    </span>
                  </div>
                  <p className="text-white font-semibold text-[10px] uppercase tracking-widest mt-3 bg-indigo-900/80 px-3 py-1 rounded-full shadow-md leading-none">
                    Leitura automática em {countdown}...
                  </p>
                </div>
              )}

              {/* Simulated Overlay scanner aligners */}
              <div className="absolute inset-0 border-2 border-indigo-400/5 pointer-events-none flex flex-col justify-between p-6 z-10">
                <div className="flex justify-between">
                  <div className="w-8 h-8 border-t-4 border-l-4 border-indigo-400 rounded-tl-lg animate-pulse" />
                  <div className="w-8 h-8 border-t-4 border-r-4 border-indigo-400 rounded-tr-lg animate-pulse" />
                </div>

                <div className="w-4/5 mx-auto border-2 border-dashed border-indigo-500 py-2 text-center rounded bg-slate-950/70 backdrop-blur-xs">
                  <span className="text-[10px] text-indigo-400 font-mono uppercase tracking-[0.15em] font-black">
                    ENQUADRE O CARTÃO NA CAMÉRA
                  </span>
                </div>

                <div className="flex justify-between">
                  <div className="w-8 h-8 border-b-4 border-l-4 border-indigo-400 rounded-bl-lg animate-pulse" />
                  <div className="w-8 h-8 border-b-4 border-r-4 border-indigo-400 rounded-br-lg animate-pulse" />
                </div>
              </div>

              <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2 z-15">
                <button
                  type="button"
                  onClick={restartCountdown}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3.5 py-1.5 rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-95 transition-all"
                >
                  <RefreshCw className="w-3 h-3" />
                  Reiniciar Leitura (3s)
                </button>
              </div>
            </div>
          )}

          {/* Photo Preview confirmation */}
          {imageSrc && (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video flex items-center justify-center max-h-[350px]">
                <img
                  src={imageSrc}
                  alt="Cartão-Resposta Capturado"
                  className="max-h-full max-w-full object-contain"
                />
                {isScanning && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center text-white">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-bounce w-full" />
                    
                    <div className="flex flex-col items-center max-w-xs text-center px-4">
                      <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
                      <h4 className="font-extrabold text-xs tracking-wide text-cyan-300 uppercase">Analisando Cartão...</h4>
                      <p className="text-[10px] text-slate-350 mt-1.5 font-mono">
                        Comparando marcas com o gabarito nível {activeGabarito.name}...
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {!isScanning && scanError && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={restartCountdown}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Tentar Novamente
                  </button>
                </div>
              )}
            </div>
          )}

          {scanError && (
            <div className="mt-4 p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="text-left">
                <h5 className="font-bold text-rose-800 text-[11px] uppercase tracking-wide">Erro de Correção</h5>
                <p className="text-rose-600 text-xs mt-0.5Leading-relaxed font-semibold">{scanError}</p>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
