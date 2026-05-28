import React, { useState } from "react";
import "./style.css";

const ORGAN_PRESETS = [
  { name: "Tumor (standard)", alphaBeta: 10, defaultConstraint: "" },
  { name: "Spättox", alphaBeta: 3, defaultConstraint: "85" },
  { name: "Prostata", alphaBeta: 1.5, defaultConstraint: "" },
  { name: "Brust", alphaBeta: 4.0, defaultConstraint: "" },
  { name: "Niere", alphaBeta: 2.0, defaultConstraint: "18" },
  { name: "Harnblase", alphaBeta: 5.0, defaultConstraint: "80" },
  { name: "Lunge", alphaBeta: 5.0, defaultConstraint: "100" },
  { name: "Rückenmark", alphaBeta: 2.5, defaultConstraint: "54" },
  { name: "Gehirn", alphaBeta: 2.0, defaultConstraint: "60" },
  { name: "Dünndarm", alphaBeta: 3.0, defaultConstraint: "54" },
  { name: "Sigma", alphaBeta: 3.0, defaultConstraint: "62.5" },
  { name: "Rektum", alphaBeta: 3.0, defaultConstraint: "80" },
];


type Preset = {
  id: number;
  name: string;
  alphaBeta: number;
  constraints: string;
  dMax: string;
  numFractionsPre: string;
  dMax2: string;
  numFractionsPre2: string;
};

const DEFAULT_ACTIVE: Preset[] = [
  { id: 1, name: "Tumor (standard)", alphaBeta: 10, constraints: "", dMax: "", numFractionsPre: "", dMax2: "", numFractionsPre2: "" },
  { id: 2, name: "Spättox", alphaBeta: 3, constraints: "", dMax: "", numFractionsPre: "", dMax2: "", numFractionsPre2: "" },
];

