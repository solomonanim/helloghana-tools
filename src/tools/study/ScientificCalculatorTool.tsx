"use client";

import React, { useEffect, useRef, useState } from "react";
import { Calculator, LineChart, ArrowLeftRight, Atom } from "lucide-react";

const ELEMENTS = [
  { n: 1, s: "H", name: "Hydrogen", m: "1.008", g: "Nonmetal" },
  { n: 2, s: "He", name: "Helium", m: "4.003", g: "Noble Gas" },
  { n: 3, s: "Li", name: "Lithium", m: "6.941", g: "Alkali Metal" },
  { n: 4, s: "Be", name: "Beryllium", m: "9.012", g: "Alkaline Earth" },
  { n: 5, s: "B", name: "Boron", m: "10.81", g: "Metalloid" },
  { n: 6, s: "C", name: "Carbon", m: "12.011", g: "Nonmetal" },
  { n: 7, s: "N", name: "Nitrogen", m: "14.007", g: "Nonmetal" },
  { n: 8, s: "O", name: "Oxygen", m: "15.999", g: "Nonmetal" },
  { n: 9, s: "F", name: "Fluorine", m: "18.998", g: "Halogen" },
  { n: 10, s: "Ne", name: "Neon", m: "20.18", g: "Noble Gas" },
  { n: 11, s: "Na", name: "Sodium", m: "22.99", g: "Alkali Metal" },
  { n: 12, s: "Mg", name: "Magnesium", m: "24.305", g: "Alkaline Earth" },
  { n: 13, s: "Al", name: "Aluminium", m: "26.982", g: "Post-Transition" },
  { n: 14, s: "Si", name: "Silicon", m: "28.085", g: "Metalloid" },
  { n: 15, s: "P", name: "Phosphorus", m: "30.974", g: "Nonmetal" },
  { n: 16, s: "S", name: "Sulfur", m: "32.06", g: "Nonmetal" },
  { n: 17, s: "Cl", name: "Chlorine", m: "35.45", g: "Halogen" },
  { n: 18, s: "Ar", name: "Argon", m: "39.948", g: "Noble Gas" },
  { n: 19, s: "K", name: "Potassium", m: "39.098", g: "Alkali Metal" },
  { n: 20, s: "Ca", name: "Calcium", m: "40.078", g: "Alkaline Earth" },
  { n: 26, s: "Fe", name: "Iron", m: "55.845", g: "Transition Metal" },
  { n: 29, s: "Cu", name: "Copper", m: "63.546", g: "Transition Metal" },
  { n: 47, s: "Ag", name: "Silver", m: "107.87", g: "Transition Metal" },
  { n: 79, s: "Au", name: "Gold", m: "196.97", g: "Transition Metal" },
];

