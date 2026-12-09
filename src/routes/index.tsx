import { createFileRoute } from "@tanstack/react-router";
import { createContext, forwardRef, lazy, memo, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { isVerticalScrollBlocked, markVerticalScroll, patchPortraitBackFlip, patchPortraitReverseBack } from "@/lib/patchPageFlip";

const PaginaAtualContext = createContext({ pagina: 0, celular: false });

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

function useScrollVerticalNoLivro() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let inicio: { x: number; y: number } | null = null;
    let rolando = false;

    const onTouchStart = (e: globalThis.TouchEvent) => {
      const t = e.touches[0];
      inicio = t ? { x: t.clientX, y: t.clientY } : null;
      rolando = false;
    };

    const onTouchMove = (e: globalThis.TouchEvent) => {
      if (el.scrollHeight <= el.clientHeight || !inicio) return;
      const t = e.touches[0];
      if (!t) return;
      if (rolando) {
        e.stopPropagation();
        return;
      }
      const dx = Math.abs(t.clientX - inicio.x);
      const dy = Math.abs(t.clientY - inicio.y);
      // Trava o gesto como scroll vertical assim que dy > dx, impedindo que o page-flip vire a página
      if (dy > 6 && dy > dx) {
        rolando = true;
        markVerticalScroll(true);
        e.stopPropagation();
      }
    };

    const finalizarScroll = () => {
      if (rolando) {
        rolando = false;
        markVerticalScroll(false);
      }
      inicio = null;
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", finalizarScroll, { passive: true });
    el.addEventListener("touchcancel", finalizarScroll, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", finalizarScroll);
      el.removeEventListener("touchcancel", finalizarScroll);
    };
  }, []);

  return ref;
}

type PaginaProps = { children: ReactNode; hard?: boolean; className?: string };
const Pagina = forwardRef<HTMLDivElement, PaginaProps>(({ children, hard, className = "" }, ref) => (
  <div ref={ref} data-density={hard ? "hard" : "soft"} className="folha-livro">
    <div className={`folha-conteudo h-full w-full ${className}`}>{children}</div>
  </div>
));
Pagina.displayName = "Pagina";

const Foto = memo(function Foto({ src, alt, filtro, posicao = "" }: { src: string; alt: string; filtro?: "sepia-forte" | "sepia-leve"; posicao?: string }) {
  return (
    <div className="flex h-full items-center justify-center p-5 pb-16 sm:p-8 sm:pb-16 md:p-10">
      <div className="foto-moldura h-full w-full">
        <img src={src} alt={alt} className={`h-full w-full object-cover ${posicao} ${filtro ?? ""}`} />
      </div>
    </div>
  );
});

const PaginaTexto = memo(function PaginaTexto({ n, titulo, children }: { n: string; titulo: string; children: ReactNode }) {
  const scrollRef = useScrollVerticalNoLivro();
  return (
    <div
      ref={scrollRef}
      className="pagina-scroll flex h-full flex-col overflow-y-auto px-6 pt-14 pb-20 sm:px-9 md:px-11 md:py-10"
    >
      <div className="my-auto mx-auto w-full max-w-[44ch]">
        <header className="text-center">
          <p className="font-ui text-[11px] uppercase tracking-[0.32em] text-primary sm:text-xs">{n}</p>
          <h2 className="mt-2 font-display text-3xl leading-tight text-foreground sm:text-4xl md:text-[2.65rem]">{titulo}</h2>
          <div className="ornamento mx-auto mt-3.5 mb-5 sm:mt-4 sm:mb-6" />
        </header>
        <div className="capitulo-corpo space-y-3.5 text-left font-display text-[15.5px] leading-[1.62] text-foreground/88 sm:text-[17px] md:text-[17.5px] md:leading-[1.68]">
          {children}
        </div>
      </div>
    </div>
  );
});

