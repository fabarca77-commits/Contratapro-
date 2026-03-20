"use client";
import { useState, useRef, useCallback } from "react";

/* ─── TOKENS ─────────────────────────────────────────────────────────────── */
const T = {
  naranja: "#D9530F", naranjaGlow: "#F4784A", azul: "#1E4D8C",
  fondo: "#F5F2EE", blanco: "#FFFFFF", hueso: "#F0EDE8",
  gris1: "#E4DED6", gris2: "#C8C0B4", gris3: "#8E8880", gris4: "#4A4540",
  texto: "#1E1A16", verde: "#25D366",
  ff: "'Fraunces', Georgia, serif", fb: "'Outfit', system-ui, sans-serif",
};

/* ─── MATERIALES ─────────────────────────────────────────────────────────── */
const MATERIALES: Record<string, { id: string; nombre: string; color: string; precio?: number }[]> = {
  piso: [
    { id: "p1", nombre: "Porcelanato Gris",  color: "#B8B4AE", precio: 18000 },
    { id: "p2", nombre: "Madera Clara",       color: "#D4B896", precio: 22000 },
    { id: "p3", nombre: "Cemento Pulido",     color: "#9E9A94", precio: 15000 },
    { id: "p4", nombre: "Mármol Blanco",      color: "#E8E4E0", precio: 35000 },
    { id: "p5", nombre: "Madera Oscura",      color: "#6B4C32", precio: 28000 },
    { id: "p6", nombre: "Porc. Negro",        color: "#2A2A2A", precio: 20000 },
  ],
  muro: [
    { id: "m1", nombre: "Blanco Mate",        color: "#F4F0EC", precio: 4500 },
    { id: "m2", nombre: "Gris Perla",         color: "#D0CCCA", precio: 4500 },
    { id: "m3", nombre: "Ladrillo Visto",     color: "#C47A5A", precio: 28000 },
    { id: "m4", nombre: "Azulejo Artesanal",  color: "#7EB8C4", precio: 32000 },
    { id: "m5", nombre: "Microcemento",       color: "#A0A09A", precio: 22000 },
    { id: "m6", nombre: "Paneles Madera",     color: "#B89070", precio: 45000 },
  ],
  techo: [
    { id: "t1", nombre: "Blanco Liso",        color: "#F8F6F4", precio: 3500 },
    { id: "t2", nombre: "Drywall Text.",      color: "#ECEAE6", precio: 6000 },
    { id: "t3", nombre: "Madera Natural",     color: "#C8A07A", precio: 38000 },
    { id: "t4", nombre: "Negro Mate",         color: "#1A1A1A", precio: 5000 },
  ],
  acento: [
    { id: "a1", nombre: "Metal Negro",        color: "#1C1C1C" },
    { id: "a2", nombre: "Bronce Envej.",      color: "#8B6914" },
    { id: "a3", nombre: "Acero Inox",         color: "#C0C0C0" },
    { id: "a4", nombre: "Cobre",              color: "#B87333" },
    { id: "a5", nombre: "Blanco Puro",        color: "#FFFFFF" },
  ],
};

const PRESETS = [
  { id: "moderno",    label: "Moderno",    piso: "p1", muro: "m1", techo: "t1", acento: "a1" },
  { id: "nordico",    label: "Nórdico",    piso: "p2", muro: "m1", techo: "t3", acento: "a3" },
  { id: "industrial", label: "Industrial", piso: "p3", muro: "m3", techo: "t2", acento: "a1" },
  { id: "lujoso",     label: "Lujo",       piso: "p4", muro: "m5", techo: "t1", acento: "a2" },
  { id: "oscuro",     label: "Dark",       piso: "p6", muro: "m5", techo: "t4", acento: "a1" },
  { id: "artesanal",  label: "Artesanal",  piso: "p2", muro: "m4", techo: "t3", acento: "a4" },
];

const fmt = (n: number) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);

/* ─── API ─────────────────────────────────────────────────────────────────── */
async function llamarClaude({ system, userContent, maxTokens = 1500 }: {
  system: string; userContent: any; maxTokens?: number;
}) {
  const r = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system, maxTokens,
      messages: [{ role: "user", content: userContent }],
    }),
  });
  const d = await r.json();
  return d.content?.map((b: any) => b.text || "").join("") || "";
}