function safeEvalMath(expr: string, xVal = 0): number {
  const sanitized = expr
    .replace(/\^/g, "**")
    .replace(/\bsin\(/g, "Math.sin(")
    .replace(/\bcos\(/g, "Math.cos(")
    .replace(/\btan\(/g, "Math.tan(")
    .replace(/\bsqrt\(/g, "Math.sqrt(")
    .replace(/\blog\(/g, "Math.log10(")
    .replace(/\bln\(/g, "Math.log(")
    .replace(/\bpi\b/gi, "Math.PI")
    .replace(/\be\b/g, "Math.E")
    .replace(/\bx\b/g, `(${xVal})`);
  if (!/^[0-9+\-*/().,\sMathsincoqrtlgPIE]+$/.test(sanitized)) return NaN;
  try {
    return Number(Function(`"use strict"; return (${sanitized})`)());
  } catch {
    return NaN;
  }
}

export default function ScientificCalculatorTool() {
  const [tab, setTab] = useState<"calc" | "graph" | "convert" | "periodic">("calc");
  const [expr, setExpr] = useState("sin(pi/6) + sqrt(144) * 2");
  const [answer, setAnswer] = useState("24.5");

  // Graph state
  const [fnExpr, setFnExpr] = useState("sin(x) * 3");
  const [scale, setScale] = useState(32);
  const graphCanvasRef = useRef<HTMLCanvasElement>(null);

  // Unit & GHS Currency Converter
  const [amount, setAmount] = useState("100");
  const [convType, setConvType] = useState<"ghs_usd" | "usd_ghs" | "c_f" | "km_mi" | "kg_lb">("ghs_usd");

  // Periodic table selection
  const [selectedEl, setSelectedEl] = useState(ELEMENTS[5]);

  const computeCalc = () => {
    const res = safeEvalMath(expr);
    setAnswer(Number.isFinite(res) ? String(Number(res.toFixed(6))) : "Syntax Error");
  };

  useEffect(() => {
    if (tab !== "graph" || !graphCanvasRef.current) return;
    const canvas = graphCanvasRef.current;
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    // Grid
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 1;
    for (let x = cx % scale; x < canvas.width; x += scale) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = cy % scale; y < canvas.height; y += scale) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(canvas.width, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, canvas.height);
    ctx.stroke();

    // Plot curve
    ctx.strokeStyle = "#1a73e8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px < canvas.width; px++) {
      const x = (px - cx) / scale;
      const y = safeEvalMath(fnExpr, x);
      if (!Number.isFinite(y)) {
        started = false;
        continue;
      }
      const py = cy - y * scale;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }, [tab, fnExpr, scale]);

  const convertedVal = (() => {
    const n = Number(amount) || 0;
    switch (convType) {
      case "ghs_usd":
        return `≈ $${(n / 15.5).toFixed(2)} USD (1 USD ≈ 15.50 GHS)`;
      case "usd_ghs":
        return `≈ GHS ${(n * 15.5).toFixed(2)} (1 USD ≈ 15.50 GHS)`;
      case "c_f":
        return `${((n * 9) / 5 + 32).toFixed(2)} °F`;
      case "km_mi":
        return `${(n * 0.621371).toFixed(3)} miles`;
      case "kg_lb":
        return `${(n * 2.20462).toFixed(3)} lbs`;
    }
  })();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10">
        {[
          { id: "calc", label: "Scientific Calc", icon: <Calculator className="w-3.5 h-3.5" /> },
          { id: "graph", label: "Graphing Plotter", icon: <LineChart className="w-3.5 h-3.5" /> },
          { id: "convert", label: "Units & GHS Currency", icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
          { id: "periodic", label: "Periodic Table", icon: <Atom className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium ${
              tab === t.id ? "bg-orange-600 text-white" : "bg-gray-100 dark:bg-white/10"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === "calc" && (
        <div className="max-w-xl mx-auto bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200 dark:border-white/10 p-5 space-y-4">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-black/30 text-right">
            <input
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && computeCalc()}
              className="w-full text-right bg-transparent font-mono text-sm text-gray-500 focus:outline-none"
            />
            <div className="text-3xl font-bold font-mono mt-1 text-gray-900 dark:text-white">{answer}</div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {["sin(", "cos(", "tan(", "sqrt(", "log(", "ln(", "pi", "^2", "7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "(", "+"].map((k) => (
              <button
                key={k}
                onClick={() => setExpr((e) => e + k)}
                className="py-2.5 rounded-xl bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 font-mono text-sm font-medium"
              >
                {k}
              </button>
            ))}
            <button onClick={() => { setExpr(""); setAnswer("0"); }} className="col-span-2 py-2.5 rounded-xl bg-red-50 dark:bg-red-500/15 text-red-600 font-semibold text-sm">
              Clear
            </button>
            <button onClick={computeCalc} className="col-span-2 py-2.5 rounded-xl bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 font-semibold text-sm">
              = Evaluate
            </button>
          </div>
        </div>
      )}

      {tab === "graph" && (
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200 dark:border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-semibold">y =</span>
            <input
              value={fnExpr}
              onChange={(e) => setFnExpr(e.target.value)}
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent font-mono text-sm"
            />
            <div className="flex gap-1.5">
              {["sin(x) * 3", "x^2 - 4", "cos(x) + 0.5*x"].map((preset) => (
                <button key={preset} onClick={() => setFnExpr(preset)} className="px-2.5 py-1 rounded-full text-xs bg-gray-100 dark:bg-white/10 font-mono">
                  {preset}
                </button>
              ))}
            </div>
            <input type="range" min={16} max={64} value={scale} onChange={(e) => setScale(Number(e.target.value))} />
          </div>
          <canvas ref={graphCanvasRef} className="w-full max-w-[640px] mx-auto rounded-xl border border-gray-200" />
        </div>
      )}

      {tab === "convert" && (
        <div className="max-w-lg mx-auto bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200 dark:border-white/10 p-6 space-y-4">
          <select
            value={convType}
            onChange={(e) => setConvType(e.target.value as typeof convType)}
            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-sm"
          >
            <option value="ghs_usd">Ghana Cedis (GHS) → US Dollars (USD)</option>
            <option value="usd_ghs">US Dollars (USD) → Ghana Cedis (GHS)</option>
            <option value="c_f">Celsius (°C) → Fahrenheit (°F)</option>
            <option value="km_mi">Kilometers (km) → Miles (mi)</option>
            <option value="kg_lb">Kilograms (kg) → Pounds (lb)</option>
          </select>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-lg font-mono"
          />
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-800 dark:text-blue-200 text-lg font-semibold">
            {convertedVal}
          </div>
        </div>
      )}

      {tab === "periodic" && (
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200 dark:border-white/10 p-5 space-y-4">
          <div className="p-4 rounded-xl bg-orange-50/70 dark:bg-orange-500/10 flex items-center justify-between">
            <div>
              <div className="text-xs text-orange-600 font-semibold">Atomic #{selectedEl.n} · {selectedEl.g}</div>
              <div className="text-xl font-bold">{selectedEl.name} ({selectedEl.s})</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500">Atomic Mass</div>
              <div className="text-lg font-mono font-bold">{selectedEl.m} u</div>
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {ELEMENTS.map((el) => (
              <button
                key={el.n}
                onClick={() => setSelectedEl(el)}
                className={`p-2.5 rounded-xl border text-left  ${
                  selectedEl.n === el.n
                    ? "border-orange-500 bg-orange-50 dark:bg-orange-500/20"
                    : "border-gray-200 dark:border-white/10 hover:border-gray-400"
                }`}
              >
                <div className="text-[10px] text-gray-400">{el.n}</div>
                <div className="text-lg font-bold">{el.s}</div>
                <div className="text-[10px] truncate text-gray-500">{el.name}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