const CARTA = [
  "Pai,",
  "Hoje é um daqueles momentos em que o coração fica cheio de orgulho. Ver você chegando até aqui me faz pensar em toda a sua caminhada e em como é especial poder acompanhar mais essa etapa da sua vida.",
  "Quero que saiba o quanto eu te amo e o quanto você é importante para mim. Tenho em você uma grande inspiração, não apenas pela sua caminhada com Deus, mas pelo homem que você é. Admiro sua maneira de enxergar a vida, sua dedicação, sua inteligência e, principalmente, o carinho e o cuidado que sempre teve comigo.",
  "Obrigado por estar presente, por apoiar meus sonhos, por acreditar em mim, pelos conselhos e por todos os ensinamentos que carrego comigo. Ter você como pai é algo pelo qual sou muito grato.",
  "Desejo que essa nova fase seja repleta de bênçãos, que você tenha sempre sabedoria, força e saúde para continuar sua caminhada. Que Deus permita que você realize seus sonhos e continue usando sua vida para alcançar e transformar outras vidas.",
  "Tenho muito orgulho de você, pai. E, independentemente de qualquer título, sempre vou olhar para você com o mesmo amor, carinho e admiração.",
  "Eu te amo!",
];
const TEXTO_CARTA = CARTA.join("");
const TOTAL_CARTA = TEXTO_CARTA.length;

const Escrita = memo(function Escrita() {
  const { pagina, celular } = useContext(PaginaAtualContext);
  const ativo = celular ? pagina >= 10 : pagina >= 9;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!ativo || n >= TOTAL_CARTA) return;
    const delay = n === 0 ? 600 : /[.,—!]/.test(TEXTO_CARTA[n - 1] ?? "") ? 130 : 16 + Math.random() * 18;
    const t = window.setTimeout(() => setN((x) => x + 1), delay);
    return () => window.clearTimeout(t);
  }, [ativo, n]);

  let resto = n;
  return (
    <div className="font-mao mt-3 space-y-2.5 text-[1.2rem] leading-[1.38] text-[oklch(0.32_0.06_260)] sm:text-[1.35rem] md:text-[1.42rem]">
      {CARTA.map((linha, i) => {
        const vis = Math.max(0, Math.min(linha.length, resto));
        const escrevendo = ativo && n < TOTAL_CARTA && resto >= 0 && resto < linha.length;
        const ultima = i === CARTA.length - 1;
        resto -= linha.length;
        return (
          <p key={i} className={ultima ? "pt-1.5 text-[1.5rem] font-semibold text-primary sm:text-[1.7rem]" : i === 0 ? "text-[1.35rem] sm:text-[1.5rem]" : ""}>
            <span>{linha.slice(0, vis)}</span>
            {escrevendo && <span className="caneta" aria-hidden />}
            <span className="opacity-0">{linha.slice(vis)}</span>
          </p>
        );
      })}
    </div>
  );
});

const ROTULOS_PAGINAS = [
  "Capa",
  "Capítulo I",
  "Capítulo I · Quem ele é",
  "Capítulo II",
  "Capítulo II · O início",
  "Capítulo III",
  "Capítulo III · Crescimento",
  "Capítulo IV",
  "Capítulo IV · A consagração",
  "Uma carta para você",
  "Uma carta para você",
  "Contracapa",
];

type LivroRef = { pageFlip: () => { flipNext: () => void; flipPrev: () => void } };

