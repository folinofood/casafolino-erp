import { useState, useEffect } from "react";

// ─── MOCK DATA ───────────────────────────────────────────────────────────────
const COMMESSE_INIT = [
  {
    id: "CF-2026-089", cliente: "Rossi Arredo Srl", prodotto: "Cucina mod. Alpine × 3",
    stato: "In produzione", avanzamento: 65, consegna: "2026-02-18",
    priorita: "alta", reparto: "Falegnameria",
    note: "Cliente vuole conferma data entro venerdì",
    checklist: [
      { id:1, testo:"Materiali ricevuti", fatto:true, reparto:"Magazzino" },
      { id:2, testo:"Taglio pannelli completato", fatto:true, reparto:"Falegnameria" },
      { id:3, testo:"Verniciatura 1° mano", fatto:true, reparto:"Finitura" },
      { id:4, testo:"Verniciatura 2° mano", fatto:false, reparto:"Finitura" },
      { id:5, testo:"Collaudo qualità", fatto:false, reparto:"QC" },
      { id:6, testo:"Imballaggio", fatto:false, reparto:"Logistica" },
    ],
    messaggi: [
      { id:1, da:"Luigi (Produzione)", avatar:"LM", colore:"#C4622D", testo:"Verniciatura 1° mano completata", ora:"10:32", tag:"CF-2026-089" },
      { id:2, da:"Sara (Vendite)", avatar:"SR", colore:"#6B7C3E", testo:"Rossi chiede conferma data consegna", ora:"09:15", urgente:true },
    ]
  },
  {
    id: "CF-2026-090", cliente: "Hotel Bellavista", prodotto: "Armadio suite × 12",
    stato: "Pianificazione", avanzamento: 20, consegna: "2026-03-05",
    priorita: "normale", reparto: "Falegnameria",
    note: "Progetto da validare con il cliente prima di iniziare",
    checklist: [
      { id:1, testo:"Conferma progetto cliente", fatto:false, reparto:"Vendite" },
      { id:2, testo:"Ordine materiali", fatto:false, reparto:"Magazzino" },
      { id:3, testo:"Programmazione macchine", fatto:false, reparto:"Falegnameria" },
    ],
    messaggi: [
      { id:1, da:"Gianni (Magazzino)", avatar:"GT", colore:"#D4A017", testo:"Pannelli MDF in arrivo martedì", ora:"Ieri" },
    ]
  },
  {
    id: "CF-2026-091", cliente: "Design Studio MK", prodotto: "Libreria su misura",
    stato: "Pronto spedizione", avanzamento: 100, consegna: "2026-02-17",
    priorita: "urgente", reparto: "Logistica",
    note: "Pronto per ritiro corriere oggi pomeriggio 14:30",
    checklist: [
      { id:1, testo:"Produzione completata", fatto:true, reparto:"Falegnameria" },
      { id:2, testo:"Collaudo QC", fatto:true, reparto:"QC" },
      { id:3, testo:"Imballaggio", fatto:true, reparto:"Logistica" },
      { id:4, testo:"Conferma trasportatore", fatto:true, reparto:"Vendite" },
      { id:5, testo:"Documenti spedizione", fatto:false, reparto:"Vendite" },
    ],
    messaggi: [
      { id:1, da:"Marco (Logistica)", avatar:"MC", colore:"#5B8A6A", testo:"Imballaggio completato, pronto ritiro", ora:"08:45" },
    ]
  },
  {
    id: "CF-2026-088", cliente: "Appartamenti Via Po", prodotto: "Cabina armadio × 4",
    stato: "In ritardo", avanzamento: 45, consegna: "2026-02-15",
    priorita: "urgente", reparto: "Finitura",
    note: "URGENTE: cliente ha già sollecitato 2 volte",
    checklist: [
      { id:1, testo:"Struttura completata", fatto:true, reparto:"Falegnameria" },
      { id:2, testo:"Accessori montati", fatto:true, reparto:"Falegnameria" },
      { id:3, testo:"Verniciatura", fatto:false, reparto:"Finitura" },
      { id:4, testo:"Imballaggio", fatto:false, reparto:"Logistica" },
    ],
    messaggi: [
      { id:1, da:"Sara (Vendite)", avatar:"SR", colore:"#C4622D", testo:"Cliente ha chiamato di nuovo — situazione critica!", ora:"11:00", urgente:true },
      { id:2, da:"Carlo (Finitura)", avatar:"CF", colore:"#8B6914", testo:"Siamo in attesa del primer, arriva domani", ora:"10:10" },
    ]
  },
  {
    id: "CF-2026-092", cliente: "Bianchi Contract", prodotto: "Camera completa × 6",
    stato: "Da confermare", avanzamento: 0, consegna: "2026-03-20",
    priorita: "normale", reparto: "Vendite",
    note: "In attesa di firma contratto",
    checklist: [
      { id:1, testo:"Preventivo inviato", fatto:true, reparto:"Vendite" },
      { id:2, testo:"Firma contratto", fatto:false, reparto:"Vendite" },
    ],
    messaggi: []
  },
];

const STATI_ORDER = ["Da confermare","Pianificazione","In produzione","In ritardo","Pronto spedizione","Spedito"];

const STATO_COLORS = {
  "Da confermare":   { bg:"#E8E3DC", text:"#6B6560" },
  "Pianificazione":  { bg:"#FEF3CD", text:"#8B6914" },
  "In produzione":   { bg:"#F5DDD1", text:"#C4622D" },
  "In ritardo":      { bg:"#FDEAEA", text:"#C04040" },
  "Pronto spedizione":{ bg:"#E8EDD8", text:"#6B7C3E" },
  "Spedito":         { bg:"#E8EDD8", text:"#3A5C2A" },
};