type SelMat = { piso: string; muro: string; techo: string; acento: string };

/* ─── COMPONENTE PRINCIPAL ───────────────────────────────────────────────── */
export default function ContrataPro() {
  const [fase, setFase]           = useState<"upload" | "preview" | "analizando" | "render">("upload");
  const [fotoB64, setFotoB64]     = useState<string | null>(null);
  const [fotoMime, setFotoMime]   = useState("image/jpeg");
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [analisis, setAnalisis]   = useState<any>(null);
  const [render, setRender]       = useState<any>(null);
  const [cargando, setCargando]   = useState(false);
  const [msg, setMsg]             = useState("");
  const [selMat, setSelMat]       = useState<SelMat>({ piso: "p1", muro: "m1", techo: "t1", acento: "a1" });
  const [tab, setTab]             = useState("piso");
  const [antes, setAntes]         = useState(false);
  const [error, setError]         = useState<string | null>(null);

  const PM = (k: string) => MATERIALES[k]?.find(x => x.id === selMat[k as keyof SelMat]);
  const piso = PM("piso"), muro = PM("muro"), techo = PM("techo"), acento = PM("acento");

  const costoMat = () => {
    const m2 = analisis?.m2_est || 12;
    return (piso?.precio || 0) * m2 + (muro?.precio || 0) * m2 * 2.5 + (techo?.precio || 0) * m2;
  };

  /* ── Cargar foto desde cámara/galería ── */
  const cargarFoto = useCallback((file: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    setFotoMime(file.type);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setFotoPreview(result);
      setFotoB64(result.split(",")[1]);
      setFase("preview");
    };
    reader.readAsDataURL(file);
  }, []);

  /* ── Generar render ── */
  const genRender = useCallback(async (anal: any, mat: SelMat) => {
    if (!anal) return;
    setCargando(true); setMsg("Generando visualización del diseño…");
    try {
      const pN = MATERIALES.piso.find(x => x.id === mat.piso)?.nombre || "";
      const mN = MATERIALES.muro.find(x => x.id === mat.muro)?.nombre || "";
      const tN = MATERIALES.techo.find(x => x.id === mat.techo)?.nombre || "";
      const aN = MATERIALES.acento.find(x => x.id === mat.acento)?.nombre || "";
      const txt = await llamarClaude({
        maxTokens: 1600,
        system: `Arquitecto de interiores y visualizador 3D experto en Chile. SOLO JSON sin backticks:
{"titulo":"nombre diseño 4-6 palabras","descripcion_visual":"descripción inmersiva 3 oraciones muy visual del espacio remodelado, luz texturas sensaciones","piso_render":"cómo se ve el piso","muro_render":"cómo se ven los muros","techo_render":"cómo se ve el techo","ambiente":"iluminación y sensación general","destacados":["detalle1","detalle2","detalle3"],"estilo_resumen":"frase que resume el estilo"}`,
        userContent: `Render para ${anal.tipo} (${anal.nombre}), ${anal.m2_est}m². Materiales: Piso=${pN}, Muros=${mN}, Techo=${tN}, Acentos=${aN}. Estado actual: ${anal.estado}.`,
      });
      setRender(JSON.parse(txt.replace(/```json|```/g, "").trim()));
    } catch (e) {
      setError("Error al generar la visualización.");
    } finally {
      setCargando(false);
    }
  }, []);

  /* ── Analizar foto ── */
  const analizar = useCallback(async () => {
    if (!fotoB64) return;
    setCargando(true); setError(null); setMsg("Analizando el espacio con IA…");
    setFase("analizando");
    try {
      const txt = await llamarClaude({
        system: `Arquitecto experto en remodelaciones chilenas. SOLO JSON sin backticks:
{"tipo":"bano|cocina|living|dormitorio|ampliacion|fachada|terraza|oficina","nombre":"nombre descriptivo 3-5 palabras","estado":"estado actual 1 oración","m2_est":número,"potencial":"potencial de remodelación 1 oración"}`,
        userContent: [
          { type: "image", source: { type: "base64", media_type: fotoMime, data: fotoB64 } },
          { type: "text", text: "Analiza este espacio para una propuesta de remodelación en Chile." },
        ],
      });
      const parsed = JSON.parse(txt.replace(/```json|```/g, "").trim());
      setAnalisis(parsed);
      const m0: SelMat = { piso: "p1", muro: "m1", techo: "t1", acento: "a1" };
      setSelMat(m0);
      await genRender(parsed, m0);
      setFase("render");
    } catch (e) {
      setError("No se pudo analizar la imagen. Intenta con otra foto más clara.");
      setFase("preview");
    } finally {
      setCargando(false);
    }
  }, [fotoB64, fotoMime, genRender]);

  const cambiarMat = useCallback(async (tipo: string, id: string) => {
    const n = { ...selMat, [tipo]: id };
    setSelMat(n);
    await genRender(analisis, n);
  }, [selMat, analisis, genRender]);

  const aplicarPreset = useCallback(async (p: typeof PRESETS[0]) => {
    const n: SelMat = { piso: p.piso, muro: p.muro, techo: p.techo, acento: p.acento };
    setSelMat(n);
    await genRender(analisis, n);
  }, [analisis, genRender]);

  /* ══════════════════════════════════════
     UPLOAD — cámara real + galería
  ══════════════════════════════════════ */
  if (fase === "upload") return (
    <main style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: T.fondo, fontFamily: T.fb, paddingBottom: 40 }}>
      <div style={{ background: T.azul, padding: "20px 20px 18px", textAlign: "center" }}>
        <div style={{ fontFamily: T.ff, fontSize: 22, fontWeight: 700, color: "#fff" }}>⚡ ContrataPro</div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", marginTop: 4 }}>Visualizador de remodelación con IA</div>
      </div>

      {/* Hero */}
      <div style={{ margin: "20px 20px 0", borderRadius: 24, background: T.azul, position: "relative", overflow: "hidden", padding: "40px 24px 36px", textAlign: "center" }}>
        <div style={{ position: "absolute", width: 260, height: 260, borderRadius: "50%", background: `radial-gradient(circle,${T.naranjaGlow}44 0%,transparent 70%)`, top: -60, right: -40, pointerEvents: "none" }} />
        <div style={{ fontSize: 52, marginBottom: 16 }}>📸</div>
        <h1 style={{ fontFamily: T.ff, fontSize: 26, fontWeight: 700, color: "#fff", margin: "0 0 12px", letterSpacing: "-0.5px", lineHeight: 1.2 }}>
          Muéstrame el espacio
        </h1>
        <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 14, margin: "0 0 28px", lineHeight: 1.5 }}>
          Toma una foto o sube una imagen — la IA analiza y genera un render con los materiales que elijas
        </p>

        {/* Botones con input nativo */}
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          {/* Cámara — abre cámara trasera en móvil */}
          <label style={{ display: "flex", alignItems: "center", gap: 8, background: T.naranja, color: "#fff", borderRadius: 14, padding: "14px 22px", fontSize: 15, fontFamily: T.fb, fontWeight: 600, cursor: "pointer" }}>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: "none" }}
              onChange={e => e.target.files?.[0] && cargarFoto(e.target.files[0])}
            />
            📷 Tomar foto
          </label>

          {/* Galería */}
          <label style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.15)", color: "#fff", border: "2px solid rgba(255,255,255,0.3)", borderRadius: 14, padding: "14px 22px", fontSize: 15, fontFamily: T.fb, fontWeight: 600, cursor: "pointer" }}>
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={e => e.target.files?.[0] && cargarFoto(e.target.files[0])}
            />
            🖼️ Galería
          </label>
        </div>
        <p style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, margin: "14px 0 0" }}>JPG · PNG · HEIC · WebP</p>
      </div>

      <div style={{ padding: "20px 20px 0" }}>
        <p style={{ fontSize: 11, color: T.gris3, textTransform: "uppercase", letterSpacing: 1, margin: "0 0 10px" }}>Funciona con</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {["🚿 Baño", "🍳 Cocina", "🛋️ Living", "🏠 Fachada", "🛏️ Dormitorio", "🌿 Terraza"].map(e => (
            <span key={e} style={{ background: T.blanco, border: `1px solid ${T.gris1}`, borderRadius: 20, padding: "5px 12px", fontSize: 13, color: T.gris4 }}>{e}</span>
          ))}
        </div>
      </div>
    </main>
  );

  /* ══════════════════════════════════════
     PREVIEW — foto cargada
  ══════════════════════════════════════ */
  if (fase === "preview") return (
    <main style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: T.fondo, fontFamily: T.fb, paddingBottom: 40 }}>
      <div style={{ background: T.blanco, padding: "14px 20px", borderBottom: `1px solid ${T.gris1}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button onClick={() => setFase("upload")} style={{ background: "none", border: "none", color: T.azul, fontSize: 14, fontFamily: T.fb, cursor: "pointer", padding: 0 }}>← Volver</button>
        <span style={{ fontFamily: T.ff, fontSize: 18, fontWeight: 700, color: T.azul }}>⚡ ContrataPro</span>
        <div style={{ width: 60 }} />
      </div>

      <div style={{ position: "relative", margin: "16px 20px 0" }}>
        {fotoPreview && <img src={fotoPreview} alt="" style={{ width: "100%", borderRadius: 20, display: "block", maxHeight: 340, objectFit: "cover" }} />}
        <div style={{ position: "absolute", top: 12, left: 12, background: "rgba(0,0,0,0.6)", color: "#fff", borderRadius: 20, padding: "4px 12px", fontSize: 12 }}>📍 Foto lista</div>
      </div>

      <div style={{ padding: "16px 20px 0" }}>
        <h2 style={{ fontFamily: T.ff, fontSize: 22, fontWeight: 700, color: T.texto, margin: "0 0 8px" }}>¿Listo para analizar?</h2>
        <p style={{ color: T.gris4, fontSize: 14, lineHeight: 1.5, margin: 0 }}>
          La IA detectará el espacio y generará una visualización con los materiales de tu elección.
        </p>
      </div>

      {error && <div style={{ margin: "12px 20px 0", background: "#FEE2E2", borderRadius: 12, padding: "12px 16px", fontSize: 14, color: "#DC2626" }}>{error}</div>}

      <div style={{ padding: "16px 20px 0", display: "flex", flexDirection: "column", gap: 10 }}>
        <button onClick={analizar} style={{ background: `linear-gradient(135deg,${T.naranja},${T.naranjaGlow})`, color: "#fff", border: "none", borderRadius: 16, padding: "18px 0", fontSize: 17, fontFamily: T.fb, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: `0 6px 20px ${T.naranja}50` }}>
          ✨ Analizar y generar render
        </button>
        <label style={{ background: T.hueso, color: T.texto, border: "none", borderRadius: 16, padding: "15px 0", fontSize: 15, fontFamily: T.fb, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => e.target.files?.[0] && cargarFoto(e.target.files[0])} />
          📷 Cambiar foto
        </label>
      </div>
    </main>
  );

  /* ══════════════════════════════════════
     ANALIZANDO
  ══════════════════════════════════════ */
  if (fase === "analizando") return (
    <main style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: T.fondo, fontFamily: T.fb }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      <div style={{ background: T.azul, padding: "20px", textAlign: "center" }}>
        <div style={{ fontFamily: T.ff, fontSize: 22, fontWeight: 700, color: "#fff" }}>⚡ ContrataPro</div>
      </div>

      {fotoPreview && (
        <div style={{ position: "relative", margin: "16px 20px 0", borderRadius: 20, overflow: "hidden", height: 200 }}>
          <img src={fotoPreview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.5)" }} />
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 40, display: "inline-block", animation: "spin 1.5s linear infinite" }}>🔍</span>
          </div>
        </div>
      )}

      <div style={{ margin: "16px 20px 0", background: T.blanco, borderRadius: 20, padding: "24px", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[["🔍", "Detectando tipo de espacio"], ["📐", "Estimando superficie y elementos"], ["🎨", "Generando propuesta visual"], ["✨", "Aplicando materiales iniciales"]].map(([ic, tx], i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: T.fondo, borderRadius: 12 }}>
              <span style={{ fontSize: 20, display: "inline-block", animation: i === 0 ? "spin 1.5s linear infinite" : "none" }}>{ic}</span>
              <span style={{ fontSize: 13, color: T.gris4, fontWeight: 500 }}>{tx}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, background: `${T.azul}12`, borderRadius: 12, padding: "12px", color: T.azul, fontSize: 13, fontWeight: 600, textAlign: "center" }}>{msg}</div>
      </div>
    </main>
  );

  /* ══════════════════════════════════════
     RENDER + MATERIALES
  ══════════════════════════════════════ */
  if (fase === "render") return (
    <main style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: T.fondo, fontFamily: T.fb, paddingBottom: 40 }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>

      {/* Header */}
      <div style={{ background: T.blanco, padding: "14px 20px", borderBottom: `1px solid ${T.gris1}`, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 30 }}>
        <button onClick={() => setFase("upload")} style={{ background: "none", border: "none", color: T.azul, fontSize: 14, fontFamily: T.fb, cursor: "pointer", padding: 0 }}>← Nueva foto</button>
        <span style={{ fontFamily: T.ff, fontSize: 16, fontWeight: 700, color: T.texto }}>{analisis?.nombre}</span>
        <span style={{ fontSize: 12, color: T.gris3, fontWeight: 600 }}>{analisis?.m2_est} m²</span>
      </div>

      {/* Toggle */}
      <div style={{ display: "flex", margin: "16px 20px 0", background: T.gris1, borderRadius: 14, padding: 4, gap: 4 }}>
        {["Antes", "Propuesta IA"].map((l, i) => {
          const act = i === 0 ? antes : !antes;
          return (
            <button key={l} onClick={() => setAntes(i === 0)} style={{ flex: 1, border: "none", borderRadius: 10, padding: "11px 0", fontSize: 14, fontFamily: T.fb, fontWeight: 600, cursor: "pointer", background: act ? T.blanco : "transparent", color: act ? T.texto : T.gris3, boxShadow: act ? "0 2px 8px rgba(0,0,0,0.1)" : "none", transition: "all 0.2s" }}>
              {l}
            </button>
          );
        })}
      </div>

      {antes ? (
        /* ANTES */
        <div style={{ padding: "12px 20px 0", animation: "fadeUp 0.25s ease" }}>
          {fotoPreview && <img src={fotoPreview} alt="" style={{ width: "100%", borderRadius: 20, display: "block", maxHeight: 300, objectFit: "cover" }} />}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {[["📐", `${analisis?.m2_est} m²`, "Superficie"], ["🔍", analisis?.estado?.slice(0, 40) + "…", "Estado"], ["💡", analisis?.potencial?.slice(0, 40) + "…", "Potencial"]].map(([ic, vl, lb]) => (
              <div key={lb as string} style={{ background: T.blanco, borderRadius: 14, padding: "12px", flex: 1, border: `1px solid ${T.gris1}` }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{ic}</div>
                <div style={{ fontSize: 9, color: T.gris3, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 3 }}>{lb}</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: T.texto, lineHeight: 1.35 }}>{vl}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* PROPUESTA */
        <div style={{ padding: "12px 20px 0", position: "relative", animation: "fadeUp 0.25s ease" }}>
          {render ? (
            <>
              {/* Render visual */}
              <div style={{ position: "relative", borderRadius: 20, overflow: "hidden", minHeight: 300 }}>
                {fotoPreview && <img src={fotoPreview} alt="" style={{ width: "100%", display: "block", maxHeight: 300, objectFit: "cover", filter: "brightness(0.28) saturate(0.2)" }} />}
                <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg,${techo?.color}AA 0%,${muro?.color}BB 35%,${muro?.color}88 60%,${piso?.color}CC 82%,${piso?.color}FF 100%)` }} />
                <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 60% 25%,rgba(255,255,255,0.2) 0%,transparent 60%)" }} />
                <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 20% 75%,${acento?.color}44 0%,transparent 50%)` }} />
                <div style={{ position: "absolute", inset: 0, padding: "24px 20px", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                  <div style={{ fontFamily: T.ff, fontSize: 21, fontWeight: 700, color: "#fff", letterSpacing: "-0.3px", marginBottom: 4, textShadow: "0 2px 12px rgba(0,0,0,0.5)" }}>{render.titulo}</div>
                  <div style={{ fontSize: 11, color: T.naranjaGlow, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 10 }}>{render.estilo_resumen}</div>
                  <div style={{ fontSize: 13, color: "rgba(255,255,255,0.88)", lineHeight: 1.55, marginBottom: 12, textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>{render.descripcion_visual}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    {render.destacados?.map((d: string, i: number) => (
                      <div key={i} style={{ fontSize: 12, color: "rgba(255,255,255,0.72)", display: "flex", gap: 7 }}>
                        <span style={{ color: T.naranjaGlow, flexShrink: 0 }}>✦</span>{d}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Barra materiales */}
              <div style={{ background: T.texto, borderRadius: "0 0 20px 20px", padding: "10px 14px", display: "flex", marginTop: -4 }}>
                {[["Piso", piso], ["Muro", muro], ["Techo", techo], ["Acento", acento]].map(([lb, m]: any) => (
                  <div key={lb} style={{ flex: 1, display: "flex", alignItems: "center", gap: 7 }}>
                    <div style={{ width: 12, height: 12, borderRadius: 6, background: m?.color || "#ccc", border: "1px solid rgba(255,255,255,0.2)", flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: 9, color: "rgba(255,255,255,0.38)", textTransform: "uppercase", letterSpacing: 0.5 }}>{lb}</div>
                      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.85)", fontWeight: 600, lineHeight: 1.2 }}>{m?.nombre}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cards zona */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
                {[["Piso", render.piso_render, piso?.color], ["Muros", render.muro_render, muro?.color], ["Techo", render.techo_render, techo?.color], ["Ambiente", render.ambiente, acento?.color]].map(([t, d, c]: any) => (
                  <div key={t} style={{ background: T.blanco, borderRadius: 12, padding: "12px 14px", borderLeft: `3px solid ${c || T.gris2}` }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: T.gris3, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>{t}</div>
                    <div style={{ fontSize: 13, color: T.gris4, lineHeight: 1.45 }}>{d}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ background: T.blanco, borderRadius: 20, padding: 40, textAlign: "center" }}>
              <span style={{ fontSize: 40, display: "inline-block", animation: "spin 1s linear infinite" }}>🎨</span>
              <p style={{ color: T.gris3, marginTop: 12 }}>Generando visualización…</p>
            </div>
          )}

          {/* Overlay regenerando */}
          {cargando && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(30,26,22,0.78)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, zIndex: 50 }}>
              <span style={{ fontSize: 44, display: "inline-block", animation: "spin 1s linear infinite" }}>🎨</span>
              <div style={{ color: "#fff", fontWeight: 700, fontFamily: T.fb, fontSize: 16 }}>{msg}</div>
              <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13 }}>Regenerando con nuevos materiales…</div>
            </div>
          )}
        </div>
      )}

      {error && <div style={{ margin: "12px 20px 0", background: "#FEE2E2", borderRadius: 12, padding: "12px 16px", fontSize: 14, color: "#DC2626" }}>{error}</div>}

      {/* Presets */}
      <div style={{ padding: "20px 20px 0" }}>
        <h3 style={{ fontFamily: T.ff, fontSize: 16, fontWeight: 700, color: T.texto, margin: "0 0 12px" }}>Cambiar estilo</h3>
        <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
          {PRESETS.map(p => {
            const pc = MATERIALES.piso.find(x => x.id === p.piso)?.color || "#ccc";
            const mc = MATERIALES.muro.find(x => x.id === p.muro)?.color || "#ccc";
            const act = selMat.piso === p.piso && selMat.muro === p.muro;
            return (
              <button key={p.id} onClick={() => aplicarPreset(p)} style={{ flexShrink: 0, background: act ? `${T.naranja}12` : T.blanco, border: `2px solid ${act ? T.naranja : T.gris1}`, borderRadius: 14, padding: "10px 14px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 7, minWidth: 72 }}>
                <div style={{ width: 44, height: 28, borderRadius: 8, background: `linear-gradient(135deg,${pc} 50%,${mc} 50%)` }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: act ? T.naranja : T.texto }}>{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Materiales */}
      <div style={{ padding: "20px 20px 0" }}>
        <h3 style={{ fontFamily: T.ff, fontSize: 16, fontWeight: 700, color: T.texto, margin: "0 0 12px" }}>Materiales</h3>
        <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
          {["piso", "muro", "techo", "acento"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, border: `2px solid ${tab === t ? T.azul : T.gris1}`, borderRadius: 10, padding: "9px 0", fontSize: 12, fontFamily: T.fb, fontWeight: 600, cursor: "pointer", background: tab === t ? `${T.azul}0D` : T.blanco, color: tab === t ? T.azul : T.gris3, textTransform: "capitalize", transition: "all 0.15s" }}>
              {t}
            </button>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {MATERIALES[tab].map(mat => {
            const sel = selMat[tab as keyof SelMat] === mat.id;
            return (
              <button key={mat.id} onClick={() => cambiarMat(tab, mat.id)} style={{ background: sel ? `${T.naranja}0D` : T.blanco, border: `2px solid ${sel ? T.naranja : T.gris1}`, borderRadius: 14, padding: "12px 10px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 7, transition: "all 0.15s" }}>
                <div style={{ width: 44, height: 28, borderRadius: 10, background: mat.color, border: `${sel ? 2 : 1}px solid ${sel ? T.naranja : "rgba(0,0,0,0.08)"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {sel && <span style={{ fontSize: 13, color: T.naranja, fontWeight: 700 }}>✓</span>}
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: sel ? T.naranja : T.texto, textAlign: "center", lineHeight: 1.3 }}>{mat.nombre}</span>
                {mat.precio && mat.precio > 0 && <span style={{ fontSize: 10, color: T.gris3 }}>{fmt(mat.precio)}/m²</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Costo */}
      <div style={{ padding: "20px 20px 0" }}>
        <div style={{ background: T.azul, borderRadius: 18, padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.65)" }}>Materiales estimados</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>{analisis?.m2_est} m² · sin mano de obra</div>
          </div>
          <div style={{ fontFamily: T.ff, fontSize: 24, fontWeight: 700, color: "#fff" }}>{fmt(costoMat())}</div>
        </div>
      </div>

      {/* WhatsApp */}
      <div style={{ padding: "16px 20px 0", display: "flex", flexDirection: "column", gap: 10 }}>
        <button onClick={() => {
          const mts = [`Piso: ${piso?.nombre}`, `Muros: ${muro?.nombre}`, `Techo: ${techo?.nombre}`, `Acentos: ${acento?.nombre}`].join("\n");
          const m = `🏗️ *PROPUESTA CONTRATAPRO*\n\n*Espacio:* ${analisis?.nombre}\n*Superficie:* ${analisis?.m2_est} m²\n\n✨ *Diseño:* ${render?.titulo || ""}\n${render?.estilo_resumen || ""}\n\n${render?.descripcion_visual || ""}\n\n*Materiales:*\n${mts}\n\n💰 *Materiales est.:* ${fmt(costoMat())}\n\n_Generado con ContrataPro ⚡_`;
          window.open(`https://wa.me/?text=${encodeURIComponent(m)}`, "_blank");
        }} style={{ width: "100%", background: T.verde, color: "#fff", border: "none", borderRadius: 16, padding: "18px 0", fontSize: 16, fontFamily: T.fb, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: "0 4px 16px rgba(37,211,102,0.35)" }}>
          📲 Enviar propuesta por WhatsApp
        </button>
        <label style={{ width: "100%", background: T.hueso, color: T.texto, border: "none", borderRadius: 16, padding: "15px 0", fontSize: 15, fontFamily: T.fb, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => { if (e.target.files?.[0]) { cargarFoto(e.target.files[0]); setRender(null); setAnalisis(null); setAntes(false); } }} />
          📷 Nueva foto
        </label>
      </div>
    </main>
  );

  return null;
}
