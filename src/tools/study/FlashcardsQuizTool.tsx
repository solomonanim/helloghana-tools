"use client";

import React, { useEffect, useState } from "react";
import { RotateCw, Bot, Timer, CheckCircle2, XCircle, ChevronLeft, ChevronRight, Save } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";

interface Flashcard {
  id: string;
  q: string;
  a: string;
}

const PRESETS: Record<string, { name: string; cards: Flashcard[] }> = {
  wassce: {
    name: "WASSCE Core Physics",
    cards: [
      { id: "w1", q: "State Newton's Second Law of Motion.", a: "The rate of change of momentum of a body is directly proportional to the applied force and takes place in the direction of the force (F = ma)." },
      { id: "w2", q: "What is Ohm's Law?", a: "The current flowing through a metallic conductor is directly proportional to the potential difference across its ends, provided temperature remains constant (V = IR)." },
      { id: "w3", q: "Define Specific Heat Capacity.", a: "The quantity of heat required to raise the temperature of 1 kg of a substance by 1 K (or 1 °C)." },
      { id: "w4", q: "What is the SI unit of electrical resistance?", a: "Ohm (Ω)." },
    ],
  },
  uni: {
    name: "University CS — Data Structures",
    cards: [
      { id: "u1", q: "What is the average time complexity of Hash Table lookup?", a: "O(1) constant time." },
      { id: "u2", q: "Which data structure uses LIFO (Last-In, First-Out)?", a: "A Stack." },
      { id: "u3", q: "What is the worst-case time complexity of Merge Sort?", a: "O(n log n)." },
      { id: "u4", q: "What traversal of a Binary Search Tree yields sorted order?", a: "In-order traversal (Left → Root → Right)." },
    ],
  },
};