const PRIORITA_COLORS = {
  "urgente": { bg:"#FDEAEA", text:"#C04040" },
  "alta":    { bg:"#F5DDD1", text:"#C4622D" },
  "normale": { bg:"#E8E3DC", text:"#6B6560" },
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function fmt(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("it-IT", { day:"2-digit", month:"short" });
}
function isOverdue(dateStr) {
  return new Date(dateStr) < new Date();
}

// ─── BADGE ───────────────────────────────────────────────────────────────────
function Badge({ label, colors, small }) {
  return (
    <span style={{
      display:"inline-flex", alignItems:"center",
      padding: small ? "2px 8px" : "3px 10px",
      borderRadius:20, fontSize: small ? 10 : 11, fontWeight:600,
      background: colors.bg, color: colors.text,
      whiteSpace:"nowrap"
    }}>{label}</span>
  );
}

// ─── PROGRESS ────────────────────────────────────────────────────────────────
function Progress({ value, color }) {
  return (
    <div style={{ height:5, background:"#E2DBD3", borderRadius:3, overflow:"hidden", width:80 }}>
      <div style={{ height:"100%", width:`${value}%`, background: color || "#C4622D", borderRadius:3, transition:"width 0.5s" }} />
    </div>
  );
}

// ─── AVATAR ──────────────────────────────────────────────────────────────────
function Avatar({ initials, color, size=32 }) {
  return (
    <div style={{
      width:size, height:size, borderRadius:"50%",
      background: color || "#C4622D", color:"white",
      display:"flex", alignItems:"center", justifyContent:"center",
      fontSize: size > 30 ? 12 : 10, fontWeight:700, flexShrink:0
    }}>{initials}</div>
  );
}

// ─── SIDEBAR ─────────────────────────────────────────────────────────────────
function Sidebar({ active, setActive, commesse }) {
  const ritardi = commesse.filter(c => c.stato === "In ritardo").length;
  const urgenti = commesse.filter(c => c.priorita === "urgente").length;
  const checkOpen = commesse.reduce((acc, c) => acc + c.checklist.filter(ch => !ch.fatto).length, 0);

  const items = [
    { id:"dashboard", icon:"⊞", label:"Cruscotto" },
    { id:"commesse",  icon:"📋", label:"Commesse", badge: ritardi > 0 ? ritardi : null },
    { id:"produzione",icon:"🏭", label:"Produzione" },
    { id:"spedizioni",icon:"🚚", label:"Spedizioni", badge: commesse.filter(c=>c.stato==="Pronto spedizione").length || null },
    { id:"checklist", icon:"✅", label:"Checklist", badge: checkOpen || null },
    { id:"messaggi",  icon:"💬", label:"Messaggi" },
  ];

  return (
    <aside style={{
      position:"fixed", left:0, top:0, bottom:0, width:220,
      background:"#1E1E1E", display:"flex", flexDirection:"column", zIndex:100,
      fontFamily:"'DM Sans', sans-serif"
    }}>
      <div style={{ padding:"28px 24px 20px", borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#F7F3EE", letterSpacing:0.5 }}>Casafolino</div>
        <div style={{ fontSize:10, textTransform:"uppercase", letterSpacing:2, color:"#6B6560", marginTop:3 }}>ERP Operativo</div>
      </div>
      <nav style={{ padding:"16px 0", flex:1 }}>
        <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:2, color:"#4A4A4A", padding:"12px 24px 6px" }}>Principale</div>
        {items.map(item => (
          <div key={item.id} onClick={() => setActive(item.id)} style={{
            display:"flex", alignItems:"center", gap:10,
            padding:"10px 24px", cursor:"pointer",
            color: active === item.id ? "#F7F3EE" : "rgba(255,255,255,0.45)",
            background: active === item.id ? "rgba(196,98,45,0.18)" : "transparent",
            borderLeft: active === item.id ? "3px solid #C4622D" : "3px solid transparent",
            transition:"all 0.15s", fontSize:13, fontWeight:400,
          }}>
            <span style={{ fontSize:15, width:20, textAlign:"center" }}>{item.icon}</span>
            <span style={{ flex:1 }}>{item.label}</span>
            {item.badge && (
              <span style={{
                background:"#C4622D", color:"white",
                fontSize:10, fontWeight:700, padding:"2px 6px", borderRadius:10
              }}>{item.badge}</span>
            )}
          </div>
        ))}
      </nav>
      <div style={{ padding:"16px 24px", borderTop:"1px solid rgba(255,255,255,0.06)", fontSize:11, color:"#4A4A4A" }}>
        v0.1.0 · Casafolino ERP
      </div>
    </aside>
  );
}

// ─── TOPBAR ──────────────────────────────────────────────────────────────────
function Topbar({ title, onNew, odooSync }) {
  return (
    <header style={{
      background:"#FDFAF7", borderBottom:"1px solid #E2DBD3",
      padding:"0 32px", height:60,
      display:"flex", alignItems:"center", justifyContent:"space-between",
      position:"sticky", top:0, zIndex:50,
      fontFamily:"'DM Sans',sans-serif"
    }}>
      <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:"#2C2C2C" }}>{title}</div>
      <div style={{ display:"flex", alignItems:"center", gap:14 }}>
        <div style={{
          display:"flex", alignItems:"center", gap:6,
          fontSize:11, color:"#6B6560",
          background:"#E8EDD8", padding:"5px 12px", borderRadius:20
        }}>
          <div style={{ width:7, height:7, background:"#6B7C3E", borderRadius:"50%", animation:"pulse 2s infinite" }} />
          Odoo · {odooSync}
        </div>
        {onNew && (
          <button onClick={onNew} style={{
            background:"#C4622D", color:"white", border:"none",
            padding:"8px 16px", borderRadius:8, fontSize:12, fontWeight:600,
            cursor:"pointer", fontFamily:"'DM Sans',sans-serif"
          }}>+ Nuova Commessa</button>
        )}
        <Avatar initials="MR" color="#C4622D" />
      </div>
    </header>
  );
}

