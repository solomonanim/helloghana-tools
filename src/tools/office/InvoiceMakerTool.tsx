"use client";

import React, { useMemo, useState } from "react";
import { Plus, Printer, Receipt, Trash2 } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";

interface LineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export default function InvoiceMakerTool({ onSaveProject }: ToolWorkspaceProps) {
  const [docType, setDocType] = useState<"INVOICE" | "RECEIPT">("INVOICE");
  const [businessName, setBusinessName] = useState("Accra Digital Studio");
  const [businessContact, setBusinessContact] = useState("Osu, Accra · 024 000 0000 · TIN: GHA-000000000-0");
  const [clientName, setClientName] = useState("Kwabena Osei");
  const [invoiceNo, setInvoiceNo] = useState("INV-2026-001");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [momoDetails, setMomoDetails] = useState("MTN MoMo: 024 000 0000 (Accra Digital Studio)");
  const [includeVat, setIncludeVat] = useState(false);
  const [items, setItems] = useState<LineItem[]>([
    { id: "1", description: "Website Design & Hosting Setup", qty: 1, unitPrice: 1500 },
    { id: "2", description: "Brand Logo & Poster Package", qty: 2, unitPrice: 250 },
  ]);

  const subtotal = useMemo(
    () => items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.unitPrice) || 0), 0),
    [items]
  );
  const tax = includeVat ? Math.round(subtotal * 0.15 * 100) / 100 : 0;
  const total = subtotal + tax;

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), description: "New Item / Service", qty: 1, unitPrice: 100 },
    ]);
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    onSaveProject?.(`${docType} ${invoiceNo}`, `GHS ${total.toFixed(2)} — ${clientName}`);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2.5">
          <Receipt className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-sm font-semibold">GHS Invoice &amp; MoMo Receipt Maker</h2>
            <p className="text-xs text-gray-500">Create clean Ghanaian Cedi (₵) invoices &amp; receipts with Mobile Money details</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(["INVOICE", "RECEIPT"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setDocType(mode)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium ${
                docType === mode ? "bg-blue-600 text-white" : "bg-gray-100 dark:bg-white/10"
              }`}
            >
              {mode}
            </button>
          ))}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-3 print:hidden">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-gray-500 mb-1">Business Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-gray-500 mb-1">Client Name</label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-gray-500 mb-1">Reference No.</label>
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-gray-500 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-gray-500 mb-1">Business Address / TIN</label>
            <input
              type="text"
              value={businessContact}
              onChange={(e) => setBusinessContact(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] text-gray-500 mb-1">Mobile Money / Payment Details</label>
            <input
              type="text"
              value={momoDetails}
              onChange={(e) => setMomoDetails(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={includeVat}
              onChange={(e) => setIncludeVat(e.target.checked)}
            />
            <span>Include 15% VAT</span>
          </label>

          <div className="pt-2 border-t border-gray-100 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Line Items</span>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-medium"
              >
                <Plus className="w-3 h-3" /> Add Item
              </button>
            </div>
            {items.map((it) => (
              <div key={it.id} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="text"
                  value={it.description}
                  onChange={(e) => updateItem(it.id, { description: e.target.value })}
                  className="col-span-6 px-2 py-1.5 rounded border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={it.qty}
                  onChange={(e) => updateItem(it.id, { qty: Number(e.target.value) || 1 })}
                  className="col-span-2 px-2 py-1.5 rounded border border-gray-200 dark:border-white/15 bg-transparent text-xs text-center"
                />
                <input
                  type="number"
                  min={0}
                  value={it.unitPrice}
                  onChange={(e) => updateItem(it.id, { unitPrice: Number(e.target.value) || 0 })}
                  className="col-span-3 px-2 py-1.5 rounded border border-gray-200 dark:border-white/15 bg-transparent text-xs text-right"
                />
                <button
                  type="button"
                  onClick={() => items.length > 1 && setItems((p) => p.filter((x) => x.id !== it.id))}
                  className="col-span-1 text-gray-400 hover:text-red-500 flex justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Printable Invoice Preview */}
        <div className="lg:col-span-7 bg-white text-gray-900 rounded-2xl border border-gray-200 p-8 space-y-6 shadow-xs print:border-0 print:shadow-none">
          <div className="flex items-start justify-between gap-4 border-b pb-5">
            <div>
              <h1 className="text-2xl font-bold text-[#0A213F]">{businessName}</h1>
              <p className="text-xs text-gray-500 mt-1">{businessContact}</p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded-full bg-[#0A2E5C] text-white text-xs font-bold tracking-wider">
                {docType}
              </span>
              <div className="text-xs text-gray-600 mt-2 font-medium">{invoiceNo}</div>
              <div className="text-xs text-gray-500">{date}</div>
            </div>
          </div>

          <div className="text-xs">
            <div className="text-gray-400 uppercase tracking-wider text-[10px]">Billed To</div>
            <div className="text-sm font-semibold mt-0.5">{clientName}</div>
          </div>

          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2">Description</th>
                <th className="py-2 text-center">Qty</th>
                <th className="py-2 text-right">Unit (₵)</th>
                <th className="py-2 text-right">Amount (₵)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-gray-100">
                  <td className="py-2.5 font-medium">{it.description}</td>
                  <td className="py-2.5 text-center">{it.qty}</td>
                  <td className="py-2.5 text-right">{it.unitPrice.toFixed(2)}</td>
                  <td className="py-2.5 text-right font-semibold">
                    {(it.qty * it.unitPrice).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-60 space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>GHS {subtotal.toFixed(2)}</span>
              </div>
              {includeVat && (
                <div className="flex justify-between text-gray-600">
                  <span>VAT (15%)</span>
                  <span>GHS {tax.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#0A213F] border-t pt-2">
                <span>Total</span>
                <span>GHS {total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-gray-50 p-3.5 text-xs text-gray-700">
            <strong>Payment / MoMo:</strong> {momoDetails}
          </div>
        </div>
      </div>
    </div>
  );
}
