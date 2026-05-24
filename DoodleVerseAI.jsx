import { useState, useRef, useCallback, useEffect } from "react";

const STYLES = [
  { id: "pastel", label: "✨ Pastel Dreams", doodleColors: ["#FF6B9D", "#C77DFF", "#74C0FC", "#FFD93D", "#6BCB77"] },
  { id: "neon",   label: "⚡ Neon Chaos",    doodleColors: ["#FF006E", "#FB5607", "#FFBE0B", "#8338EC", "#3A86FF"] },
  { id: "retro",  label: "🌈 Retro Pop",     doodleColors: ["#FF4D4D", "#FF9F1C", "#FFBF69", "#2EC4B6", "#E84855"] },
  { id: "kawaii", label: "🌸 Kawaii Soft",   doodleColors: ["#FF85A1", "#C8B6FF", "#B8F0E6", "#FFDDD2", "#E2F0CB"] },
];

/* ── canvas doodle primitives ── */
const drawStar = (ctx, r) => {
  const inner = r * 0.42;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    i === 0 ? ctx.moveTo(Math.cos(a)*rad, Math.sin(a)*rad)
             : ctx.lineTo(Math.cos(a)*rad, Math.sin(a)*rad);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
};

const drawSparkle = (ctx, r) => {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      Math.cos(a + Math.PI/4)*r*0.3, Math.sin(a + Math.PI/4)*r*0.3,
      Math.cos(a)*r, Math.sin(a)*r
    );
  }
  ctx.fill(); ctx.stroke();
};

const drawHeart = (ctx, r) => {
  ctx.beginPath();
  ctx.moveTo(0, r*0.28);
  ctx.bezierCurveTo(-r, -r*0.1, -r, -r*0.88, 0, -r*0.4);
  ctx.bezierCurveTo( r, -r*0.88,  r, -r*0.1, 0,  r*0.28);
  ctx.fill(); ctx.stroke();
};

const drawLightning = (ctx, r) => {
  ctx.beginPath();
  ctx.moveTo( r*0.18, -r);
  ctx.lineTo(-r*0.14, -r*0.05);
  ctx.lineTo( r*0.18, -r*0.05);
  ctx.lineTo(-r*0.18,  r);
  ctx.stroke();
};

const drawArrow = (ctx, r) => {
  ctx.beginPath();
  ctx.moveTo(-r, r*0.1);
  ctx.quadraticCurveTo(-r*0.2, -r*0.4, r*0.55, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r*0.15, -r*0.32);
  ctx.lineTo(r*0.55, 0);
  ctx.lineTo(r*0.15,  r*0.32);
  ctx.stroke();
};

const drawCloud = (ctx, r) => {
  ctx.beginPath();
  ctx.arc(-r*0.3,  r*0.1,  r*0.38, 0, Math.PI*2);
  ctx.arc( r*0.3,  r*0.1,  r*0.38, 0, Math.PI*2);
  ctx.arc(     0, -r*0.08, r*0.48, 0, Math.PI*2);
  ctx.fill(); ctx.stroke();
};

const drawDots = (ctx, r) => {
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc((i-1)*r*0.65, 0, r*0.24, 0, Math.PI*2);
    ctx.fill();
  }
};

const DRAW_FNS = [drawStar, drawSparkle, drawHeart, drawLightning, drawArrow, drawCloud, drawDots];