// ─── KPI CARD ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, accent, trend, trendUp }) {
  return (
    <div style={{
      background:"#FDFAF7", border:"1px solid #E2DBD3", borderRadius:12,
      padding:20, position:"relative", overflow:"hidden",
      cursor:"default", transition:"transform 0.2s, box-shadow 0.2s",
      fontFamily:"'DM Sans',sans-serif"
    }}
    onMouseEnter={e => { e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.boxShadow="0 6px 20px rgba(44,44,44,0.08)"; }}
    onMouseLeave={e => { e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow=""; }}
    >
      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:3, background:accent }} />
      <div style={{ fontSize:10, textTransform:"uppercase", letterSpacing:1.5, color:"#6B6560", marginBottom:8 }}>{label}</div>
      <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:36, color:"#2C2C2C", lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:11, color:"#B8B0A8", marginTop:6 }}>{sub}</div>
      {trend && (
        <div style={{
          position:"absolute", top:14, right:14,
          fontSize:10, fontWeight:700, padding:"3px 8px", borderRadius:10,
          background: trendUp ? "#E8EDD8" : "#FDEAEA",
          color: trendUp ? "#6B7C3E" : "#C04040"
        }}>{trend}</div>
      )}
    </div>
  );
}

// ─── DASHBOARD ───────────────────────────────────────────────────────────────
function Dashboard({ commesse }) {
  const attive = commesse.filter(c => c.stato !== "Spedito").length;
  const inProd = commesse.filter(c => c.stato === "In produzione").length;
  const ritardi = commesse.filter(c => c.stato === "In ritardo").length;
  const pronte = commesse.filter(c => c.stato === "Pronto spedizione").length;
  const checkOpen = commesse.reduce((acc,c) => acc + c.checklist.filter(ch=>!ch.fatto).length, 0);

  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:24 }}>
        <KpiCard label="Commesse Attive" value={attive} sub={`${ritardi} in ritardo · ${commesse.filter(c=>c.priorita==="urgente").length} urgenti`} accent="#C4622D" trend={`↑ 2 settimana`} trendUp />
        <KpiCard label="In Produzione" value={inProd} sub="Capacità al 78%" accent="#6B7C3E" trend="✓ Nei tempi" trendUp />
        <KpiCard label="Pronte Spedizione" value={pronte} sub="Da spedire oggi" accent="#D4A017" trend={pronte > 0 ? "⚠ Azione richiesta" : "✓ OK"} trendUp={pronte === 0} />
        <KpiCard label="Checklist Aperte" value={checkOpen} sub={`Su ${commesse.length} commesse`} accent="#C04040" trend={`${ritardi} scadute`} trendUp={false} />
      </div>

      {/* ULTIMI AGGIORNAMENTI */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
        <Card title="📋 Commesse Recenti" action="Vedi tutte">
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr>{["Codice","Cliente","Stato","Avanz.","Consegna"].map(h => (
                <th key={h} style={{ fontSize:10, textTransform:"uppercase", letterSpacing:1, color:"#B8B0A8", fontWeight:500, padding:"0 0 10px", textAlign:"left", borderBottom:"1px solid #E2DBD3" }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {commesse.slice(0,5).map(c => (
                <tr key={c.id} style={{ cursor:"pointer" }}>
                  <td style={{ padding:"10px 0", borderBottom:"1px solid #F0EBE5", fontSize:12, fontWeight:700, color:"#C4622D" }}>{c.id}</td>
                  <td style={{ padding:"10px 0", borderBottom:"1px solid #F0EBE5", fontSize:12 }}>{c.cliente.split(" ")[0]}</td>
                  <td style={{ padding:"10px 0", borderBottom:"1px solid #F0EBE5" }}><Badge label={c.stato} colors={STATO_COLORS[c.stato]} small /></td>
                  <td style={{ padding:"10px 0", borderBottom:"1px solid #F0EBE5" }}><Progress value={c.avanzamento} /></td>
                  <td style={{ padding:"10px 0", borderBottom:"1px solid #F0EBE5", fontSize:11, color: isOverdue(c.consegna) ? "#C04040" : "#6B6560", fontWeight: isOverdue(c.consegna) ? 700 : 400 }}>{fmt(c.consegna)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="🔔 Messaggi Recenti">
          <div>
            {commesse.flatMap(c => c.messaggi.map(m => ({ ...m, commessa:c.id }))).sort((a,b) => b.id-a.id).slice(0,5).map((m,i) => (
              <div key={i} style={{ display:"flex", gap:10, padding:"10px 0", borderBottom:"1px solid #F0EBE5" }}>
                <Avatar initials={m.avatar} color={m.colore} />
                <div style={{ flex:1 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                    <span style={{ fontSize:12, fontWeight:600 }}>{m.da}</span>
                    <span style={{ fontSize:10, color:"#B8B0A8" }}>{m.ora}</span>
                  </div>
                  <div style={{ fontSize:11, color:"#6B6560" }}>
                    {m.urgente && <span style={{ background:"#FDEAEA", color:"#C04040", fontSize:9, fontWeight:700, padding:"1px 6px", borderRadius:8, marginRight:5 }}>URGENTE</span>}
                    {m.testo}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── CARD WRAPPER ─────────────────────────────────────────────────────────────
function Card({ title, action, children }) {
  return (
    <div style={{ background:"#FDFAF7", border:"1px solid #E2DBD3", borderRadius:12, overflow:"hidden", fontFamily:"'DM Sans',sans-serif" }}>
      <div style={{ padding:"14px 20px", borderBottom:"1px solid #E2DBD3", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ fontWeight:600, fontSize:13 }}>{title}</div>
        {action && <button style={{ fontSize:11, color:"#6B6560", background:"none", border:"1px solid #E2DBD3", padding:"4px 10px", borderRadius:6, cursor:"pointer" }}>{action}</button>}
      </div>
      <div style={{ padding:20 }}>{children}</div>
    </div>
  );
}

// ─── COMMESSE LIST ────────────────────────────────────────────────────────────
function CommesseList({ commesse, setCommesse, onSelect }) {
  const [filter, setFilter] = useState("Tutte");
  const [search, setSearch] = useState("");

  const filtered = commesse.filter(c => {
    const matchStato = filter === "Tutte" || c.stato === filter;
    const matchSearch = c.id.toLowerCase().includes(search.toLowerCase()) || c.cliente.toLowerCase().includes(search.toLowerCase()) || c.prodotto.toLowerCase().includes(search.toLowerCase());
    return matchStato && matchSearch;
  });

  return (
    <div>
      {/* FILTRI */}
      <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap", alignItems:"center" }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍  Cerca commessa, cliente..."
          style={{ padding:"8px 14px", borderRadius:8, border:"1px solid #E2DBD3", background:"#FDFAF7", fontSize:13, fontFamily:"'DM Sans',sans-serif", flex:1, minWidth:200, outline:"none" }}
        />
        {["Tutte", ...STATI_ORDER].map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding:"6px 14px", borderRadius:20, fontSize:11, fontWeight:600,
            border: filter===s ? "none" : "1px solid #E2DBD3",
            background: filter===s ? "#C4622D" : "#FDFAF7",
            color: filter===s ? "white" : "#6B6560",
            cursor:"pointer", fontFamily:"'DM Sans',sans-serif"
          }}>{s}</button>
        ))}
      </div>

      {/* TABLE */}
      <div style={{ background:"#FDFAF7", border:"1px solid #E2DBD3", borderRadius:12, overflow:"hidden" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontFamily:"'DM Sans',sans-serif" }}>
          <thead>
            <tr style={{ background:"#F7F3EE" }}>
              {["Codice","Cliente","Prodotto","Priorità","Stato","Avanzamento","Consegna",""].map(h => (
                <th key={h} style={{ fontSize:10, textTransform:"uppercase", letterSpacing:1, color:"#B8B0A8", fontWeight:500, padding:"12px 16px", textAlign:"left", borderBottom:"1px solid #E2DBD3" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <tr key={c.id}
                onClick={() => onSelect(c)}
                style={{ cursor:"pointer", transition:"background 0.12s" }}
                onMouseEnter={e => e.currentTarget.style.background="#F7F3EE"}
                onMouseLeave={e => e.currentTarget.style.background="transparent"}
              >
                <td style={{ padding:"13px 16px", fontWeight:700, fontSize:12, color:"#C4622D", borderBottom:"1px solid #F0EBE5" }}>{c.id}</td>
                <td style={{ padding:"13px 16px", fontWeight:500, fontSize:13, borderBottom:"1px solid #F0EBE5" }}>{c.cliente}</td>
                <td style={{ padding:"13px 16px", fontSize:12, color:"#6B6560", borderBottom:"1px solid #F0EBE5" }}>{c.prodotto}</td>
                <td style={{ padding:"13px 16px", borderBottom:"1px solid #F0EBE5" }}><Badge label={c.priorita} colors={PRIORITA_COLORS[c.priorita]} small /></td>
                <td style={{ padding:"13px 16px", borderBottom:"1px solid #F0EBE5" }}><Badge label={c.stato} colors={STATO_COLORS[c.stato]} small /></td>
                <td style={{ padding:"13px 16px", borderBottom:"1px solid #F0EBE5" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <Progress value={c.avanzamento} />
                    <span style={{ fontSize:11, color:"#6B6560" }}>{c.avanzamento}%</span>
                  </div>
                </td>
                <td style={{ padding:"13px 16px", fontSize:12, color: isOverdue(c.consegna) ? "#C04040" : "#2C2C2C", fontWeight: isOverdue(c.consegna) ? 700 : 400, borderBottom:"1px solid #F0EBE5" }}>
                  {isOverdue(c.consegna) && "⚠ "}{fmt(c.consegna)}
                </td>
                <td style={{ padding:"13px 16px", borderBottom:"1px solid #F0EBE5" }}>
                  <span style={{ fontSize:16, color:"#B8B0A8" }}>›</span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} style={{ padding:32, textAlign:"center", color:"#B8B0A8", fontSize:13 }}>Nessuna commessa trovata</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── COMMESSA DETAIL ──────────────────────────────────────────────────────────
function CommessaDetail({ commessa, setCommesse, onBack }) {
  const [newMsg, setNewMsg] = useState("");
  const [localC, setLocalC] = useState(commessa);

  function toggleCheck(id) {
    const updated = { ...localC, checklist: localC.checklist.map(ch => ch.id === id ? { ...ch, fatto:!ch.fatto } : ch) };
    const pct = Math.round(updated.checklist.filter(ch=>ch.fatto).length / updated.checklist.length * 100);
    updated.avanzamento = pct;
    setLocalC(updated);
    setCommesse(prev => prev.map(c => c.id === updated.id ? updated : c));
  }

  function sendMsg() {
    if (!newMsg.trim()) return;
    const msg = { id: Date.now(), da:"Tu", avatar:"MR", colore:"#C4622D", testo:newMsg, ora:"ora" };
    const updated = { ...localC, messaggi:[...localC.messaggi, msg] };
    setLocalC(updated);
    setCommesse(prev => prev.map(c => c.id === updated.id ? updated : c));
    setNewMsg("");
  }

  function nextStato() {
    const idx = STATI_ORDER.indexOf(localC.stato);
    if (idx < STATI_ORDER.length - 1) {
      const updated = { ...localC, stato: STATI_ORDER[idx+1] };
      setLocalC(updated);
      setCommesse(prev => prev.map(c => c.id === updated.id ? updated : c));
    }
  }

  const doneCount = localC.checklist.filter(ch=>ch.fatto).length;

  return (
    <div style={{ fontFamily:"'DM Sans',sans-serif" }}>
      {/* HEADER */}
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:24 }}>
        <button onClick={onBack} style={{ background:"none", border:"1px solid #E2DBD3", padding:"6px 12px", borderRadius:8, cursor:"pointer", fontSize:13, color:"#6B6560" }}>← Indietro</button>
        <div>
          <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#2C2C2C" }}>{localC.id}</div>
          <div style={{ fontSize:13, color:"#6B6560" }}>{localC.cliente} · {localC.prodotto}</div>
        </div>
        <div style={{ marginLeft:"auto", display:"flex", gap:10, alignItems:"center" }}>
          <Badge label={localC.priorita} colors={PRIORITA_COLORS[localC.priorita]} />
          <Badge label={localC.stato} colors={STATO_COLORS[localC.stato]} />
          {localC.stato !== "Spedito" && (
            <button onClick={nextStato} style={{
              background:"#C4622D", color:"white", border:"none",
              padding:"8px 16px", borderRadius:8, fontSize:12, fontWeight:600, cursor:"pointer"
            }}>Avanza stato →</button>
          )}
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
        {/* INFO + AVANZAMENTO */}
        <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
          <Card title="📊 Informazioni">
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              {[
                ["Cliente", localC.cliente],
                ["Prodotto", localC.prodotto],
                ["Reparto", localC.reparto],
                ["Consegna", fmt(localC.consegna)],
              ].map(([k,v]) => (
                <div key={k}>
                  <div style={{ fontSize:10, textTransform:"uppercase", letterSpacing:1, color:"#B8B0A8", marginBottom:3 }}>{k}</div>
                  <div style={{ fontSize:13, fontWeight:500 }}>{v}</div>
                </div>
              ))}
            </div>
            {localC.note && (
              <div style={{ marginTop:16, padding:12, background:"#FEF3CD", borderRadius:8, fontSize:12, color:"#8B6914", borderLeft:"3px solid #D4A017" }}>
                📝 {localC.note}
              </div>
            )}
            <div style={{ marginTop:16 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                <span style={{ fontSize:12, color:"#6B6560" }}>Avanzamento globale</span>
                <span style={{ fontSize:13, fontWeight:700, color:"#C4622D" }}>{localC.avanzamento}%</span>
              </div>
              <div style={{ height:8, background:"#E2DBD3", borderRadius:4, overflow:"hidden" }}>
                <div style={{ height:"100%", width:`${localC.avanzamento}%`, background:"#C4622D", borderRadius:4, transition:"width 0.5s" }} />
              </div>
            </div>
          </Card>

          {/* CHECKLIST */}
          <Card title={`✅ Checklist (${doneCount}/${localC.checklist.length})`}>
            {localC.checklist.map(ch => (
              <div key={ch.id} onClick={() => toggleCheck(ch.id)} style={{
                display:"flex", alignItems:"center", gap:12,
                padding:"10px 0", borderBottom:"1px solid #F0EBE5", cursor:"pointer"
              }}>
                <div style={{
                  width:20, height:20, borderRadius:5, flexShrink:0,
                  border: ch.fatto ? "none" : "2px solid #E2DBD3",
                  background: ch.fatto ? "#6B7C3E" : "transparent",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  color:"white", fontSize:11, transition:"all 0.15s"
                }}>{ch.fatto ? "✓" : ""}</div>
                <span style={{ flex:1, fontSize:13, textDecoration: ch.fatto ? "line-through" : "none", color: ch.fatto ? "#B8B0A8" : "#2C2C2C" }}>{ch.testo}</span>
                <span style={{ fontSize:10, background:"#F0EBE5", color:"#6B6560", padding:"2px 8px", borderRadius:10 }}>{ch.reparto}</span>
              </div>
            ))}
          </Card>
        </div>

        {/* MESSAGGI */}
        <Card title="💬 Comunicazioni">
          <div style={{ maxHeight:420, overflowY:"auto" }}>
            {localC.messaggi.length === 0 && (
              <div style={{ textAlign:"center", color:"#B8B0A8", fontSize:13, padding:32 }}>Nessun messaggio ancora</div>
            )}
            {localC.messaggi.map((m, i) => (
              <div key={i} style={{ display:"flex", gap:10, padding:"10px 0", borderBottom:"1px solid #F0EBE5" }}>
                <Avatar initials={m.avatar} color={m.colore} />
                <div style={{ flex:1 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                    <span style={{ fontSize:12, fontWeight:600 }}>{m.da}</span>
                    <span style={{ fontSize:10, color:"#B8B0A8" }}>{m.ora}</span>
                  </div>
                  <div style={{ fontSize:12, color:"#6B6560", lineHeight:1.5 }}>
                    {m.urgente && <span style={{ background:"#FDEAEA", color:"#C04040", fontSize:9, fontWeight:700, padding:"1px 6px", borderRadius:8, marginRight:5 }}>URGENTE</span>}
                    {m.testo}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display:"flex", gap:8, marginTop:12, paddingTop:12, borderTop:"1px solid #E2DBD3" }}>
            <input
              value={newMsg} onChange={e => setNewMsg(e.target.value)}
              onKeyDown={e => e.key==="Enter" && sendMsg()}
              placeholder="Scrivi un messaggio..."
              style={{ flex:1, padding:"8px 12px", borderRadius:8, border:"1px solid #E2DBD3", background:"#F7F3EE", fontSize:12, fontFamily:"'DM Sans',sans-serif", outline:"none" }}
            />
            <button onClick={sendMsg} style={{ background:"#C4622D", color:"white", border:"none", padding:"8px 14px", borderRadius:8, cursor:"pointer", fontSize:14 }}>↑</button>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── CALENDARIO ──────────────────────────────────────────────────────────────
function Calendario({ commesse, tipo }) {
  const today = new Date(2026, 1, 17);
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(1);
  const monthNames = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];

  const eventDates = {};
  commesse.forEach(c => {
    const d = new Date(c.consegna);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (!eventDates[key]) eventDates[key] = [];
    eventDates[key].push(c);
  });

  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month+1, 0).getDate();

  const ganttCommesse = commesse.filter(c => c.stato !== "Spedito" && c.stato !== "Da confermare");
  const days14 = Array.from({length:14}, (_,i) => { const d = new Date(today); d.setDate(today.getDate()+i); return d; });

  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:24 }}>
        {/* MINI CAL */}
        <Card title={`📅 ${tipo === "prod" ? "Calendario Produzione" : "Calendario Spedizioni"}`}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
            <button onClick={() => { if(month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1); }} style={{ background:"none", border:"none", cursor:"pointer", fontSize:18, color:"#6B6560" }}>‹</button>
            <strong style={{ fontSize:14 }}>{monthNames[month]} {year}</strong>
            <button onClick={() => { if(month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1); }} style={{ background:"none", border:"none", cursor:"pointer", fontSize:18, color:"#6B6560" }}>›</button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2 }}>
            {["L","M","M","G","V","S","D"].map((d,i) => (
              <div key={i} style={{ fontSize:10, color:"#B8B0A8", textAlign:"center", paddingBottom:6 }}>{d}</div>
            ))}
            {Array.from({length:offset}).map((_,i) => <div key={`e${i}`} />)}
            {Array.from({length:daysInMonth},(_,i)=>i+1).map(d => {
              const key = `${year}-${month}-${d}`;
              const isToday = d===today.getDate()&&month===today.getMonth()&&year===today.getFullYear();
              const hasEv = !!eventDates[key];
              return (
                <div key={d} title={hasEv ? eventDates[key].map(c=>c.id).join(", ") : ""} style={{
                  aspectRatio:"1", display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:12, borderRadius:6, cursor: hasEv ? "pointer" : "default",
                  background: isToday ? "#C4622D" : hasEv ? "#F5DDD1" : "transparent",
                  color: isToday ? "white" : hasEv ? "#C4622D" : "#2C2C2C",
                  fontWeight: isToday || hasEv ? 700 : 400,
                  position:"relative"
                }}>
                  {d}
                  {hasEv && !isToday && <div style={{ position:"absolute", bottom:2, left:"50%", transform:"translateX(-50%)", width:4, height:4, borderRadius:"50%", background:"#C4622D" }} />}
                </div>
              );
            })}
          </div>
          <div style={{ marginTop:16, borderTop:"1px solid #E2DBD3", paddingTop:16 }}>
            <div style={{ fontSize:10, textTransform:"uppercase", letterSpacing:1, color:"#B8B0A8", marginBottom:10 }}>Prossime scadenze</div>
            {commesse.filter(c=>c.stato!=="Spedito").sort((a,b)=>new Date(a.consegna)-new Date(b.consegna)).slice(0,4).map(c => (
              <div key={c.id} style={{ display:"flex", gap:8, alignItems:"center", padding:"7px 0", borderBottom:"1px solid #F0EBE5" }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background: isOverdue(c.consegna) ? "#C04040" : "#C4622D", flexShrink:0 }} />
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:12, fontWeight:500 }}>{c.id}</div>
                  <div style={{ fontSize:11, color:"#6B6560" }}>{c.cliente}</div>
                </div>
                <div style={{ fontSize:11, color: isOverdue(c.consegna) ? "#C04040" : "#2C2C2C", fontWeight: isOverdue(c.consegna) ? 700 : 400 }}>{fmt(c.consegna)}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* STATI OVERVIEW */}
        <Card title="🏷️ Stato Commesse">
          {STATI_ORDER.map(s => {
            const cnt = commesse.filter(c=>c.stato===s).length;
            const pct = commesse.length ? (cnt/commesse.length*100) : 0;
            return (
              <div key={s} style={{ display:"flex", alignItems:"center", gap:12, padding:"8px 0", borderBottom:"1px solid #F0EBE5" }}>
                <Badge label={s} colors={STATO_COLORS[s]} small />
                <div style={{ flex:1, height:6, background:"#E2DBD3", borderRadius:3, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${pct}%`, background: STATO_COLORS[s].text, borderRadius:3 }} />
                </div>
                <span style={{ fontSize:13, fontWeight:700, color:"#2C2C2C", minWidth:20, textAlign:"right" }}>{cnt}</span>
              </div>
            );
          })}
        </Card>
      </div>

      {/* GANTT */}
      <Card title="📊 Piano Produzione — prossime 2 settimane">
        <div style={{ overflowX:"auto" }}>
          <div style={{ minWidth:600 }}>
            <div style={{ display:"grid", gridTemplateColumns:"150px 1fr", borderBottom:"1px solid #E2DBD3", paddingBottom:8, marginBottom:4 }}>
              <div style={{ fontSize:10, textTransform:"uppercase", letterSpacing:1, color:"#B8B0A8" }}>Commessa</div>
              <div style={{ display:"grid", gridTemplateColumns:`repeat(14,1fr)`, gap:0 }}>
                {days14.map((d,i) => (
                  <div key={i} style={{
                    fontSize:10, textAlign:"center", color: d.getDay()===0||d.getDay()===6 ? "#D4A017" : "#B8B0A8",
                    fontWeight: i===0 ? 700 : 400
                  }}>{d.getDate()}</div>
                ))}
              </div>
            </div>
            {ganttCommesse.map((c, ri) => {
              const consegna = new Date(c.consegna);
              const startOffset = Math.max(0, Math.round((new Date(today)-today)/86400000));
              const endOffset = Math.min(14, Math.round((consegna-today)/86400000)+1);
              const barStart = Math.max(0, startOffset);
              const barLen = Math.max(1, endOffset - barStart);
              const colors = ["#C4622D","#6B7C3E","#D4A017","#5B8A6A","#8B6914"];
              const color = c.stato==="In ritardo" ? "#C04040" : colors[ri%colors.length];
              return (
                <div key={c.id} style={{ display:"grid", gridTemplateColumns:"150px 1fr", alignItems:"center", padding:"5px 0", borderBottom:"1px solid #F0EBE5" }}>
                  <div>
                    <div style={{ fontSize:11, fontWeight:700, color:"#C4622D" }}>{c.id}</div>
                    <div style={{ fontSize:10, color:"#6B6560" }}>{c.cliente.split(" ")[0]}</div>
                  </div>
                  <div style={{ position:"relative", height:24 }}>
                    <div style={{ position:"absolute", top:0, bottom:0, left:0, width:2, background:"rgba(196,98,45,0.3)" }} />
                    <div style={{
                      position:"absolute", height:20, top:2,
                      left:`calc(${barStart/14*100}%)`,
                      width:`calc(${barLen/14*100}%)`,
                      background:color, borderRadius:4,
                      display:"flex", alignItems:"center", padding:"0 6px",
                      fontSize:9, fontWeight:700, color:"white", overflow:"hidden", whiteSpace:"nowrap"
                    }}>{c.id}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─── CHECKLIST GLOBALE ────────────────────────────────────────────────────────
function ChecklistGlobale({ commesse, setCommesse }) {
  const [filterReparto, setFilterReparto] = useState("Tutti");
  const reparti = ["Tutti","Falegnameria","Finitura","Magazzino","Logistica","Vendite","QC"];

  const allItems = commesse.flatMap(c =>
    c.checklist.filter(ch => !ch.fatto).map(ch => ({ ...ch, commessaId:c.id, cliente:c.cliente }))
  ).filter(ch => filterReparto === "Tutti" || ch.reparto === filterReparto);

  function toggle(commessaId, itemId) {
    setCommesse(prev => prev.map(c => {
      if (c.id !== commessaId) return c;
      const updated = { ...c, checklist: c.checklist.map(ch => ch.id===itemId ? {...ch, fatto:true} : ch) };
      updated.avanzamento = Math.round(updated.checklist.filter(ch=>ch.fatto).length/updated.checklist.length*100);
      return updated;
    }));
  }

  return (
    <div>
      <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap" }}>
        {reparti.map(r => (
          <button key={r} onClick={() => setFilterReparto(r)} style={{
            padding:"6px 14px", borderRadius:20, fontSize:11, fontWeight:600,
            border: filterReparto===r ? "none" : "1px solid #E2DBD3",
            background: filterReparto===r ? "#C4622D" : "#FDFAF7",
            color: filterReparto===r ? "white" : "#6B6560",
            cursor:"pointer", fontFamily:"'DM Sans',sans-serif"
          }}>{r}</button>
        ))}
      </div>

      <div style={{ background:"#FDFAF7", border:"1px solid #E2DBD3", borderRadius:12, overflow:"hidden" }}>
        {allItems.length === 0 ? (
          <div style={{ padding:48, textAlign:"center", color:"#B8B0A8", fontSize:14 }}>
            🎉 Nessuna attività aperta{filterReparto !== "Tutti" ? ` per ${filterReparto}` : ""}!
          </div>
        ) : allItems.map((item, i) => (
          <div key={i} onClick={() => toggle(item.commessaId, item.id)} style={{
            display:"flex", alignItems:"center", gap:14,
            padding:"14px 20px", borderBottom:"1px solid #F0EBE5",
            cursor:"pointer", transition:"background 0.12s"
          }}
          onMouseEnter={e => e.currentTarget.style.background="#F7F3EE"}
          onMouseLeave={e => e.currentTarget.style.background="transparent"}
          >
            <div style={{
              width:22, height:22, borderRadius:6, border:"2px solid #E2DBD3",
              display:"flex", alignItems:"center", justifyContent:"center",
              flexShrink:0, transition:"all 0.15s"
            }} />
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:500 }}>{item.testo}</div>
              <div style={{ fontSize:11, color:"#6B6560", marginTop:2 }}>
                <span style={{ color:"#C4622D", fontWeight:600 }}>{item.commessaId}</span> · {item.cliente}
              </div>
            </div>
            <span style={{ fontSize:11, background:"#F0EBE5", color:"#6B6560", padding:"3px 10px", borderRadius:10 }}>{item.reparto}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MESSAGGI GLOBALI ─────────────────────────────────────────────────────────
function MessaggiGlobali({ commesse, setCommesse }) {
  const [selected, setSelected] = useState(commesse[0]?.id);
  const [newMsg, setNewMsg] = useState("");

  const commessa = commesse.find(c => c.id === selected);

  function sendMsg() {
    if (!newMsg.trim() || !commessa) return;
    const msg = { id:Date.now(), da:"Tu", avatar:"MR", colore:"#C4622D", testo:newMsg, ora:"ora" };
    setCommesse(prev => prev.map(c => c.id===selected ? { ...c, messaggi:[...c.messaggi, msg] } : c));
    setNewMsg("");
  }

  return (
    <div style={{ display:"grid", gridTemplateColumns:"280px 1fr", gap:0, background:"#FDFAF7", border:"1px solid #E2DBD3", borderRadius:12, overflow:"hidden", height:600, fontFamily:"'DM Sans',sans-serif" }}>
      {/* SIDEBAR COMMESSE */}
      <div style={{ borderRight:"1px solid #E2DBD3", overflowY:"auto" }}>
        <div style={{ padding:"14px 16px", borderBottom:"1px solid #E2DBD3", fontSize:11, textTransform:"uppercase", letterSpacing:1, color:"#B8B0A8", fontWeight:600 }}>Commesse</div>
        {commesse.map(c => {
          const unread = c.messaggi.length;
          return (
            <div key={c.id} onClick={() => setSelected(c.id)} style={{
              padding:"12px 16px", cursor:"pointer", borderBottom:"1px solid #F0EBE5",
              background: selected===c.id ? "#F5DDD1" : "transparent",
              transition:"background 0.12s"
            }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div style={{ fontSize:12, fontWeight:700, color:"#C4622D" }}>{c.id}</div>
                {unread > 0 && <span style={{ fontSize:9, background:"#C4622D", color:"white", padding:"1px 5px", borderRadius:8 }}>{unread}</span>}
              </div>
              <div style={{ fontSize:11, color:"#6B6560", marginTop:2 }}>{c.cliente}</div>
              {c.messaggi.length > 0 && <div style={{ fontSize:10, color:"#B8B0A8", marginTop:3, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.messaggi[c.messaggi.length-1].testo}</div>}
            </div>
          );
        })}
      </div>

      {/* CHAT */}
      {commessa ? (
        <div style={{ display:"flex", flexDirection:"column" }}>
          <div style={{ padding:"14px 20px", borderBottom:"1px solid #E2DBD3" }}>
            <div style={{ fontSize:14, fontWeight:600 }}>{commessa.id}</div>
            <div style={{ fontSize:12, color:"#6B6560" }}>{commessa.cliente} · <Badge label={commessa.stato} colors={STATO_COLORS[commessa.stato]} small /></div>
          </div>
          <div style={{ flex:1, overflowY:"auto", padding:20 }}>
            {commessa.messaggi.length === 0 && <div style={{ textAlign:"center", color:"#B8B0A8", marginTop:40, fontSize:13 }}>Nessun messaggio ancora. Inizia la conversazione!</div>}
            {commessa.messaggi.map((m,i) => (
              <div key={i} style={{ display:"flex", gap:10, marginBottom:16, flexDirection: m.da==="Tu" ? "row-reverse" : "row" }}>
                <Avatar initials={m.avatar} color={m.colore} />
                <div style={{ maxWidth:"70%" }}>
                  <div style={{ fontSize:10, color:"#B8B0A8", marginBottom:4, textAlign: m.da==="Tu" ? "right" : "left" }}>{m.da} · {m.ora}</div>
                  <div style={{
                    padding:"10px 14px", borderRadius:12, fontSize:13, lineHeight:1.5,
                    background: m.da==="Tu" ? "#C4622D" : "#F0EBE5",
                    color: m.da==="Tu" ? "white" : "#2C2C2C",
                    borderBottomRightRadius: m.da==="Tu" ? 4 : 12,
                    borderBottomLeftRadius: m.da==="Tu" ? 12 : 4,
                  }}>
                    {m.urgente && <span style={{ background:"rgba(255,255,255,0.3)", fontSize:9, fontWeight:700, padding:"1px 6px", borderRadius:8, marginRight:5 }}>URGENTE</span>}
                    {m.testo}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ padding:"12px 20px", borderTop:"1px solid #E2DBD3", display:"flex", gap:8 }}>
            <input
              value={newMsg} onChange={e => setNewMsg(e.target.value)}
              onKeyDown={e => e.key==="Enter" && sendMsg()}
              placeholder="Scrivi un messaggio al team..."
              style={{ flex:1, padding:"10px 14px", borderRadius:10, border:"1px solid #E2DBD3", background:"#F7F3EE", fontSize:13, fontFamily:"'DM Sans',sans-serif", outline:"none" }}
            />
            <button onClick={sendMsg} style={{ background:"#C4622D", color:"white", border:"none", padding:"10px 16px", borderRadius:10, cursor:"pointer", fontSize:16 }}>↑</button>
          </div>
        </div>
      ) : <div style={{ display:"flex", alignItems:"center", justifyContent:"center", flex:1, color:"#B8B0A8" }}>Seleziona una commessa</div>}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("dashboard");
  const [commesse, setCommesse] = useState(COMMESSE_INIT);
  const [selectedCommessa, setSelectedCommessa] = useState(null);

  const pageMap = {
    dashboard: "Cruscotto Operativo",
    commesse: "Commesse",
    produzione: "Piano Produzione",
    spedizioni: "Calendario Spedizioni",
    checklist: "Checklist",
    messaggi: "Comunicazioni",
  };

  function handleSelectCommessa(c) {
    setSelectedCommessa(c);
    setPage("commessa-detail");
  }

  return (
    <div style={{ fontFamily:"'DM Sans',sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&display=swap');
        * { box-sizing: border-box; margin:0; padding:0; }
        body { background: #F7F3EE; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        ::-webkit-scrollbar { width:5px; height:5px; }
        ::-webkit-scrollbar-track { background:#F0EBE5; }
        ::-webkit-scrollbar-thumb { background:#C4622D; border-radius:3px; }
      `}</style>

      <Sidebar active={page} setActive={(p) => { setPage(p); setSelectedCommessa(null); }} commesse={commesse} />

      <main style={{ marginLeft:220, minHeight:"100vh", background:"#F7F3EE" }}>
        <Topbar
          title={page === "commessa-detail" ? selectedCommessa?.id : pageMap[page]}
          onNew={page === "commesse" ? () => {} : undefined}
          odooSync="2 min fa"
        />
        <div style={{ padding:"28px 32px" }}>
          {page === "dashboard" && <Dashboard commesse={commesse} />}
          {page === "commesse" && !selectedCommessa && <CommesseList commesse={commesse} setCommesse={setCommesse} onSelect={handleSelectCommessa} />}
          {page === "commessa-detail" && selectedCommessa && (
            <CommessaDetail
              commessa={commesse.find(c => c.id === selectedCommessa.id) || selectedCommessa}
              setCommesse={setCommesse}
              onBack={() => { setSelectedCommessa(null); setPage("commesse"); }}
            />
          )}
          {page === "produzione" && <Calendario commesse={commesse} tipo="prod" />}
          {page === "spedizioni" && <Calendario commesse={commesse} tipo="sped" />}
          {page === "checklist" && <ChecklistGlobale commesse={commesse} setCommesse={setCommesse} />}
          {page === "messaggi" && <MessaggiGlobali commesse={commesse} setCommesse={setCommesse} />}
        </div>
      </main>
    </div>
  );
}
