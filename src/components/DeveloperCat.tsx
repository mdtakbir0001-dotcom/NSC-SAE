import { useEffect, useRef, useState } from 'react';

type CatMood = 'coding' | 'sleeping' | 'waking';

const SLEEP_AFTER_MS = 11000;
const WAKE_DURATION_MS = 1750;

export function DeveloperCat() {
  const [mood, setMood] = useState<CatMood>('coding');
  const sleepTimerRef = useRef<number | null>(null);
  const wakeTimerRef = useRef<number | null>(null);

  function clearTimers() {
    if (sleepTimerRef.current !== null) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (wakeTimerRef.current !== null) {
      window.clearTimeout(wakeTimerRef.current);
      wakeTimerRef.current = null;
    }
  }

  function scheduleSleep() {
    if (sleepTimerRef.current !== null) {
      window.clearTimeout(sleepTimerRef.current);
    }
    sleepTimerRef.current = window.setTimeout(() => {
      setMood('sleeping');
    }, SLEEP_AFTER_MS);
  }

  useEffect(() => {
    scheduleSleep();
    return clearTimers;
  }, []);

  function handleTap() {
    clearTimers();
    setMood('waking');
    wakeTimerRef.current = window.setTimeout(() => {
      setMood('coding');
      scheduleSleep();
    }, WAKE_DURATION_MS);
  }

  const isSleeping = mood === 'sleeping';
  const isWaking = mood === 'waking';

  return (
    <button
      type="button"
      onClick={handleTap}
      aria-label={
        isSleeping
          ? 'Developer cat is sleeping — tap to wake him up'
          : isWaking
            ? 'Developer cat woke up happily'
            : 'Developer cat coding — tap him'
      }
      title={isSleeping ? 'Tap to wake up!' : 'Tap me!'}
      className="group relative block select-none cursor-pointer w-[86px] h-[62px] sm:w-[118px] sm:h-[84px] rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] active:scale-95 transition-transform"
    >
      <svg
        viewBox="0 0 144 102"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
      >
        {/* Subtle Desk Surface Line & Ambient Shadow */}
        <ellipse cx="74" cy="91" rx="58" ry="4.5" fill="#0f1e36" fillOpacity="0.08" />
        <line x1="12" y1="90" x2="136" y2="90" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />

        {/* Tiny Espresso Cup (left side of desk) */}
        <g>
          <path
            d="M17.5 72 Q15.5 68 18 64.5 Q20 61.5 18 58.5"
            stroke="#94a3b8"
            strokeWidth="1.3"
            strokeLinecap="round"
            className="dev-cat-steam"
          />
          <path
            d="M22.5 72.5 Q20.5 68.5 23 65.5"
            stroke="#cbd5e1"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="dev-cat-steam-delay"
          />
          <path
            d="M14 75.5 H26.5 V86 C26.5 88.2 24.7 90 22.5 90 H18 C15.8 90 14 88.2 14 86 Z"
            fill="#ffffff"
            stroke="#64748b"
            strokeWidth="1.3"
          />
          <path
            d="M26.5 78 H28.8 C30.4 78 31.3 79.2 31.3 80.8 C31.3 82.4 30.4 83.6 28.8 83.6 H26.5"
            stroke="#64748b"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <rect x="16" y="79" width="8.5" height="2" rx="1" fill="#1d4ed8" fillOpacity="0.85" />
        </g>

        {/* Cat Character Wrapper (jumps on wake, breathes softly on sleep) */}
        <g className={isWaking ? 'dev-cat-jump' : isSleeping ? 'dev-cat-breathe' : ''}>
          {/* Swaying Tail */}
          <path
            d="M42 82 C29 79, 25 65, 31 53 C33.5 48, 37.5 50, 35.5 55 C32 63, 35 72, 44 74"
            fill="#1e293b"
            stroke="#0f1e36"
            strokeWidth="1"
            strokeLinecap="round"
            className={isSleeping ? '' : 'dev-cat-tail'}
          />

          {/* Color-Block Hoodie Outfit */}
          <g>
            {/* Draped Hood Behind Neck */}
            <path
              d="M36.5 64 C35 53, 44 48, 60.5 48 C77 48, 86 53, 84.5 64 L79 67 H42 Z"
              fill="#1e3a8a"
              stroke="#0f1e36"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Main Hoodie Body */}
            <path
              d="M34 90 C34.5 69, 43 58, 60.5 58 C78 58, 85.5 69, 86 90 Z"
              fill="#0f1e36"
            />
            {/* Royal Blue Shoulder Panels */}
            <path
              d="M36.5 72 C39 63, 45 59.5, 51.5 59 L48 75 L35.5 78 Z"
              fill="#1d4ed8"
              fillOpacity="0.72"
            />
            <path
              d="M84 72 C81.5 63, 75.5 59.5, 69 59 L72.5 75 L84.5 78 Z"
              fill="#1d4ed8"
              fillOpacity="0.72"
            />
            {/* Layered Hoodie Collar Folds */}
            <path
              d="M44 59 C47 64, 53 66.5, 60.5 66.5 C68 66.5, 74 64, 77 59"
              stroke="#334155"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path d="M52 59.5 L60.5 70 L69 59.5 Z" fill="#f8fafc" />
            {/* Center Zip Line */}
            <line x1="60.5" y1="70" x2="60.5" y2="90" stroke="#334155" strokeWidth="1.1" />
            {/* Hoodie Front Pocket Seams */}
            <path d="M46 82 L50 90" stroke="#334155" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M75 82 L71 90" stroke="#334155" strokeWidth="1.2" strokeLinecap="round" />
            {/* Crisp Drawstrings */}
            <path d="M53.5 63.5 Q52.5 70, 52.8 76.5" stroke="#e2e8f0" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M67.5 63.5 Q68.5 70, 68.2 76.5" stroke="#e2e8f0" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="51.7" y="76" width="2.2" height="3.2" rx="1" fill="#60a5fa" />
            <rect x="67.1" y="76" width="2.2" height="3.2" rx="1" fill="#60a5fa" />
            {/* Right Sleeve Reaching to Laptop */}
            <path
              d="M73 74 C78 75, 81 79, 82 85"
              stroke="#1e3a8a"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>

          {/* Head Group */}
          <g className={isSleeping ? 'dev-cat-head-sleep' : isWaking ? '' : 'dev-cat-bob'}>
            {/* Sleek Angular Cat Ears */}
            <g className={isSleeping ? '' : 'dev-cat-ear'}>
              <path d="M43.5 36 L39.5 16 L54.5 27 Z" fill="#0f1e36" />
              <path d="M45.5 32.5 L42.8 21.5 L51.8 27.5 Z" fill="#475569" />
            </g>
            <path d="M66.5 27 L81.5 16 L77 36.5 Z" fill="#0f1e36" />
            <path d="M69 27.5 L78 21.5 L75 32.5 Z" fill="#475569" />

            {/* Studio Headphones Band */}
            <path
              d="M40 42 C40 23.5, 81 23.5, 81 42"
              stroke="#334155"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M41.5 40 C42.8 25.5, 78.2 25.5, 79.5 40"
              stroke="#60a5fa"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.7"
            />

            {/* Face Silhouette */}
            <ellipse cx="60.5" cy="43.5" rx="18.2" ry="15" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />

            {/* Stylish Swept-Up Male Quiff & Textured Fringe Hairstyle */}
            <g>
              <path
                d="M43 38 C42.5 28.5, 48.5 21.5, 58 20.2 C62 19.6, 66.5 16.8, 70.5 19.2 C68 21.8, 69 23.5, 72.8 23.8 C76.5 24, 79 29.8, 77.8 37.5 C73.5 32.8, 69 31.8, 65.5 35 C63 31.5, 59 31, 55.8 35.5 C53 32, 48.5 32.5, 45.2 37.2 Z"
                fill="#0f1e36"
              />
              <path
                d="M50 27.5 C54.5 22.8, 62.5 21.8, 67.5 24"
                stroke="#3b82f6"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeOpacity="0.55"
              />
              <path
                d="M54 30.2 C58.5 26.8, 64 26, 69 27.8"
                stroke="#64748b"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeOpacity="0.7"
              />
              <path
                d="M47 32 L45.5 38.5 M59 29.5 L57.5 35.8 M67.5 30.2 L66.5 36.2"
                stroke="#1e293b"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>

            {/* Headphone Ear Cups */}
            <g>
              <rect x="37" y="37.5" width="7.2" height="12.5" rx="3.4" fill="#1e293b" stroke="#0f1e36" strokeWidth="1.1" />
              <rect x="39" y="40.5" width="2" height="6.5" rx="1" fill="#3b82f6" />
              <rect x="76.8" y="37.5" width="7.2" height="12.5" rx="3.4" fill="#1e293b" stroke="#0f1e36" strokeWidth="1.1" />
              <rect x="80" y="40.5" width="2" height="6.5" rx="1" fill="#3b82f6" />
            </g>

            {/* Sleek Blue-Light Developer Glasses */}
            <g stroke="#0f1e36" strokeWidth="1.8" strokeLinejoin="round">
              <rect x="46.8" y="39" width="11.8" height="8" rx="2.2" fill="#dbeafe" fillOpacity="0.46" />
              <rect x="62.4" y="39" width="11.8" height="8" rx="2.2" fill="#dbeafe" fillOpacity="0.46" />
              <line x1="58.6" y1="42.2" x2="62.4" y2="42.2" />
            </g>
            {/* Crisp Glass Glint */}
            <path d="M49 45.2 L52.5 40.7" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.85" />
            <path d="M64.6 45.2 L68.1 40.7" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.85" />

            {/* Eyes by Mood */}
            {isSleeping ? (
              <g stroke="#0f1e36" strokeWidth="1.8" strokeLinecap="round" fill="none">
                <path d="M49.5 43.2 Q52.7 45.6 55.9 43.2" />
                <path d="M65.1 43.2 Q68.3 45.6 71.5 43.2" />
              </g>
            ) : isWaking ? (
              <g stroke="#0f1e36" strokeWidth="1.9" strokeLinecap="round" fill="none">
                <path d="M49.5 44 Q52.7 40.6 55.9 44" />
                <path d="M65.1 44 Q68.3 40.6 71.5 44" />
              </g>
            ) : (
              <g className="dev-cat-blink">
                <rect x="51.2" y="41.5" width="3.3" height="3.3" rx="1" fill="#0f1e36" />
                <rect x="66.8" y="41.5" width="3.3" height="3.3" rx="1" fill="#0f1e36" />
                <circle cx="52.3" cy="42.5" r="0.8" fill="#60a5fa" />
                <circle cx="67.9" cy="42.5" r="0.8" fill="#60a5fa" />
              </g>
            )}

            {/* Rosy Cheek Glow When Waking */}
            {isWaking && (
              <g fill="#fb7185" fillOpacity="0.45">
                <ellipse cx="47.5" cy="48.5" rx="3" ry="1.6" />
                <ellipse cx="73.5" cy="48.5" rx="3" ry="1.6" />
              </g>
            )}

            {/* Sleek Nose & Expression */}
            <path d="M59.2 48.4 L61.8 48.4 L60.5 50.1 Z" fill="#1e293b" />
            {isSleeping ? (
              <circle cx="61.2" cy="52.5" r="1.4" fill="#e11d48" fillOpacity="0.55" />
            ) : isWaking ? (
              <path d="M57 51.6 Q60.5 55.6 64 51.6" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            ) : (
              <path d="M57.8 52 Q61.2 53.7 64.2 51.2" stroke="#334155" strokeWidth="1.35" strokeLinecap="round" />
            )}

            {/* Minimal Whiskers */}
            <g stroke="#94a3b8" strokeWidth="1" strokeLinecap="round">
              <line x1="45" y1="47.8" x2="50.5" y2="48.2" />
              <line x1="44.5" y1="50.8" x2="50.5" y2="50.2" />
              <line x1="70.5" y1="48.2" x2="76" y2="47.8" />
              <line x1="70.5" y1="50.2" x2="76.5" y2="50.8" />
            </g>
          </g>

          {/* Tapping Paws on Keyboard (rest flat when sleeping) */}
          <ellipse
            cx="70"
            cy="85.2"
            rx="5.2"
            ry="3.4"
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth="1.1"
            className={isSleeping ? '' : 'dev-cat-paw-l'}
          />
          <ellipse
            cx="81.5"
            cy="85.2"
            rx="5.2"
            ry="3.4"
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth="1.1"
            className={isSleeping ? '' : 'dev-cat-paw-r'}
          />
        </g>

        {/* Mood Overhead Badges: Coding Tag / Sleeping Zzz / Waking Heart */}
        {mood === 'coding' && (
          <g className="dev-cat-code-float">
            <rect x="96" y="21" width="30" height="16" rx="5" fill="#0f1e36" />
            <path d="M104 37 L101 41.5 L108.5 37 Z" fill="#0f1e36" />
            <text
              x="111"
              y="32"
              textAnchor="middle"
              fill="#60a5fa"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8.5"
              fontWeight="600"
            >
              &lt;/&gt;
            </text>
          </g>
        )}

        {isSleeping && (
          <g fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700" fill="#1d4ed8">
            <text x="86" y="34" fontSize="9.5" className="dev-cat-zzz-1">
              z
            </text>
            <text x="95" y="25" fontSize="11.5" className="dev-cat-zzz-2">
              Z
            </text>
            <text x="106" y="15" fontSize="13.5" className="dev-cat-zzz-3">
              Z
            </text>
          </g>
        )}

        {isWaking && (
          <g className="dev-cat-heart-pop">
            {/* Main Floating Heart */}
            <path
              d="M60.5 14.5 C60.5 10.6, 55.2 9.4, 53.5 12.6 C51.8 15.8, 55.2 19.3, 60.5 23 C65.8 19.3, 69.2 15.8, 67.5 12.6 C65.8 9.4, 60.5 10.6, 60.5 14.5 Z"
              fill="#e11d48"
              stroke="#ffffff"
              strokeWidth="1"
            />
            {/* Tiny Spark Heart */}
            <path
              d="M78 16.5 C78 14.6, 75.4 14, 74.6 15.6 C73.8 17.2, 75.4 18.9, 78 20.6 C80.6 18.9, 82.2 17.2, 81.4 15.6 C80.6 14, 78 14.6, 78 16.5 Z"
              fill="#fb7185"
            />
          </g>
        )}

        {/* Modern Sleek Laptop */}
        <g opacity={isSleeping ? 0.72 : 1} className="transition-opacity duration-500">
          <ellipse
            cx="106"
            cy="70"
            rx="20"
            ry="11"
            fill="#3b82f6"
            fillOpacity={isSleeping ? '0.06' : '0.16'}
            className={isSleeping ? '' : 'dev-cat-glow'}
          />
          <path
            d="M92 52 L131 52 C132.5 52 133.5 53.2 133.2 54.6 L127.5 84.5 L86.5 84.5 Z"
            fill="#0f172a"
            stroke="#64748b"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M94.8 55.2 L129.2 55.2 L124.5 81 L90.2 81 Z" fill="#1e293b" />
          <g strokeWidth="1.8" strokeLinecap="round" className={isSleeping ? '' : 'dev-cat-glow'}>
            <line x1="97" y1="60.5" x2="110" y2="60.5" stroke="#60a5fa" />
            <line x1="113" y1="60.5" x2="122" y2="60.5" stroke="#93c5fd" />
            <line x1="99" y1="66" x2="116" y2="66" stroke="#38bdf8" />
            <line x1="98" y1="71.5" x2="108" y2="71.5" stroke="#94a3b8" />
            <line x1="111" y1="71.5" x2="121" y2="71.5" stroke="#60a5fa" />
            <line x1="96" y1="76.8" x2="104" y2="76.8" stroke="#93c5fd" />
          </g>
          <path
            d="M68 85 H127.5 L125.2 89.5 H71 Z"
            fill="#cbd5e1"
            stroke="#64748b"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <rect x="76" y="86.3" width="22" height="1.6" rx="0.8" fill="#64748b" />
        </g>
      </svg>
    </button>
  );
}