/* ── tiny deterministic PRNG so doodle layout is stable per style ── */
function makePrng(seed) {
  let s = seed;
  return () => { s = (s*1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
}

/* ── main effect pipeline ── */
function applyDoodleEffect(canvas, ctx, styleId) {
  const w = canvas.width, h = canvas.height;
  const style = STYLES.find(s => s.id === styleId);
  const colors = style?.doodleColors ?? ["#FF6B9D","#C77DFF","#74C0FC"];

  /* 1 – posterise */
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const L = 6;
  for (let i = 0; i < d.length; i += 4) {
    d[i]   = Math.round(d[i]  /255*L)/L*255;
    d[i+1] = Math.round(d[i+1]/255*L)/L*255;
    d[i+2] = Math.round(d[i+2]/255*L)/L*255;
  }

  /* 2 – style colour grade */
  for (let i = 0; i < d.length; i += 4) {
    if (styleId === "pastel") {
      d[i]  =Math.min(255,d[i]  *0.76+58); d[i+1]=Math.min(255,d[i+1]*0.76+52); d[i+2]=Math.min(255,d[i+2]*0.76+70);
    } else if (styleId === "neon") {
      d[i]  =Math.min(255,d[i]  *1.28);    d[i+1]=Math.min(255,d[i+1]*0.78);    d[i+2]=Math.min(255,d[i+2]*1.48);
    } else if (styleId === "retro") {
      d[i]  =Math.min(255,d[i]  *1.14+12); d[i+1]=Math.min(255,d[i+1]*0.9+4);  d[i+2]=Math.min(255,d[i+2]*0.65);
    } else if (styleId === "kawaii") {
      d[i]  =Math.min(255,d[i]  *0.8+50);  d[i+1]=Math.min(255,d[i+1]*0.84+42);d[i+2]=Math.min(255,d[i+2]*0.8+64);
    }
  }
  ctx.putImageData(imgData, 0, 0);

  /* 3 – edge detection overlay */
  const src = ctx.getImageData(0, 0, w, h).data;
  const edges = new Uint8Array(w * h);
  for (let y = 1; y < h-1; y++) {
    for (let x = 1; x < w-1; x++) {
      const gx = Math.abs(src[(y*w+x-1)*4]-src[(y*w+x+1)*4])+Math.abs(src[(y*w+x-1)*4+1]-src[(y*w+x+1)*4+1])+Math.abs(src[(y*w+x-1)*4+2]-src[(y*w+x+1)*4+2]);
      const gy = Math.abs(src[((y-1)*w+x)*4]-src[((y+1)*w+x)*4])+Math.abs(src[((y-1)*w+x)*4+1]-src[((y+1)*w+x)*4+1])+Math.abs(src[((y-1)*w+x)*4+2]-src[((y+1)*w+x)*4+2]);
      edges[y*w+x] = Math.min(255,(gx+gy)/2.4);
    }
  }
  const edgeOut = new ImageData(w, h);
  const eo = edgeOut.data;
  const [er,eg,eb] = styleId==="neon" ? [200,200,255] : [12,4,28];
  for (let i = 0; i < w*h; i++) {
    const e = edges[i];
    if (e > 28) { eo[i*4]=er; eo[i*4+1]=eg; eo[i*4+2]=eb; eo[i*4+3]=Math.min(200,e*1.7); }
  }
  const eC = document.createElement("canvas"); eC.width=w; eC.height=h;
  eC.getContext("2d").putImageData(edgeOut, 0, 0);
  ctx.drawImage(eC, 0, 0);

  /* 4 – doodle overlay */
  const margin = Math.max(40, Math.min(w,h)*0.1);
  const count  = Math.max(5, Math.floor(Math.min(w,h)/65));
  const rng    = makePrng(styleId.charCodeAt(0)*997 + styleId.charCodeAt(1)*31);

  const positions = [];
  for (let i=0;i<count;i++) positions.push([rng()*w, rng()*margin*0.75+6]);
  for (let i=0;i<count;i++) positions.push([rng()*w, h-rng()*margin*0.75-6]);
  for (let i=0;i<Math.ceil(count*0.7);i++) positions.push([rng()*margin*0.75+6, margin+rng()*(h-margin*2)]);
  for (let i=0;i<Math.ceil(count*0.7);i++) positions.push([w-rng()*margin*0.75-6, margin+rng()*(h-margin*2)]);

  ctx.save();
  ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round";

  for (const [px,py] of positions) {
    const color = colors[Math.floor(rng()*colors.length)];
    const size  = 7 + rng()*15;
    const fn    = DRAW_FNS[Math.floor(rng()*DRAW_FNS.length)];
    const rot   = (rng()-0.5)*Math.PI*1.6;

    ctx.save();
    ctx.translate(px, py); ctx.rotate(rot);
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.globalAlpha = 0.78 + rng()*0.22;
    fn(ctx, size);
    ctx.restore();
  }
  ctx.restore();
}

/* ══════════════════════════════════════════════════════════════════ */
export default function DoodleVerseAI() {
  const [phase,         setPhase]         = useState("upload");
  const [imageFile,     setImageFile]     = useState(null);
  const [imageUrl,      setImageUrl]      = useState(null);
  const [selectedStyle, setSelectedStyle] = useState("pastel");
  const [progress,      setProgress]      = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [resultUrl,     setResultUrl]     = useState(null);
  const [aiText,        setAiText]        = useState(null);
  const [dragOver,      setDragOver]      = useState(false);

  const canvasRef   = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://cdn.jsdelivr.net/npm/@fontsource/nunito@5/latin.css";
    document.head.appendChild(link);
    return () => { try { document.head.removeChild(link); } catch(_){} };
  }, []);

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImageUrl(prev => { if (prev) URL.revokeObjectURL(prev); return url; });
    setResultUrl(null); setAiText(null);
  }, []);

  const handleProcess = async () => {
    if (!imageFile || !imageUrl) return;
    setPhase("processing"); setProgress(0);

    try {
      setProgressLabel("Loading your photo...");
      const img = new Image();
      img.src = imageUrl;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      setProgress(15);

      setProgressLabel("Setting up the canvas...");
      const canvas = canvasRef.current;
      const MAX = 720;
      const scale = Math.min(MAX/img.width, MAX/img.height, 1);
      canvas.width  = Math.round(img.width  * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setProgress(28);

      setProgressLabel("Applying cartoon magic... 🎨");
      await new Promise(r => setTimeout(r, 60));
      applyDoodleEffect(canvas, ctx, selectedStyle);
      setProgress(60);

      setProgressLabel("Sprinkling doodles... ✨");
      const dataUrl = canvas.toDataURL("image/png");
      setResultUrl(dataUrl);
      setProgress(72);

      setProgressLabel("Getting AI art direction...");
      const API_MAX = 420;
      const apiCanvas = document.createElement("canvas");
      const apiScale = Math.min(API_MAX/img.width, API_MAX/img.height, 1);
      apiCanvas.width  = Math.round(img.width  * apiScale);
      apiCanvas.height = Math.round(img.height * apiScale);
      apiCanvas.getContext("2d").drawImage(img, 0, 0, apiCanvas.width, apiCanvas.height);
      const apiB64 = apiCanvas.toDataURL("image/jpeg", 0.82).split(",")[1];

      const styleName = STYLES.find(s => s.id === selectedStyle)?.label ?? "doodle";

      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: "You are DoodleVerse AI — an enthusiastic Gen-Z digital artist. When shown an image, write a short (2-3 sentences), excited Instagram-style caption describing the doodle art transformation. Mention what doodle elements suit the subject (sparkles near light effects, hearts near people, lightning by energy/action, stars by night shots, etc.) and which colours pop. Use a few emoji naturally. No hashtags.",
          messages: [{
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: "image/jpeg", data: apiB64 } },
              { type: "text",  text: `Write a caption for this image transformed into ${styleName} doodle art.` }
            ]
          }]
        })
      });

      const data = await resp.json();
      setAiText(data.content?.[0]?.text ?? "This doodle transformation turned out absolutely stunning! ✨ The playful overlay perfectly elevates the vibe.");
      setProgress(100);
      setPhase("result");

    } catch (err) {
      console.error("DoodleVerse error:", err);
      if (resultUrl) { setPhase("result"); }
      else { setPhase("upload"); }
    }
  };

  const downloadResult = () => {
    if (!resultUrl) return;
    const a = document.createElement("a");
    a.href = resultUrl; a.download = `doodleart-${selectedStyle}.png`; a.click();
  };

  const reset = () => {
    setPhase("upload"); setResultUrl(null); setAiText(null); setProgress(0);
  };

  const currentStyle = STYLES.find(s => s.id === selectedStyle);

  /* ── render ── */
  return (
    <>
      <style>{`
        .dv { font-family: 'Nunito', 'Segoe UI', system-ui, sans-serif; }
        .dv-logo { font-family: 'Comic Sans MS', 'Chalkboard SE', cursive; }

        .dv-drop {
          border: 3px dashed #FF2D8A; border-radius: 20px;
          cursor: pointer; transition: background 0.18s, transform 0.14s;
        }
        .dv-drop:hover, .dv-drop.over { background: rgba(255,45,138,0.07); transform: scale(1.01); }

        .dv-chip {
          border-radius: 50px; padding: 8px 16px;
          font-size: 13px; font-weight: 700; cursor: pointer;
          border: 2px solid transparent;
          background: var(--color-background-secondary);
          color: var(--color-text-primary);
          transition: all 0.14s; font-family: inherit;
        }
        .dv-chip.on  { border-color: #FF2D8A; color: #FF2D8A; background: rgba(255,45,138,0.08); }
        .dv-chip:not(.on):hover { border-color: var(--color-border-secondary); }

        .dv-cta {
          background: #FF2D8A; color: #fff; border: none;
          border-radius: 50px; padding: 13px 34px;
          font-size: 15px; font-weight: 800; cursor: pointer;
          transition: transform 0.14s, box-shadow 0.14s; font-family: inherit;
        }
        .dv-cta:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(255,45,138,0.38); }
        .dv-cta:disabled { opacity: 0.45; cursor: not-allowed; }

        .dv-ghost {
          background: transparent; border: 2px solid var(--color-border-secondary);
          border-radius: 50px; padding: 12px 26px;
          font-size: 15px; font-weight: 700; cursor: pointer;
          color: var(--color-text-primary); transition: border-color 0.14s; font-family: inherit;
        }
        .dv-ghost:hover { border-color: var(--color-border-primary); }

        .dv-track { height: 8px; background: var(--color-background-secondary); border-radius: 100px; overflow: hidden; }
        .dv-fill  { height: 100%; background: linear-gradient(90deg,#FF2D8A,#C026D3,#7C3AED); border-radius: 100px; transition: width 0.5s ease; }

        @keyframes dv-bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-9px)} }
        @keyframes dv-spin   { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes dv-in     { from{opacity:0;transform:translateY(7px)} to{opacity:1;transform:none} }
        .bounce { animation: dv-bounce 1.9s ease-in-out infinite; display:inline-block; }
        .spin   { animation: dv-spin   2s linear infinite;         display:inline-block; }
        .fade   { animation: dv-in     0.38s ease; }

        .swatch { width:18px; height:18px; border-radius:50%; border:2px solid var(--color-background-primary); box-shadow:0 1px 3px rgba(0,0,0,.2); flex-shrink:0; }
      `}</style>

      <div className="dv" style={{ maxWidth:680, margin:"0 auto", padding:"20px 16px" }}>
        <canvas ref={canvasRef} style={{ display:"none" }} />

        {/* header */}
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <div className="dv-logo" style={{ fontSize:33, color:"#FF2D8A", lineHeight:1.2 }}>
            🎨 DoodleVerse AI
          </div>
          <p style={{ color:"var(--color-text-secondary)", margin:"5px 0 0", fontSize:14 }}>
            Transform any photo into trendy doodle art ✨
          </p>
        </div>

        {/* ── UPLOAD ── */}
        {phase === "upload" && (
          <div className="fade">
            <div
              className={`dv-drop ${dragOver ? "over" : ""}`}
              style={{ padding: imageUrl ? 14 : 48, textAlign:"center", marginBottom:20 }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
            >
              {imageUrl
                ? <>
                    <img src={imageUrl} alt="preview" style={{ maxHeight:300, maxWidth:"100%", borderRadius:12, objectFit:"contain" }} />
                    <p style={{ margin:"8px 0 0", color:"var(--color-text-secondary)", fontSize:12 }}>Click to change photo</p>
                  </>
                : <>
                    <div className="bounce" style={{ fontSize:52, lineHeight:1, marginBottom:14 }}>📸</div>
                    <p style={{ margin:"0 0 5px", fontWeight:800, fontSize:17, color:"var(--color-text-primary)" }}>Drop your photo here</p>
                    <p style={{ margin:0, color:"var(--color-text-secondary)", fontSize:13 }}>or click to browse · JPG, PNG, WEBP</p>
                  </>
              }
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display:"none" }}
                onChange={e => handleFile(e.target.files[0])} />
            </div>

            {/* style picker */}
            <div style={{ marginBottom:24 }}>
              <p style={{ margin:"0 0 10px", fontSize:11, fontWeight:700, color:"var(--color-text-secondary)", textTransform:"uppercase", letterSpacing:.8 }}>
                Choose your vibe
              </p>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:10 }}>
                {STYLES.map(s => (
                  <button key={s.id} className={`dv-chip ${selectedStyle===s.id?"on":""}`}
                    onClick={() => setSelectedStyle(s.id)}>{s.label}</button>
                ))}
              </div>
              <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                {currentStyle?.doodleColors.map((c,i) => (
                  <div key={i} className="swatch" style={{ background:c }} />
                ))}
                <span style={{ fontSize:11, color:"var(--color-text-secondary)", marginLeft:4 }}>doodle palette</span>
              </div>
            </div>

            <div style={{ textAlign:"center" }}>
              <button className="dv-cta" disabled={!imageFile} onClick={handleProcess}>
                🪄 Doodlify My Photo!
              </button>
            </div>
          </div>
        )}

        {/* ── PROCESSING ── */}
        {phase === "processing" && (
          <div style={{ textAlign:"center", padding:"58px 20px" }}>
            <div className="spin" style={{ fontSize:54, marginBottom:18 }}>✨</div>
            <h2 style={{ fontWeight:800, fontSize:20, margin:"0 0 7px", color:"var(--color-text-primary)" }}>
              Creating your doodle art...
            </h2>
            <p style={{ color:"var(--color-text-secondary)", margin:"0 0 26px", fontSize:14 }}>{progressLabel}</p>
            <div className="dv-track" style={{ maxWidth:380, margin:"0 auto 10px" }}>
              <div className="dv-fill" style={{ width:`${progress}%` }} />
            </div>
            <p style={{ color:"var(--color-text-secondary)", fontSize:12 }}>{Math.round(progress)}%</p>
          </div>
        )}

        {/* ── RESULT ── */}
        {phase === "result" && resultUrl && (
          <div className="fade">
            {/* before / after */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
              <div>
                <p style={{ margin:"0 0 6px", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:.5, color:"var(--color-text-secondary)" }}>
                  Original
                </p>
                <img src={imageUrl} alt="original"
                  style={{ width:"100%", borderRadius:12, border:"0.5px solid var(--color-border-tertiary)", display:"block" }} />
              </div>
              <div>
                <p style={{ margin:"0 0 6px", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:.5, color:"#FF2D8A" }}>
                  Doodlified ✨
                </p>
                <img src={resultUrl} alt="doodle result"
                  style={{ width:"100%", borderRadius:12, border:"2px solid #FF2D8A", display:"block" }} />
              </div>
            </div>

            {/* ai caption */}
            {aiText && (
              <div style={{ background:"var(--color-background-secondary)", borderRadius:14, padding:"14px 18px", marginBottom:20, border:"0.5px solid var(--color-border-tertiary)" }}>
                <div style={{ fontSize:11, fontWeight:700, color:"#C026D3", marginBottom:6, textTransform:"uppercase", letterSpacing:.5 }}>
                  ✨ AI art direction
                </div>
                <p style={{ margin:0, color:"var(--color-text-primary)", lineHeight:1.65, fontSize:14 }}>{aiText}</p>
              </div>
            )}

            {/* style badge */}
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:20 }}>
              <span style={{ fontSize:12, fontWeight:700, color:"var(--color-text-secondary)", textTransform:"uppercase", letterSpacing:.5 }}>Style:</span>
              <span style={{ fontSize:13, fontWeight:700, color:"#FF2D8A", background:"rgba(255,45,138,.09)", borderRadius:50, padding:"3px 12px", border:"1px solid rgba(255,45,138,.25)" }}>
                {currentStyle?.label}
              </span>
            </div>

            <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
              <button className="dv-cta" onClick={downloadResult}>⬇️ Download Art</button>
              <button className="dv-ghost" onClick={reset}>🔄 Try Another</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