function Livro() {
  const [tocando, setTocando] = useState(false);
  const [montado, setMontado] = useState(false);
  const [tam, setTam] = useState({ w: 520, h: 720, celular: false });
  const [pagina, setPagina] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const livro = useRef<LivroRef | null>(null);
  const somCtx = useRef<AudioContext | null>(null);
  const somBuf = useRef<AudioBuffer | null>(null);
  const fotosPreload = useRef<HTMLImageElement[]>([]);
  const toqueTap = useRef<{ x: number; y: number; tempo: number } | null>(null);
  const scrollCartaRef = useScrollVerticalNoLivro();

  useEffect(() => {
    // Pré-carrega imediatamente todas as fontes (inclusive de páginas ocultas) para não desformatar ao virar
    if ("fonts" in document) {
      const fontes = [
        '400 16px "Cormorant Garamond"',
        '500 18px "Cormorant Garamond"',
        'italic 400 16px "Cormorant Garamond"',
        '400 14px "Inter"',
        '500 14px "Inter"',
        '500 24px "Caveat"',
        '600 24px "Caveat"',
      ];
      for (const f of fontes) {
        document.fonts.load(f).catch(() => {});
      }
    }

    // Baixa e decodifica as fotos em ordem de leitura desde o início, mantendo referência em memória
    const fotos = [quem, inicio, crescimento, consagracao, carta];
    fotosPreload.current = fotos.map((src) => {
      const img = new Image();
      img.src = src;
      img.decode?.().catch(() => {});
      return img;
    });

    return () => {
      fotosPreload.current = [];
    };
  }, []);

  useEffect(() => {
    const medir = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const celular = w < 900 || h > w * 1.1;
      setTam((prev) => {
        const prox = celular ? { w, h, celular } : { w: 540, h: 740, celular };
        // Evita remontar o livro no celular quando apenas a barra do navegador muda a altura
        if (prev.celular && prox.celular && prev.w === prox.w && Math.abs(prev.h - prox.h) < 120) {
          return prev;
        }
        return prox;
      });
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
      let buf = somBuf.current;
      if (!buf) {
        const dur = 0.45;
        buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 2 * (0.6 + 0.4 * Math.random()); }
        somBuf.current = buf;
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.6;
      const g = ctx.createGain(); g.gain.value = 0.06;
      src.connect(f).connect(g).connect(ctx.destination); src.start();
    } catch { /* sem som */ }
  }

  const tocar = useCallback(() => {
    const a = audio.current;
    if (!a || !a.paused) return;
    a.volume = 0.5;
    a.play().then(() => setTocando(true)).catch(() => setTocando(false));
  }, []);
  const proxima = useCallback(() => { tocar(); livro.current?.pageFlip().flipNext(); }, [tocar]);
  const anterior = useCallback(() => livro.current?.pageFlip().flipPrev(), []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") proxima();
      if (e.key === "ArrowLeft") anterior();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [proxima, anterior]);

  const paginas = useMemo(() => [
    <Pagina key="capa" hard className="capa">
      <div className="flex h-full flex-col items-center justify-center px-6 py-8 text-center">
        <div className="capa-retrato mb-4 h-28 w-28 overflow-hidden rounded-full sm:mb-6 sm:h-36 sm:w-36 md:h-40 md:w-40">
          <img src={capa} alt={NOME} decoding="async" fetchPriority="high" className="h-full w-full object-cover object-top" />
        </div>
        <p className="font-ui text-[11px] uppercase tracking-[0.38em] text-primary sm:text-xs">Uma história de fé</p>
        <h1 className="mt-3 font-display text-4xl text-foreground sm:mt-4 sm:text-5xl md:text-6xl">{NOME}</h1>
        <p className="mt-2 font-ui text-[10px] uppercase tracking-[0.28em] text-muted-foreground sm:mt-3">{NOME_COMPLETO}</p>
        <div className="ornamento mx-auto mt-4 sm:mt-6" />
        <p className="mt-4 max-w-xs font-display text-lg italic leading-snug text-foreground/80 sm:mt-6 sm:text-xl">
          “Combati o bom combate, terminei a corrida, guardei a fé.”
        </p>
        <p className="mt-2 font-ui text-[11px] tracking-widest text-muted-foreground sm:text-xs">2 TIMÓTEO 4:7</p>
        <button
          onClick={(e) => { e.stopPropagation(); proxima(); }}
          className="font-ui mt-6 rounded-full border border-primary bg-primary px-7 py-2.5 text-xs uppercase tracking-[0.25em] text-primary-foreground shadow-[var(--sombra)] transition hover:scale-105 sm:mt-8 sm:px-8 sm:py-3 sm:text-sm"
        >
          Abrir o livro
        </button>
      </div>
    </Pagina>,

    <Pagina key="f1"><Foto src={quem} alt="Pastor Keliton pregando" posicao="object-[50%_12%]" /></Pagina>,
    <Pagina key="t1">
      <PaginaTexto n="Capítulo I" titulo="Quem ele é">
        <p>Antes de qualquer título, existe um homem. Antes de ser chamado de pastor, existe alguém que, dentro de casa, sempre foi chamado de pai.</p>
        <p>Um homem de honra, de coração tranquilo e espírito alegre. Alguém que nunca deixou de buscar o melhor para sua família, que esteve presente, acompanhou cada etapa e fez dos seus conselhos e ensinamentos parte da nossa história.</p>
        <p>Sua maneira de enxergar a vida, sua inteligência e seu jeito de lidar com as pessoas são características que despertam admiração. Mas, acima de tudo, é o homem que você é que nos faz ter tanto orgulho.</p>
        <p>Talvez você nem perceba quantas coisas ensinou ao longo dos anos, quantas vezes foi exemplo sem precisar dizer uma palavra e quantas vidas tocou simplesmente sendo quem é.</p>
        <p>Hoje, celebramos uma nova etapa da sua caminhada. Mas, para nós, o carinho, a admiração e o amor por você sempre existiram, muito antes de qualquer título.</p>
      </PaginaTexto>
    </Pagina>,

    <Pagina key="f2"><Foto src={inicio} alt="Pastor Keliton em um passeio" filtro="sepia-forte" /></Pagina>,
    <Pagina key="t2">
      <PaginaTexto n="Capítulo II" titulo="O início">
        <p>Toda grande história tem um começo. E, às vezes, os começos mais importantes acontecem de maneiras que jamais poderíamos imaginar. A sua começou de forma inesperada.</p>
        <p>Em um dia comum, enquanto passava de carro em frente a uma igreja, você ouviu uma voz dizendo para parar. Sem compreender o que estava acontecendo, deu algumas voltas pelo quarteirão, mas a voz continuava. A igreja costumava estar cheia, encontrar uma vaga era difícil, mas naquele dia havia um lugar disponível, justamente em frente à entrada.</p>
        <p>Você decidiu parar. E aquele que parecia ser apenas mais um dia se tornou o primeiro passo de uma caminhada que mudaria sua história.</p>
        <p>Antes disso, a música já fazia parte da sua vida. Houve um tempo em que você cantava sertanejo ao lado do seu irmão, formando uma dupla que guardava suas próprias histórias. Mais tarde, a música continuaria presente em sua trajetória, agora encontrando um novo espaço no louvor.</p>
        <p>Assim começaram os primeiros passos de uma caminhada que, ao longo dos anos, o levaria a servir, cuidar de pessoas e descobrir cada vez mais o propósito de Deus para sua vida.</p>
      </PaginaTexto>
    </Pagina>,

    <Pagina key="f3"><Foto src={crescimento} alt="Pastor Keliton à beira-mar" filtro="sepia-leve" /></Pagina>,
    <Pagina key="t3">
      <PaginaTexto n="Capítulo III" titulo="Crescimento">
        <p>Ao longo dos anos, sua caminhada com Deus foi sendo construída passo a passo. O que começou com uma visita inesperada à igreja se tornou uma história de dedicação, serviço e compromisso com o Reino.</p>
        <p>Durante boa parte dessa trajetória, o louvor foi uma das formas pelas quais você serviu. Mais tarde, vieram novas responsabilidades: primeiro como evangelista e, depois, como presbítero. Cada etapa trouxe novas oportunidades de servir, aprender e cuidar de pessoas.</p>
        <p>Você sempre demonstrou disposição para ajudar, atenção aos irmãos e prazer em aconselhar. Também encontrou na pregação uma maneira especial de compartilhar aquilo em que acredita. Com um jeito próprio de transmitir a Palavra, suas mensagens conquistaram pessoas e passaram a levá-lo também a outras igrejas, onde frequentemente é convidado para pregar.</p>
        <p>Sua dedicação também se revela na maneira como busca novas formas de fortalecer a igreja e aproximar as pessoas. Ao conhecer, em outras igrejas, experiências com grupos de comunhão, você encontrou inspiração para iniciar o Karpos, um projeto que hoje faz parte da sua dedicação e do seu cuidado com a igreja.</p>
        <p>Talvez nem todas as mudanças que Deus realizou em você possam ser colocadas em palavras. Mas elas fazem parte de uma história que continua sendo escrita, através de cada serviço, cada mensagem e cada pessoa que encontra em você alguém disposto a ajudar.</p>
      </PaginaTexto>
    </Pagina>,

    <Pagina key="f4" className="consagracao"><Foto src={consagracao} alt="Pastor Keliton pregando com o microfone" posicao="object-[50%_20%]" /></Pagina>,
    <Pagina key="t4" className="consagracao">
      <PaginaTexto n="Capítulo IV" titulo="A consagração">
        <p className="text-[17px] font-medium text-foreground sm:text-[19px]">Existem momentos que carregam o significado de muitos anos. A sua consagração é um deles.</p>
        <p>Depois de uma longa caminhada de fé, dedicação e serviço, chega o momento de receber oficialmente um título que, de certa forma, muitas pessoas já reconheciam em você há muito tempo.</p>
        <p>Para quem acompanhou sua trajetória, essa não é apenas a chegada de uma nova posição, mas o reconhecimento de uma história construída ao longo dos anos. Uma história de alguém que se dedicou à igreja, compartilhou a Palavra, aconselhou pessoas e esteve disposto a servir.</p>
        <p>Para nós, sua família, esse momento é motivo de um orgulho imenso. É emocionante ver você alcançar essa etapa e poder celebrar tudo o que construiu até aqui.</p>
        <p>Queremos que você saiba que reconhecemos sua caminhada, temos orgulho do homem que você é e estaremos ao seu lado nessa nova fase. O título de pastor chega oficialmente agora, mas o nosso respeito, carinho e admiração por você vêm de muito antes.</p>
      </PaginaTexto>
    </Pagina>,

    <Pagina key="f5"><Foto src={carta} alt="Pastor Keliton com a família" /></Pagina>,
    <Pagina key="t5">
      <div
        ref={scrollCartaRef}
        className="pagina-scroll flex h-full flex-col overflow-y-auto px-6 pt-14 pb-20 sm:px-9 md:px-10 md:py-10"
      >
        <div className="my-auto mx-auto w-full max-w-[42ch]">
          <p className="font-ui text-[11px] uppercase tracking-[0.35em] text-primary sm:text-xs">Uma carta para você</p>
          <div className="ornamento mt-3 mb-2 !mx-0 w-14" />
          <Escrita />
        </div>
      </div>
    </Pagina>,

    <Pagina key="contracapa" hard className="capa">
      <div className="flex h-full flex-col items-center justify-center px-8 text-center">
        <div className="ornamento mx-auto" />
        <p className="mt-6 max-w-sm font-display text-2xl italic leading-relaxed text-foreground/85 sm:text-3xl">
          “Pastoreai o rebanho de Deus que está entre vós, não por constrangimento, mas espontaneamente, como Deus quer.”
        </p>
        <p className="mt-4 font-ui text-xs tracking-widest text-muted-foreground">1 PEDRO 5:2</p>
        <p className="mt-10 font-display text-2xl text-foreground">{NOME}</p>
        <p className="mt-1 font-ui text-[10px] uppercase tracking-[0.28em] text-muted-foreground">{NOME_COMPLETO}</p>
        <div className="ornamento mx-auto mt-6" />
      </div>
    </Pagina>,
  ], [proxima, scrollCartaRef]);
  const total = paginas.length;
  const rotuloAtual = ROTULOS_PAGINAS[pagina] ?? "";
  const contextoPagina = useMemo(() => ({ pagina, celular: tam.celular }), [pagina, tam.celular]);

  const aoTocarLivro = (e: TouchEvent<HTMLDivElement>) => {
    if (!tam.celular) return;
    const t = e.touches[0];
    toqueTap.current = t ? { x: t.clientX, y: t.clientY, tempo: Date.now() } : null;
  };

  const aoSoltarLivro = (e: TouchEvent<HTMLDivElement>) => {
    if (!tam.celular || !toqueTap.current) return;
    const ini = toqueTap.current;
    toqueTap.current = null;
    if (isVerticalScrollBlocked()) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const alvo = e.target as HTMLElement | null;
    if (alvo?.closest("button, a, input, [role='button']")) return;
    const dx = Math.abs(t.clientX - ini.x);
    const dy = Math.abs(t.clientY - ini.y);
    // Toque rápido no mobile vira a página (igual ao clique no desktop)
    if (dx < 10 && dy < 10 && Date.now() - ini.tempo < 300) {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      if (pagina === 0 || t.clientX >= rect.left + rect.width * 0.35) {
        proxima();
      } else {
        anterior();
      }
    }
  };

  return (
    <main className="livro relative flex h-[100dvh] w-full items-center justify-center overflow-hidden select-none">
      <audio ref={audio} src={trilha} loop preload="none" />
      <div
        onTouchStart={aoTocarLivro}
        onTouchEnd={aoSoltarLivro}
        className={tam.celular ? "h-full w-full" : "h-[90vh] w-[min(94vw,1320px)]"}
      >
        {montado && (
          <PaginaAtualContext.Provider value={contextoPagina}>
            <Suspense fallback={null}>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <HTMLFlipBook {...({} as any)} key={`${tam.w}x${tam.h}`}
                ref={livro}
                width={tam.w} height={tam.h} size="stretch"
                minWidth={tam.celular ? Math.round(tam.w * 0.9) : 280} maxWidth={tam.celular ? tam.w : 660} minHeight={tam.celular ? Math.round(tam.h * 0.9) : 400} maxHeight={tam.celular ? tam.h : 1000}
                drawShadow maxShadowOpacity={0.55} showCover usePortrait={tam.celular} startPage={pagina} mobileScrollSupport={true}
                renderOnlyPageLengthChange={true}
                flippingTime={800} useMouseEvents clickEventForward showPageCorners
                className="livro-flip" style={{}}
                onInit={() => { const pf = livro.current?.pageFlip(); patchPortraitBackFlip(pf); patchPortraitReverseBack(pf); }}
                onFlip={(e: { data: number }) => { setPagina(e.data); somPapel(); tocar(); }}
              >
                {paginas}
              </HTMLFlipBook>
            </Suspense>
          </PaginaAtualContext.Provider>
        )}
      </div>

      <button
        aria-label={tocando ? "Pausar música" : "Tocar música"}
        onClick={() => { if (tocando) { audio.current?.pause(); setTocando(false); } else tocar(); }}
        className="font-ui absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-background/95 text-primary shadow-sm transition hover:border-primary sm:right-4 sm:top-4 md:bg-background/80 md:backdrop-blur-sm"
      >
        {tocando ? (
          <span className="flex h-4 items-end gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="barra w-0.5 bg-primary" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
        ) : <span className="text-sm">♪</span>}
      </button>

      {pagina > 0 && (
        <>
          <button
            aria-label="Página anterior"
            onClick={anterior}
            className="font-ui absolute bottom-4 left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-background/95 text-xl text-primary shadow-sm transition hover:bg-primary hover:text-primary-foreground sm:bottom-5 sm:h-11 sm:w-11 md:bg-background/85 md:backdrop-blur-sm"
          >
            ‹
          </button>

          <div className="pointer-events-none absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full border border-primary/25 bg-background/95 px-3.5 py-1 sm:bottom-6 md:bg-background/80 md:backdrop-blur-sm">
            <p className="font-ui whitespace-nowrap text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:text-[11px]">
              {rotuloAtual} · {pagina}/{total - 1}
            </p>
          </div>
        </>
      )}
      {pagina < total - 1 && pagina > 0 && (
        <button
          aria-label="Próxima página"
          onClick={proxima}
          className="font-ui absolute bottom-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-background/95 text-xl text-primary shadow-sm transition hover:bg-primary hover:text-primary-foreground sm:bottom-5 sm:h-11 sm:w-11 md:bg-background/85 md:backdrop-blur-sm"
        >
          ›
        </button>
      )}
    </main>
  );
}
