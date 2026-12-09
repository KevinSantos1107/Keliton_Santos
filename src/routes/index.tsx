import { createFileRoute } from "@tanstack/react-router";
import { forwardRef, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { patchPortraitBackFlip, patchPortraitReverseBack } from "@/lib/patchPageFlip";

const HTMLFlipBook = lazy(() => import("react-pageflip"));
import capa from "@/assets/pai-capa.jpg";
import quem from "@/assets/pai-quem.jpg";
import inicio from "@/assets/pai-inicio.jpg";
import crescimento from "@/assets/pai-crescimento.jpg";
import consagracao from "@/assets/pai-consagracao.jpg";
import carta from "@/assets/pai-carta.jpg";
import trilha from "@/assets/tempo-de-celebrar.mp3";

const NOME = "Pastor Keliton";
const NOME_COMPLETO = "Keliton Alves dos Santos";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${NOME} — Uma história de fé` },
      { name: "description", content: "Um livro digital em homenagem à consagração ao pastorado." },
      { property: "og:title", content: `${NOME} — Uma história de fé` },
      { property: "og:description", content: "Um livro digital em homenagem à consagração ao pastorado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Livro,
});

type PaginaProps = { children: ReactNode; hard?: boolean; className?: string };
const Pagina = forwardRef<HTMLDivElement, PaginaProps>(({ children, hard, className = "" }, ref) => (
  <div ref={ref} data-density={hard ? "hard" : "soft"} className="folha-livro">
    <div className={`folha-conteudo h-full w-full ${className}`}>{children}</div>
  </div>
));
Pagina.displayName = "Pagina";

function Foto({ src, alt, filtro, posicao = "" }: { src: string; alt: string; filtro?: "sepia-forte" | "sepia-leve"; posicao?: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6 md:p-10">
      <div className="foto-moldura h-full w-full">
        <img src={src} alt={alt} className={`h-full w-full object-cover ${posicao} ${filtro ?? ""}`} />
      </div>
    </div>
  );
}

function PaginaTexto({ n, titulo, children }: { n: string; titulo: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col justify-center overflow-y-auto px-7 py-10 text-center md:px-12">
      <p className="font-ui text-xs uppercase tracking-[0.35em] text-primary">{n}</p>
      <h2 className="mt-3 font-display text-4xl leading-tight text-foreground md:text-5xl">{titulo}</h2>
      <div className="ornamento mx-auto mt-5 mb-6" />
      <div className="space-y-4 font-display text-lg leading-relaxed text-foreground/85">{children}</div>
    </div>
  );
}

const CARTA = [
  "Pai,",
  "Obrigado por me mostrar Deus no jeito como você vive. Por cada oração, cada conselho, cada abraço nos dias difíceis.",
  "Ver você chegar até aqui é ver a fidelidade de Deus com os meus próprios olhos. Tenho muito orgulho do homem, do pai e agora do pastor que você é.",
  "Que o Senhor continue te usando — e que a gente esteja sempre ao seu lado.",
  "Com todo o meu amor,",
  "sua família",
];
const TEXTO_CARTA = CARTA.join("");
const TOTAL_CARTA = TEXTO_CARTA.length;

function Escrita({ ativo }: { ativo: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!ativo || n >= TOTAL_CARTA) return;
    const t = window.setTimeout(() => setN((x) => x + 1), n === 0 ? 900 : /[.,—]/.test(TEXTO_CARTA[n - 1] ?? "") ? 260 : 30 + Math.random() * 45);
    return () => window.clearTimeout(t);
  }, [ativo, n]);
  let resto = n;
  return (
    <div className="font-mao mt-4 space-y-2 text-[1.35rem] leading-snug text-[oklch(0.32_0.06_260)] sm:text-2xl md:text-3xl lg:text-2xl xl:text-3xl">
      {CARTA.map((linha, i) => {
        const vis = Math.max(0, Math.min(linha.length, resto));
        const escrevendo = ativo && n < TOTAL_CARTA && resto >= 0 && (resto < linha.length);
        resto -= linha.length;
        return (
          <p key={i} className={i >= 4 ? (i === 5 ? "text-3xl" : "pt-2") : ""}>
            <span>{linha.slice(0, vis)}</span>
            {escrevendo && <span className="caneta" aria-hidden />}
            <span className="opacity-0">{linha.slice(vis)}</span>
          </p>
        );
      })}
    </div>
  );
}

type Livro = { pageFlip: () => { flipNext: () => void; flipPrev: () => void } };

function Livro() {
  const [tocando, setTocando] = useState(false);
  const [montado, setMontado] = useState(false);
  const [tam, setTam] = useState({ w: 520, h: 720, celular: false });
  const [pagina, setPagina] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const livro = useRef<Livro | null>(null);
  const somCtx = useRef<AudioContext | null>(null);

  useEffect(() => {
    const medir = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const celular = w < 900 || h > w * 1.1;
      setTam(celular ? { w, h, celular } : { w: 520, h: 720, celular });
    };
    medir();
    setMontado(true);
    let t = 0;
    const onResize = () => { window.clearTimeout(t); t = window.setTimeout(medir, 250); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  function somPapel() {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = somCtx.current ?? (somCtx.current = new Ctx());
      const dur = 0.45;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 2 * (0.6 + 0.4 * Math.random()); }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.6;
      const g = ctx.createGain(); g.gain.value = 0.06;
      src.connect(f).connect(g).connect(ctx.destination); src.start();
    } catch { /* sem som */ }
  }

  function tocar() {
    const a = audio.current;
    if (!a || !a.paused) return;
    a.volume = 0.5;
    a.play().then(() => setTocando(true)).catch(() => setTocando(false));
  }
  const proxima = () => { tocar(); livro.current?.pageFlip().flipNext(); };
  const anterior = () => livro.current?.pageFlip().flipPrev();

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") proxima();
      if (e.key === "ArrowLeft") anterior();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const paginas = [
    <Pagina key="capa" hard className="capa">
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="capa-retrato mb-6 h-32 w-32 overflow-hidden rounded-full md:h-40 md:w-40">
          <img src={capa} alt={NOME} className="h-full w-full object-cover object-top" />
        </div>
        <p className="font-ui text-xs uppercase tracking-[0.4em] text-primary">Uma história de fé</p>
        <h1 className="mt-4 font-display text-5xl text-foreground md:text-6xl">{NOME}</h1>
        <p className="mt-3 font-ui text-[10px] uppercase tracking-[0.3em] text-muted-foreground">{NOME_COMPLETO}</p>
        <div className="ornamento mx-auto mt-6" />
        <p className="mt-6 max-w-xs font-display text-xl italic text-foreground/80">“Combati o bom combate, acabei a carreira, guardei a fé.”</p>
        <p className="mt-2 font-ui text-xs tracking-widest text-muted-foreground">2 TIMÓTEO 4:7</p>
        <button onClick={(e) => { e.stopPropagation(); proxima(); }}
          className="font-ui mt-8 rounded-full border border-primary bg-primary px-8 py-3 text-sm uppercase tracking-[0.25em] text-primary-foreground shadow-[var(--sombra)] transition hover:scale-105">
          Abrir o livro
        </button>
      </div>
    </Pagina>,
    <Pagina key="f1"><Foto src={quem} alt="Meu pai pregando" posicao="object-[50%_12%]" /></Pagina>,
    <Pagina key="t1"><PaginaTexto n="Capítulo I" titulo="Quem ele é">
      <p>Antes de qualquer título, ele é um homem de fé. Daqueles que oram em silêncio e agem com o coração aberto.</p>
      <p>Marido dedicado, pai presente, trabalhador incansável. Um exemplo que não precisa de palavras — basta olhar para a forma como ele vive.</p>
    </PaginaTexto></Pagina>,
    <Pagina key="f2"><Foto src={inicio} alt="Meu pai em um passeio" filtro="sepia-forte" /></Pagina>,
    <Pagina key="t2"><PaginaTexto n="Capítulo II" titulo="O início">
      <p>Tudo começou com um chamado simples e um sim sincero. Como evangelista, ele saiu levando a Palavra com a coragem de quem sabe em quem crê.</p>
      <p>Foram passos pequenos, portas batidas, visitas, conversas — sementes lançadas com fé, sem pressa de ver a colheita.</p>
    </PaginaTexto></Pagina>,
    <Pagina key="f3"><Foto src={crescimento} alt="Meu pai à beira-mar" filtro="sepia-leve" /></Pagina>,
    <Pagina key="t3"><PaginaTexto n="Capítulo III" titulo="Crescimento">
      <p>O tempo trouxe raízes mais fundas. Como presbítero, ele aprendeu a cuidar, aconselhar e servir com ainda mais zelo.</p>
      <p>Cada desafio virou aprendizado, cada lágrima virou oração. A fé amadureceu — firme, constante, fiel.</p>
    </PaginaTexto></Pagina>,
    <Pagina key="f4" className="consagracao"><Foto src={consagracao} alt="Meu pai de braços abertos, celebrando" /></Pagina>,
    <Pagina key="t4" className="consagracao"><PaginaTexto n="Capítulo IV" titulo="A consagração">
      <p className="text-2xl">Hoje, o céu e a terra celebram.</p>
      <p>Toda a caminhada — cada sermão, cada visita, cada joelho dobrado — encontra aqui o seu coroamento. Ele é consagrado <em>pastor</em>.</p>
      <p>Não como fim da estrada, mas como a confirmação de que Deus honra quem permanece fiel.</p>
    </PaginaTexto></Pagina>,
    <Pagina key="f5"><Foto src={carta} alt="Meu pai com a família" /></Pagina>,
    <Pagina key="t5">
      <div className="flex h-full flex-col justify-center overflow-y-auto px-6 py-8 md:px-10">
        <p className="font-ui text-xs uppercase tracking-[0.35em] text-primary">Uma carta para você</p>
        <Escrita ativo={tam.celular ? pagina >= 10 : pagina >= 9} />
      </div>
    </Pagina>,
    <Pagina key="contracapa" hard className="capa">
      <div className="flex h-full flex-col items-center justify-center px-8 text-center">
        <div className="ornamento mx-auto" />
        <p className="mt-6 font-display text-3xl italic text-foreground/85">“Apascentai o rebanho de Deus que está entre vós.”</p>
        <p className="mt-3 font-ui text-xs tracking-widest text-muted-foreground">1 PEDRO 5:2</p>
        <p className="mt-10 font-display text-2xl text-foreground">{NOME}</p>
        <div className="ornamento mx-auto mt-6" />
      </div>
    </Pagina>,
  ];
  const total = paginas.length;

  return (
    <main className="livro relative flex h-[100dvh] w-full items-center justify-center overflow-hidden select-none">
      <audio ref={audio} src={trilha} loop preload="auto" />
      <div className={tam.celular ? "h-full w-full" : "h-[88vh] w-[min(94vw,1300px)]"}>
        {montado && (
          <Suspense fallback={null}>
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <HTMLFlipBook {...({} as any)} key={`${tam.w}x${tam.h}`}
              ref={livro}
              width={tam.w} height={tam.h} size="stretch"
              minWidth={tam.celular ? Math.round(tam.w * 0.9) : 280} maxWidth={tam.celular ? tam.w : 650} minHeight={tam.celular ? Math.round(tam.h * 0.9) : 400} maxHeight={tam.celular ? tam.h : 1000}
              drawShadow maxShadowOpacity={0.55} showCover usePortrait={tam.celular} startPage={pagina} mobileScrollSupport={false}
              flippingTime={800} useMouseEvents clickEventForward showPageCorners
              className="livro-flip" style={{}}
              onInit={() => { const pf = livro.current?.pageFlip(); patchPortraitBackFlip(pf); patchPortraitReverseBack(pf); }}
              onFlip={(e: { data: number }) => { setPagina(e.data); somPapel(); tocar(); }}
            >
              {paginas}
            </HTMLFlipBook>
          </Suspense>
        )}
      </div>

      <button
        aria-label={tocando ? "Pausar música" : "Tocar música"}
        onClick={() => { if (tocando) { audio.current?.pause(); setTocando(false); } else tocar(); }}
        className="font-ui absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-background/70 text-primary backdrop-blur-sm"
      >
        {tocando ? (
          <span className="flex h-4 items-end gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="barra w-0.5 bg-primary" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
        ) : <span className="text-sm">♪</span>}
      </button>

      {pagina > 0 && (
        <button aria-label="Página anterior" onClick={anterior}
          className="font-ui absolute bottom-5 left-4 z-10 h-11 w-11 rounded-full border border-primary/40 bg-background/70 text-xl text-primary backdrop-blur-sm transition hover:bg-primary hover:text-primary-foreground">‹</button>
      )}
      {pagina < total - 1 && pagina > 0 && (
        <button aria-label="Próxima página" onClick={proxima}
          className="font-ui absolute bottom-5 right-4 z-10 h-11 w-11 rounded-full border border-primary/40 bg-background/70 text-xl text-primary backdrop-blur-sm transition hover:bg-primary hover:text-primary-foreground">›</button>
      )}
    </main>
  );
}
