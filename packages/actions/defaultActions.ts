import { BEHAVIOR_WARDROBE } from '../ui/behaviors';
import type { ActionSoundConfig, CatActionConfig } from './CatAction';

interface ActionSeedMeta {
  emotes: string[];
  talkbackReply: string;
  keywords: string[];
  durationSec: number;
  autoWeight?: number;
  sound?: Partial<ActionSoundConfig>;
}

const ACTION_SEED_META: Record<string, ActionSeedMeta> = {
  thinking: { emotes: ['💭 *hmm… thinking…*', '💭 *pondering…*'], talkbackReply: '💭 *hmm…* Deep feline contemplation in progress…', keywords: ['think', 'thinking', 'ponder', 'hmm', '思考'], durationSec: 4.0, sound: { cue: 'purr', playbackRate: 0.92, maxDurationMs: 1100 } },
  blep: { emotes: ['😛 *blep…*', '*forgot tongue out~* 😛'], talkbackReply: '😛 *blep…* Oops, forgot to put my tongue back in~', keywords: ['blep', 'tongue', '吐舌', '舌頭'], durationSec: 3.8, sound: { cue: 'chirp', playbackRate: 1.22, maxDurationMs: 850 } },
  slow_blink: { emotes: ['💕 *slow blink… I love you~*'], talkbackReply: '💕 *slow blink…* That means I love you in cat~', keywords: ['slow blink', 'love you', 'i love you', 'kiss', '愛你', '眨眼'], durationSec: 3.4, sound: { cue: 'purr', playbackRate: 0.88, maxDurationMs: 1350 } },
  headbonk: { emotes: ['🥰 *boop! affectionate headbonk ♥*'], talkbackReply: '🥰 *boop!* Gentle headbonk right onto your hand ♥', keywords: ['headbonk', 'bonk', 'boop', 'bunt', 'forehead', '蹭頭', '磨蹭'], durationSec: 2.8, sound: { cue: 'purr', playbackRate: 0.94, maxDurationMs: 1200 } },
  yawn: { emotes: ['🥱 *biiig fang yawn~*', '*yaaaawn…*'], talkbackReply: '🥱 *biiiiig fang yawn~* Nap o’clock soon?', keywords: ['yawn', 'sleepy', 'tired', '打哈欠', '想睡'], durationSec: 2.6, sound: { cue: 'meow', playbackRate: 0.85, maxDurationMs: 1600 } },
  lip_lick: { emotes: ['😋 *mlem mlem~*'], talkbackReply: '😋 *mlem mlem~* Tastes like imaginary salmon!', keywords: ['lip lick', 'mlem', '舔嘴'], durationSec: 2.2, sound: { cue: 'chirp', playbackRate: 1.25, maxDurationMs: 700 } },
  ekekek: { emotes: ['🗣️ *ekekekek!*', '*chatter chatter!*'], talkbackReply: '🗣️ *ek-ek-ek-ek!* Did you see that bird outside?!', keywords: ['ekekek', 'chatter', 'bird', '叫聲'], durationSec: 2.8, sound: { cue: 'chirp', playbackRate: 1.38, maxDurationMs: 900 } },
  head_shake: { emotes: ['💫 *brrrr! ear flap*'], talkbackReply: '💫 *brrrr!* Shaking my whiskers back into place!', keywords: ['head shake', 'shake head', '甩頭'], durationSec: 1.6, sound: { cue: 'chirp', playbackRate: 1.15, maxDurationMs: 700 } },
  chin_rub: { emotes: ['🥰 *marks card as mine ♥*'], talkbackReply: '🥰 *rubs chin on page* Officially mine now ♥', keywords: ['chin rub', 'mark', '蹭下巴'], durationSec: 2.8, sound: { cue: 'purr', playbackRate: 0.9, maxDurationMs: 1300 } },
  sneeze: { emotes: ['🤧 *ACHOO!!*'], talkbackReply: '🤧 *ACHOO!!* Bless me~', keywords: ['sneeze', 'achoo', '噴嚏'], durationSec: 1.6, sound: { cue: 'chirp', playbackRate: 1.48, maxDurationMs: 650 } },
  airplane_ears: { emotes: ['✈️ *airplane ears!*', '*mildly judging you…*'], talkbackReply: '✈️ *flattens ears sideways.* Ready for takeoff!', keywords: ['airplane', 'airplane ears', '飛機耳'], durationSec: 3.0, sound: { cue: 'chirp', playbackRate: 0.96, maxDurationMs: 900 } },
  radar_ears: { emotes: ['📡 *radar ears…*', '*hears snack bag?*'], talkbackReply: '📡 *swivels ears 180°.* Did someone open a treat bag?', keywords: ['radar', 'radar ears', 'listen', 'hear', '雷達耳'], durationSec: 3.1, sound: { cue: 'chirp', playbackRate: 1.12, maxDurationMs: 800 } },

  show_beans: { emotes: ['🐾 *pink toe beans!*', '*behold the beans~* 🐾'], talkbackReply: '🐾 *behold the pink toe beans!* Only 1 poke allowed~', keywords: ['beans', 'toe beans', 'show beans', '肉球', '腳掌'], durationSec: 3.2, sound: { cue: 'chirp', playbackRate: 1.2, maxDurationMs: 900 } },
  spready_toes: { emotes: ['🖐️ *spready toes!!* 🐾'], talkbackReply: '🖐️ *spready toes!!* Maximum bean ventilation!', keywords: ['spready', 'spready toes', 'stretch toes'], durationSec: 3.0, sound: { cue: 'chirp', playbackRate: 1.16, maxDurationMs: 850 } },
  screen_tap: { emotes: ['🪟 *tap tap glass!*', '*let me out~* 🐾'], talkbackReply: '🪟 *tap tap tap!* Hey, I’m right here behind the glass!', keywords: ['tap glass', 'screen tap', 'tap screen', '敲螢幕'], durationSec: 3.0, sound: { cue: 'chirp', playbackRate: 1.24, maxDurationMs: 800 } },
  belly_trap: { emotes: ['🪤 *belly up… dare to pet?*'], talkbackReply: '🪤 *shows fluffy belly…* Definitely not a trap. Probably.', keywords: ['belly', 'tummy', 'belly rub', '翻肚', '肚子'], durationSec: 4.5, sound: { cue: 'purr', playbackRate: 0.88, maxDurationMs: 1350 } },
  bunny_kick: { emotes: ['🐇 *kick kick kick!*'], talkbackReply: '🐇 *kick kick kick!* Take that, imaginary prey!', keywords: ['bunny kick', 'kick', '兔踢'], durationSec: 2.5, sound: { cue: 'chirp', playbackRate: 1.28, maxDurationMs: 900 } },
  slow_poke: { emotes: ['👉 *suspicious poke…*'], talkbackReply: '👉 *boops gently with one single paw…* Is this safe?', keywords: ['slow poke', 'poke', '戳'], durationSec: 2.9, sound: { cue: 'chirp', playbackRate: 1.1, maxDurationMs: 750 } },
  paw_shake: { emotes: ['💦 *ew! wet paw flick!*'], talkbackReply: '💦 *flick flick!* Ew, was that a drop of water?!', keywords: ['paw shake', 'wet paw', 'flick', 'ew', '甩手', '濕腳'], durationSec: 2.4, sound: { cue: 'chirp', playbackRate: 1.32, maxDurationMs: 750 } },
  air_biscuits: { emotes: ['🥐 *making air biscuits ♥*'], talkbackReply: '🥐 *kneads the air blissfully ♥* Invisible bakery open!', keywords: ['air biscuits', '空中踩奶'], durationSec: 3.2, sound: { cue: 'purr', playbackRate: 0.9, maxDurationMs: 1350 } },
  ear_wash: { emotes: ['🧼 *washing behind ears~*'], talkbackReply: '🧼 *lick lick~* Keeping my fur observatory-clean!', keywords: ['ear wash', 'wash', '洗臉'], durationSec: 3.1, sound: { cue: 'purr', playbackRate: 0.92, maxDurationMs: 1100 } },
  hind_scratch: { emotes: ['🦵 *itchy ear scritches~*'], talkbackReply: '🦵 *thump thump thump~* Ahh, right behind the ear!', keywords: ['hind scratch', 'ear scratch', 'itch', 'itchy', '抓癢', '抓耳朵'], durationSec: 2.6, sound: { cue: 'chirp', playbackRate: 1.18, maxDurationMs: 800 } },
  scratch_post: { emotes: ['*scritch scratch~* 🐾', '*leaves claw scars!*'], talkbackReply: '🐾 *scritch scratch!* Sharpening my claws on this card~', keywords: ['scratch', 'claw', 'scars', '抓'], durationSec: 2.8, sound: { cue: 'chirp', playbackRate: 1.14, maxDurationMs: 850 } },
  knead: { emotes: ['*making biscuits*', 'knead~ ♥'], talkbackReply: '🥐 *knead knead~* Baking fresh biscuits just for you ♥', keywords: ['knead', 'biscuit', 'biscuits', '踩奶', '踏踏'], durationSec: 3.0, sound: { cue: 'purr', playbackRate: 0.86, maxDurationMs: 1450 } },
  groom: { emotes: ['*lick lick*', 'clean~'], talkbackReply: '👅 *lick lick~* Immaculate whiskers, zero lint.', keywords: ['groom', 'lick', 'clean', '理毛'], durationSec: 2.7, sound: { cue: 'purr', playbackRate: 0.9, maxDurationMs: 1100 } },
  lucky: { emotes: ['招財~ 💰', 'lucky paw! ✨', '$$$ purr~'], talkbackReply: '💰 *beckons with lucky paw~* Good fortune incoming!', keywords: ['lucky', 'fortune', 'money', '招財'], durationSec: 3.8, sound: { cue: 'meow', playbackRate: 1.08, maxDurationMs: 1600 } },

  eat: { emotes: ['*nom nom* 🐟', '*crunch crunch~*', 'yummy! +⚡'], talkbackReply: '🐟 *nom nom crunch!* Delicious kibble +⚡!', keywords: ['eat', 'food', 'feed', 'hungry', 'snack', 'treat', 'fish', '吃飯', '餓', '零食'], durationSec: 4.2, sound: { cue: 'meow', playbackRate: 1.06, maxDurationMs: 1400 } },
  drink: { emotes: ['*lap lap* 🥛', '*sip sip* 💧', 'refreshing! +⚡'], talkbackReply: '🥛 *lap lap lap~* Refreshing!', keywords: ['drink', 'water', 'milk', 'thirsty', '喝水', '牛奶'], durationSec: 3.8, sound: { cue: 'chirp', playbackRate: 1.12, maxDurationMs: 900 } },
  use_litter: { emotes: ['*dig dig~ 🪣*'], talkbackReply: '🪣 *dig dig~* Neat and tidy!', keywords: ['litter', 'poop', 'scoop', '貓砂'], durationSec: 3.2, sound: { cue: 'chirp', playbackRate: 0.95, maxDurationMs: 800 } },
  nap: { emotes: ['zZz +⚡', '🛏️ *cozy nap~*'], talkbackReply: '🛏️ *curls up softly… zZz*', keywords: ['nap', 'sleep', 'bed', 'zzz', '睡覺', '午睡'], durationSec: 5.8, sound: { cue: 'purr', playbackRate: 0.82, maxDurationMs: 1500 } },
  loaf: { emotes: ['*loaf mode* 🍞'], talkbackReply: '🍞 *tucks all four paws neatly.* 10/10 artisan loaf.', keywords: ['loaf', 'bread', '吐司', '母雞蹲'], durationSec: 4.0, sound: { cue: 'purr', playbackRate: 0.88, maxDurationMs: 1200 } },
  croissant_nap: { emotes: ['🥐 *croissant curl zZz*'], talkbackReply: '🥐 *curls into a warm croissant~ zZz*', keywords: ['croissant', 'curl', '可頌'], durationSec: 6.2, sound: { cue: 'purr', playbackRate: 0.84, maxDurationMs: 1400 } },
  side_flop: { emotes: ['🫠 *big comfy trust flop~*'], talkbackReply: '🫠 *PLOP!* Maximum trust flop right beside you~', keywords: ['side flop', 'flop', 'trust flop', 'collapse', '側躺', '倒下'], durationSec: 4.2, sound: { cue: 'purr', playbackRate: 0.88, maxDurationMs: 1350 } },
  liquid_cat: { emotes: ['💧 *cats are liquid…*'], talkbackReply: '💧 *melts smoothly into a puddle.* Cats are non-Newtonian fluids.', keywords: ['liquid', 'sploot', 'melt', '液體'], durationSec: 4.2, sound: { cue: 'purr', playbackRate: 0.9, maxDurationMs: 1150 } },
  stretch: { emotes: ['*biiig stretch* 🧘'], talkbackReply: '🧘 *biiiig stretch!* Ooooh, that felt good~', keywords: ['stretch', '伸懶腰'], durationSec: 2.4, sound: { cue: 'purr', playbackRate: 0.9, maxDurationMs: 1300 } },
  sunbeam_nap: { emotes: ['☀️ *warm sunbeam~*', '✨ *stargazing nap~*'], talkbackReply: '☀️ *basking in a warm sunbeam… zZz*', keywords: ['sunbeam', 'cozy perch', 'sun', '曬太陽'], durationSec: 6.2, sound: { cue: 'purr', playbackRate: 0.85, maxDurationMs: 1400 } },
  tail_dangle: { emotes: ['🐈 *tail dangling over edge~*'], talkbackReply: '🐈 *swishes dangling tail lazily like a metronome~*', keywords: ['tail dangle', 'dangle'], durationSec: 4.4, sound: { cue: 'purr', playbackRate: 0.9, maxDurationMs: 1000 } },
  reading_buddy: { emotes: ['📖 *quiet reading~*'], talkbackReply: '📖 *perches right beside what you are reading~*', keywords: ['read', 'reading', 'book', '看書'], durationSec: 3.4, sound: { cue: 'purr', playbackRate: 0.92, maxDurationMs: 1000 } },
  back_sit: { emotes: ['*looking around*', '*admiring view*'], talkbackReply: '🙈 *turns back dramatically… still listening though.*', keywords: ['back sit', 'ignore', '背對'], durationSec: 2.8, sound: { cue: 'chirp', playbackRate: 0.98, maxDurationMs: 800 } },

  walk: { emotes: ['🐾 *strolling~*'], talkbackReply: '🐾 *pads quietly across the page~*', keywords: ['walk', 'stroll', '散步'], durationSec: 3.2, sound: { cue: 'chirp', playbackRate: 1.05, maxDurationMs: 700, enabled: false } },
  zoomie: { emotes: ['nyoom!', 'zoomies! ⚡'], talkbackReply: '⚡ *NYOOM!!* 3AM zoomie protocol engaged!', keywords: ['zoomie', 'zoomies', 'zoom', 'sprint', 'run', 'fast', '暴衝', '跑酷'], durationSec: 2.0, sound: { cue: 'chirp', playbackRate: 1.35, maxDurationMs: 950 } },
  butt_wiggle: { emotes: ['🎯 *wiggle wiggle… target locked!*'], talkbackReply: '🎯 *wiggle wiggle…* Calibrating precision pounce!', keywords: ['butt wiggle', 'wiggle', 'calibrat', '扭屁股'], durationSec: 2.8, sound: { cue: 'chirp', playbackRate: 1.22, maxDurationMs: 850 } },
  predator_stare: { emotes: ['👀 *stares… wiggle*'], talkbackReply: '👀 *pupils go HUGE… target acquired!*', keywords: ['stare', 'predator', '凝視'], durationSec: 1.2, sound: { cue: 'chirp', playbackRate: 1.15, maxDurationMs: 750 } },
  crab_walk: { emotes: ['🦀 *spooky sideways crab hop!*'], talkbackReply: '🦀 *arched sideways crab hop!* Fear me!!', keywords: ['crab', 'crab walk', '螃蟹'], durationSec: 2.4, sound: { cue: 'chirp', playbackRate: 1.28, maxDurationMs: 850 } },
  greebles: { emotes: ['👻 *GREEBLES?! INVISIBLE BUG!*'], talkbackReply: '👻 *stares at empty wall!* GREEBLES DETECTED!', keywords: ['greebles', 'greeble', 'ghost', 'bug', '看不見'], durationSec: 2.4, sound: { cue: 'chirp', playbackRate: 1.34, maxDurationMs: 900 } },
  arch: { emotes: ['*arch back!* 🎃'], talkbackReply: '🎃 *arches spine tall like a spooky Halloween cat!*', keywords: ['arch', 'halloween', '弓背'], durationSec: 2.1, sound: { cue: 'chirp', playbackRate: 1.0, maxDurationMs: 850 } },
  puff: { emotes: ['*POOF!* 🐡', '?! *puffed*'], talkbackReply: '🐡 *POOF!* Instant 2x fluff mode!', keywords: ['puff', 'poof', 'fluff', '炸毛'], durationSec: 1.8, sound: { cue: 'chirp', playbackRate: 1.18, maxDurationMs: 800 } },
  hiss: { emotes: ['hsss! 😾', 'fshhh!'], talkbackReply: '😾 *HSSS!!* Spicy kitty mode activated!', keywords: ['hiss', 'angry', 'mad', 'spicy', '哈氣', '生氣'], durationSec: 1.9, sound: { cue: 'meow', playbackRate: 0.72, maxDurationMs: 1200 } },
  startle: { emotes: ['😳 *BOING?!*', '?! *startled!*'], talkbackReply: '😳 *BOING?!* Don’t sneak up on me like that!', keywords: ['startle', 'boo', 'scare', 'cucumber', '嚇'], durationSec: 1.4, sound: { cue: 'chirp', playbackRate: 1.45, maxDurationMs: 700 } },
  tightrope: { emotes: ['🎪 *tightrope balance…*'], talkbackReply: '🎪 *carefully balances one paw in front of the other~*', keywords: ['tightrope', 'balance', '走鋼索'], durationSec: 3.4, sound: { cue: 'chirp', playbackRate: 1.05, maxDurationMs: 750 } },
  curtain_peek: { emotes: ['🫣 *peeks around bezel…*'], talkbackReply: '🫣 *peeks slyly from the screen edge…*', keywords: ['edge peek', 'curtain peek', '偷看'], durationSec: 4.0, sound: { cue: 'chirp', playbackRate: 1.14, maxDurationMs: 750 } },
  peek_hide: { emotes: ['*peeking behind… 👀*', '*shy peek!*'], talkbackReply: '🫥 *hides behind a card with just ears poking out~*', keywords: ['hide', 'shy', 'peek', '躲起來'], durationSec: 4.4, sound: { cue: 'chirp', playbackRate: 1.1, maxDurationMs: 750 } },
  tail_chase: { emotes: ['🌀 *chases own tail!*', '*almost got it! 🌀*'], talkbackReply: '🌀 *spins in circles!* Why does my tail keep escaping?!', keywords: ['tail chase', 'tail', 'spin', '追尾巴'], durationSec: 2.8, sound: { cue: 'chirp', playbackRate: 1.26, maxDurationMs: 900 } },
  sniff_inspect: { emotes: ['*sniff sniff~*', '👀 *what is this?*'], talkbackReply: '👃 *sniff sniff~* Conducting an official feline inspection.', keywords: ['sniff', 'inspect', '聞'], durationSec: 2.5, sound: { cue: 'chirp', playbackRate: 1.08, maxDurationMs: 700 } },
  stair_step: { emotes: ['*stairway! ♪*', '*step~*'], talkbackReply: '🪜 *boing boing!* Hopping right up the page ledges!', keywords: ['stair', 'hop', 'jump', '跳'], durationSec: 2.4, sound: { cue: 'chirp', playbackRate: 1.2, maxDurationMs: 800 } },
  climb: { emotes: ['*climb climb* 🧗'], talkbackReply: '🧗 *scaling the heights like a tiny mountain panther!*', keywords: ['climb', '爬'], durationSec: 4.0, sound: { cue: 'chirp', playbackRate: 1.12, maxDurationMs: 800 } },
  catnip_rush: { emotes: ['🌿 *CATNIP BLISS!! 😛🌀*'], talkbackReply: '🌿 *euphoric purrr!* Catnip bliss!!', keywords: ['catnip rush', 'bliss'], durationSec: 5.5, sound: { cue: 'purr', playbackRate: 0.94, maxDurationMs: 1450 } },
  yarn_play: { emotes: ['🧶 *pounce graph!*', '🧶 *play time!*'], talkbackReply: '🧶 *swats and tugs the yarn lines playfully!*', keywords: ['graph yarn', 'yarn play'], durationSec: 6.0, sound: { cue: 'chirp', playbackRate: 1.22, maxDurationMs: 850 } },
};

