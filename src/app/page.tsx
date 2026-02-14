"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface Lead {
  id: string;
  company_name: string;
  website_url: string;
  contact_name: string | null;
  contact_email: string | null;
  summary: string | null;
  industry: string | null;
  company_size: string | null;
  lead_score: number | null;
  outreach_message: string | null;
  status: string;
  created_at: string;
}

export default function Home() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    companyName: "",
    websiteUrl: "",
    contactName: "",
    contactEmail: "",
  });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    const { data } = await supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    setLeads(data || []);
  };

  const analyzeLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    const data = await res.json();
    if (data.lead) {
      setLeads([data.lead, ...leads]);
      setSelected(data.lead);
      setFormData({ companyName: "", websiteUrl: "", contactName: "", contactEmail: "" });
      setShowForm(false);
    }
    setLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("leads").update({ status }).eq("id", id);
    setLeads(leads.map((l) => (l.id === id ? { ...l, status } : l)));
    if (selected?.id === id) setSelected({ ...selected, status });
  };

  const deleteLead = async (id: string) => {
    await supabase.from("leads").delete().eq("id", id);
    setLeads(leads.filter((l) => l.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const scoreColor = (score: number | null) => {
    if (!score) return "text-slate-500";
    if (score >= 7) return "text-green-400";
    if (score >= 4) return "text-yellow-400";
    return "text-red-400";
  };

  const scoreBg = (score: number | null) => {
    if (!score) return "bg-slate-800";
    if (score >= 7) return "bg-green-500/10 border-green-500/30";
    if (score >= 4) return "bg-yellow-500/10 border-yellow-500/30";
    return "bg-red-500/10 border-red-500/30";
  };

  const statusColors: Record<string, string> = {
    new: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    contacted: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
    qualified: "bg-green-500/10 text-green-400 border-green-500/30",
    lost: "bg-red-500/10 text-red-400 border-red-500/30",
  };

  const stats = {
    total: leads.length,
    hot: leads.filter((l) => (l.lead_score || 0) >= 7).length,
    avgScore: leads.length > 0 ? Math.round(leads.reduce((s, l) => s + (l.lead_score || 0), 0) / leads.length) : 0,
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <div className="border-b border-slate-800 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <h1 className="text-xl font-bold">AI Lead Qualifier</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium transition-colors hover:bg-blue-500"
          >
            + Neuer Lead
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-6">
        {/* Stats */}
        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="text-2xl font-bold text-blue-400">{stats.total}</div>
            <div className="text-sm text-slate-500">Leads gesamt</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="text-2xl font-bold text-green-400">{stats.hot}</div>
            <div className="text-sm text-slate-500">Hot Leads (Score 7+)</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="text-2xl font-bold text-purple-400">{stats.avgScore}/10</div>
            <div className="text-sm text-slate-500">Durchschnittlicher Score</div>
          </div>
        </div>

        {/* Add Lead Form */}
        {showForm && (
          <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="mb-4 text-lg font-semibold">Lead analysieren</h2>
            <form onSubmit={analyzeLead} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm text-slate-400">Firmenname *</label>
                  <input
                    type="text"
                    required
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    placeholder="Mustermann GmbH"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-slate-400">Website-URL *</label>
                  <input
                    type="url"
                    required
                    value={formData.websiteUrl}
                    onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    placeholder="https://mustermann.de"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-slate-400">Ansprechpartner</label>
                  <input
                    type="text"
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    placeholder="Max Mustermann"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-slate-400">E-Mail</label>
                  <input
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    placeholder="max@mustermann.de"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-blue-600 px-6 py-2.5 font-medium transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    AI analysiert Website...
                  </span>
                ) : "Lead analysieren"}
              </button>
            </form>
          </div>
        )}

        {/* Main Content */}
        {leads.length === 0 && !showForm ? (
          <div className="py-20 text-center text-slate-500">
            Noch keine Leads. Klicke auf &quot;+ Neuer Lead&quot; um den ersten zu analysieren.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Lead List */}
            <div className="lg:col-span-1">
              <h2 className="mb-3 text-sm font-medium text-slate-400">Alle Leads</h2>
              <div className="space-y-2">
                {leads.map((lead) => (
                  <button
                    key={lead.id}
                    onClick={() => setSelected(lead)}
                    className={`w-full rounded-lg border p-3 text-left transition-all ${
                      selected?.id === lead.id
                        ? "border-blue-500 bg-blue-500/10"
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{lead.company_name}</span>
                      <span className={`text-lg font-bold ${scoreColor(lead.lead_score)}`}>
                        {lead.lead_score || "?"}
                      </span>
                    </div>
                    <div className="mt-1 text-sm text-slate-500">{lead.industry || "Analysiert..."}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-xs ${statusColors[lead.status] || ""}`}>
                        {lead.status}
                      </span>
                      <span className="text-xs text-slate-600">{lead.company_size}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Detail View */}
            <div className="lg:col-span-2">
              {selected ? (
                <div className="space-y-4">
                  {/* Header */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-2xl font-bold">{selected.company_name}</h2>
                        <a href={selected.website_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-400 hover:underline">
                          {selected.website_url}
                        </a>
                        {selected.contact_name && (
                          <div className="mt-1 text-slate-400">{selected.contact_name} {selected.contact_email && `(${selected.contact_email})`}</div>
                        )}
                      </div>
                      <div className={`rounded-xl border p-4 text-center ${scoreBg(selected.lead_score)}`}>
                        <div className={`text-3xl font-bold ${scoreColor(selected.lead_score)}`}>
                          {selected.lead_score || "?"}
                        </div>
                        <div className="text-xs text-slate-400">Score</div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">
                        {selected.industry || "—"}
                      </span>
                      <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">
                        {selected.company_size || "—"}
                      </span>
                      <span className={`rounded-full border px-3 py-1 text-sm ${statusColors[selected.status] || ""}`}>
                        {selected.status}
                      </span>
                    </div>

                    {/* Status Buttons */}
                    <div className="mt-4 flex gap-2">
                      {["new", "contacted", "qualified", "lost"].map((s) => (
                        <button
                          key={s}
                          onClick={() => updateStatus(selected.id, s)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                            selected.status === s
                              ? "bg-blue-600 text-white"
                              : "border border-slate-700 text-slate-400 hover:border-slate-500"
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                      <button
                        onClick={() => deleteLead(selected.id)}
                        className="ml-auto rounded-lg border border-red-800 px-3 py-1.5 text-xs text-red-400 transition-colors hover:bg-red-900/30"
                      >
                        Löschen
                      </button>
                    </div>
                  </div>

                  {/* Summary */}
                  {selected.summary && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                      <h3 className="mb-2 text-sm font-medium text-slate-400">AI-Zusammenfassung</h3>
                      <p className="leading-relaxed text-slate-300">{selected.summary}</p>
                    </div>
                  )}

                  {/* Outreach Message */}
                  {selected.outreach_message && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="text-sm font-medium text-slate-400">Outreach-Nachricht</h3>
                        <button
                          onClick={() => navigator.clipboard.writeText(selected.outreach_message || "")}
                          className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-400 transition-colors hover:border-slate-500"
                        >
                          Kopieren
                        </button>
                      </div>
                      <p className="leading-relaxed text-slate-300 whitespace-pre-wrap">{selected.outreach_message}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-800 text-slate-600">
                  Wähle einen Lead aus der Liste
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
