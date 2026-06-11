"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import confetti from "canvas-confetti";
import { VERBS_B1, VALID_WORDS, Verb } from "./verbs";

// Team design tokens
interface Team {
  id: string;
  name: string;
  score: number;
  colorIndex: number;
}

// Color schemes for teams
const TEAM_COLORS = [
  { name: "Verde", ring: "ring-emerald-500", border: "border-emerald-500/30", text: "text-emerald-400", bg: "bg-emerald-500/10", badge: "bg-emerald-500 text-slate-950", hover: "hover:bg-emerald-500/20" },
  { name: "Violeta", ring: "ring-violet-500", border: "border-violet-500/30", text: "text-violet-400", bg: "bg-violet-500/10", badge: "bg-violet-500 text-white", hover: "hover:bg-violet-500/20" },
  { name: "Rosa", ring: "ring-rose-500", border: "border-rose-500/30", text: "text-rose-400", bg: "bg-rose-500/10", badge: "bg-rose-500 text-white", hover: "hover:bg-rose-500/20" },
  { name: "Ámbar", ring: "ring-amber-500", border: "border-amber-500/30", text: "text-amber-400", bg: "bg-amber-500/10", badge: "bg-amber-500 text-slate-950", hover: "hover:bg-amber-500/20" },
  { name: "Cian", ring: "ring-cyan-500", border: "border-cyan-500/30", text: "text-cyan-400", bg: "bg-cyan-500/10", badge: "bg-cyan-500 text-slate-950", hover: "hover:bg-cyan-500/20" },
  { name: "Fucsia", ring: "ring-fuchsia-500", border: "border-fuchsia-500/30", text: "text-fuchsia-400", bg: "bg-fuchsia-500/10", badge: "bg-fuchsia-500 text-white", hover: "hover:bg-fuchsia-500/20" },
  { name: "Naranja", ring: "ring-orange-500", border: "border-orange-500/30", text: "text-orange-400", bg: "bg-orange-500/10", badge: "bg-orange-500 text-white", hover: "hover:bg-orange-500/20" }
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

// Helper to select a random verb ensuring list recycling
function selectRandomVerb(verbs: Verb[], usedWords: string[]): { nextVerb: Verb; nextUsedWords: string[] } {
  const remaining = verbs.filter(v => !usedWords.includes(v.word));
  if (remaining.length === 0) {
    const idx = Math.floor(Math.random() * verbs.length);
    const nextVerb = verbs[idx];
    return { nextVerb, nextUsedWords: [nextVerb.word] };
  } else {
    const idx = Math.floor(Math.random() * remaining.length);
    const nextVerb = remaining[idx];
    return { nextVerb, nextUsedWords: [...usedWords, nextVerb.word] };
  }
}

export default function Home() {
  // Safe mounting flag to prevent Next.js hydration mismatches
  const [isMounted, setIsMounted] = useState(false);

  // --- Game Settings & State ---
  const [teams, setTeams] = useState<Team[]>([
    { id: "1", name: "Grupo A", score: 0, colorIndex: 1 }, // Violeta
    { id: "2", name: "Grupo B", score: 0, colorIndex: 3 }, // Ámbar
  ]);
  const [activeTeamId, setActiveTeamId] = useState<string>("1");
  const [targetVerb, setTargetVerb] = useState<Verb>(VERBS_B1[0]);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [guessTeams, setGuessTeams] = useState<string[]>([]); // team ID that made each guess
  const [currentGuess, setCurrentGuess] = useState<string>("");
  const [gameStatus, setGameStatus] = useState<"playing" | "won" | "lost">("playing");
  const [revealSpanish, setRevealSpanish] = useState<boolean>(false);
  const [clueType, setClueType] = useState<"sentence" | "definition" | null>(null);
  const [showEndModal, setShowEndModal] = useState<boolean>(false);
  const [usedWords, setUsedWords] = useState<string[]>([]);
  
  // UX settings
  const [validateDictionary, setValidateDictionary] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeRowIndex, setShakeRowIndex] = useState<number | null>(null);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showVerbSelector, setShowVerbSelector] = useState<boolean>(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState<string>("");

  // Refs for audio context
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Initialize Game on Mount
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);

    // Choose random verb
    const { nextVerb, nextUsedWords } = selectRandomVerb(VERBS_B1, []);
    setTargetVerb(nextVerb);
    setUsedWords(nextUsedWords);
  }, []);

  // --- Sound Effects Generator (Web Audio API) ---
  const playSound = useCallback((type: "keypress" | "delete" | "error" | "flip" | "win" | "lose") => {
    if (!soundEnabled || typeof window === "undefined") return;

    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;

      if (type === "keypress") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(600, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === "delete") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(350, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === "error") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.25);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "flip") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(450, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "win") {
        // Triumphant arpeggio
        const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
        notes.forEach((freq, idx) => {
          const oscNode = ctx.createOscillator();
          const gainNode = ctx.createGain();
          oscNode.connect(gainNode);
          gainNode.connect(ctx.destination);
          
          oscNode.type = "triangle";
          oscNode.frequency.setValueAtTime(freq, now + idx * 0.1);
          gainNode.gain.setValueAtTime(0.08, now + idx * 0.1);
          gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.2);
          
          oscNode.start(now + idx * 0.1);
          oscNode.stop(now + idx * 0.1 + 0.2);
        });
      } else if (type === "lose") {
        // Descending sad tones
        const notes = [311.13, 293.66, 277.18, 220.00]; // Eb4, D4, Db4, A3
        notes.forEach((freq, idx) => {
          const oscNode = ctx.createOscillator();
          const gainNode = ctx.createGain();
          oscNode.connect(gainNode);
          gainNode.connect(ctx.destination);
          
          oscNode.type = "sawtooth";
          oscNode.frequency.setValueAtTime(freq, now + idx * 0.15);
          gainNode.gain.setValueAtTime(0.08, now + idx * 0.15);
          gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.3);
          
          oscNode.start(now + idx * 0.15);
          oscNode.stop(now + idx * 0.15 + 0.35);
        });
      }
    } catch (e) {
      console.warn("Failed to generate sound", e);
    }
  }, [soundEnabled]);

  // --- Text to Speech Pronunciation ---
  const speakText = useCallback((text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      alert("Tu navegador no soporta síntesis de voz.");
      return;
    }
    
    // Resume context if needed
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }

    // Cancel active speech
    window.speechSynthesis.cancel();

    // Replace underlines with "blank" so it reads beautifully
    const spokenText = text.replace(/_{3,}/g, "blank");

    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = "en-US";

    // Try to find a premium English voice
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith("en-US") && v.name.includes("Google")) ||
                  voices.find(v => v.lang.startsWith("en-")) ||
                  voices[0];
    
    if (voice) {
      utterance.voice = voice;
    }

    window.speechSynthesis.speak(utterance);
  }, []);

  // --- Game Mechanics ---
  
  // Determine color coding of keyboard keys
  const getLetterStatuses = useCallback(() => {
    const statuses: Record<string, "correct" | "present" | "absent"> = {};
    guesses.forEach((guess) => {
      for (let i = 0; i < guess.length; i++) {
        const char = guess[i];
        if (targetVerb.word[i] === char) {
          statuses[char] = "correct";
        } else if (targetVerb.word.includes(char)) {
          if (statuses[char] !== "correct") {
            statuses[char] = "present";
          }
        } else {
          if (!statuses[char]) {
            statuses[char] = "absent";
          }
        }
      }
    });
    return statuses;
  }, [guesses, targetVerb]);

  // Submit current guess
  const submitGuess = useCallback(() => {
    if (gameStatus !== "playing") return;

    if (currentGuess.length !== 5) {
      playSound("error");
      setErrorMsg("La palabra debe tener exactamente 5 letras");
      setShakeRowIndex(guesses.length);
      setTimeout(() => setShakeRowIndex(null), 500);
      return;
    }

    const uppercaseGuess = currentGuess.toUpperCase();

    // Dictionary check
    if (validateDictionary && !VALID_WORDS.has(uppercaseGuess)) {
      playSound("error");
      setErrorMsg(`"${uppercaseGuess}" no está en el diccionario de inglés`);
      setShakeRowIndex(guesses.length);
      setTimeout(() => setShakeRowIndex(null), 500);
      return;
    }

    // Guess is valid! Process it
    setErrorMsg(null);
    playSound("flip");
    
    const newGuesses = [...guesses, uppercaseGuess];
    const newGuessTeams = [...guessTeams, activeTeamId];
    setGuesses(newGuesses);
    setGuessTeams(newGuessTeams);
    setCurrentGuess("");

    // Check Win Condition
    if (uppercaseGuess === targetVerb.word) {
      setGameStatus("won");
      setShowEndModal(true);
      playSound("win");
      // Trigger confetti explosion
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
      // Award score to active team
      const pointsWon = Math.max(10, 100 - (guesses.length * 15)); // 100, 85, 70, 55, 40, 25 points
      setTeams(prev => prev.map(t => t.id === activeTeamId ? { ...t, score: t.score + pointsWon } : t));
      return;
    }

    // Check Loss Condition
    if (newGuesses.length === 6) {
      setGameStatus("lost");
      setShowEndModal(true);
      playSound("lose");
      return;
    }

    // Advance turn to next team
    if (teams.length > 0) {
      const currentIndex = teams.findIndex(t => t.id === activeTeamId);
      const nextIndex = (currentIndex + 1) % teams.length;
      setActiveTeamId(teams[nextIndex].id);
    }
  }, [currentGuess, guesses, guessTeams, activeTeamId, targetVerb, validateDictionary, gameStatus, teams, playSound]);

  // Handle keyboard inputs
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Block physical input if user is editing a team name or game ended
    if (editingTeamId !== null || gameStatus !== "playing") return;
    
    // Ignore inputs with modifiers like Ctrl/Cmd
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === "Enter") {
      submitGuess();
    } else if (event.key === "Backspace") {
      playSound("keypress");
      setCurrentGuess(prev => prev.slice(0, -1));
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      if (currentGuess.length < 5) {
        playSound("keypress");
        setCurrentGuess(prev => (prev + event.key).toUpperCase());
      }
    }
  }, [currentGuess, editingTeamId, gameStatus, submitGuess, playSound]);

  // Event listener for keyboard
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  // Click on letter of onscreen keyboard
  const handleLetterClick = (letter: string) => {
    if (gameStatus !== "playing") return;
    if (currentGuess.length < 5) {
      playSound("keypress");
      setCurrentGuess(prev => prev + letter);
    }
  };

  // Click backspace onscreen
  const handleBackspaceClick = () => {
    if (gameStatus !== "playing") return;
    playSound("keypress");
    setCurrentGuess(prev => prev.slice(0, -1));
  };

  // Start next round with a new word
  const startNextRound = (customVerb?: Verb) => {
    // Choose next verb
    let nextVerb = customVerb;
    let nextUsed = usedWords;
    
    if (!nextVerb) {
      const res = selectRandomVerb(VERBS_B1, usedWords);
      nextVerb = res.nextVerb;
      nextUsed = res.nextUsedWords;
    } else {
      nextUsed = [...usedWords, nextVerb.word];
    }

    setUsedWords(nextUsed);
    setTargetVerb(nextVerb);
    setGuesses([]);
    setGuessTeams([]);
    setCurrentGuess("");
    setGameStatus("playing");
    setRevealSpanish(false);
    setClueType(null);
    setShowEndModal(false);
    setErrorMsg(null);
  };

  // Reset scores and restart completely
  const handleFullReset = () => {
    setTeams(prev => prev.map(t => ({ ...t, score: 0 })));
    const { nextVerb, nextUsedWords } = selectRandomVerb(VERBS_B1, []);
    setTargetVerb(nextVerb);
    setUsedWords(nextUsedWords);
    setGuesses([]);
    setGuessTeams([]);
    setCurrentGuess("");
    setGameStatus("playing");
    setRevealSpanish(false);
    setClueType(null);
    setShowEndModal(false);
    setErrorMsg(null);
    if (teams.length > 0) setActiveTeamId(teams[0].id);
    setShowSettings(false);
  };

  // --- Team Management Actions ---
  const addTeam = () => {
    const nextId = (Math.max(0, ...teams.map(t => parseInt(t.id))) + 1).toString();
    const nextColorIndex = (teams.length) % TEAM_COLORS.length;
    const newTeam: Team = {
      id: nextId,
      name: `Grupo ${String.fromCharCode(65 + teams.length)}`, // Grupo C, D, etc.
      score: 0,
      colorIndex: nextColorIndex
    };
    setTeams([...teams, newTeam]);
    
    // Set active if none
    if (!activeTeamId) {
      setActiveTeamId(newTeam.id);
    }
  };

  const removeTeam = (id: string) => {
    if (teams.length <= 1) {
      alert("Debe haber al menos un grupo participando.");
      return;
    }
    const filtered = teams.filter(t => t.id !== id);
    setTeams(filtered);

    // Re-assign active turn if the removed team was playing
    if (activeTeamId === id) {
      setActiveTeamId(filtered[0].id);
    }
  };

  const startEditTeam = (team: Team) => {
    setEditingTeamId(team.id);
    setEditNameValue(team.name);
  };

  const saveTeamName = (id: string) => {
    if (!editNameValue.trim()) return;
    setTeams(prev => prev.map(t => t.id === id ? { ...t, name: editNameValue.trim() } : t));
    setEditingTeamId(null);
  };

  const adjustScore = (id: string, delta: number) => {
    setTeams(prev => prev.map(t => t.id === id ? { ...t, score: Math.max(0, t.score + delta) } : t));
  };

  const skipTurn = () => {
    if (teams.length <= 1) return;
    const currentIndex = teams.findIndex(t => t.id === activeTeamId);
    const nextIndex = (currentIndex + 1) % teams.length;
    setActiveTeamId(teams[nextIndex].id);
  };

  // Render check
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-lg font-medium">Cargando Word Verbs...</p>
        </div>
      </div>
    );
  }

  // Get color properties of active team
  const activeTeam = teams.find(t => t.id === activeTeamId) || teams[0];
  const activeColor = TEAM_COLORS[activeTeam?.colorIndex ?? 0];
  const letterStatuses = getLetterStatuses();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-violet-600/30 pt-4 lg:h-screen lg:max-h-screen lg:overflow-hidden">
      
      {/* BACKGROUND GLOW ACCENTS */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl -z-10 pointer-events-none" />

      {/* MAIN GAME LAYOUT */}
      <main className="flex-1 w-full px-4 md:px-8 py-6 flex flex-col justify-between lg:py-4 lg:overflow-hidden">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch lg:h-full lg:min-h-0">
          
          {/* ================================================================= */}
          {/* LEFT COLUMN: GROUPS / TURN LIST                                  */}
          {/* ================================================================= */}
          <section className="lg:col-span-3 bg-slate-900/40 border border-slate-900 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-sm lg:h-full lg:overflow-hidden">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-violet-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z" />
                  </svg>
                  Grupos de Juego
                </h2>
                
                <button
                  onClick={addTeam}
                  className="p-1 px-2 rounded-lg bg-violet-600/10 border border-violet-500/20 text-violet-400 hover:bg-violet-600 hover:text-white transition-all text-xs font-bold flex items-center gap-1"
                >
                  <span>+</span> Añadir
                </button>
              </div>

              {/* LIST OF TEAMS */}
              <div className="flex flex-col gap-3 max-h-[350px] lg:max-h-none lg:flex-1 lg:overflow-y-auto pr-1">
                {teams.map((t) => {
                  const isActive = activeTeamId === t.id;
                  const color = TEAM_COLORS[t.colorIndex];
                  const isEditing = editingTeamId === t.id;

                  return (
                    <div
                      key={t.id}
                      onClick={() => !isEditing && setActiveTeamId(t.id)}
                      className={`relative rounded-xl border p-3 flex items-center justify-between transition-all cursor-pointer group ${
                        isActive
                          ? `bg-slate-900 ${color.border} ${color.ring} ring-2 ring-offset-2 ring-offset-slate-950 shadow-[0_0_12px_rgba(255,255,255,0.05)]`
                          : "bg-slate-950/40 border-slate-900 hover:bg-slate-900/60 hover:border-slate-800"
                      }`}
                    >
                      {/* Active indicator bar */}
                      {isActive && (
                        <div className={`absolute top-0 left-0 bottom-0 w-1.5 rounded-l-xl ${color.badge.split(" ")[0]}`} />
                      )}

                      <div className="flex items-center gap-3 w-full mr-2">
                        {/* Dot indicator */}
                        <div className={`w-3.5 h-3.5 rounded-full flex-shrink-0 flex items-center justify-center border ${
                          isActive ? "animate-pulse" : ""
                        }`} style={{ borderColor: "rgba(255,255,255,0.2)" }}>
                          <div className={`w-2 h-2 rounded-full ${color.badge.split(" ")[0]}`} />
                        </div>

                        {/* Team Name / Editor */}
                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editNameValue}
                              onChange={(e) => setEditNameValue(e.target.value)}
                              onBlur={() => saveTeamName(t.id)}
                              onKeyDown={(e) => e.key === "Enter" && saveTeamName(t.id)}
                              autoFocus
                              className="w-full bg-slate-950 border border-slate-700 text-sm px-2 py-0.5 rounded font-semibold text-white focus:outline-none focus:border-violet-500"
                            />
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-sm truncate text-slate-100">
                                {t.name}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startEditTeam(t);
                                }}
                                className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-slate-300 transition-opacity"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.83 20.013a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                                </svg>
                              </button>
                            </div>
                          )}
                          
                          {/* Turn text status */}
                          <p className="text-[10px] text-slate-400 font-medium">
                            {isActive ? "Turno actual 🎯" : "Esperando..."}
                          </p>
                        </div>
                      </div>

                      {/* Scoreboard and Actions */}
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        {/* Score display */}
                        <div className="text-right">
                          <span className={`text-lg font-black tracking-tight ${color.text}`}>
                            {t.score}
                          </span>
                          <span className="text-[9px] block text-slate-500 font-bold uppercase tracking-wider">PTS</span>
                        </div>

                        {/* Adjust Score buttons (teachers love this) */}
                        <div className="flex flex-col gap-0.5">
                          <button
                            onClick={() => adjustScore(t.id, 10)}
                            className="p-0.5 rounded bg-slate-900 border border-slate-800 text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
                            title="Aumentar 10 puntos"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-2.5 h-2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7-7H5" />
                            </svg>
                          </button>
                          <button
                            onClick={() => adjustScore(t.id, -10)}
                            className="p-0.5 rounded bg-slate-900 border border-slate-800 text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
                            title="Disminuir 10 puntos"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-2.5 h-2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                            </svg>
                          </button>
                        </div>

                        {/* Delete group (only if groups > 1) */}
                        {teams.length > 1 && (
                          <button
                            onClick={() => removeTeam(t.id)}
                            className="p-1 rounded-lg hover:bg-red-500/10 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all ml-1"
                            title="Eliminar grupo"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* QUICK ROUND ACTIONS */}
            <div className="mt-6 border-t border-slate-800/80 pt-4 flex flex-col gap-2">
              <button
                onClick={skipTurn}
                className="w-full text-xs font-semibold py-2.5 px-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-slate-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.25V18a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 18V8.25m-18 0V6a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 6v2.25m-18 0h18M5.25 6h.008v.008H5.25V6ZM7.5 6h.008v.008H7.5V6Zm2.25 0h.008v.008H9.75V6Z" />
                </svg>
                Saltar Turno Actual
              </button>
              
              <button
                onClick={() => startNextRound()}
                className="w-full text-xs font-bold py-2.5 px-3 rounded-xl bg-violet-600/10 border border-violet-500/20 text-violet-400 hover:bg-violet-600 hover:text-white transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7-7H5" />
                </svg>
                Siguiente Palabra (Saltear)
              </button>
            </div>
          </section>

          {/* ================================================================= */}
          {/* CENTER COLUMN: CLUE, TURNS & GAME MATRIX                          */}
          {/* ================================================================= */}
          <section className="lg:col-span-6 flex flex-col items-center justify-start gap-4 lg:gap-3 bg-slate-900/20 border border-slate-900 rounded-2xl p-4 md:p-6 lg:p-4 backdrop-blur-sm relative min-h-[450px] lg:min-h-0 lg:h-full lg:overflow-hidden w-full">
            
            {/* FEEDBACK ERROR MESSAGE (FLOATING OVERLAY) */}
            {errorMsg && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-full max-w-sm bg-red-950/95 border border-red-500/40 text-red-200 px-4 py-2.5 rounded-xl text-center text-xs font-semibold shadow-2xl animate-fadeIn flex items-center justify-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-red-400 flex-shrink-0">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                </svg>
                <span className="truncate">{errorMsg}</span>
              </div>
            )}
            
            {/* CLUE / PISTA BANNER */}
            <div className="w-full bg-gradient-to-r from-violet-950/30 via-slate-900/40 to-indigo-950/30 border border-violet-500/20 rounded-2xl p-5 shadow-xl relative overflow-hidden backdrop-blur-sm">
              {/* GLOW DECORATOR */}
              <div className="absolute -right-10 -top-10 w-24 h-24 bg-violet-500/20 rounded-full blur-xl pointer-events-none" />

              {clueType === null ? (
                <div className="flex flex-col items-center justify-center py-4 text-center">
                  <span className="text-xs font-bold text-violet-400 tracking-wider uppercase mb-2.5 flex items-center gap-1.5 justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse"></span>
                    Pista de Vocabulario (B1)
                  </span>
                  <h3 className="text-sm font-semibold text-slate-200 mb-4">Elige el tipo de pista para esta palabra:</h3>
                  <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                    <button
                      onClick={() => setClueType("sentence")}
                      className="flex-1 py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 hover:text-white hover:bg-slate-900 hover:border-violet-500/50 transition-all font-bold text-xs flex items-center justify-center gap-2 active:scale-95 cursor-pointer shadow-md"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-violet-400">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.493 3.61 1.09-2.179a1.951 1.951 0 0 0-.083-1.857L5.5 5.5m0 0 2.222-2.222a1.95 1.95 0 0 1 2.828 0l1.09 1.09a1.95 1.95 0 0 1 0 2.828L9.25 9.75M5.5 5.5l5.097 5.097M18.5 18.5l-2.222 2.222a1.95 1.95 0 0 1-2.828 0l-1.09-1.09a1.95 1.95 0 0 1 0-2.828l2.368-2.368M18.5 18.5l-5.097-5.097M18.5 18.5v-3.75m0 3.75h-3.75" />
                      </svg>
                      ✍️ Oración de Ejemplo
                    </button>
                    <button
                      onClick={() => setClueType("definition")}
                      className="flex-1 py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 hover:text-white hover:bg-slate-900 hover:border-violet-500/50 transition-all font-bold text-xs flex items-center justify-center gap-2 active:scale-95 cursor-pointer shadow-md"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-violet-400">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
                      </svg>
                      📖 Definición en Inglés
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4 animate-fadeIn">
                  {/* Category indicator & Spanish clue trigger */}
                  <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                    <span className="text-xs font-bold text-violet-400 tracking-wider uppercase flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse"></span>
                      Pista: {clueType === "sentence" ? "Oración de Ejemplo" : "Definición en Inglés"}
                    </span>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setClueType(clueType === "sentence" ? "definition" : "sentence")}
                        className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/60 text-slate-450 hover:text-slate-200 transition-all cursor-pointer"
                        title="Cambiar al otro tipo de pista"
                      >
                        🔄 Cambiar pista
                      </button>
                      <button
                        onClick={() => setRevealSpanish(!revealSpanish)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                          revealSpanish
                            ? "bg-violet-500/20 border-violet-400/40 text-violet-300"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {revealSpanish ? "Ocultar Español 👁️" : "Ver en Español 👁️"}
                      </button>
                    </div>
                  </div>

                  {clueType === "sentence" ? (
                    /* CLUE PHRASE (SENTENCE WITH A BLANK) */
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-slate-400">Completa la frase:</span>
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-lg md:text-xl font-medium text-slate-100 tracking-wide leading-relaxed italic">
                          &ldquo;{targetVerb.sentence}&rdquo;
                        </p>
                        
                        {/* Pronounce sentence button */}
                        <button
                          onClick={() => speakText(targetVerb.sentence)}
                          title="Escuchar frase en inglés"
                          className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* DEFINITION (ENGLISH) */
                    <div className="flex flex-col gap-1.5 bg-slate-950/40 p-3 rounded-xl border border-slate-900/60">
                      <span className="text-xs font-semibold text-violet-400">Definición en inglés:</span>
                      <p className="text-sm md:text-base text-slate-300">
                        {targetVerb.definition}
                      </p>
                    </div>
                  )}

                  {/* SPANISH TRANSLATION (IF TOGGLED) */}
                  {revealSpanish && (
                    <div className="animate-shake flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm px-4 py-3 rounded-xl mt-1">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 flex-shrink-0 text-emerald-400">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.493 3.61 1.09-2.179a1.951 1.951 0 0 0-.083-1.857L5.5 5.5m0 0 2.222-2.222a1.95 1.95 0 0 1 2.828 0l1.09 1.09a1.95 1.95 0 0 1 0 2.828L9.25 9.75M5.5 5.5l5.097 5.097M18.5 18.5l-2.222 2.222a1.95 1.95 0 0 1-2.828 0l-1.09-1.09a1.95 1.95 0 0 1 0-2.828l2.368-2.368M18.5 18.5l-5.097-5.097M18.5 18.5v-3.75m0 3.75h-3.75" />
                      </svg>
                      <span>
                        <strong>Traducción:</strong> {targetVerb.spanish}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* TURN / STATUS BANNER */}
            <div className="w-full max-w-sm text-center">
              {gameStatus === "playing" ? (
                <div className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl border ${activeColor.border} ${activeColor.bg} animate-pulse`}>
                  <div className={`w-2.5 h-2.5 rounded-full ${activeColor.badge.split(" ")[0]} animate-ping`} />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Turno de:</span>
                  <span className={`text-sm font-black ${activeColor.text}`}>{activeTeam?.name}</span>
                </div>
              ) : (
                <button
                  onClick={() => setShowEndModal(true)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl border cursor-pointer transition-all hover:scale-105 active:scale-95 ${
                    gameStatus === "won"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold"
                      : "bg-red-500/10 border-red-500/30 text-red-400 font-bold"
                  }`}
                >
                  {gameStatus === "won" ? "🏆 ¡Resultados: Ganado!" : "💀 ¡Resultados: Fin del Juego!"}
                  <span className="text-xs bg-slate-950 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-lg ml-1 font-medium">Ver 👁️</span>
                </button>
              )}
            </div>


            {/* WORDLE MATRIX */}
            <div className="flex flex-col gap-2 md:gap-3">
              {[...Array(6)].map((_, rowIndex) => {
                const isGuessedRow = rowIndex < guesses.length;
                const isCurrentRow = rowIndex === guesses.length;
                
                // Get team for this row if guessed
                const rowTeamId = isGuessedRow ? guessTeams[rowIndex] : null;
                const rowTeam = teams.find(t => t.id === rowTeamId);
                const rowTeamColor = rowTeam ? TEAM_COLORS[rowTeam.colorIndex] : null;

                // Guess content
                let rowWord = "";
                if (isGuessedRow) {
                  rowWord = guesses[rowIndex];
                } else if (isCurrentRow) {
                  rowWord = currentGuess.padEnd(5, " ");
                } else {
                  rowWord = "     ";
                }

                // Shake animation on error
                const isShaking = shakeRowIndex === rowIndex;

                return (
                  <div key={rowIndex} className="flex items-center justify-center gap-2 md:gap-3">
                    
                    {/* LEFT BADGE: Indicates which team made this guess */}
                    <div className="w-16 md:w-20 flex-shrink-0 flex items-center justify-end text-right">
                      {isGuessedRow && rowTeam && rowTeamColor ? (
                        <span className={`text-[10px] md:text-xs font-bold px-2 py-1 rounded-lg truncate select-none border ${rowTeamColor.border} ${rowTeamColor.bg} ${rowTeamColor.text}`}>
                          {rowTeam.name}
                        </span>
                      ) : null}
                    </div>

                    {/* THE 5 LETTER BOXES */}
                    <div className={`flex gap-1.5 md:gap-2.5 ${isShaking ? "animate-shake" : ""}`}>
                      {rowWord.split("").map((char, charIndex) => {
                        let tileClass = "border-slate-800/80 bg-slate-900/35 text-slate-300";
                        let isAnimated = false;
                        const isActiveTile = isCurrentRow && gameStatus === "playing" && charIndex === currentGuess.length;
                        
                        // Decide CSS styles based on submission state
                        if (isGuessedRow) {
                          isAnimated = true;
                          const targetWord = targetVerb.word;
                          
                          // Run standard Wordle coloring algorithm for each individual letter
                          const guess = guesses[rowIndex];
                          
                          // Let's count letter occurrences in the target word
                          const targetCounts: Record<string, number> = {};
                          for (const c of targetWord) {
                            targetCounts[c] = (targetCounts[c] || 0) + 1;
                          }

                          // Array to store coloring
                          const statuses = Array(5).fill("absent");

                          // 1st pass: green (correct)
                          for (let i = 0; i < 5; i++) {
                            if (guess[i] === targetWord[i]) {
                              statuses[i] = "correct";
                              targetCounts[guess[i]]--;
                            }
                          }

                          // 2nd pass: yellow (present)
                          for (let i = 0; i < 5; i++) {
                            if (statuses[i] !== "correct") {
                              const letter = guess[i];
                              if (targetCounts[letter] && targetCounts[letter] > 0) {
                                statuses[i] = "present";
                                targetCounts[letter]--;
                              }
                            }
                          }

                          const finalStatus = statuses[charIndex];

                          if (finalStatus === "correct") {
                            tileClass = "bg-emerald-600 border-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.2)]";
                          } else if (finalStatus === "present") {
                            tileClass = "bg-amber-500 border-amber-400 text-white shadow-[0_0_10px_rgba(245,158,11,0.2)]";
                          } else {
                            tileClass = "bg-slate-800 border-slate-700/60 text-slate-400";
                          }
                        } else if (isCurrentRow && char !== " ") {
                          // Typing state (unsubmitted)
                          tileClass = "border-slate-500 text-white bg-slate-900 scale-105 transition-transform duration-75 font-black ring-1 ring-violet-500/20";
                        } else if (isActiveTile) {
                          // Next tile to write in
                          tileClass = "border-violet-500 text-white bg-slate-950/80 animate-tilePulse ring-2 ring-violet-500/30 scale-105";
                        }

                        return (
                          <div
                            key={charIndex}
                            style={{
                              animationDelay: isAnimated ? `${charIndex * 150}ms` : "0ms"
                            }}
                            className={`w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-15 lg:h-15 xl:w-18 xl:h-18 border-2 rounded-xl flex items-center justify-center text-xl md:text-2xl lg:text-2xl xl:text-3xl font-black uppercase select-none transition-all duration-300 ${tileClass} ${
                              isAnimated ? "animate-flip" : ""
                            }`}
                          >
                            {char}
                          </div>
                        );
                      })}
                    </div>

                    {/* RIGHT SPACER: To balance the left badge and keep the 5 boxes perfectly centered */}
                    <div className="w-16 md:w-20 flex-shrink-0" />
                  </div>
                );
              })}
            </div>

            {/* ACTION BANNER (IF GAME OVER AND MODAL CLOSED) */}
            {gameStatus !== "playing" && !showEndModal && (
              <div className="mt-6 flex flex-col items-center gap-3 animate-fadeIn">
                <button
                  onClick={() => startNextRound()}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-extrabold text-xs tracking-wide shadow-md shadow-violet-600/20 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Siguiente Palabra ➔
                </button>
              </div>
            )}
          </section>

          {/* ================================================================= */}
          {/* RIGHT COLUMN: VERTICAL ALPHABET PANEL                             */}
          {/* ================================================================= */}
          <section className="lg:col-span-3 bg-slate-900/40 border border-slate-900 rounded-2xl p-4 lg:p-3 flex flex-col justify-between backdrop-blur-sm lg:h-full lg:overflow-hidden">
            <div className="flex flex-col gap-4 lg:gap-2 xl:gap-4 lg:overflow-hidden lg:flex-1">
              
              {/* HANGMAN GRAPHICS */}
              <div className="w-full bg-slate-950/40 border border-slate-850 rounded-xl p-2 flex flex-col items-center justify-center relative backdrop-blur-sm">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Ahorcado (Errores: {guesses.length}/6)</span>
                <svg width="200" height="220" viewBox="0 0 200 220" className="w-auto h-36 md:h-44 xl:h-52">
                  {/* Gallows */}
                  <line x1="20" y1="200" x2="180" y2="200" stroke="#475569" strokeWidth="6" strokeLinecap="round" /> {/* Base */}
                  <line x1="60" y1="200" x2="60" y2="20" stroke="#475569" strokeWidth="6" strokeLinecap="round" /> {/* Post */}
                  <line x1="60" y1="20" x2="135" y2="20" stroke="#475569" strokeWidth="6" strokeLinecap="round" /> {/* Beam */}
                  <line x1="60" y1="60" x2="100" y2="20" stroke="#475569" strokeWidth="4" strokeLinecap="round" /> {/* Support */}
                  <line x1="135" y1="20" x2="135" y2="55" stroke="#64748b" strokeWidth="3" strokeLinecap="round" /> {/* Rope */}

                  {/* Dummy parts - styled dynamically */}
                  {/* Head */}
                  {guesses.length >= 1 && (
                    <g>
                      <circle
                        cx="135"
                        cy="75"
                        r="20"
                        fill="transparent"
                        stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                        strokeWidth="4"
                        className="transition-all duration-300"
                      />
                      {/* Face features */}
                      {gameStatus === "lost" ? (
                        <>
                          {/* Eyes: X X */}
                          <line x1="126" y1="69" x2="132" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                          <line x1="132" y1="69" x2="126" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                          <line x1="138" y1="69" x2="144" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                          <line x1="144" y1="69" x2="138" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                          {/* Sad Mouth */}
                          <path d="M 127 88 Q 135 80 143 88" fill="transparent" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                        </>
                      ) : gameStatus === "won" ? (
                        <>
                          {/* Smiley eyes */}
                          <circle cx="128" cy="71" r="2" fill="#10b981" />
                          <circle cx="142" cy="71" r="2" fill="#10b981" />
                          {/* Happy Mouth */}
                          <path d="M 127 82 Q 135 90 143 82" fill="transparent" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                        </>
                      ) : (
                        <>
                          {/* Normal eyes */}
                          <circle cx="128" cy="71" r="1.8" fill="#a78bfa" />
                          <circle cx="142" cy="71" r="1.8" fill="#a78bfa" />
                          {/* Neutral Mouth */}
                          <line x1="129" y1="82" x2="141" y2="82" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" />
                        </>
                      )}
                    </g>
                  )}

                  {/* Body */}
                  {guesses.length >= 2 && (
                    <line
                      x1="135"
                      y1="95"
                      x2="135"
                      y2="145"
                      stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                      strokeWidth="4"
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                  )}

                  {/* Left Arm */}
                  {guesses.length >= 3 && (
                    <line
                      x1="135"
                      y1="105"
                      x2="105"
                      y2="125"
                      stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                      strokeWidth="4"
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                  )}

                  {/* Right Arm */}
                  {guesses.length >= 4 && (
                    <line
                      x1="135"
                      y1="105"
                      x2="165"
                      y2="125"
                      stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                      strokeWidth="4"
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                  )}

                  {/* Left Leg */}
                  {guesses.length >= 5 && (
                    <line
                      x1="135"
                      y1="145"
                      x2="110"
                      y2="185"
                      stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                      strokeWidth="4"
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                  )}

                  {/* Right Leg */}
                  {guesses.length >= 6 && (
                    <line
                      x1="135"
                      y1="145"
                      x2="160"
                      y2="185"
                      stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                      strokeWidth="4"
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                  )}
                </svg>

                {/* Status Badge Overlay */}
                {gameStatus === "won" && (
                  <span className="absolute bottom-1 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 uppercase tracking-widest animate-pulse">
                    ¡Salvado!
                  </span>
                )}
                {gameStatus === "lost" && (
                  <span className="absolute bottom-1 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-500/20 border border-red-500/30 text-red-400 uppercase tracking-widest animate-pulse">
                    Ahorcado
                  </span>
                )}
              </div>

              {/* ALPHABET GRID CONTAINER */}
              <div className="flex-grow flex flex-col lg:overflow-hidden">
                <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800 mb-2.5 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-violet-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
                  </svg>
                  Letras Disponibles
                </h2>

                {/* ALPHABET GRID (4 columns) */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 lg:gap-1 xl:gap-1.5 lg:overflow-y-auto pr-1">
                  {ALPHABET.map((letter) => {
                    const status = letterStatuses[letter];
                    let keyClass = "bg-slate-950/60 border-slate-900 hover:border-slate-800 text-slate-200 hover:bg-slate-900";
                    
                    if (status === "correct") {
                      keyClass = "bg-emerald-600 border-emerald-500 text-white font-bold";
                    } else if (status === "present") {
                      keyClass = "bg-amber-500 border-amber-400 text-white font-bold";
                    } else if (status === "absent") {
                      keyClass = "bg-slate-800 border-slate-700/50 text-slate-500 line-through opacity-45 cursor-not-allowed";
                    }

                    return (
                      <button
                        key={letter}
                        onClick={() => status !== "absent" && handleLetterClick(letter)}
                        className={`h-11 sm:h-12 lg:h-9 xl:h-11 border rounded-xl flex items-center justify-center font-bold text-sm md:text-base lg:text-xs xl:text-sm select-none transition-all active:scale-95 ${keyClass}`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* KEYBOARD ACTION BUTTONS AT THE BOTTOM */}
            <div className="mt-6 lg:mt-2 xl:mt-4 border-t border-slate-800/80 pt-4 lg:pt-2 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                {/* Backspace Button */}
                <button
                  onClick={handleBackspaceClick}
                  className="h-12 lg:h-10 xl:h-12 rounded-xl bg-slate-950 border border-slate-900 hover:bg-slate-900 hover:border-slate-800 text-slate-300 font-semibold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all"
                  title="Borrar última letra"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-slate-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75 14.25 12m0 0 2.25 2.25M14.25 12l2.25-2.25M14.25 12l-2.25 2.25m-9-6.75h10.5a2.25 2.25 0 0 1 2.25 2.25v6.75a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15.75V9.75a2.25 2.25 0 0 1 2.25-2.25Z" />
                  </svg>
                  Borrar
                </button>

                {/* Enter Button */}
                <button
                  onClick={submitGuess}
                  className="h-12 lg:h-10 xl:h-12 rounded-xl bg-violet-600 text-white hover:bg-violet-500 font-extrabold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all shadow-md shadow-violet-600/20"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                  Enviar
                </button>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 lg:py-3 text-center text-xs text-slate-500">
        <div className="w-full px-4 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <p>
              Diseñado para clases de Inglés B1. Contiene verbos irregulares y regulares comunes.
            </p>
            <span className="hidden sm:inline text-slate-800">|</span>
            <p className="flex items-center gap-1.5 justify-center">
              <span>Creado por</span>
              <a
                href="https://github.com/EdwinILY"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-violet-400 hover:text-violet-300 hover:underline transition-colors flex items-center gap-1 bg-slate-900/50 px-2 py-0.5 rounded border border-slate-800/50"
              >
                EdwinILY
                <svg className="w-3.5 h-3.5 fill-current inline-block" viewBox="0 0 24 24" aria-hidden="true">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.409.678 1.217.678 2.453 0 1.772-.015 3.197-.015 3.633 0 .27.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
              </a>
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Letra Correcta
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Letra Presente
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-slate-600" /> Letra Ausente
            </span>
          </div>
        </div>
      </footer>

      {/* FLOATING ACTION BUTTON (SETTINGS) */}
      <button
        onClick={() => setShowSettings(!showSettings)}
        title="Opciones y Configuraciones"
        className="fixed bottom-6 right-6 z-40 p-4 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30 hover:scale-110 hover:shadow-violet-600/40 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
      >
        <svg xmlns="http://www.w3.org/2050/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.827c.292-.24.437-.613.43-.991a6.936 6.936 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.645-.869L9.594 3.94Z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
      </button>

      {/* OPTIONS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          {/* Modal card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative animate-scaleUp max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Cerrar"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Header & Logo inside modal */}
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/20">
                <span className="text-xl font-black text-white tracking-tighter">W</span>
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  Configuraciones <span className="text-xs bg-violet-500/20 text-violet-400 px-2 py-0.5 rounded-full border border-violet-500/30">Word Verbs</span>
                </h2>
                <p className="text-xs text-slate-400 font-medium">Configura el juego y controla la pronunciación</p>
              </div>
            </div>

            {/* Action buttons section */}
            <div className="mb-6">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Acciones Rápidas</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Listen Target Verb */}
                <button
                  onClick={() => speakText(targetVerb.word)}
                  title="Escuchar palabra actual"
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-350 hover:text-white hover:bg-slate-800 hover:border-slate-700 transition-all font-semibold text-xs active:scale-95 cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-violet-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                  </svg>
                  Escuchar Solución
                </button>

                {/* Mute toggle */}
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border transition-all font-semibold text-xs active:scale-95 cursor-pointer ${
                    soundEnabled
                      ? "bg-slate-950 border-slate-800 text-slate-350 hover:bg-slate-850"
                      : "bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20"
                  }`}
                >
                  {soundEnabled ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-emerald-400">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                      </svg>
                      Sonido: Activo
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5" />
                      </svg>
                      Sonido: Mutado
                    </>
                  )}
                </button>

                {/* Reset scores */}
                <button
                  onClick={() => {
                    handleFullReset();
                    setShowSettings(false);
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-650/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-white transition-all font-semibold text-xs active:scale-95 cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                  Reiniciar Todo
                </button>
              </div>
            </div>

            {/* Settings Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-violet-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
                  </svg>
                  Reglas del Juego
                </h3>
                
                <div className="flex flex-col gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-850">
                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <div>
                      <span className="font-semibold text-sm">Validar Diccionario</span>
                      <p className="text-xs text-slate-400">Solo permitir palabras en inglés válidas</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={validateDictionary}
                      onChange={(e) => setValidateDictionary(e.target.checked)}
                      className="w-4 h-4 accent-violet-500 rounded bg-slate-800 border-slate-700 cursor-pointer"
                    />
                  </label>

                  <div className="h-px bg-slate-800 my-1" />

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-sm">Selector Manual de Verbos</span>
                      <p className="text-xs text-slate-400">Permite escoger el verbo de la ronda</p>
                    </div>
                    <button
                      onClick={() => setShowVerbSelector(!showVerbSelector)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors cursor-pointer"
                    >
                      {showVerbSelector ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-violet-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.827c.292-.24.437-.613.43-.991a6.936 6.936 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.645-.869L9.594 3.94Z" />
                  </svg>
                  Opciones del Sistema
                </h3>

                <div className="flex flex-col gap-4 bg-slate-950/60 p-4 rounded-xl border border-slate-850 text-xs text-slate-400">
                  <div>
                    <span className="font-bold text-slate-300">Tip de Aula:</span> Proyecta esta pantalla en el pizarrón. Asigna un estudiante o representante por equipo para digitar los intentos, o escribe con el teclado del computador.
                  </div>
                </div>
              </div>
            </div>

            {/* VERB SELECTOR EXPANDED CONTAINER */}
            {showVerbSelector && (
              <div className="mt-4 bg-slate-950 p-4 rounded-xl border border-slate-850">
                <h4 className="text-xs font-bold text-violet-400 uppercase tracking-wider mb-3">
                  Selecciona el verbo de la ronda ({VERBS_B1.length} disponibles)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-2">
                  {VERBS_B1.map((v) => (
                    <button
                      key={v.word}
                      onClick={() => {
                        startNextRound(v);
                        setShowVerbSelector(false);
                        setShowSettings(false);
                      }}
                      className={`text-xs py-1.5 px-2 rounded-lg border text-center font-bold tracking-wider hover:scale-105 transition-all cursor-pointer ${
                        targetVerb.word === v.word
                          ? "bg-violet-600 border-violet-500 text-white font-extrabold"
                          : "bg-slate-900 border-slate-850 text-slate-300 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      {v.word}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* GAME OVER / WINNER MODAL */}
      {showEndModal && gameStatus !== "playing" && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
          {/* Modal Card */}
          <div className={`border rounded-3xl max-w-lg w-full p-6 shadow-2xl relative animate-scaleUp text-center overflow-hidden bg-slate-900 ${
            gameStatus === "won" ? "border-emerald-500/30 ring-2 ring-emerald-500/15" : "border-red-500/30 ring-2 ring-red-500/15"
          }`}>
            
            {/* Background glowing effects based on game status */}
            <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full blur-3xl -z-10 opacity-20 ${
              gameStatus === "won" ? "bg-emerald-500" : "bg-red-500"
            }`} />

            {/* Close Button */}
            <button
              onClick={() => setShowEndModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Cerrar (Inspeccionar tablero)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Hangman Graphic Result */}
            <div className="mb-4 bg-slate-950/30 border border-slate-850 rounded-2xl p-3 inline-flex items-center justify-center relative backdrop-blur-sm mx-auto shadow-md">
              <svg width="200" height="220" viewBox="0 0 200 220" className="w-auto h-28 md:h-32">
                {/* Gallows */}
                <line x1="20" y1="200" x2="180" y2="200" stroke="#475569" strokeWidth="6" strokeLinecap="round" /> {/* Base */}
                <line x1="60" y1="200" x2="60" y2="20" stroke="#475569" strokeWidth="6" strokeLinecap="round" /> {/* Post */}
                <line x1="60" y1="20" x2="135" y2="20" stroke="#475569" strokeWidth="6" strokeLinecap="round" /> {/* Beam */}
                <line x1="60" y1="60" x2="100" y2="20" stroke="#475569" strokeWidth="4" strokeLinecap="round" /> {/* Support */}
                <line x1="135" y1="20" x2="135" y2="55" stroke="#64748b" strokeWidth="3" strokeLinecap="round" /> {/* Rope */}

                {/* Dummy parts - styled dynamically */}
                {/* Head */}
                {guesses.length >= 1 && (
                  <g>
                    <circle
                      cx="135"
                      cy="75"
                      r="20"
                      fill="transparent"
                      stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                      strokeWidth="4"
                    />
                    {/* Face features */}
                    {gameStatus === "lost" ? (
                      <>
                        <line x1="126" y1="69" x2="132" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="132" y1="69" x2="126" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="138" y1="69" x2="144" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="144" y1="69" x2="138" y2="75" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M 127 88 Q 135 80 143 88" fill="transparent" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
                      </>
                    ) : gameStatus === "won" ? (
                      <>
                        <circle cx="128" cy="71" r="2" fill="#10b981" />
                        <circle cx="142" cy="71" r="2" fill="#10b981" />
                        <path d="M 127 82 Q 135 90 143 82" fill="transparent" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                      </>
                    ) : (
                      <>
                        <circle cx="128" cy="71" r="1.8" fill="#a78bfa" />
                        <circle cx="142" cy="71" r="1.8" fill="#a78bfa" />
                        <line x1="129" y1="82" x2="141" y2="82" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" />
                      </>
                    )}
                  </g>
                )}

                {/* Body */}
                {guesses.length >= 2 && (
                  <line
                    x1="135"
                    y1="95"
                    x2="135"
                    y2="145"
                    stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}

                {/* Left Arm */}
                {guesses.length >= 3 && (
                  <line
                    x1="135"
                    y1="105"
                    x2="105"
                    y2="125"
                    stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}

                {/* Right Arm */}
                {guesses.length >= 4 && (
                  <line
                    x1="135"
                    y1="105"
                    x2="165"
                    y2="125"
                    stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}

                {/* Left Leg */}
                {guesses.length >= 5 && (
                  <line
                    x1="135"
                    y1="145"
                    x2="110"
                    y2="185"
                    stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}

                {/* Right Leg */}
                {guesses.length >= 6 && (
                  <line
                    x1="135"
                    y1="145"
                    x2="160"
                    y2="185"
                    stroke={gameStatus === "won" ? "#10b981" : gameStatus === "lost" ? "#ef4444" : "#a78bfa"}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </div>

            {/* Title */}
            <h2 className={`text-2xl font-black tracking-tight mb-2 ${
              gameStatus === "won" ? "text-emerald-400" : "text-red-400"
            }`}>
              {gameStatus === "won" ? "¡ROUND GANADO!" : "FIN DEL JUEGO"}
            </h2>
            <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-6">
              {gameStatus === "won" ? "Palabra Descubierta con éxito" : "Se agotaron los 6 intentos"}
            </p>

            {/* Verb Card Display */}
            <div className="bg-slate-950/60 border border-slate-850 rounded-2xl p-5 mb-6 text-center">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">La palabra era:</span>
              <span className="text-3xl font-black tracking-widest text-white block select-all mb-2 uppercase">
                {targetVerb.word}
              </span>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-bold mb-3">
                Significado: {targetVerb.spanish}
              </div>
              
              <div className="h-px bg-slate-850 my-3" />

              <div className="text-left gap-2 flex flex-col">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Definición en Inglés:</span>
                  <p className="text-xs text-slate-300 italic">{targetVerb.definition}</p>
                </div>
                {targetVerb.sentence && (
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Oración de Ejemplo:</span>
                    <p className="text-xs text-slate-300 italic">&ldquo;{targetVerb.sentence}&rdquo;</p>
                  </div>
                )}
              </div>
            </div>

            {/* Pronunciation & Next Round Actions */}
            <div className="flex flex-col gap-3">
              {/* Listen Pronunciation */}
              <button
                onClick={() => speakText(`The answer was ${targetVerb.word}. Definition: ${targetVerb.definition}`)}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-850 transition-all font-semibold text-xs active:scale-95 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-violet-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                </svg>
                Escuchar Pronunciación 🗣️
              </button>

              <button
                onClick={() => startNextRound()}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-extrabold text-sm tracking-wide shadow-lg shadow-violet-600/30 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                Siguiente Palabra ➔
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