export default function FlashcardsQuizTool({ onSaveProject }: ToolWorkspaceProps) {
  const [deckName, setDeckName] = useState(PRESETS.wassce.name);
  const [cards, setCards] = useState<Flashcard[]>(PRESETS.wassce.cards);
  const [mode, setMode] = useState<"cards" | "quiz" | "generate">("cards");
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAns, setSelectedAns] = useState<string | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(90);

  // Generator state
  const [notesInput, setNotesInput] = useState(
    "Photosynthesis: Process by which green plants convert sunlight into chemical energy.\nMitochondria: Organelle responsible for cellular respiration and ATP production.\nOsmosis: Movement of water molecules from a region of higher water potential to lower water potential across a semi-permeable membrane."
  );

  useEffect(() => {
    getKV<{ name: string; cards: Flashcard[] } | null>("flashcards_deck", null).then((saved) => {
      if (saved && saved.cards.length > 0) {
        setDeckName(saved.name);
        setCards(saved.cards);
      }
    });
  }, []);

  useEffect(() => {
    if (mode !== "quiz" || quizDone) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setQuizDone(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode, quizDone]);

  const loadPreset = (key: "wassce" | "uni") => {
    setDeckName(PRESETS[key].name);
    setCards(PRESETS[key].cards);
    setCardIdx(0);
    setFlipped(false);
    setKV("flashcards_deck", PRESETS[key]);
  };

  const generateFromNotes = () => {
    const lines = notesInput.split("\n").map((l) => l.trim()).filter(Boolean);
    const parsed: Flashcard[] = lines.map((line, i) => {
      const [term, ...rest] = line.split(":");
      if (rest.length > 0) {
        return { id: `g-${Date.now()}-${i}`, q: `Explain: ${term.trim()}`, a: rest.join(":").trim() };
      }
      return { id: `g-${Date.now()}-${i}`, q: `Key Concept #${i + 1}`, a: line };
    });
    if (parsed.length > 0) {
      setDeckName("Generated Lecture Notes Deck");
      setCards(parsed);
      setKV("flashcards_deck", { name: "Generated Lecture Notes Deck", cards: parsed });
      setCardIdx(0);
      setFlipped(false);
      setMode("cards");
    }
  };

  const startQuiz = () => {
    setQuizIdx(0);
    setScore(0);
    setSelectedAns(null);
    setQuizDone(false);
    setSecondsLeft(cards.length * 25);
    setMode("quiz");
  };

  const currentCard = cards[cardIdx] || cards[0];
  const quizCard = cards[quizIdx] || cards[0];

  const quizOptions = React.useMemo(() => {
    if (!quizCard) return [];
    const others = cards.filter((c) => c.id !== quizCard.id).map((c) => c.a);
    const pool = [quizCard.a, ...others.slice(0, 3)];
    return pool.sort((a, b) => a.localeCompare(b));
  }, [cards, quizCard]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10">
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setMode("cards")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium ${mode === "cards" ? "bg-orange-600 text-white" : "bg-gray-100 dark:bg-white/10"}`}
          >
            Flip Cards ({cards.length})
          </button>
          <button
            onClick={startQuiz}
            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium ${mode === "quiz" ? "bg-orange-600 text-white" : "bg-gray-100 dark:bg-white/10"}`}
          >
            <Timer className="w-3.5 h-3.5" /> Timed Quiz
          </button>
          <button
            onClick={() => setMode("generate")}
            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium ${mode === "generate" ? "bg-orange-600 text-white" : "bg-gray-100 dark:bg-white/10"}`}
          >
            <Bot className="w-3.5 h-3.5" /> Notes → Cards
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button onClick={() => loadPreset("wassce")} className="px-3 py-1 rounded-full text-xs bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
            WASSCE Preset
          </button>
          <button onClick={() => loadPreset("uni")} className="px-3 py-1 rounded-full text-xs bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300">
            University Preset
          </button>
          <button
            onClick={() => onSaveProject?.(deckName, `${cards.length} study flashcards`)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-600 text-white"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </div>

      {/* Mode 1: Flip Cards */}
      {mode === "cards" && currentCard && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[260px] rounded-3xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 shadow-md p-8 flex flex-col items-center justify-center text-center cursor-pointer  hover:shadow-lg select-none"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 mb-3">
              {flipped ? "Answer" : `Question ${cardIdx + 1} of ${cards.length}`}
            </span>
            <p className="text-lg md:text-xl font-medium leading-relaxed text-gray-900 dark:text-gray-100">
              {flipped ? currentCard.a : currentCard.q}
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-xs text-gray-400">
              <RotateCw className="w-3.5 h-3.5" /> Click card to flip
            </span>
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setCardIdx((i) => (i - 1 + cards.length) % cards.length);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-medium bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <span className="text-xs text-gray-500">{deckName}</span>
            <button
              onClick={() => {
                setCardIdx((i) => (i + 1) % cards.length);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-medium bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Timed MCQ Quiz */}
      {mode === "quiz" && (
        <div className="max-w-2xl mx-auto bg-white dark:bg-[#1e1f20] rounded-3xl border border-gray-200 dark:border-white/10 p-6 space-y-5">
          {quizDone ? (
            <div className="text-center py-8 space-y-3">
              <h3 className="text-2xl font-bold">
                Score: {score} / {cards.length} ({Math.round((score / Math.max(1, cards.length)) * 100)}%)
              </h3>
              <p className="text-sm text-gray-500">Great revision session! Keep practicing to lock it in.</p>
              <button onClick={startQuiz} className="px-5 py-2 rounded-full text-xs font-semibold bg-orange-600 text-white">
                Retake Quiz
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Question {quizIdx + 1} of {cards.length}</span>
                <span className="font-mono font-semibold text-orange-600">⏱ {secondsLeft}s</span>
              </div>
              <h3 className="text-base font-semibold">{quizCard.q}</h3>
              <div className="space-y-2">
                {quizOptions.map((opt, idx) => {
                  const isCorrect = opt === quizCard.a;
                  const isPicked = selectedAns === opt;
                  return (
                    <button
                      key={idx}
                      disabled={!!selectedAns}
                      onClick={() => {
                        setSelectedAns(opt);
                        if (isCorrect) setScore((s) => s + 1);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border text-sm  flex items-center justify-between gap-2 ${
                        !selectedAns
                          ? "border-gray-200 dark:border-white/10 hover:border-orange-400"
                          : isCorrect
                          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15"
                          : isPicked
                          ? "border-red-500 bg-red-50 dark:bg-red-500/15"
                          : "border-gray-200 dark:border-white/10 opacity-60"
                      }`}
                    >
                      <span>{opt}</span>
                      {selectedAns && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                      {selectedAns && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {selectedAns && (
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      if (quizIdx + 1 >= cards.length) setQuizDone(true);
                      else {
                        setQuizIdx((i) => i + 1);
                        setSelectedAns(null);
                      }
                    }}
                    className="px-5 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
                  >
                    {quizIdx + 1 >= cards.length ? "See Results" : "Next Question →"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Mode 3: Auto-Generate from Pasted Notes */}
      {mode === "generate" && (
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200 dark:border-white/10 p-5 space-y-3">
          <p className="text-xs text-gray-500">
            Paste your lecture notes using <code>Term: Definition</code> format (one per line) to auto-generate flashcards &amp; quizzes.
          </p>
          <textarea
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
            rows={8}
            className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/20 p-3 text-sm focus:outline-none"
          />
          <button
            onClick={generateFromNotes}
            className="px-5 py-2 rounded-full text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white"
          >
            Generate Flashcards &amp; Quiz
          </button>
        </div>
      )}
    </div>
  );
}
