import { useRef, useEffect, useCallback } from "react";

// Zone de signature tracée au doigt ou à la souris. Renvoie une image PNG (data URL).
export default function SignaturePad({ onChange }) {
  const ref = useRef(null);
  const drawing = useRef(false);

  const init = useCallback(() => {
    const c = ref.current;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111";
  }, []);

  useEffect(() => { init(); }, [init]);

  const pos = (e) => {
    const r = ref.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e) => {
    drawing.current = true;
    ref.current.setPointerCapture(e.pointerId);
    const { x, y } = pos(e);
    const ctx = ref.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
  };
  const move = (e) => {
    if (!drawing.current) return;
    const { x, y } = pos(e);
    const ctx = ref.current.getContext("2d");
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(ref.current.toDataURL("image/png"));
  };
  const clear = () => {
    const c = ref.current;
    c.getContext("2d").clearRect(0, 0, c.offsetWidth, c.offsetHeight);
    onChange(null);
  };

  return (
    <div>
      <canvas
        ref={ref}
        aria-label="Zone de signature : tracez votre signature"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="w-full h-40 rounded-xl bg-white border border-neutral-300 touch-none cursor-crosshair"
      />
      <button type="button" onClick={clear} className="mt-2 text-xs text-neutral-500 underline hover:text-neutral-900">
        Effacer et recommencer
      </button>
    </div>
  );
}
