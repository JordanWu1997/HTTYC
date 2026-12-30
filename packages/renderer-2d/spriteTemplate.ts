/**
 * HTTYC (How To Train Your Cat) — Framework-Free 4-Perspective Noir 2D SVG Template
 * Zero Tailwind dependency: light/dark coats use .httyc-coat-light / .httyc-coat-dark.
 */

export const HTTYC_MARKUP = `  <!-- Fading Paw Prints Layer -->
  <div id="fa-paw-trail" class="httyc-overlay-layer httyc-paw-layer" aria-hidden="true"></div>
  <!-- Temporary Non-Destructive Claw Scratch Scars Layer (fades cleanly after ~18s, never edits DOM text!) -->
  <div id="fa-scratch-layer" class="httyc-overlay-layer httyc-scratch-layer" aria-hidden="true"></div>

  <!-- Always-On-Top Autonomous Roaming, Stair-Stepping, Lucky Cat & Yarn-Playing Kitty (hidden while docked in chat!) -->
  <button
    type="button"
    id="fa-launcher"
    class="group httyc-launcher"
    style="transform: translate3d(-200px, -200px, 0);"
    aria-label="Open AI Assistant Hub (Ask, Search, Actions & AI CRUD)"
    aria-expanded="false"
  >
    <!-- Cute Floating Emote Bubble -->
    <span
      id="fa-emote"
      class="httyc-emote"
    ></span>

    <!-- Action wrapper so flip/pounce/spin/land never conflict with horizontal flip -->
    <div class="cat-action-wrap httyc-pe-none">
      <!-- 3-Perspective 4-Legged Kitty SVG (Zero expensive SVG filters for smooth 60fps!) -->
      <svg
        viewBox="0 0 96 80"
        class="cat-sprite httyc-svg-fill"
        aria-hidden="true"
      >
        <!-- 2.5D Volumetric Fur Gradients, Eye Glass Domes, Contact Shadow & Sunbeam Light Cone -->
        <defs>
          <radialGradient id="httycShadowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="rgba(26,22,18,0.38)" />
            <stop offset="66%" stop-color="rgba(26,22,18,0.18)" />
            <stop offset="100%" stop-color="rgba(26,22,18,0)" />
          </radialGradient>
          <radialGradient id="httycNeckAoGrad" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stop-color="rgba(42,30,22,0.28)" />
            <stop offset="70%" stop-color="rgba(42,30,22,0.11)" />
            <stop offset="100%" stop-color="rgba(42,30,22,0)" />
          </radialGradient>
          <radialGradient id="httycCreamGrad" cx="35%" cy="26%" r="72%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="58%" stop-color="#fff8ec" />
            <stop offset="100%" stop-color="#e3d5be" />
          </radialGradient>
          <radialGradient id="httycObsidianGrad" cx="34%" cy="24%" r="72%">
            <stop offset="0%" stop-color="#35322e" />
            <stop offset="55%" stop-color="#191817" />
            <stop offset="100%" stop-color="#0b0a0a" />
          </radialGradient>
          <radialGradient id="httycGingerGrad" cx="34%" cy="25%" r="72%">
            <stop offset="0%" stop-color="#e4814c" />
            <stop offset="60%" stop-color="#c9673b" />
            <stop offset="100%" stop-color="#964622" />
          </radialGradient>
          <radialGradient id="httycCharcoalGrad" cx="34%" cy="25%" r="72%">
            <stop offset="0%" stop-color="#3e3a36" />
            <stop offset="60%" stop-color="#252321" />
            <stop offset="100%" stop-color="#141312" />
          </radialGradient>
          <radialGradient id="httycAmberEyeGrad" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#ffeb8a" />
            <stop offset="55%" stop-color="#f2b932" />
            <stop offset="100%" stop-color="#b86c08" />
          </radialGradient>
          <linearGradient id="httycSunbeamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="rgba(255,214,102,0.38)" />
            <stop offset="100%" stop-color="rgba(255,214,102,0)" />
          </linearGradient>
        </defs>
        <!-- Warm 2.5D Diagonal Sunbeam Cone (sunbeam_nap) -->
        <polygon class="cat-sunbeam-overlay" points="10,0 52,0 82,76 24,76" fill="url(#httycSunbeamGrad)" />
        <!-- 2.5D Speed / Motion Streaks (zoomie, crab_walk, greebles, startle, stair_step) -->
        <g class="cat-motion-lines" stroke="#c7775e" stroke-width="1.5" stroke-linecap="round" opacity="0.72">
          <line x1="4" y1="34" x2="17" y2="34" />
          <line x1="2" y1="45" x2="19" y2="45" />
          <line x1="7" y1="56" x2="18" y2="56" />
        </g>
        <!-- Lightweight 2.5D Contact Ground Shadow (scales & softens with physical height and pose!) -->
        <ellipse class="cat-ground-shadow" cx="48" cy="73.5" rx="25" ry="4.4" fill="url(#httycShadowGrad)" />

        <!-- PERSPECTIVE 1: FRONT VIEW (sitting w/ 4 kitty paws aligned cleanly to y=72!) -->
        <g class="cat-view-front" transform="translate(8, 0)">
          <!-- Graceful Swishing Tail -->
          <g class="cat-tail">
            <path class="httyc-coat-dark" d="M51 58 C63 56, 70 45, 66 33 C64 27, 68 23, 71 27 C74 33, 72 50, 54 63" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linecap="round" />
            <g class="httyc-coat-light">
              <path d="M51 58 C63 56, 70 45, 66 33 C64 27, 68 23, 71 27 C74 33, 72 50, 54 63" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.2" stroke-linecap="round" />
              <path d="M64 42 C66 38, 68 34, 66 30 C68 31, 71 35, 69 42 Z" fill="#c9673b" />
              <path d="M66 29 C67 26, 69 25, 71 27 C72 29, 70 32, 68 33 Z" fill="#262422" />
            </g>
          </g>

          <g class="cat-body-bob">
            <!-- Puffed-Up Spiky Fur Halo (puff / hiss) -->
            <g class="cat-puff-aura httyc-hidden" opacity="0.92">
              <path class="httyc-coat-dark" d="M20 44 L14 39 L21 37 L18 30 L24 30 L22 21 L29 24 L37 16 L45 24 L53 21 L50 30 L57 31 L54 38 L62 42 L57 49 L62 56 L54 59 L55 67 L47 64 L39 68 L31 64 L23 67 L24 58 L16 53 Z" fill="#171616" stroke="#4b4640" stroke-width="1.2" />
              <path class="httyc-coat-light" d="M20 44 L14 39 L21 37 L18 30 L24 30 L22 21 L29 24 L37 16 L45 24 L53 21 L50 30 L57 31 L54 38 L62 42 L57 49 L62 56 L54 59 L55 67 L47 64 L39 68 L31 64 L23 67 L24 58 L16 53 Z" fill="#fffaf0" stroke="#c9673b" stroke-width="1.3" />
            </g>

            <!-- Tucked Hind Haunches & Back Kitty Paws (grounded at y=71.5!) -->
            <ellipse class="httyc-coat-dark" cx="25" cy="61" rx="7.2" ry="9.5" fill="#131212" stroke="#3b3732" stroke-width="1.1" />
            <ellipse class="httyc-coat-dark" cx="51" cy="61" rx="7.2" ry="9.5" fill="#131212" stroke="#3b3732" stroke-width="1.1" />
            <ellipse class="httyc-coat-light" cx="25" cy="61" rx="7.2" ry="9.5" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" />
            <ellipse class="httyc-coat-light" cx="51" cy="61" rx="7.2" ry="9.5" fill="#c9673b" stroke="#cfc5b7" stroke-width="1.1" />
            <g class="cat-hind-paws">
              <g class="cat-hind-paw-l">
                <ellipse class="httyc-coat-dark" cx="21" cy="69.5" rx="4.5" ry="2.7" fill="#171616" stroke="#3b3732" stroke-width="1" />
                <ellipse class="httyc-coat-light" cx="21" cy="69.5" rx="4.5" ry="2.7" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1" />
              </g>
              <g class="cat-hind-paw-r">
                <ellipse class="httyc-coat-dark" cx="55" cy="69.5" rx="4.5" ry="2.7" fill="#171616" stroke="#3b3732" stroke-width="1" />
                <ellipse class="httyc-coat-light" cx="55" cy="69.5" rx="4.5" ry="2.7" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1" />
              </g>
            </g>

            <!-- Raised Right Hind Leg for Scratching Behind Ear (replaces cat-hind-paw-r so ALWAYS strictly 4 legs!) -->
            <g class="cat-hind-scratch-paw">
              <path class="httyc-coat-dark" d="M51 58 C59 53, 62 39, 56 30 Q54 27 51 29 Q49 32 52 37 C54 43, 52 50, 48 54 Z" fill="#171616" stroke="#3b3732" stroke-width="1.1" />
              <path class="httyc-coat-light" d="M51 58 C59 53, 62 39, 56 30 Q54 27 51 29 Q49 32 52 37 C54 43, 52 50, 48 54 Z" fill="#c9673b" stroke="#cfc5b7" stroke-width="1.1" />
              <circle cx="53.2" cy="30.5" r="1.5" fill="#e69cac" />
            </g>

            <!-- Slender Seated Torso & Chest (2.5D Volumetric Fur Gradient + Cast Neck AO Shadow!) -->
            <ellipse class="httyc-coat-dark" cx="38" cy="55" rx="13.2" ry="14" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" />
            <g class="httyc-coat-light">
              <ellipse cx="38" cy="55" rx="13.2" ry="14" fill="url(#httycCreamGrad)" stroke="#cfc5b7" stroke-width="1.2" />
              <path d="M41 44 C48 46, 52 52, 51 58 C47 58, 42 55, 41 50 Z" fill="url(#httycGingerGrad)" />
            </g>
            <!-- 2.5D Cast Shadow from Head onto Upper Chest -->
            <ellipse class="cat-neck-ao" cx="38" cy="46.2" rx="11.2" ry="4.4" fill="url(#httycNeckAoGrad)" />

            <!-- Left & Right Front Legs + Cute Rounded Kitty Paws (grounded at y=72!) -->
            <g class="cat-paw-l">
              <path class="httyc-coat-dark" d="M29 53 L28.5 68.5 Q28.5 72 33 72 Q36.5 72 36 68.5 L35.5 53 Z" fill="#171616" stroke="#3b3732" stroke-width="1.1" />
              <path class="httyc-coat-light" d="M29 53 L28.5 68.5 Q28.5 72 33 72 Q36.5 72 36 68.5 L35.5 53 Z" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.1" />
              <line x1="31" y1="69.5" x2="31" y2="71.8" stroke="#5a554f" stroke-width="0.9" />
              <line x1="33.5" y1="69.5" x2="33.5" y2="71.8" stroke="#5a554f" stroke-width="0.9" />
            </g>
            <g class="cat-paw-r">
              <path class="httyc-coat-dark" d="M40.5 53 L40 68.5 Q39.5 72 43.5 72 Q47.5 72 47 68.5 L46.5 53 Z" fill="#171616" stroke="#3b3732" stroke-width="1.1" />
              <path class="httyc-coat-light" d="M40.5 53 L40 68.5 Q39.5 72 43.5 72 Q47.5 72 47 68.5 L46.5 53 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1" />
              <line x1="42.5" y1="69.5" x2="42.5" y2="71.8" stroke="#706b63" stroke-width="0.9" />
              <line x1="45" y1="69.5" x2="45" y2="71.8" stroke="#706b63" stroke-width="0.9" />
            </g>

            <!-- Dedicated Raised Clinging Paws (grips cursor cleanly above ears, NEVER covering face/eyes!) -->
            <g class="cat-cling-paws">
              <path class="httyc-coat-dark" d="M25 46 C20 35, 22 18, 29 11 Q32 8 34.5 11.5 Q36 14 33 18 C29 24, 29 36, 31 46 Z" fill="#171616" stroke="#3b3732" stroke-width="1.1" />
              <path class="httyc-coat-dark" d="M51 46 C56 35, 54 18, 47 11 Q44 8 41.5 11.5 Q40 14 43 18 C47 24, 47 36, 45 46 Z" fill="#171616" stroke="#3b3732" stroke-width="1.1" />
              <path class="httyc-coat-light" d="M25 46 C20 35, 22 18, 29 11 Q32 8 34.5 11.5 Q36 14 33 18 C29 24, 29 36, 31 46 Z" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.1" />
              <path class="httyc-coat-light" d="M51 46 C56 35, 54 18, 47 11 Q44 8 41.5 11.5 Q40 14 43 18 C47 24, 47 36, 45 46 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" />
              <circle cx="31.5" cy="13.5" r="1.6" fill="#e69cac" />
              <circle cx="44.5" cy="13.5" r="1.6" fill="#e69cac" />
            </g>

            <!-- LUCKY CAT (MANEKI-NEKO 招財貓) OVERLAY: Red Collar + Gold Bell + Beckoning Paw + Golden Koban Coin! -->
            <g class="cat-lucky-overlay">
              <!-- Red Lucky Collar & Gold Bell -->
              <path d="M26.5 43.5 Q38 47.5 49.5 43.5" fill="none" stroke="#d93829" stroke-width="3.2" stroke-linecap="round" />
              <circle cx="38" cy="46.8" r="2.7" fill="#f7c948" stroke="#a67408" stroke-width="0.9" />
              <line x1="36.3" y1="47.2" x2="39.7" y2="47.2" stroke="#a67408" stroke-width="0.8" />

              <!-- Shiny Golden Koban Money Coin (千萬兩) Held on Chest/Lap -->
              <g transform="translate(27, 49) rotate(-8)">
                <ellipse cx="7" cy="9.5" rx="6.2" ry="9" fill="#f9cf4a" stroke="#b87c0a" stroke-width="1.2" />
                <ellipse cx="7" cy="9.5" rx="4.5" ry="7" fill="none" stroke="#fff2b2" stroke-width="0.8" />
                <text x="7" y="12.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#8c5404" font-family="serif">兩</text>
              </g>

              <!-- Raised Beckoning Right Paw w/ Cute Pink Toe Beans! -->
              <g class="cat-lucky-paw">
                <path class="httyc-coat-dark" d="M47 49 C52 46, 57 38, 56 28 Q56 23 51.5 23.5 Q47.5 24 47.5 29 C47.5 36, 45 43, 43 47 Z" fill="#171616" stroke="#3b3732" stroke-width="1.15" />
                <path class="httyc-coat-light" d="M47 49 C52 46, 57 38, 56 28 Q56 23 51.5 23.5 Q47.5 24 47.5 29 C47.5 36, 45 43, 43 47 Z" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.15" />
                <!-- Pink lucky paw pad -->
                <circle cx="51.8" cy="29.5" r="2.1" fill="#e69cac" />
                <circle cx="49.7" cy="26.4" r="1" fill="#e69cac" />
                <circle cx="51.8" cy="25.6" r="1" fill="#e69cac" />
                <circle cx="53.9" cy="26.4" r="1" fill="#e69cac" />
              </g>

              <!-- Floating Gold Coin Sparkles -->
              <g class="cat-coin-spark">
                <circle cx="63" cy="20" r="3.4" fill="#f9cf4a" stroke="#b87c0a" stroke-width="0.9" />
                <text x="63" y="22.3" text-anchor="middle" font-size="5" font-weight="700" fill="#8c5404">$</text>
                <path d="M16 24 L17.2 21 L18.4 24 L21.4 25.2 L18.4 26.4 L17.2 29.4 L16 26.4 L13 25.2 Z" fill="#f9cf4a" />
              </g>
            </g>

            <!-- Cute Cat Food Bowl (Eat Mode) -->
            <g class="cat-bowl-eat">
              <path d="M23 64 L53 64 L49.5 72 Q38 74 26.5 72 Z" fill="#c9673b" stroke="#843e2b" stroke-width="1" />
              <ellipse cx="38" cy="64" rx="15" ry="3.2" fill="#6b3b22" stroke="#843e2b" stroke-width="0.8" />
              <!-- Crunchy kibble & tiny fish treat -->
              <circle cx="33" cy="63.6" r="1.8" fill="#d9a15b" />
              <circle cx="38" cy="63.1" r="2" fill="#e6b877" />
              <circle cx="43" cy="63.7" r="1.8" fill="#d9a15b" />
              <ellipse cx="38" cy="64.5" rx="3.4" ry="1.3" fill="#f3c485" />
            </g>

            <!-- Cute Milk / Water Saucer (Drink Mode) -->
            <g class="cat-bowl-drink">
              <path d="M23 65 L53 65 L50 72 Q38 74 26 72 Z" fill="#5a82b8" stroke="#3c5b85" stroke-width="1" />
              <ellipse cx="38" cy="65" rx="15" ry="3" fill="#e8f4fc" stroke="#9ec5e6" stroke-width="0.9" />
              <ellipse cx="38" cy="65.2" rx="9" ry="1.4" fill="#ffffff" opacity="0.85" />
            </g>

            <!-- Cute Litter Box Overlay (Use Litter Mode — digging & burying!) -->
            <g class="cat-bowl-litter">
              <rect x="17" y="61" width="42" height="13" rx="3.2" fill="#8b857b" stroke="#5a554f" stroke-width="1.1" />
              <rect x="20" y="63" width="36" height="6" rx="1.6" fill="#e5d7be" />
              <circle class="cat-sand-speck" cx="25" cy="61" r="1.4" fill="#d9c39e" />
              <circle class="cat-sand-speck" cx="50" cy="60" r="1.5" fill="#d9c39e" />
              <circle class="cat-sand-speck" cx="38" cy="59" r="1.2" fill="#c7ae85" />
            </g>

            <!-- Raised Pink Toe-Beans ("Goot Beans") & Screen-Tap Paws Overlay! -->
            <g class="cat-toe-beans-overlay">
              <g class="cat-bean-paw-l">
                <ellipse class="httyc-coat-dark" cx="25" cy="54" rx="7.6" ry="6.8" fill="#171616" stroke="#3b3732" stroke-width="1.2" />
                <ellipse class="httyc-coat-light" cx="25" cy="54" rx="7.6" ry="6.8" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.2" />
                <ellipse cx="25" cy="56" rx="3.1" ry="2.4" fill="#f09bb0" />
                <circle cx="20.6" cy="52" r="1.45" fill="#f09bb0" />
                <circle cx="23.4" cy="50.2" r="1.5" fill="#f09bb0" />
                <circle cx="26.7" cy="50.2" r="1.5" fill="#f09bb0" />
                <circle cx="29.4" cy="52" r="1.45" fill="#f09bb0" />
              </g>
              <g class="cat-bean-paw-r">
                <ellipse class="httyc-coat-dark" cx="51" cy="54" rx="7.6" ry="6.8" fill="#171616" stroke="#3b3732" stroke-width="1.2" />
                <ellipse class="httyc-coat-light" cx="51" cy="54" rx="7.6" ry="6.8" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" />
                <ellipse cx="51" cy="56" rx="3.1" ry="2.4" fill="#f09bb0" />
                <circle cx="46.6" cy="52" r="1.45" fill="#f09bb0" />
                <circle cx="49.4" cy="50.2" r="1.5" fill="#f09bb0" />
                <circle cx="52.7" cy="50.2" r="1.5" fill="#f09bb0" />
                <circle cx="55.4" cy="52" r="1.45" fill="#f09bb0" />
              </g>
            </g>

            <!-- Flying Water Droplets (Wet Paw Flick / paw_shake!) -->
            <g class="cat-water-drops">
              <path d="M55 56 Q58 51 60 56 A2.2 2.2 0 1 1 55 56 Z" fill="#5aa9e6" />
              <path d="M61 48 Q63.5 44 65 48 A1.7 1.7 0 1 1 61 48 Z" fill="#82c6f5" />
              <circle cx="57" cy="45" r="1.4" fill="#a8d8fa" />
            </g>

            <!-- Soft Tummy Patch + Hind Toe Beans (shown in Belly-Up Trap & Bunny Kicks; strictly 4 legs total!) -->
            <g class="cat-belly-overlay">
              <ellipse cx="38" cy="56" rx="8.8" ry="9.5" fill="#e8dfd2" opacity="0.24" />
              <circle cx="22" cy="66" r="2.2" fill="#f09bb0" />
              <circle cx="54" cy="66" r="2.2" fill="#f09bb0" />
            </g>

            <!-- Head Group (True 2.5D Multi-Layer Depth Parallax: Back Ears < Mid Head < Face/Eyes < Closest Muzzle!) -->
            <g class="cat-head-group">
              <g class="cat-depth-back">
              <g class="cat-ears-normal">
                <g class="cat-ear-twitch">
                  <path class="httyc-coat-dark" d="M23 28 L20 11 L33 21 Z" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
                  <path class="httyc-coat-light" d="M23 28 L20 11 L33 21 Z" fill="url(#httycCharcoalGrad)" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />
                  <path class="httyc-coat-dark" d="M24 25 L22.5 14.5 L30.5 21 Z" fill="#784b54" />
                  <path class="httyc-coat-light" d="M24 25 L22.5 14.5 L30.5 21 Z" fill="#e8a8a8" />
                </g>
                <g class="cat-ear-twitch-r">
                  <path class="httyc-coat-dark" d="M52 28 L55 11 L42 21 Z" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
                  <path class="httyc-coat-light" d="M52 28 L55 11 L42 21 Z" fill="url(#httycGingerGrad)" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />
                  <path class="httyc-coat-dark" d="M51 25 L52.5 14.5 L44.5 21 Z" fill="#784b54" />
                  <path class="httyc-coat-light" d="M51 25 L52.5 14.5 L44.5 21 Z" fill="#e8a8a8" />
                </g>
              </g>
              <g class="cat-ears-flat httyc-hidden">
                <path class="httyc-coat-dark" d="M25 27 L10 22 L28 21 Z" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
                <path class="httyc-coat-light" d="M25 27 L10 22 L28 21 Z" fill="url(#httycCharcoalGrad)" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />
                <path class="httyc-coat-dark" d="M50 27 L65 22 L47 21 Z" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
                <path class="httyc-coat-light" d="M50 27 L65 22 L47 21 Z" fill="url(#httycGingerGrad)" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />
              </g>
              </g>

              <ellipse class="httyc-coat-dark" cx="37.5" cy="32" rx="16.5" ry="13.5" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" />
              <g class="httyc-coat-light">
                <ellipse cx="37.5" cy="32" rx="16.5" ry="13.5" fill="url(#httycCreamGrad)" stroke="#cfc5b7" stroke-width="1.2" />
                <path d="M22 27 C24 20, 31 18, 35 20 C33 26, 27 29, 22 29 Z" fill="url(#httycCharcoalGrad)" />
                <path d="M40 19.5 C46 19, 52 23, 53.5 30 C49 32, 43 29, 41 24 Z" fill="url(#httycGingerGrad)" />
              </g>
              <!-- Soft 2.5D Lower Chin Shading Arc -->
              <path d="M25 40.5 Q37.5 45.8 50 40.5" fill="none" stroke="rgba(82,62,44,0.16)" stroke-width="2.2" stroke-linecap="round" />

              <g class="cat-depth-face">
              <!-- Rosy Soft Cheek Blush -->
              <ellipse cx="26.5" cy="37.4" rx="2.7" ry="1.4" fill="#f29cb0" opacity="0.34" />
              <ellipse cx="48.5" cy="37.4" rx="2.7" ry="1.4" fill="#f29cb0" opacity="0.34" />

              <!-- Volumetric Glassy Amber Cat Eyes (zero expensive SVG filter!) -->
              <g class="cat-eyes-open">
                <ellipse class="httyc-coat-dark" cx="30.5" cy="32" rx="6.6" ry="6.8" fill="#f9cf4a" opacity="0.22" />
                <ellipse class="httyc-coat-dark" cx="44.5" cy="32" rx="6.6" ry="6.8" fill="#f9cf4a" opacity="0.22" />
                <ellipse cx="30.5" cy="32" rx="5.2" ry="5.6" fill="url(#httycAmberEyeGrad)" />
                <ellipse cx="44.5" cy="32" rx="5.2" ry="5.6" fill="url(#httycAmberEyeGrad)" />
                <ellipse class="cat-pupil" cx="30.8" cy="32.2" rx="2.7" ry="4.2" fill="#111010" />
                <ellipse class="cat-pupil" cx="44.2" cy="32.2" rx="2.7" ry="4.2" fill="#111010" />
                <circle cx="28.8" cy="29.7" r="1.55" fill="#ffffff" />
                <circle cx="42.2" cy="29.7" r="1.55" fill="#ffffff" />
                <circle cx="31.8" cy="34.4" r="0.7" fill="#fff8d6" opacity="0.85" />
                <circle cx="45.2" cy="34.4" r="0.7" fill="#fff8d6" opacity="0.85" />
                <path d="M25.6 29.6 Q23.8 27.6 22.8 28.4" fill="none" stroke="#111010" stroke-width="1.3" stroke-linecap="round" class="httyc-stroke-whisker" />
                <path d="M49.4 29.6 Q51.2 27.6 52.2 28.4" fill="none" stroke="#111010" stroke-width="1.3" stroke-linecap="round" class="httyc-stroke-whisker" />
              </g>
              <g class="cat-eyes-closed httyc-hidden">
                <path d="M26 32.5 Q30.5 36.2 35 32.5" fill="none" stroke="#f9cf4a" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-dark" />
                <path d="M40 32.5 Q44.5 36.2 49 32.5" fill="none" stroke="#f9cf4a" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-dark" />
                <path d="M26 32.5 Q30.5 36.2 35 32.5" fill="none" stroke="#3b3732" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-light" />
                <path d="M40 32.5 Q44.5 36.2 49 32.5" fill="none" stroke="#3b3732" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-light" />
              </g>
              </g>

              <!-- Mad / Grumpy Red Glow + Angry Eyebrows + 💢 (when food/water empty or litter dirty!) -->
              <g class="cat-mad-overlay">
                <ellipse cx="37.5" cy="33" rx="21" ry="18" fill="#ef4444" opacity="0.24" />
                <line x1="25.5" y1="25.5" x2="34.5" y2="29.5" stroke="#ef4444" stroke-width="2.1" stroke-linecap="round" />
                <line x1="49.5" y1="25.5" x2="40.5" y2="29.5" stroke="#ef4444" stroke-width="2.1" stroke-linecap="round" />
                <!-- Cute Anime Anger Vein 💢 -->
                <g transform="translate(53, 14) scale(0.85)" stroke="#ef4444" stroke-width="1.8" fill="none" stroke-linecap="round">
                  <path d="M0 3 Q3 3 3 0" />
                  <path d="M7 0 Q7 3 10 3" />
                  <path d="M0 7 Q3 7 3 10" />
                  <path d="M7 10 Q7 7 10 7" />
                </g>
              </g>

              <!-- Contemplative Thinking Thought Bubble (💭 •••, positioned cleanly inside viewBox!) -->
              <g class="cat-think-bubble">
                <circle cx="56" cy="21" r="1.8" fill="var(--card, #fffefa)" stroke="var(--accent, #a34e37)" stroke-width="1.1" />
                <circle cx="60" cy="15.5" r="2.4" fill="var(--card, #fffefa)" stroke="var(--accent, #a34e37)" stroke-width="1.1" />
                <rect x="52" y="1" width="26" height="12.5" rx="6.2" fill="var(--card, #fffefa)" stroke="var(--accent, #a34e37)" stroke-width="1.2" />
                <circle class="think-dot-1" cx="60" cy="7.2" r="1.5" fill="var(--accent, #a34e37)" />
                <circle class="think-dot-2" cx="65" cy="7.2" r="1.5" fill="var(--accent, #a34e37)" />
                <circle class="think-dot-3" cx="70" cy="7.2" r="1.5" fill="var(--accent, #a34e37)" />
              </g>

              <!-- Affectionate Floating Heart Overlay (Slow Blink / Headbonk!) -->
              <g class="cat-heart-overlay">
                <path d="M56 12 C56 9.5 59.2 8.8 60.5 11 C61.8 8.8 65 9.5 65 12 C65 15.2 60.5 18 60.5 18 C60.5 18 56 15.2 56 12 Z" fill="#f07290" />
              </g>

              <!-- Cozy Mini Book Overlay (Reading Buddy!) -->
              <g class="cat-reading-overlay">
                <path d="M52 10 Q57 8 60 11 Q63 8 68 10 L68 19 Q63 17 60 20 Q57 17 52 19 Z" fill="#fffaf0" stroke="#a34e37" stroke-width="1.2" stroke-linejoin="round" />
                <line x1="60" y1="11" x2="60" y2="20" stroke="#a34e37" stroke-width="1" />
              </g>

              <!-- Floating Zzz Sleep Overlay (nap, croissant_nap, sunbeam_nap) -->
              <g class="cat-zzz-overlay" font-family="ui-monospace, monospace" font-weight="700" fill="#a34e37">
                <text class="zzz-1" x="54" y="21" font-size="7">z</text>
                <text class="zzz-2" x="60" y="14" font-size="9">Z</text>
                <text class="zzz-3" x="67" y="8" font-size="11">Z</text>
              </g>

              <!-- Radar Ear Sound-Wave Arcs (radar_ears) -->
              <g class="cat-radar-waves" fill="none" stroke="#c7775e" stroke-width="1.2" stroke-linecap="round">
                <path d="M14 14 Q11 19 14 24" />
                <path d="M10 11 Q6 19 10 27" opacity="0.6" />
                <path d="M61 14 Q64 19 61 24" />
                <path d="M65 11 Q69 19 65 27" opacity="0.6" />
              </g>

              <!-- Sneeze Air Puff Cloud (sneeze) -->
              <g class="cat-sneeze-puff" fill="none" stroke="#9aa0a6" stroke-width="1.3" stroke-linecap="round">
                <path d="M47 41 Q53 38 56 42" />
                <path d="M46 45 Q54 45 58 49" />
                <circle cx="60" cy="43" r="1.4" fill="#b8bec4" stroke="none" />
              </g>

              <!-- Ekekek Bird-Chatter Ticks (ekekek) -->
              <g class="cat-ekekek-waves" fill="none" stroke="#c7775e" stroke-width="1.2" stroke-linecap="round">
                <line x1="48" y1="38" x2="53" y2="36" />
                <line x1="49" y1="42" x2="55" y2="42" />
                <line x1="48" y1="46" x2="53" y2="48" />
              </g>

              <!-- Orbiting Sparkle Stars (tail_chase, catnip_rush) -->
              <g class="cat-dizzy-stars" fill="#f5b841">
                <path d="M18 14 L19.4 10.5 L20.8 14 L24.2 15.4 L20.8 16.8 L19.4 20.2 L18 16.8 L14.5 15.4 Z" />
                <path d="M58 10 L59 7.5 L60 10 L62.5 11 L60 12 L59 14.5 L58 12 L55.5 11 Z" />
              </g>

              <!-- Diagonal Glowing Claw-Scratch Arcs (scratch_post) -->
              <g class="cat-scratch-marks" fill="none" stroke="#c7775e" stroke-width="1.6" stroke-linecap="round">
                <path d="M11 44 Q15 52 17 62" />
                <path d="M16 42 Q20 51 22 62" />
                <path d="M21 44 Q24 52 26 61" />
              </g>

              <!-- Subtle 2.5D Volumetric Fur Rim Highlight on Crown -->
              <path d="M27 23 Q37.5 18.5 48 23" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.22" />

              <g class="cat-depth-muzzle">
              <path d="M36 36.6 L39 36.6 L37.5 38.4 Z" fill="#e39aa8" />
              <path class="cat-mouth-normal httyc-stroke-mouth" d="M34.2 39.2 Q36 41 37.5 38.6 Q39 41 40.8 39.2" fill="none" stroke="#5a554f" stroke-width="1.1" stroke-linecap="round" />
              <!-- Cute Rapid Chattering Mouth (Ekekek — no angry fangs!) -->
              <g class="cat-mouth-chatter">
                <ellipse cx="37.5" cy="40.3" rx="2.6" ry="1.9" fill="#c95b73" stroke="#5a554f" stroke-width="0.7" />
              </g>
              <!-- Cute Pink Cat Tongue (Blep / Grooming Lick / Drinking!) -->
              <g class="cat-tongue-blep">
                <path d="M35.5 39.6 Q37.5 45.2 39.5 39.6 Z" fill="#f38ba8" stroke="#c85f7c" stroke-width="0.7" />
                <line x1="37.5" y1="39.8" x2="37.5" y2="42.4" stroke="#d96b89" stroke-width="0.6" stroke-linecap="round" />
              </g>
              <!-- Big Fang Yawn Mouth -->
              <g class="cat-mouth-yawn">
                <ellipse cx="37.5" cy="41.4" rx="5.2" ry="4.4" fill="#a8324d" stroke="#3b3732" stroke-width="0.9" />
                <ellipse cx="37.5" cy="43.5" rx="3.2" ry="1.8" fill="#f38ba8" />
                <path d="M33.8 38.2 L34.8 40.9 L35.8 38.2 Z" fill="#ffffff" />
                <path d="M39.2 38.2 L40.2 40.9 L41.2 38.2 Z" fill="#ffffff" />
              </g>
              <g class="cat-mouth-hiss httyc-hidden">
                <ellipse cx="37.5" cy="40.6" rx="4.2" ry="2.8" fill="#8f2d40" stroke="#3b3732" stroke-width="0.8" />
                <path d="M34.8 38.6 L35.6 40.6 L36.4 38.6 Z" fill="#ffffff" />
                <path d="M38.6 38.6 L39.4 40.6 L40.2 38.6 Z" fill="#ffffff" />
              </g>
              <g stroke="#8f897e" stroke-width="0.9" stroke-linecap="round" opacity="0.8">
                <line x1="25.5" y1="36.2" x2="17" y2="34.8" />
                <line x1="25.5" y1="38.2" x2="17.5" y2="39.2" />
                <line x1="49.5" y1="36.2" x2="58" y2="34.8" />
                <line x1="49.5" y1="38.2" x2="57.5" y2="39.2" />
              </g>
              </g>
              <!-- Subtle 2.5D Volumetric Crown Highlight (Side View) -->
              <path d="M59 23 Q68.5 19.5 77 24" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0.22" />
            </g>
            <!-- Mini Interactive Yarn Ball beside front paw during yarn_play -->
            <g class="cat-yarn-inline">
              <circle cx="72" cy="67" r="6.5" fill="#d97757" stroke="#8b3f27" stroke-width="1.1" />
              <path d="M67 65 Q72 62 77 65 M67 69 Q72 66 77 69" fill="none" stroke="#f5cbbd" stroke-width="1" stroke-linecap="round" />
            </g>
          </g>
        </g>

        <!-- PERSPECTIVE 2: ADORABLE CHUBBY-CHEEKED KITTEN SIDE PROFILE (seamlessly anchored tail, head & 4 grounded legs!) -->
        <g class="cat-view-side">
          <!-- Fluffy Happy Question-Mark Tail (anchored cleanly via CSS fill-box 92% 90%!) -->
          <g class="cat-tail">
            <path class="httyc-coat-dark" d="M27 49 C17 48, 11 39, 13 27 C14 20, 19 17, 21 21 C22 24, 18 26, 18 30 C17 37, 21 44, 30 46" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linecap="round" />
            <g class="httyc-coat-light">
              <path d="M27 49 C17 48, 11 39, 13 27 C14 20, 19 17, 21 21 C22 24, 18 26, 18 30 C17 37, 21 44, 30 46" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.2" stroke-linecap="round" />
              <path d="M13 34 C12 30, 13 25, 16 22 C18 25, 17 30, 18 34 Z" fill="#c9673b" />
              <circle cx="19" cy="20.5" r="2.7" fill="#262422" />
            </g>
          </g>

          <g class="cat-body-bob">
            <!-- Spiky Side-View Back Fur Halo (Startle / Crab Walk / Greebles / Arch!) -->
            <g class="cat-side-puff-aura">
              <path class="httyc-coat-dark" d="M23 45 L18 39 L26 39 L25 32 L33 36 L38 29 L43 35 L49 29 L53 36 L60 33 L60 40 L23 49 Z" fill="#171616" stroke="#4b4640" stroke-width="1.1" />
              <path class="httyc-coat-light" d="M23 45 L18 39 L26 39 L25 32 L33 36 L38 29 L43 35 L49 29 L53 36 L60 33 L60 40 L23 49 Z" fill="#fffaf0" stroke="#c9673b" stroke-width="1.2" />
            </g>

            <!-- FAR HIND PAW (anchored deeply inside belly, grounded at y=72!) -->
            <g class="cat-leg-bl">
              <rect class="httyc-coat-dark" x="32" y="50" width="7" height="22" rx="3.5" fill="#100f0f" stroke="#3b3732" stroke-width="1" />
              <rect class="httyc-coat-light" x="32" y="50" width="7" height="22" rx="3.5" fill="#eae1d2" stroke="#cfc5b7" stroke-width="1" />
            </g>
            <!-- FAR FRONT PAW -->
            <g class="cat-leg-fr">
              <rect class="httyc-coat-dark" x="55" y="50" width="7" height="22" rx="3.5" fill="#100f0f" stroke="#3b3732" stroke-width="1" />
              <rect class="httyc-coat-light" x="55" y="50" width="7" height="22" rx="3.5" fill="#eae1d2" stroke="#cfc5b7" stroke-width="1" />
            </g>

            <!-- Soft Plump Bean-Shaped Kitten Body (2.5D Volumetric Fur Gradient!) -->
            <path class="httyc-coat-dark" d="M24 51 C24 38, 36 37, 48 39 C58 40, 65 44, 65 53 C65 60, 56 62, 45 61 C33 61, 24 59, 24 51 Z" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" />
            <g class="httyc-coat-light">
              <path d="M24 51 C24 38, 36 37, 48 39 C58 40, 65 44, 65 53 C65 60, 56 62, 45 61 C33 61, 24 59, 24 51 Z" fill="url(#httycCreamGrad)" stroke="#cfc5b7" stroke-width="1.2" />
              <path d="M28 43 C35 38, 45 39, 47 47 C41 53, 30 52, 26 48 Z" fill="url(#httycGingerGrad)" />
              <path d="M45 42 C53 41, 60 44, 60 51 C55 55, 48 53, 45 49 Z" fill="url(#httycCharcoalGrad)" />
            </g>

            <!-- NEAR HIND PAW (deep hip anchor + grounded at y=72.5!) -->
            <g class="cat-leg-br">
              <path class="httyc-coat-dark" d="M26 49 C23 54, 24 62, 27 65 L27 69 Q27 72.5 32.5 72.5 Q35.5 72.5 35 69 L34.5 52 Z" fill="#171616" stroke="#3b3732" stroke-width="1.15" />
              <path class="httyc-coat-light" d="M26 49 C23 54, 24 62, 27 65 L27 69 Q27 72.5 32.5 72.5 Q35.5 72.5 35 69 L34.5 52 Z" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.15" />
            </g>
            <!-- NEAR FRONT PAW (deep shoulder anchor + soft mitten!) -->
            <g class="cat-leg-fl">
              <path class="httyc-coat-dark" d="M51 50 L51 69 Q51 72.5 56.5 72.5 Q59.5 72.5 59 69 L58 50 Z" fill="#171616" stroke="#3b3732" stroke-width="1.15" />
              <g class="httyc-coat-light">
                <path d="M51 50 L51 69 Q51 72.5 56.5 72.5 Q59.5 72.5 59 69 L58 50 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" />
                <ellipse cx="55.5" cy="70.2" rx="3.8" ry="2.3" fill="#fffaf0" stroke="#cfc5b7" stroke-width="0.8" />
              </g>
            </g>

            <!-- Cute Round-Cheeked Kitten Head (pivots naturally from neck via CSS 34% 66%!) -->
            <g class="cat-head-group">
              <!-- Back Ear -->
              <path class="httyc-coat-dark" d="M67 24 L72 10 L78 23 Z" fill="#121111" stroke="#3b3732" stroke-width="1.1" stroke-linejoin="round" />
              <path class="httyc-coat-light" d="M67 24 L72 10 L78 23 Z" fill="#c9673b" stroke="#cfc5b7" stroke-width="1" stroke-linejoin="round" />
              <!-- Front Ear w/ Rosy Inner -->
              <path class="httyc-coat-dark" d="M55 25 L56 10 L68 20 Z" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
              <path class="httyc-coat-light" d="M55 25 L56 10 L68 20 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />
              <path class="httyc-coat-dark" d="M57.5 23 L58 14 L65 20 Z" fill="#784b54" />
              <path class="httyc-coat-light" d="M57.5 23 L58 14 L65 20 Z" fill="#f0b0b8" />

              <!-- Plump Soft Rounded Head & Cheek (Volumetric 2.5D Fur!) -->
              <ellipse class="httyc-coat-dark" cx="68.5" cy="33.5" rx="16.5" ry="14" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" />
              <g class="httyc-coat-light">
                <ellipse cx="68.5" cy="33.5" rx="16.5" ry="14" fill="url(#httycCreamGrad)" stroke="#cfc5b7" stroke-width="1.2" />
                <path d="M54 27 C59 20, 70 19, 76 24 C71 29, 61 30, 54 29 Z" fill="url(#httycGingerGrad)" />
                <path d="M52 33 C52 27, 56 24, 61 25 C59 31, 56 35, 53 36 Z" fill="url(#httycCharcoalGrad)" />
              </g>

              <!-- Rosy Soft Cheek Blush -->
              <ellipse cx="72" cy="39.5" rx="3.2" ry="1.8" fill="#f29cb0" opacity="0.45" />

              <!-- Big Expressive Glowing Toothless Eye -->
              <g class="cat-eyes-open">
                <ellipse class="httyc-coat-dark" cx="75.5" cy="32.5" rx="6.2" ry="6.6" fill="#f9cf4a" opacity="0.24" />
                <ellipse class="httyc-coat-dark" cx="75.5" cy="32.5" rx="5" ry="5.5" fill="#f9cf4a" />
                <ellipse class="httyc-coat-light" cx="75.5" cy="32.5" rx="5" ry="5.5" fill="#eab02d" />
                <ellipse class="cat-pupil" cx="76.6" cy="32.7" rx="2.7" ry="4.2" fill="#111010" />
                <circle cx="74.6" cy="30.2" r="1.65" fill="#ffffff" />
                <circle cx="77.4" cy="34.5" r="0.75" fill="#ffffff" />
              </g>
              <g class="cat-eyes-closed httyc-hidden">
                <path d="M71 33 Q75.5 36.8 80 33" fill="none" stroke="#f9cf4a" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-dark" />
                <path d="M71 33 Q75.5 36.8 80 33" fill="none" stroke="#3b3732" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-light" />
              </g>

              <!-- Cute Tiny Pink Button Nose & Sweet Smile -->
              <ellipse cx="84.2" cy="35.6" rx="1.8" ry="1.4" fill="#e894a8" />
              <path class="httyc-stroke-mouth" d="M84 37.1 Q82 39.5 79.4 38.6" fill="none" stroke="#5a554f" stroke-width="1.1" stroke-linecap="round" />
              <g stroke="#8f897e" stroke-width="0.9" stroke-linecap="round" opacity="0.82">
                <line x1="79" y1="36.8" x2="89.5" y2="35.5" />
                <line x1="78.5" y1="38.8" x2="89" y2="40" />
              </g>
              <!-- Subtle 2.5D Volumetric Crown Highlight (Side View) -->
              <path d="M59 23 Q68.5 19.5 77 24" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0.22" />
            </g>
            <!-- Mini Interactive Yarn Ball beside front paw during yarn_play -->
            <g class="cat-yarn-inline">
              <circle cx="72" cy="67" r="6.5" fill="#d97757" stroke="#8b3f27" stroke-width="1.1" />
              <path d="M67 65 Q72 62 77 65 M67 69 Q72 66 77 69" fill="none" stroke="#f5cbbd" stroke-width="1" stroke-linecap="round" />
            </g>
          </g>
        </g>

        <!-- PERSPECTIVE 4: CUTE THREE-QUARTER DIAGONAL KITTEN VIEW (45° / 135° / 225° / 315°) -->
        <g class="cat-view-3q">
          <!-- Fluffy Curving Tail (anchored cleanly via CSS fill-box 92% 90%!) -->
          <g class="cat-tail">
            <path class="httyc-coat-dark" d="M29 49 C19 48, 13 39, 15 27 C16 20, 21 18, 22 22 C23 25, 19 27, 19 31 C19 38, 23 45, 31 47" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linecap="round" />
            <g class="httyc-coat-light">
              <path d="M29 49 C19 48, 13 39, 15 27 C16 20, 21 18, 22 22 C23 25, 19 27, 19 31 C19 38, 23 45, 31 47" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.2" stroke-linecap="round" />
              <path d="M15 34 C14 30, 15 25, 18 23 C19 26, 18 31, 19 34 Z" fill="#c9673b" />
              <circle cx="20.5" cy="21" r="2.6" fill="#262422" />
            </g>
          </g>

          <g class="cat-body-bob">
            <!-- Soft Stubby Far Legs (anchored deeply inside belly, grounded at y=72!) -->
            <g class="cat-leg-bl">
              <rect class="httyc-coat-dark" x="35" y="50" width="7" height="22" rx="3.5" fill="#100f0f" stroke="#3b3732" stroke-width="1" />
              <rect class="httyc-coat-light" x="35" y="50" width="7" height="22" rx="3.5" fill="#eae1d2" stroke="#cfc5b7" stroke-width="1" />
            </g>
            <g class="cat-leg-fr">
              <rect class="httyc-coat-dark" x="56" y="50" width="7" height="22" rx="3.5" fill="#100f0f" stroke="#3b3732" stroke-width="1" />
              <rect class="httyc-coat-light" x="56" y="50" width="7" height="22" rx="3.5" fill="#eae1d2" stroke="#cfc5b7" stroke-width="1" />
            </g>

            <!-- Plump 3/4 Kitten Body (Volumetric 2.5D Fur!) -->
            <path class="httyc-coat-dark" d="M27 51 C27 39, 39 38, 50 40 C59 41, 65 45, 65 53 C65 60, 56 62, 46 61 C35 61, 27 59, 27 51 Z" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" />
            <g class="httyc-coat-light">
              <path d="M27 51 C27 39, 39 38, 50 40 C59 41, 65 45, 65 53 C65 60, 56 62, 46 61 C35 61, 27 59, 27 51 Z" fill="url(#httycCreamGrad)" stroke="#cfc5b7" stroke-width="1.2" />
              <path d="M31 43 C38 39, 46 40, 48 47 C42 53, 33 52, 29 48 Z" fill="url(#httycGingerGrad)" />
              <path d="M46 43 C53 42, 60 45, 60 51 C56 54, 49 53, 46 49 Z" fill="url(#httycCharcoalGrad)" />
            </g>

            <!-- Soft Stubby Near Legs -->
            <g class="cat-leg-br">
              <path class="httyc-coat-dark" d="M29 50 C27 55, 27 62, 30 65 L30 69 Q30 72.5 35 72.5 Q38 72.5 37.5 69 L36.5 52 Z" fill="#171616" stroke="#3b3732" stroke-width="1.15" />
              <path class="httyc-coat-light" d="M29 50 C27 55, 27 62, 30 65 L30 69 Q30 72.5 35 72.5 Q38 72.5 37.5 69 L36.5 52 Z" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.15" />
            </g>
            <g class="cat-leg-fl">
              <path class="httyc-coat-dark" d="M49 50 L49 69 Q49 72.5 54.5 72.5 Q57.5 72.5 57 69 L56 50 Z" fill="#171616" stroke="#3b3732" stroke-width="1.15" />
              <g class="httyc-coat-light">
                <path d="M49 50 L49 69 Q49 72.5 54.5 72.5 Q57.5 72.5 57 69 L56 50 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" />
                <ellipse cx="53.5" cy="70.2" rx="3.6" ry="2.2" fill="#fffaf0" stroke="#cfc5b7" stroke-width="0.8" />
              </g>
            </g>

            <!-- Round-Cheeked 3/4 Kitten Head (pivots naturally from neck via CSS 34% 66%!) -->
            <g class="cat-head-group">
              <path class="httyc-coat-dark" d="M67 24 L73 10 L78 23 Z" fill="#121111" stroke="#3b3732" stroke-width="1.15" stroke-linejoin="round" />
              <path class="httyc-coat-light" d="M67 24 L73 10 L78 23 Z" fill="#c9673b" stroke="#cfc5b7" stroke-width="1.05" stroke-linejoin="round" />
              <path class="httyc-coat-dark" d="M51 25 L49 10 L62 20 Z" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
              <path class="httyc-coat-light" d="M51 25 L49 10 L62 20 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />
              <path class="httyc-coat-dark" d="M52.5 23 L51.5 14 L59 20.5 Z" fill="#784b54" />
              <path class="httyc-coat-light" d="M52.5 23 L51.5 14 L59 20.5 Z" fill="#f0b0b8" />

              <ellipse class="httyc-coat-dark" cx="64.5" cy="33" rx="16.5" ry="13.8" fill="url(#httycObsidianGrad)" stroke="#3b3732" stroke-width="1.2" />
              <g class="httyc-coat-light">
                <ellipse cx="64.5" cy="33" rx="16.5" ry="13.8" fill="url(#httycCreamGrad)" stroke="#cfc5b7" stroke-width="1.2" />
                <path d="M50 28 C52 21, 59 19, 63 22 C61 27, 55 29, 50 29 Z" fill="url(#httycCharcoalGrad)" />
                <path d="M67 21 C73 21, 79 25, 79 31 C75 32, 69 29, 67 25 Z" fill="url(#httycGingerGrad)" />
              </g>

              <ellipse cx="56" cy="38.5" rx="2.6" ry="1.5" fill="#f29cb0" opacity="0.4" />
              <ellipse cx="75.5" cy="38.2" rx="2.4" ry="1.4" fill="#f29cb0" opacity="0.4" />

              <g class="cat-eyes-open">
                <ellipse class="httyc-coat-dark" cx="61.5" cy="32.5" rx="6" ry="6.4" fill="#f9cf4a" opacity="0.24" />
                <ellipse class="httyc-coat-dark" cx="73.5" cy="32.2" rx="5.1" ry="5.8" fill="#f9cf4a" opacity="0.24" />
                <ellipse class="httyc-coat-dark" cx="61.5" cy="32.5" rx="4.9" ry="5.4" fill="#f9cf4a" />
                <ellipse class="httyc-coat-light" cx="61.5" cy="32.5" rx="4.9" ry="5.4" fill="#eab02d" />
                <ellipse class="httyc-coat-dark" cx="73.5" cy="32.2" rx="4.1" ry="4.9" fill="#f9cf4a" />
                <ellipse class="httyc-coat-light" cx="73.5" cy="32.2" rx="4.1" ry="4.9" fill="#eab02d" />
                <ellipse class="cat-pupil" cx="62.2" cy="32.7" rx="2.5" ry="4" fill="#111010" />
                <ellipse class="cat-pupil" cx="74.2" cy="32.4" rx="2.1" ry="3.6" fill="#111010" />
                <circle cx="60.2" cy="30.2" r="1.5" fill="#ffffff" />
                <circle cx="72.6" cy="30" r="1.3" fill="#ffffff" />
              </g>
              <g class="cat-eyes-closed httyc-hidden">
                <path d="M57 33 Q61.5 36.5 66 33" fill="none" stroke="#f9cf4a" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-dark" />
                <path d="M69.8 32.8 Q73.5 36 77.2 32.8" fill="none" stroke="#f9cf4a" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-dark" />
                <path d="M57 33 Q61.5 36.5 66 33" fill="none" stroke="#3b3732" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-light" />
                <path d="M69.8 32.8 Q73.5 36 77.2 32.8" fill="none" stroke="#3b3732" stroke-width="1.8" stroke-linecap="round" class="httyc-coat-light" />
              </g>

              <ellipse cx="69.5" cy="36.6" rx="1.6" ry="1.2" fill="#e894a8" />
              <path class="httyc-stroke-mouth" d="M66.2 38.8 Q68 40.5 69.5 38.4 Q71 40.5 72.8 38.8" fill="none" stroke="#5a554f" stroke-width="1.05" stroke-linecap="round" />
              <g stroke="#8f897e" stroke-width="0.9" stroke-linecap="round" opacity="0.82">
                <line x1="55.5" y1="36.5" x2="47.5" y2="35.5" />
                <line x1="76.5" y1="36.5" x2="84.5" y2="35.5" />
                <line x1="76" y1="38.5" x2="84" y2="39.8" />
              </g>
              <!-- Subtle 2.5D Volumetric Crown Highlight (Side View) -->
              <path d="M59 23 Q68.5 19.5 77 24" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0.22" />
            </g>
            <!-- Mini Interactive Yarn Ball beside front paw during yarn_play -->
            <g class="cat-yarn-inline">
              <circle cx="72" cy="67" r="6.5" fill="#d97757" stroke="#8b3f27" stroke-width="1.1" />
              <path d="M67 65 Q72 62 77 65 M67 69 Q72 66 77 69" fill="none" stroke="#f5cbbd" stroke-width="1" stroke-linecap="round" />
            </g>
          </g>
        </g>

        <!-- PERSPECTIVE 3: SLEEK BACK / CLIMBING VIEW (natural cat back silhouette — ZERO exposed paw pads!) -->
        <g class="cat-view-back" transform="translate(8, 0)">
          <g class="cat-back-body">
            <!-- Subtle Reaching Upper Shoulders (tucked cleanly behind torso so paws grip the wall out of sight) -->
            <g class="cat-climb-l">
              <path class="httyc-coat-dark" d="M27 36 C24 31, 23 26, 26 23 C28 22, 31 25, 31 32 Z" fill="#121111" stroke="#3b3732" stroke-width="1" />
              <path class="httyc-coat-light" d="M27 36 C24 31, 23 26, 26 23 C28 22, 31 25, 31 32 Z" fill="#eae1d2" stroke="#cfc5b7" stroke-width="1" />
            </g>
            <g class="cat-climb-r">
              <path class="httyc-coat-dark" d="M53 36 C56 31, 57 26, 54 23 C52 22, 49 25, 49 32 Z" fill="#121111" stroke="#3b3732" stroke-width="1" />
              <path class="httyc-coat-light" d="M53 36 C56 31, 57 26, 54 23 C52 22, 49 25, 49 32 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1" />
            </g>

            <!-- Tucked Hind Haunches (no exposed paw pads!) -->
            <g class="cat-climb-r">
              <ellipse class="httyc-coat-dark" cx="28" cy="56" rx="5.2" ry="7.2" fill="#131212" stroke="#3b3732" stroke-width="1.05" />
              <ellipse class="httyc-coat-light" cx="28" cy="56" rx="5.2" ry="7.2" fill="#262422" stroke="#cfc5b7" stroke-width="1" />
            </g>
            <g class="cat-climb-l">
              <ellipse class="httyc-coat-dark" cx="52" cy="56" rx="5.2" ry="7.2" fill="#131212" stroke="#3b3732" stroke-width="1.05" />
              <ellipse class="httyc-coat-light" cx="52" cy="56" rx="5.2" ry="7.2" fill="#c9673b" stroke="#cfc5b7" stroke-width="1" />
            </g>

            <!-- Elongated Back Torso -->
            <ellipse class="httyc-coat-dark" cx="40" cy="46" rx="13.5" ry="16" fill="#171616" stroke="#3b3732" stroke-width="1.2" />
            <g class="httyc-coat-light">
              <ellipse cx="40" cy="46" rx="13.5" ry="16" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.2" />
              <path d="M28 38 C33 33, 41 35, 42 44 C37 49, 29 47, 27 42 Z" fill="#c9673b" />
              <path d="M43 43 C49 41, 53 46, 52 54 C48 56, 43 52, 43 47 Z" fill="#262422" />
            </g>

            <!-- Pointed Back-of-Head Ears -->
            <path class="httyc-coat-dark" d="M27 25 L24 10 L36 19 Z" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
            <path class="httyc-coat-dark" d="M53 25 L56 10 L44 19 Z" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linejoin="round" />
            <path class="httyc-coat-light" d="M27 25 L24 10 L36 19 Z" fill="#262422" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />
            <path class="httyc-coat-light" d="M53 25 L56 10 L44 19 Z" fill="#c9673b" stroke="#cfc5b7" stroke-width="1.1" stroke-linejoin="round" />

            <!-- Back of Head -->
            <ellipse class="httyc-coat-dark" cx="40" cy="26" rx="13.5" ry="11" fill="#171616" stroke="#3b3732" stroke-width="1.2" />
            <g class="httyc-coat-light">
              <ellipse cx="40" cy="26" rx="13.5" ry="11" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.2" />
              <path d="M28 24 C30 18, 36 16, 40 19 C38 24, 33 26, 28 26 Z" fill="#262422" />
              <path d="M42 17 C48 17, 52 21, 52 27 C48 28, 44 25, 42 21 Z" fill="#c9673b" />
            </g>

            <!-- Swishing Tail Behind (anchored cleanly at base of spine via CSS 38% 10%!) -->
            <g class="cat-tail">
              <path class="httyc-coat-dark" d="M40 58 C46 64, 49 72, 43 76 C39 78, 36 74, 39 71 C41 68, 39 64, 38 60" fill="#171616" stroke="#3b3732" stroke-width="1.2" stroke-linecap="round" />
              <g class="httyc-coat-light">
                <path d="M40 58 C46 64, 49 72, 43 76 C39 78, 36 74, 39 71 C41 68, 39 64, 38 60" fill="#fffaf0" stroke="#cfc5b7" stroke-width="1.2" stroke-linecap="round" />
                <circle cx="43" cy="74" r="3" fill="#c9673b" />
              </g>
              <!-- Subtle 2.5D Volumetric Crown Highlight (Side View) -->
              <path d="M59 23 Q68.5 19.5 77 24" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0.22" />
            </g>
            <!-- Mini Interactive Yarn Ball beside front paw during yarn_play -->
            <g class="cat-yarn-inline">
              <circle cx="72" cy="67" r="6.5" fill="#d97757" stroke="#8b3f27" stroke-width="1.1" />
              <path d="M67 65 Q72 62 77 65 M67 69 Q72 66 77 69" fill="none" stroke="#f5cbbd" stroke-width="1" stroke-linecap="round" />
            </g>
          </g>
        </g>
      </svg>
    </div>

    <!-- Unobtrusive Mini Energy Bar (visible on hover, low energy, or while eating/drinking/napping) -->
    <div
      id="fa-energy-wrap"
      class="httyc-energy-wrap"
      title="Kitty Energy"
    >
      <div id="fa-energy-fill" class="httyc-energy-fill" style="width: 100%;"></div>
    </div>

    <span
      id="fa-status-dot"
      class="httyc-status-dot"
      title="Checking local AI status"
    ></span>
    <span id="fa-tooltip" class="httyc-tooltip">
      AI Assistant (⌘K) · Click to chat · Drag to toss
    </span>
  </button>`;

export function injectHttycDom(rootEl: HTMLElement): void {
  const doc = rootEl?.ownerDocument || document;
  if (doc.getElementById('fa-launcher')) return;
  const tpl = doc.createElement('div');
  tpl.innerHTML = HTTYC_MARKUP;
  while (tpl.firstChild) {
    rootEl.appendChild(tpl.firstChild);
  }
}
