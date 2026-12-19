export function DeveloperCat() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none w-[96px] h-[70px] sm:w-[118px] sm:h-[84px]"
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
          {/* Rising Steam */}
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
          {/* Mug Body */}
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

        {/* Swaying Tail */}
        <path
          d="M42 81 C29 79, 25 65, 31 53 C33.5 48, 37.5 50, 35.5 55 C32 63, 35 72, 44 74"
          fill="#1e293b"
          stroke="#0f1e36"
          strokeWidth="1"
          strokeLinecap="round"
          className="dev-cat-tail"
        />

        {/* Hoodie Torso */}
        <path
          d="M36 90 C36 70, 44 59, 60 59 C76 59, 83 70, 84 90 Z"
          fill="#0f1e36"
        />
        {/* Crisp White Inner Tee Triangle */}
        <path d="M55 61 L65 61 L60 72 Z" fill="#f1f5f9" />
        {/* Royal Blue Hoodie Strings */}
        <path d="M54.5 64 L53.8 75" stroke="#60a5fa" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M65.5 64 L66.2 75" stroke="#60a5fa" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="53.8" cy="75.8" r="1.2" fill="#93c5fd" />
        <circle cx="66.2" cy="75.8" r="1.2" fill="#93c5fd" />

        {/* Head Group (subtle music bob) */}
        <g className="dev-cat-bob">
          {/* Sleek Angular Ears */}
          <g className="dev-cat-ear">
            <path d="M44 37 L40.5 16 L55.5 27.5 Z" fill="#0f1e36" />
            <path d="M45.8 33 L43.5 21.5 L52.5 28 Z" fill="#475569" />
          </g>
          <path d="M65.5 27.5 L80 16 L76 37 Z" fill="#0f1e36" />
          <path d="M68.2 28 L76.8 21.5 L74 33.5 Z" fill="#475569" />

          {/* Studio Headphones Band */}
          <path
            d="M40 42 C40 24, 80.5 24, 80.5 42"
            stroke="#334155"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path
            d="M41.5 40 C42.5 26, 78 26, 79 40"
            stroke="#60a5fa"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />

          {/* Face Silhouette */}
          <ellipse cx="60.5" cy="43" rx="18.5" ry="15.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.3" />
          {/* Stylish Midnight Slate Crown Fur */}
          <path
            d="M42.8 39 C44 30.8, 51.5 27.6, 60.5 27.6 C69.5 27.6, 77 30.8, 78.2 39 C73.5 34.8, 67.5 35.5, 63.5 37.5 L60.5 33.5 L57.5 37.5 C53.5 35.5, 47.5 34.8, 42.8 39 Z"
            fill="#0f1e36"
          />

          {/* Headphone Ear Cups */}
          <g>
            <rect x="37" y="37.5" width="7.2" height="12.5" rx="3.4" fill="#1e293b" stroke="#0f1e36" strokeWidth="1.1" />
            <rect x="39" y="40.5" width="2" height="6.5" rx="1" fill="#3b82f6" />
            <rect x="76.8" y="37.5" width="7.2" height="12.5" rx="3.4" fill="#1e293b" stroke="#0f1e36" strokeWidth="1.1" />
            <rect x="80" y="40.5" width="2" height="6.5" rx="1" fill="#3b82f6" />
          </g>

          {/* Sleek Blue-Light Developer Glasses */}
          <g stroke="#0f1e36" strokeWidth="1.8" strokeLinejoin="round">
            <rect x="46.8" y="38.8" width="11.8" height="8.2" rx="2.2" fill="#dbeafe" fillOpacity="0.48" />
            <rect x="62.4" y="38.8" width="11.8" height="8.2" rx="2.2" fill="#dbeafe" fillOpacity="0.48" />
            <line x1="58.6" y1="42" x2="62.4" y2="42" />
          </g>
          {/* Crisp Glass Glint */}
          <path d="M49 45.2 L52.5 40.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.85" />
          <path d="M64.6 45.2 L68.1 40.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.85" />

          {/* Sharp Blinking Eyes */}
          <g className="dev-cat-blink">
            <rect x="51.2" y="41.4" width="3.3" height="3.3" rx="1" fill="#0f1e36" />
            <rect x="66.8" y="41.4" width="3.3" height="3.3" rx="1" fill="#0f1e36" />
            <circle cx="52.3" cy="42.4" r="0.8" fill="#60a5fa" />
            <circle cx="67.9" cy="42.4" r="0.8" fill="#60a5fa" />
          </g>

          {/* Sleek Nose & Cool Half-Smirk */}
          <path d="M59.2 48.2 L61.8 48.2 L60.5 49.9 Z" fill="#1e293b" />
          <path d="M57.8 51.8 Q61.2 53.5 64.2 51" stroke="#334155" strokeWidth="1.35" strokeLinecap="round" />

          {/* Minimal Whiskers */}
          <g stroke="#94a3b8" strokeWidth="1" strokeLinecap="round">
            <line x1="45" y1="47.5" x2="50.5" y2="47.9" />
            <line x1="44.5" y1="50.5" x2="50.5" y2="49.9" />
            <line x1="70.5" y1="47.9" x2="76" y2="47.5" />
            <line x1="70.5" y1="49.9" x2="76.5" y2="50.5" />
          </g>
        </g>

        {/* Floating Minimal Code Tag */}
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

        {/* Modern Sleek Laptop */}
        <g>
          {/* Ambient Screen Glow */}
          <ellipse cx="106" cy="70" rx="20" ry="11" fill="#3b82f6" fillOpacity="0.16" className="dev-cat-glow" />
          {/* Display Shell */}
          <path
            d="M92 52 L131 52 C132.5 52 133.5 53.2 133.2 54.6 L127.5 84.5 L86.5 84.5 Z"
            fill="#0f172a"
            stroke="#64748b"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Inner Screen */}
          <path d="M94.8 55.2 L129.2 55.2 L124.5 81 L90.2 81 Z" fill="#1e293b" />
          {/* Code Lines */}
          <g strokeWidth="1.8" strokeLinecap="round" className="dev-cat-glow">
            <line x1="97" y1="60.5" x2="110" y2="60.5" stroke="#60a5fa" />
            <line x1="113" y1="60.5" x2="122" y2="60.5" stroke="#93c5fd" />
            <line x1="99" y1="66" x2="116" y2="66" stroke="#38bdf8" />
            <line x1="98" y1="71.5" x2="108" y2="71.5" stroke="#94a3b8" />
            <line x1="111" y1="71.5" x2="121" y2="71.5" stroke="#60a5fa" />
            <line x1="96" y1="76.8" x2="104" y2="76.8" stroke="#93c5fd" />
          </g>
          {/* Laptop Base Deck */}
          <path
            d="M68 85 H127.5 L125.2 89.5 H71 Z"
            fill="#cbd5e1"
            stroke="#64748b"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <rect x="76" y="86.3" width="22" height="1.6" rx="0.8" fill="#64748b" />
        </g>

        {/* Tapping Paws on Keyboard */}
        <ellipse cx="70" cy="85.2" rx="5.2" ry="3.4" fill="#f8fafc" stroke="#64748b" strokeWidth="1.1" className="dev-cat-paw-l" />
        <ellipse cx="81.5" cy="85.2" rx="5.2" ry="3.4" fill="#f8fafc" stroke="#64748b" strokeWidth="1.1" className="dev-cat-paw-r" />
      </svg>
    </div>
  );
}
