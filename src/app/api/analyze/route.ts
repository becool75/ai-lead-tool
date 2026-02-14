import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { companyName, websiteUrl, contactName, contactEmail } = await request.json();

  if (!companyName || !websiteUrl) {
    return NextResponse.json({ error: "Firmenname und Website-URL sind erforderlich." }, { status: 400 });
  }

  try {
    // Fetch website content
    let websiteContent = "";
    try {
      const res = await fetch(websiteUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; LeadAnalyzer/1.0)" },
        signal: AbortSignal.timeout(10000),
      });
      const html = await res.text();
      // Strip HTML tags and get text content
      websiteContent = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 3000);
    } catch {
      websiteContent = `Konnte Website nicht abrufen. Firmenname: ${companyName}, URL: ${websiteUrl}`;
    }

    // AI Analysis
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Du bist ein erfahrener Sales-Analyst. Analysiere die folgenden Website-Informationen eines Unternehmens und erstelle eine strukturierte Bewertung. Antworte ausschließlich als valides JSON mit genau diesen Feldern:
{
  "summary": "Zusammenfassung des Unternehmens in 2-3 Sätzen",
  "industry": "Branche (z.B. IT, E-Commerce, Handwerk, Gastronomie, etc.)",
  "company_size": "klein/mittel/groß (basierend auf Website-Eindruck)",
  "lead_score": Zahl von 1-10 (wie wahrscheinlich ist es dass dieses Unternehmen AI-Automatisierung braucht und kaufen würde),
  "outreach_message": "Personalisierte Outreach-Nachricht in 3-4 Sätzen. Beziehe dich konkret auf das Unternehmen und schlage eine spezifische AI-Lösung vor die ihnen helfen würde."
}`
        },
        {
          role: "user",
          content: `Firmenname: ${companyName}\nWebsite: ${websiteUrl}\nAnsprechpartner: ${contactName || "nicht bekannt"}\n\nWebsite-Inhalt:\n${websiteContent}`
        }
      ],
      temperature: 0.4,
      max_tokens: 800,
    });

    const aiResponse = completion.choices[0]?.message?.content || "{}";

    // Parse JSON - handle potential markdown wrapping
    let analysis;
    try {
      const cleaned = aiResponse.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      analysis = JSON.parse(cleaned);
    } catch {
      analysis = {
        summary: "Analyse konnte nicht verarbeitet werden.",
        industry: "Unbekannt",
        company_size: "unbekannt",
        lead_score: 5,
        outreach_message: "Keine Nachricht generiert.",
      };
    }

    // Save to Supabase
    const { data, error } = await supabase.from("leads").insert([{
      company_name: companyName,
      website_url: websiteUrl,
      contact_name: contactName || null,
      contact_email: contactEmail || null,
      summary: analysis.summary,
      industry: analysis.industry,
      company_size: analysis.company_size,
      lead_score: analysis.lead_score,
      outreach_message: analysis.outreach_message,
    }]).select().single();

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: "Fehler beim Speichern." }, { status: 500 });
    }

    return NextResponse.json({ lead: data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Analyze error:", msg);
    return NextResponse.json({ error: "Fehler bei der Analyse." }, { status: 500 });
  }
}
