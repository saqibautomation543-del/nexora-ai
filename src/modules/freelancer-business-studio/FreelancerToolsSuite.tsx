"use client";

import React, { useState } from "react";
import { jsPDF } from "jspdf";
import { Download, Plus, Trash2, AlertTriangle } from "lucide-react";
import { GlassCard } from "@/components/glass-cards/GlassCard";
import { downloadText, sanitizeFilename } from "@/utils/cn";
import { workspaceStorage } from "@/storage/workspace";

interface LineItem {
  description: string;
  qty: number;
  rate: number;
}

// 1. PROPOSAL GENERATOR (PDF)
export function ProposalGeneratorTool() {
  const [studio, setStudio] = useState("Nexora Digital Solutions");
  const [client, setClient] = useState("Acme Growth Co.");
  const [project, setProject] = useState("Full-Stack Web Platform & AI Automation");
  const [summary, setSummary] = useState(
    "We will design and deploy a fast, responsive web application integrated with practical automation workflows tailored to your team's daily operations."
  );
  const [deliverables, setDeliverables] = useState(
    "- Responsive UI/UX Design System\n- Core Web Application & Native Tools\n- SEO & Performance Optimization\n- Documentation & Handover Training"
  );
  const [timeline, setTimeline] = useState("4 Weeks (4 Weekly Milestones)");
  const [investment, setInvestment] = useState("USD 1,500");

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.setTextColor(124, 58, 237);
    doc.text(studio, 18, 22);
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    doc.text("PROJECT PROPOSAL", 18, 29);
    doc.setDrawColor(124, 58, 237);
    doc.line(18, 33, 192, 33);

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`Prepared For: ${client}`, 18, 43);
    doc.text(`Project: ${project}`, 18, 50);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 18, 57);

    doc.setFontSize(13);
    doc.setTextColor(37, 99, 235);
    doc.text("Executive Summary", 18, 70);
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    const sumLines = doc.splitTextToSize(summary, 174);
    doc.text(sumLines, 18, 77);

    let y = 84 + sumLines.length * 5.5;
    doc.setFontSize(13);
    doc.setTextColor(37, 99, 235);
    doc.text("Key Deliverables", 18, y);
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    const delLines = doc.splitTextToSize(deliverables, 174);
    doc.text(delLines, 18, y + 7);

    y += 14 + delLines.length * 5.5;
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`Estimated Timeline: ${timeline}`, 18, y);
    doc.setFontSize(14);
    doc.setTextColor(124, 58, 237);
    doc.text(`Total Investment: ${investment}`, 18, y + 10);

    doc.save(`${sanitizeFilename(project)}-proposal.pdf`);
    workspaceStorage.addHistory("proposal-generator", "Proposal Generator", `Exported proposal for ${client}`);
  };

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Your Business / Name</label><input value={studio} onChange={(e) => setStudio(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Client Name / Company</label><input value={client} onChange={(e) => setClient(e.target.value)} className="input-nexora" /></div>
        <div className="sm:col-span-2"><label className="block text-xs font-semibold mb-1">Project Title</label><input value={project} onChange={(e) => setProject(e.target.value)} className="input-nexora" /></div>
        <div className="sm:col-span-2"><label className="block text-xs font-semibold mb-1">Executive Summary</label><textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} className="input-nexora" /></div>
        <div className="sm:col-span-2"><label className="block text-xs font-semibold mb-1">Deliverables</label><textarea rows={4} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Timeline</label><input value={timeline} onChange={(e) => setTimeline(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Investment / Price</label><input value={investment} onChange={(e) => setInvestment(e.target.value)} className="input-nexora" /></div>
      </div>

      <button type="button" onClick={exportPdf} className="btn-nexora">
        <Download className="w-4 h-4" /> Download Proposal PDF
      </button>
    </GlassCard>
  );
}

// 2 & 3. SHARED ITEMIZED BILLING BUILDER (INVOICE & QUOTATION)
function BillingDocumentBuilder({ mode }: { mode: "INVOICE" | "QUOTATION" }) {
  const [docNumber, setDocNumber] = useState(mode === "INVOICE" ? "INV-2026-001" : "QT-2026-001");
  const [currency, setCurrency] = useState("PKR");
  const [fromName, setFromName] = useState("Saqib Khan — Nexora Studio");
  const [toName, setToName] = useState("Client Company");
  const [dateStr, setDateStr] = useState(new Date().toISOString().slice(0, 10));
  const [taxPct, setTaxPct] = useState(0);
  const [discountPct, setDiscountPct] = useState(0);
  const [notes, setNotes] = useState(
    mode === "INVOICE"
      ? "Thank you for your business! Payment due within 14 days."
      : "This quotation is valid for 15 days from the issue date."
  );
  const [items, setItems] = useState<LineItem[]>([
    { description: "Web Application Design & Development", qty: 1, rate: 50000 },
    { description: "AI Workflow Integration & Setup", qty: 1, rate: 25000 },
  ]);

  const subtotal = items.reduce((acc, it) => acc + it.qty * it.rate, 0);
  const discount = (subtotal * discountPct) / 100;
  const taxable = Math.max(0, subtotal - discount);
  const tax = (taxable * taxPct) / 100;
  const total = taxable + tax;

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.setTextColor(124, 58, 237);
    doc.text(mode, 18, 24);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Number: ${docNumber}   |   Date: ${dateStr}`, 18, 31);
    doc.line(18, 35, 192, 35);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`From: ${fromName}`, 18, 45);
    doc.text(`Bill To: ${toName}`, 18, 52);

    let y = 66;
    doc.setFillColor(245, 243, 255);
    doc.rect(18, y - 6, 174, 9, "F");
    doc.setFontSize(10);
    doc.text("Description", 20, y);
    doc.text("Qty", 125, y);
    doc.text("Rate", 145, y);
    doc.text("Amount", 170, y);

    y += 9;
    items.forEach((it) => {
      doc.text(it.description.slice(0, 52), 20, y);
      doc.text(String(it.qty), 125, y);
      doc.text(`${currency} ${it.rate.toLocaleString()}`, 145, y);
      doc.text(`${currency} ${(it.qty * it.rate).toLocaleString()}`, 170, y);
      y += 8;
    });

    y += 6;
    doc.line(120, y, 192, y);
    y += 8;
    doc.text(`Subtotal: ${currency} ${subtotal.toLocaleString()}`, 125, y);
    if (discountPct > 0) {
      y += 7;
      doc.text(`Discount (${discountPct}%): -${currency} ${discount.toLocaleString()}`, 125, y);
    }
    if (taxPct > 0) {
      y += 7;
      doc.text(`Tax (${taxPct}%): +${currency} ${tax.toLocaleString()}`, 125, y);
    }
    y += 9;
    doc.setFontSize(13);
    doc.setTextColor(124, 58, 237);
    doc.text(`Total: ${currency} ${total.toLocaleString()}`, 125, y);

    y += 16;
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(notes, 174), 18, y);

    doc.save(`${sanitizeFilename(docNumber)}.pdf`);
    workspaceStorage.addHistory(
      mode === "INVOICE" ? "invoice-generator" : "quotation-generator",
      mode === "INVOICE" ? "Invoice Generator" : "Quotation Generator",
      `Exported ${docNumber} (${currency} ${total.toLocaleString()})`
    );
  };

  return (
    <GlassCard className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div><label className="block text-xs font-semibold mb-1">{mode} #</label><input value={docNumber} onChange={(e) => setDocNumber(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Date</label><input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="input-nexora" /></div>
        <div>
          <label className="block text-xs font-semibold mb-1">Currency</label>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input-nexora">
            <option>PKR</option><option>USD</option><option>EUR</option><option>GBP</option><option>AED</option>
          </select>
        </div>
        <div><label className="block text-xs font-semibold mb-1">Tax (%) / Discount (%)</label>
          <div className="flex gap-2">
            <input type="number" min={0} max={50} value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value) || 0)} className="input-nexora" placeholder="Tax %" />
            <input type="number" min={0} max={90} value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value) || 0)} className="input-nexora" placeholder="Disc %" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-xs font-semibold mb-1">From (Your Business)</label><input value={fromName} onChange={(e) => setFromName(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">To (Client)</label><input value={toName} onChange={(e) => setToName(e.target.value)} className="input-nexora" /></div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold">Line Items</span>
          <button
            type="button"
            onClick={() => setItems([...items, { description: "New Service Item", qty: 1, rate: 0 }])}
            className="btn-glass !py-1 !px-2.5 !text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>
        {items.map((it, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 items-center">
            <input
              value={it.description}
              onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))}
              placeholder="Service description"
              className="input-nexora col-span-6"
            />
            <input
              type="number"
              min={1}
              value={it.qty}
              onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) || 1 } : x)))}
              className="input-nexora col-span-2"
            />
            <input
              type="number"
              min={0}
              value={it.rate}
              onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, rate: Number(e.target.value) || 0 } : x)))}
              className="input-nexora col-span-3"
            />
            <button
              type="button"
              onClick={() => setItems(items.filter((_, i) => i !== idx))}
              className="col-span-1 flex justify-center text-rose-500 hover:bg-rose-50 rounded-lg p-2"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">Notes / Terms</label>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="input-nexora" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-violet-50/70 dark:bg-slate-800/80 p-4 border border-violet-200/70 dark:border-slate-700">
        <div className="text-xs space-y-0.5">
          <p>Subtotal: <strong>{currency} {subtotal.toLocaleString()}</strong></p>
          <p className="text-base font-extrabold text-violet-700 dark:text-cyan-300">
            Grand Total: {currency} {total.toLocaleString()}
          </p>
        </div>
        <button type="button" onClick={exportPdf} className="btn-nexora">
          <Download className="w-4 h-4" /> Download {mode} PDF
        </button>
      </div>
    </GlassCard>
  );
}

export function InvoiceGeneratorTool() {
  return <BillingDocumentBuilder mode="INVOICE" />;
}

export function QuotationGeneratorTool() {
  return <BillingDocumentBuilder mode="QUOTATION" />;
}

// 4. CONTRACT TEMPLATE BUILDER
export function ContractBuilderTool() {
  const [provider, setProvider] = useState("Saqib Khan");
  const [client, setClient] = useState("Client Organization");
  const [scope, setScope] = useState("Design, development, and deployment of a responsive web platform.");
  const [fee, setFee] = useState("USD 1,200 (50% upfront, 50% upon delivery)");
  const [revisions, setRevisions] = useState("2 rounds of reasonable revisions included");

  const contractText = `FREELANCE SERVICE AGREEMENT (GENERAL TEMPLATE)

Date: ${new Date().toLocaleDateString()}
Service Provider: ${provider}
Client: ${client}

1. SCOPE OF WORK
${provider} agrees to perform the following services for ${client}:
${scope}

2. COMPENSATION & PAYMENT SCHEDULE
Total Fee: ${fee}

3. REVISIONS
${revisions}

4. INTELLECTUAL PROPERTY
Upon receipt of full final payment, ownership of the final agreed deliverables transfers to the Client.

5. CONFIDENTIALITY
Both parties agree to keep non-public business and technical information confidential.

6. SIGNATURES
Service Provider: ______________________    Date: ____________
Client Representative: _________________    Date: ____________`;

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(10.5);
    const lines = doc.splitTextToSize(contractText, 174);
    doc.text(lines, 18, 20);
    doc.save(`${sanitizeFilename(client)}-service-agreement.pdf`);
  };

  return (
    <GlassCard className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Notice:</strong> This is an editable general freelance template and does not constitute formal legal advice.
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Service Provider</label><input value={provider} onChange={(e) => setProvider(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Client</label><input value={client} onChange={(e) => setClient(e.target.value)} className="input-nexora" /></div>
        <div className="sm:col-span-2"><label className="block text-xs font-semibold mb-1">Scope of Work</label><textarea rows={2} value={scope} onChange={(e) => setScope(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Fee &amp; Payment Terms</label><input value={fee} onChange={(e) => setFee(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Revision Policy</label><input value={revisions} onChange={(e) => setRevisions(e.target.value)} className="input-nexora" /></div>
      </div>
      <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 text-xs font-mono">
        {contractText}
      </pre>
      <div className="flex gap-2">
        <button type="button" onClick={exportPdf} className="btn-nexora !text-xs"><Download className="w-4 h-4" /> Download PDF</button>
        <button type="button" onClick={() => downloadText(contractText, "contract-template.txt")} className="btn-glass !text-xs">Download .TXT</button>
      </div>
    </GlassCard>
  );
}

// 5. SERVICE PRICING CALCULATOR
export function ServicePricingCalculatorTool() {
  const [monthlyGoal, setMonthlyGoal] = useState(2000);
  const [expenses, setExpenses] = useState(300);
  const [taxPct, setTaxPct] = useState(15);
  const [billableHoursPerWeek, setBillableHoursPerWeek] = useState(25);
  const [projectHours, setProjectHours] = useState(20);

  const grossNeeded = (monthlyGoal + expenses) / Math.max(0.1, 1 - taxPct / 100);
  const monthlyHours = Math.max(1, billableHoursPerWeek * 4);
  const hourlyRate = grossNeeded / monthlyHours;
  const projectRate = hourlyRate * projectHours;

  return (
    <GlassCard className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Monthly Net Goal ($)</label><input type="number" value={monthlyGoal} onChange={(e) => setMonthlyGoal(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Monthly Overhead ($)</label><input type="number" value={expenses} onChange={(e) => setExpenses(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Tax Buffer (%)</label><input type="number" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Billable Hrs / Week</label><input type="number" value={billableHoursPerWeek} onChange={(e) => setBillableHoursPerWeek(Number(e.target.value) || 1)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Project Est. Hours</label><input type="number" value={projectHours} onChange={(e) => setProjectHours(Number(e.target.value) || 1)} className="input-nexora" /></div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="rounded-2xl bg-violet-50 dark:bg-slate-800 p-4 border border-violet-200/70 dark:border-slate-700">
          <p className="text-xs text-slate-500">Recommended Hourly Rate</p>
          <p className="font-display text-3xl font-extrabold text-violet-700 dark:text-cyan-300 mt-1">${hourlyRate.toFixed(2)}/hr</p>
        </div>
        <div className="rounded-2xl bg-blue-50 dark:bg-slate-800 p-4 border border-blue-200/70 dark:border-slate-700">
          <p className="text-xs text-slate-500">Estimated Project Quote ({projectHours} hrs)</p>
          <p className="font-display text-3xl font-extrabold text-blue-700 dark:text-blue-300 mt-1">${projectRate.toFixed(0)}</p>
        </div>
        <div className="rounded-2xl bg-emerald-50 dark:bg-slate-800 p-4 border border-emerald-200/70 dark:border-slate-700">
          <p className="text-xs text-slate-500">Monthly Gross Target</p>
          <p className="font-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">${grossNeeded.toFixed(0)}</p>
        </div>
      </div>
    </GlassCard>
  );
}

// 6. PROFIT MARGIN CALCULATOR
export function ProfitCalculatorTool() {
  const [revenue, setRevenue] = useState(1000);
  const [directCost, setDirectCost] = useState(350);
  const [fixedCost, setFixedCost] = useState(150);

  const grossProfit = revenue - directCost;
  const netProfit = revenue - directCost - fixedCost;
  const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;
  const markupPct = directCost > 0 ? (grossProfit / directCost) * 100 : 0;

  return (
    <GlassCard className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label className="block text-xs font-semibold mb-1">Selling Price / Revenue</label><input type="number" value={revenue} onChange={(e) => setRevenue(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Direct Cost (COGS / Labor)</label><input type="number" value={directCost} onChange={(e) => setDirectCost(Number(e.target.value) || 0)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Fixed Overhead / Tools</label><input type="number" value={fixedCost} onChange={(e) => setFixedCost(Number(e.target.value) || 0)} className="input-nexora" /></div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="rounded-xl bg-emerald-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Net Profit</p><p className="font-display text-2xl font-extrabold text-emerald-600">{netProfit.toLocaleString()}</p></div>
        <div className="rounded-xl bg-violet-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Net Margin</p><p className="font-display text-2xl font-extrabold text-violet-700 dark:text-cyan-300">{marginPct.toFixed(1)}%</p></div>
        <div className="rounded-xl bg-blue-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Markup</p><p className="font-display text-2xl font-extrabold text-blue-600">{markupPct.toFixed(1)}%</p></div>
        <div className="rounded-xl bg-cyan-50 dark:bg-slate-800 p-4"><p className="text-xs text-slate-500">Gross Profit</p><p className="font-display text-2xl font-extrabold text-cyan-700 dark:text-cyan-300">{grossProfit.toLocaleString()}</p></div>
      </div>
    </GlassCard>
  );
}

// 7. PORTFOLIO HTML BUILDER
export function PortfolioBuilderTool() {
  const [name, setName] = useState("Saqib Khan");
  const [headline, setHeadline] = useState("CEO, AI Automation Builder & Full-Stack Developer");
  const [bio, setBio] = useState(
    "I design and build intelligent web platforms, zero-cost productivity ecosystems, and practical AI automation tools."
  );
  const [skills, setSkills] = useState("Next.js, React, Python, FastAPI, AI Automation, UI/UX");
  const [email, setEmail] = useState("contact@example.com");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${name} — Portfolio</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0; background: #f5f3ff; color: #0f172a; line-height: 1.6; }
  .wrap { max-width: 780px; margin: 48px auto; padding: 36px; background: #fff; border-radius: 24px; box-shadow: 0 20px 50px rgba(15,23,42,0.08); }
  h1 { margin: 0; font-size: 2.2rem; background: linear-gradient(135deg,#2563eb,#7c3aed,#06b6d4); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  .role { font-weight: 600; color: #475569; margin-top: 6px; }
  .tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
  .tag { background: #ede9fe; color: #5b21b6; padding: 6px 12px; border-radius: 999px; font-size: 0.85rem; font-weight: 600; }
  .btn { display: inline-block; margin-top: 24px; padding: 12px 22px; background: #7c3aed; color: #fff; text-decoration: none; border-radius: 12px; font-weight: 600; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>${name}</h1>
    <div class="role">${headline}</div>
    <p>${bio}</p>
    <div class="tags">${skills
      .split(",")
      .map((s) => `<span class="tag">${s.trim()}</span>`)
      .join("")}</div>
    <a class="btn" href="mailto:${email}">Contact Me</a>
  </div>
</body>
</html>`;

  return (
    <GlassCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="block text-xs font-semibold mb-1">Full Name</label><input value={name} onChange={(e) => setName(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Headline / Role</label><input value={headline} onChange={(e) => setHeadline(e.target.value)} className="input-nexora" /></div>
        <div className="sm:col-span-2"><label className="block text-xs font-semibold mb-1">Short Bio</label><textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Skills (comma-separated)</label><input value={skills} onChange={(e) => setSkills(e.target.value)} className="input-nexora" /></div>
        <div><label className="block text-xs font-semibold mb-1">Contact Email</label><input value={email} onChange={(e) => setEmail(e.target.value)} className="input-nexora" /></div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <iframe title="Portfolio Live Preview" srcDoc={html} className="w-full h-72 bg-white" />
      </div>

      <button type="button" onClick={() => downloadText(html, `${sanitizeFilename(name)}-portfolio.html`, "text/html")} className="btn-nexora">
        <Download className="w-4 h-4" /> Download Standalone portfolio.html
      </button>
    </GlassCard>
  );
}