export function createDefaultActionConfigs(stickerBaseUrl = '/images/httyc/stickers/'): CatActionConfig[] {
  const base = stickerBaseUrl ? stickerBaseUrl.replace(/\/?$/, '/') : '';
  const configs: CatActionConfig[] = [];

  for (const group of BEHAVIOR_WARDROBE) {
    for (const item of group.items) {
      const meta = ACTION_SEED_META[item.id] || {
        emotes: [item.label],
        talkbackReply: `${item.label} — ${item.caption}`,
        keywords: [item.id.replace(/_/g, ' ')],
        durationSec: 3.0,
      };
      configs.push({
        id: item.id,
        basePose: item.id,
        title: item.label,
        category: group.title,
        caption: item.caption,
        emotes: meta.emotes.slice(),
        talkbackReply: meta.talkbackReply,
        keywords: meta.keywords.slice(),
        durationSec: meta.durationSec,
        autoWeight: meta.autoWeight ?? 1.0,
        enabled: true,
        sound: {
          cue: meta.sound?.cue || 'meow',
          url: meta.sound?.url,
          volume: meta.sound?.volume ?? 0.4,
          playbackRate: meta.sound?.playbackRate ?? 1.0,
          maxDurationMs: meta.sound?.maxDurationMs ?? 1200,
          enabled: meta.sound?.enabled !== false,
        },
        previewUrl: base ? `${base}${item.id}.gif` : '',
        custom: false,
      });
    }
  }

  return configs;
}
