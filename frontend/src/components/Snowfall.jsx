import { useEffect, useRef } from "react";

export default function Snowfall({ enabled }) {
    const canvasRef = useRef(null);
    useEffect(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!enabled || reduce) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        let w = 0, h = 0, raf = 0, running = true;
        const flakes = [];
        const isMobile = window.innerWidth < 768;
        const count = isMobile ? 40 : 80;

        const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
        resize();
        window.addEventListener("resize", resize);

        for (let i = 0; i < count; i++) {
            flakes.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
                r: 1 + Math.random() * 3,
                v: 0.4 + Math.random() * 1.1,
                d: Math.random() * Math.PI * 2,
                o: 0.35 + Math.random() * 0.55
            });
        }

        const draw = () => {
            if (!running) return;
            ctx.clearRect(0, 0, w, h);
            for (const f of flakes) {
                f.d += 0.01;
                f.y += f.v;
                f.x += Math.sin(f.d) * 0.6;
                if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
                if (f.x > w + 5) f.x = -5;
                if (f.x < -5) f.x = w + 5;
                ctx.beginPath();
                ctx.fillStyle = `rgba(255, 248, 235, ${f.o})`;
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
            }
            raf = requestAnimationFrame(draw);
        };

        const onVis = () => {
            if (document.hidden) { running = false; cancelAnimationFrame(raf); }
            else { running = true; raf = requestAnimationFrame(draw); }
        };
        document.addEventListener("visibilitychange", onVis);
        raf = requestAnimationFrame(draw);

        return () => {
            running = false;
            cancelAnimationFrame(raf);
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", onVis);
            ctx.clearRect(0, 0, w, h);
        };
    }, [enabled]);

    if (!enabled) return null;
    return <canvas ref={canvasRef} aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 20 }} />;
}