export default function App() {
  const [activePresets, setActivePresets] = useState<Preset[]>(DEFAULT_ACTIVE);
  const [dosePerFraction, setDosePerFraction] = useState(2);
  const [numFractions, setNumFractions] = useState(30);
  const [customName, setCustomName] = useState("");
  const [customAB, setCustomAB] = useState("");
  const [showModal, setShowModal] = useState(false);

  const totalDose = dosePerFraction * numFractions;

  const calcSinglePre = (ab: number, dMaxVal: string, nPreVal: string) => {
    const D = parseFloat(dMaxVal);
    const N = parseInt(nPreVal);
    if (!D || !N || N === 0) return { bed: null, eqd2: null };
    const d = D / N;
    const bed = D * (1 + d / ab);
    const eqd2 = D * ((d + ab) / (2 + ab));
    return { bed, eqd2 };
  };

  const calculatePre = (ab: number, dMax: string, nPre: string, dMax2: string, nPre2: string) => {
    const pre1 = calcSinglePre(ab, dMax, nPre);
    const pre2 = calcSinglePre(ab, dMax2, nPre2);
    const bed = (pre1.bed ?? 0) + (pre2.bed ?? 0);
    const eqd2 = (pre1.eqd2 ?? 0) + (pre2.eqd2 ?? 0);
    const hasData = pre1.bed !== null || pre2.bed !== null;
    return {
      bed: hasData ? bed : null,
      eqd2: hasData ? eqd2 : null,
      bed1: pre1.bed,
      eqd2_1: pre1.eqd2,
      bed2: pre2.bed,
      eqd2_2: pre2.eqd2,
    };
  };

  const calculate = (ab: number, dMax: string, nPre: string, dMax2: string, nPre2: string) => {
    if (!ab || !totalDose)
      return { bed: "-", eqd2: "-", bedTot: "-", eqd2Tot: "-" };
    const bed = totalDose * (1 + dosePerFraction / ab);
    const eqd2 = totalDose * ((dosePerFraction + ab) / (2 + ab));
    const pre = calculatePre(ab, dMax, nPre, dMax2, nPre2);
    const bedTot = pre.bed !== null ? (bed + pre.bed).toFixed(2) : bed.toFixed(2);
    const eqd2Tot = pre.eqd2 !== null ? (eqd2 + pre.eqd2).toFixed(2) : eqd2.toFixed(2);
    return { bed: bed.toFixed(2), eqd2: eqd2.toFixed(2), bedTot, eqd2Tot };
  };

  const calcCAttuale = (ab: number, eqd2Pre: number | null, constraints: string): string => {
    if (!constraints || eqd2Pre === null) return "-";
    const residuo = parseFloat(constraints) - eqd2Pre;
    if (residuo <= 0) return "0";
    const N = numFractions;
    const B = N * ab;
    const C = -residuo * (2 + ab);
    const disc = B * B - 4 * N * C;
    if (disc < 0) return "-";
    const d = (-B + Math.sqrt(disc)) / (2 * N);
    return d > 0 ? d.toFixed(2) + " Gy/fx" : "-";
  };

  const calcEQD2TotCatt = (ab: number, eqd2Pre: number | null, constraints: string): string => {
    if (!constraints || eqd2Pre === null) return "-";
    const residuo = parseFloat(constraints) - eqd2Pre;
    if (residuo <= 0) return eqd2Pre.toFixed(2);
    const N = numFractions;
    const B = N * ab;
    const C = -residuo * (2 + ab);
    const disc = B * B - 4 * N * C;
    if (disc < 0) return "-";
    const d = (-B + Math.sqrt(disc)) / (2 * N);
    if (d <= 0) return "-";
    const Dtot = d * N;
    const eqd2Att = Dtot * ((d + ab) / (2 + ab));
    return (eqd2Pre + eqd2Att).toFixed(2);
  };

  const calcDMaxAtt = (ab: number, eqd2Pre: number | null, constraints: string): string => {
    if (!constraints || eqd2Pre === null) return "–";
    const residuo = parseFloat(constraints) - eqd2Pre;
    if (residuo <= 0) return "0 Gy";
    const N = numFractions;
    const B = N * ab;
    const C = -N * (2 + ab) * residuo;
    const disc = B * B - 4 * C;
    if (disc < 0) return "–";
    const D = (-B + Math.sqrt(disc)) / 2;
    return D > 0 ? D.toFixed(2) + " Gy" : "–";
  };

  const getStatus = (eqd2Tot: string, constraints: string) => {
    if (!constraints || eqd2Tot === "-") return null;
    const limit = parseFloat(constraints);
    if (isNaN(limit)) return null;
    return parseFloat(eqd2Tot) <= limit ? "ok" : "over";
  };

  const removePreset = (id: number) => {
    setActivePresets(activePresets.filter((p) => p.id !== id));
  };

  const addCustomPreset = () => {
    if (!customName || !customAB) return;
    setActivePresets([
      ...activePresets,
      { id: Date.now(), name: customName, alphaBeta: parseFloat(customAB), constraints: "", dMax: "", numFractionsPre: "", dMax2: "", numFractionsPre2: "" },
    ]);
    setCustomName("");
    setCustomAB("");
  };

  const applyOrganPreset = (organ: { name: string; alphaBeta: number; defaultConstraint: string }) => {
    setCustomName(organ.name);
    setCustomAB(String(organ.alphaBeta));
    setShowModal(false);
    // Aggiunge direttamente il preset con constraint precompilato
    setActivePresets((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: organ.name,
        alphaBeta: organ.alphaBeta,
        constraints: organ.defaultConstraint,
        dMax: "",
        numFractionsPre: "",
        dMax2: "",
        numFractionsPre2: "",
      },
    ]);
    setCustomName("");
    setCustomAB("");
  };
  

  const updateField = (id: number, field: keyof Preset, value: string) => {
    setActivePresets(activePresets.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const exportCSV = () => {
    const headers = [
      "Preset","a/b (Gy)",
      "DMax VorRT1 (Gy)","N VorRT1","d VorRT1 (Gy/fx)","BED VorRT1","EQD2 VorRT1",
      "DMax VorRT2 (Gy)","N VorRT2","d VorRT2 (Gy/fx)","BED VorRT2","EQD2 VorRT2",
      "BED Akt. (Gy)","EQD2 Akt. (Gy)",
      "BED Ges (Gy)","EQD2 Ges (Gy)",
      "Grenzwert (Gy)","EQD2-Reserve (Gy)","Status",
      "Constraints (Gy)","d max (Gy/fx)","EQD2 Ges (d max) (Gy)",
      "Constraints %",
    ];
    const rows = activePresets.map((p) => {
      const pre = calculatePre(p.alphaBeta, p.dMax, p.numFractionsPre, p.dMax2, p.numFractionsPre2);
      const c = calculate(p.alphaBeta, p.dMax, p.numFractionsPre, p.dMax2, p.numFractionsPre2);
      const s = getStatus(c.eqd2Tot, p.constraints);
      const d1 = p.dMax && p.numFractionsPre && parseInt(p.numFractionsPre) > 0 ? (parseFloat(p.dMax) / parseInt(p.numFractionsPre)).toFixed(2) : "-";
      const d2 = p.dMax2 && p.numFractionsPre2 && parseInt(p.numFractionsPre2) > 0 ? (parseFloat(p.dMax2) / parseInt(p.numFractionsPre2)).toFixed(2) : "-";
      const delta = p.constraints && c.eqd2Tot !== "-" ? (parseFloat(p.constraints) - parseFloat(c.eqd2Tot)).toFixed(2) : "-";
      return [
        p.name, p.alphaBeta,
        p.dMax || "-", p.numFractionsPre || "-", d1,
        pre.bed1 !== null ? pre.bed1.toFixed(2) : "-",
        pre.eqd2_1 !== null ? pre.eqd2_1.toFixed(2) : "-",
        p.dMax2 || "-", p.numFractionsPre2 || "-", d2,
        pre.bed2 !== null ? pre.bed2.toFixed(2) : "-",
        pre.eqd2_2 !== null ? pre.eqd2_2.toFixed(2) : "-",
        c.bed, c.eqd2,
        c.bedTot, c.eqd2Tot,
        p.constraints || "-", delta,
        s === "ok" ? "OK" : s === "over" ? "OVER" : "-",
        calcDMaxAtt(p.alphaBeta, pre.eqd2, p.constraints),
        (() => {
          const val = calcDMaxAtt(p.alphaBeta, pre.eqd2, p.constraints);
          const num = parseFloat(val);
          if (isNaN(num) || totalDose === 0) return "-";
          return ((num / totalDose) * 100).toFixed(0) + "%";
        })(),        
        calcCAttuale(p.alphaBeta, pre.eqd2, p.constraints),
        calcEQD2TotCatt(p.alphaBeta, pre.eqd2, p.constraints),
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eqd2.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-logo-text">UKB</div>
        <h1>EQD2 Rechner</h1>
        <p>EQD2-Tabellen-Rechner mit anpassbaren Voreinstellungen</p>
      </header>

      <div className="main-content">

        <aside className="sidebar">
          <h3>Preset</h3>
          {activePresets.map((preset) => (
            <div key={preset.id} className="preset-item">
              <div className="preset-name">{preset.name}</div>
              <div className="preset-row">
                <span className="preset-value">a/b = {preset.alphaBeta} Gy</span>
                <button className="remove-btn" onClick={() => removePreset(preset.id)}>x</button>
              </div>
            </div>
          ))}
          <div className="add-preset-form">
            <h4>OAR hinzufügen</h4>
            <input type="text" placeholder="Name" value={customName} onChange={(e) => setCustomName(e.target.value)} />
            <input type="number" placeholder="a/b (Gy)" value={customAB} onChange={(e) => setCustomAB(e.target.value)} step="0.1" />
            <div className="form-buttons">
              <button className="btn btn-primary" onClick={addCustomPreset}>+ Hinzufügen</button>
              <button className="btn btn-organ" onClick={() => setShowModal(true)}>Preset OAR</button>
            </div>
          </div>
        </aside>

        <section className="input-section">
          <h2>Aktuelle Bestrahlungsserie</h2>
          <div className="fractionation-inputs">
            <div className="input-group">
              <label>Dosis pro Fraktion (Gy)</label>
              <input
                type="number"
                value={dosePerFraction}
                onChange={(e) => setDosePerFraction(parseFloat(e.target.value) || 0)}
                step="0.1"
                min="0"
              />
            </div>
            <div className="input-group">
              <label>Anzahl der Fraktionen</label>
              <input
                type="number"
                value={numFractions}
                onChange={(e) => setNumFractions(parseInt(e.target.value) || 0)}
                min="1"
              />
            </div>
          </div>

          <div className="formula-info">
            <h4>Verwendete Formeln</h4>
            <p><strong>BED</strong> = D x (1 + d / (a/b))</p>
            <p><strong>EQD2</strong> = D x ((d + a/b) / (2 + a/b))</p>
            <p className="formula-note">D = Gesamtdosis · d = Dosis pro Fraktion</p>
            <p className="formula-note">VorRT 1+2 und N werden pro Zeile eingegeben</p>
          </div>

          <div className="button-group">
            <button className="btn btn-success" onClick={exportCSV}>Export CSV</button>
            <button className="btn btn-secondary" onClick={() => {
              setDosePerFraction(2);
              setNumFractions(30);
              setActivePresets(DEFAULT_ACTIVE);
            }}>Reset</button>
          </div>
        </section>

        <section className="results-section">
          <h2>Ergebnisse</h2>
          <p className="total-dose">Aktuelle Gesamtdosis: <strong>{totalDose.toFixed(1)} Gy</strong></p>

          <div style={{ overflowX: "auto" }}>
            <table className="results-table">
              <thead>
                <tr>
                  <th>Preset</th>
                  <th>a/b</th>
                  <th className="th-group">DMax VorRT1</th>
                  <th className="th-group">N VorRT1</th>
                  <th className="th-group">d VorRT1</th>
                  <th className="th-group">BED VorRT1</th>
                  <th className="th-group">EQD2 VorRT1</th>
                  <th className="th-group2">DMax VorRT2</th>
                  <th className="th-group2">N VorRT2</th>
                  <th className="th-group2">d VorRT2</th>
                  <th className="th-group2">BED VorRT2</th>
                  <th className="th-group2">EQD2 VorRT2</th>
                  <th>BED Akt.</th>
                  <th>EQD2 Akt.</th>
                  <th className="th-total">BED Ges</th>
                  <th className="th-total">EQD2 Ges</th>
                  <th>Grenzwert</th>
                  <th>EQD2-Reserve</th>
                  <th>Status</th>
                  <th>Constraints</th>
                  <th>Constraints %</th>
                  <th>d max (Gy/fx)</th>
                  <th>EQD2 Ges (d max)</th>
                </tr>
              </thead>
              <tbody>
                {activePresets.map((preset) => {
                  const pre = calculatePre(preset.alphaBeta, preset.dMax, preset.numFractionsPre, preset.dMax2, preset.numFractionsPre2);
                  const c = calculate(preset.alphaBeta, preset.dMax, preset.numFractionsPre, preset.dMax2, preset.numFractionsPre2);
                  const status = getStatus(c.eqd2Tot, preset.constraints);
                  const d1Display = preset.dMax && preset.numFractionsPre && parseInt(preset.numFractionsPre) > 0
                    ? (parseFloat(preset.dMax) / parseInt(preset.numFractionsPre)).toFixed(2) : "-";
                  const d2Display = preset.dMax2 && preset.numFractionsPre2 && parseInt(preset.numFractionsPre2) > 0
                    ? (parseFloat(preset.dMax2) / parseInt(preset.numFractionsPre2)).toFixed(2) : "-";
                  const delta = preset.constraints && c.eqd2Tot !== "-"
                    ? (parseFloat(preset.constraints) - parseFloat(c.eqd2Tot)).toFixed(2) : "-";
                  const deltaClass = !preset.constraints || c.eqd2Tot === "-" ? "delta-none"
                    : parseFloat(c.eqd2Tot) <= parseFloat(preset.constraints) ? "delta-ok"
                    : "delta-over";

                  return (
                    <tr key={preset.id}>
                      <td>{preset.name}</td>
                      <td>{preset.alphaBeta}</td>

                      {/* VorRT 1 */}
                      <td>
                        <input className="constraint-input" type="number" placeholder="Gy"
                          value={preset.dMax} onChange={(e) => updateField(preset.id, "dMax", e.target.value)} step="0.5" />
                      </td>
                      <td>
                        <input className="constraint-input" type="number" placeholder="N"
                          value={preset.numFractionsPre} onChange={(e) => updateField(preset.id, "numFractionsPre", e.target.value)} step="1" />
                      </td>
                      <td className="pre-cell">{d1Display}</td>
                      <td className="pre-cell">{pre.bed1 !== null ? pre.bed1.toFixed(2) : "-"}</td>
                      <td className="pre-cell">{pre.eqd2_1 !== null ? pre.eqd2_1.toFixed(2) : "-"}</td>

                      {/* VorRT 2 */}
                      <td>
                        <input className="constraint-input" type="number" placeholder="Gy"
                          value={preset.dMax2} onChange={(e) => updateField(preset.id, "dMax2", e.target.value)} step="0.5" />
                      </td>
                      <td>
                        <input className="constraint-input" type="number" placeholder="N"
                          value={preset.numFractionsPre2} onChange={(e) => updateField(preset.id, "numFractionsPre2", e.target.value)} step="1" />
                      </td>
                      <td className="pre-cell">{d2Display}</td>
                      <td className="pre-cell">{pre.bed2 !== null ? pre.bed2.toFixed(2) : "-"}</td>
                      <td className="pre-cell">{pre.eqd2_2 !== null ? pre.eqd2_2.toFixed(2) : "-"}</td>

                      {/* Aktuell */}
                      <td>{c.bed}</td>
                      <td className="eqd2-cell">{c.eqd2}</td>

                      {/* Gesamt */}
                      <td className="total-cell">{c.bedTot}</td>
                      <td className="total-cell">{c.eqd2Tot}</td>

                      {/* Grenzwert */}
                      <td>
                        <input className="constraint-input" type="number" placeholder="z.B. 45"
                          value={preset.constraints} onChange={(e) => updateField(preset.id, "constraints", e.target.value)} step="0.5" />
                      </td>

                      {/* EQD2-Reserve */}
                      <td className={deltaClass}>{delta}</td>

                      {/* Status */}
                      <td>
                        {status === "ok" && <span className="badge badge-ok">OK</span>}
                        {status === "over" && <span className="badge badge-over">OVER</span>}
                        {!status && <span className="badge badge-none">-</span>}
                      </td>

                      {/* Constraints */}
                      <td className="dmax-cell">
                       {(() => {
                         const val = calcDMaxAtt(preset.alphaBeta, pre.eqd2, preset.constraints);
                         const num = parseFloat(val);
                         const colorClass = isNaN(num) || val === "–" ? "" : num > 0 ? "dmax-ok" : "dmax-over";
                         return <span className={colorClass}>{val}</span>;
                         })()}
                      </td>

                      {/* Constraints % */}
                      <td>
                        {(() => {
                        const val = calcDMaxAtt(preset.alphaBeta, pre.eqd2, preset.constraints);
                        const num = parseFloat(val);
                        if (isNaN(num) || val === "–" || totalDose === 0) return <span className="delta-none">-</span>;
                        const pct = (num / totalDose) * 100;
                        const colorClass = pct > 100 ? "delta-over" : pct >= 80 ? "dmax-ok" : pct >= 50 ? "cattuale-cell" : "delta-over";
                        return <span className={colorClass}>{pct.toFixed(0)} %</span>;
                        })()}
                      </td>

                      {/* d max Gy/fx */}
                      <td className="cattuale-cell">
                        {calcCAttuale(preset.alphaBeta, pre.eqd2, preset.constraints)}
                      </td>

                      {/* EQD2 Ges (d max) */}
                      <td className="cattuale-cell">
                        {(() => {
                          const val = calcEQD2TotCatt(preset.alphaBeta, pre.eqd2, preset.constraints);
                          const st = getStatus(val, preset.constraints);
                          return (
                            <>
                              <span>{val}</span>
                              {st === "ok" && <span className="badge badge-ok" style={{ marginLeft: 4 }}>OK</span>}
                              {st === "over" && <span className="badge badge-over" style={{ marginLeft: 4 }}>OVER</span>}
                            </>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Organ auswählen</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>x</button>
            </div>
            <p className="modal-subtitle">Klicke auf ein Organ um den Preset auszufüllen</p>
            <div className="modal-list">
              {ORGAN_PRESETS.map((organ) => (
                <button key={organ.name} className="modal-item" onClick={() => applyOrganPreset(organ)}>
                 <span>{organ.name}</span>
                 <div style={{ display: "flex", gap: "8px" }}><strong>a/b = {organ.alphaBeta} Gy</strong>
                 {organ.defaultConstraint && (
                  <span style={{ color: "#64748b", fontSize: "0.75rem" }}>
                   ≤ {organ.defaultConstraint} Gy
                  </span>
               )}
              </div>
             </button>

              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
