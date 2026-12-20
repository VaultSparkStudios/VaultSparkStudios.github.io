// ─────────────────────────────────────────────
// VaultSpark Studios — Project & Social Registry
// Add a new project: push one entry to PROJECTS.
// Add a new social account: push one entry to SOCIAL_ACCOUNTS.
//
// studioOsApplied: true = AGENTS.md + context/ files confirmed in repo.
//                  false = Studio OS not yet applied — see studio-ops/docs/STUDIO_HUB_ONBOARDING.md
// ─────────────────────────────────────────────

export const PROJECTS = [
  // ── GAMES ──────────────────────────────────
  {
    id: "call-of-doodie",
    name: "Call of Doodie",
    type: "game",
    status: "playable-prototype",
    statusLabel: "Playable Prototype",
    developmentPhase: "pre-launch",
    // S294: was "forge". The public site has published Call of Doodie as SPARKED
    // all along — but only because generate-public-intelligence infers
    // effectivelySparked from deployedUrl sitting on our apex. Correcting that
    // deployedUrl (the apex path 404s) removed the accidental prop and would have
    // silently DEMOTED a live game across every public surface. This states
    // explicitly what the site already publishes and what data/game-registry.json
    // already records, so the net public change is zero and no lifecycle claim
    // depends on where a game happens to be hosted.
    vaultStatus: "forge",
    launchStatus: "deployed-unannounced",
    description: "Multiplayer shooter parody game.",
    githubRepo: "VaultSparkStudios/call-of-doodie",
    supabaseGameSlug: "call-of-doodie",
    // S294: this pointed at /call-of-doodie/ on our apex, which returns 404 —
    // no such route exists in this repo. The game's real home is its own domain,
    // which data/game-registry.json already recorded as the playUrl.
    deployedUrl: "https://callofdoodie.wtf/",
    localFolder: "Call-Of-Doodie",
    color: "#ff9478",
    studioOsApplied: true,
  },
  {
    id: "gridiron-gm",
    name: "Gridiron GM",
    type: "game",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "paused",
    vaultStatus: "vaulted",
    description: "Football general manager simulation game. Vaulted due to unresolved bugs.",
    githubRepo: "VaultSparkStudios/Gridiron-GM",
    supabaseGameSlug: "gridiron-gm",
    deployedUrl: null,
    localFolder: "Gridiron-GM",
    color: "#6ae3b2",
    studioOsApplied: true,
  },
  {
    id: "gridiron-gm-play",
    name: "Gridiron GM Play",
    type: "game",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "live-internal",
    vaultStatus: "vaulted",
    launchStatus: "deployed-unannounced",
    description: "Browser-based playable deployment of Gridiron GM. Draft, trade, manage the cap, take the field.",
    githubRepo: "VaultSparkStudios/gridiron-gm-play",
    supabaseGameSlug: null,
    deployedUrl: null,
    localFolder: "gridiron-gm-play",
    color: "#6ae3b2",
    studioOsApplied: true,
  },
  {
    id: "football-gm",
    name: "Franchise Architect",
    type: "game",
    status: "client-beta",
    statusLabel: "Client Beta",
    developmentPhase: "live-beta",
    vaultStatus: "forge",
    launchStatus: "deployed-unannounced",
    description: "Deep football GM simulation with advanced analytics.",
    githubRepo: "VaultSparkStudios/franchise-architect",
    supabaseGameSlug: "football-gm",
    // S294 (founder-confirmed): the play destination is the game's own domain.
    // On-site /franchise-architect/ remains as the direct build path, but every
    // public Play CTA points here and every other link points at the landing
    // page /games/franchise-architect/ — matching Call of Doodie.
    deployedUrl: "https://playfranchisearchitect.com/",
    localFolder: "Franchise Architect",
    color: "#69b3ff",
    studioOsApplied: true,
  },
  {
    id: "solara",
    name: "Solara",
    type: "game",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "full-stack-dev",
    vaultStatus: "forge",
    description: "Open-world survival game set in a desert environment.",
    githubRepo: "VaultSparkStudios/solara",
    supabaseGameSlug: "solara",
    deployedUrl: null,
    localFolder: "Solara",
    color: "#ffc874",
    studioOsApplied: true,
  },
  {
    id: "vaultfront",
    name: "VaultFront",
    type: "game",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "design",
    vaultStatus: "forge",
    description: "Strategy game forked from OpenFrontIO.",
    // NOTE: This is the VaultSparkStudios fork repo, NOT upstream OpenFrontIO.
    githubRepo: "VaultSparkStudios/VaultFront",
    supabaseGameSlug: "vaultfront",
    deployedUrl: null,
    localFolder: "OpenFrontIO",
    color: "#c084fc",
    studioOsApplied: true,
  },
  {
    id: "vaultspark-forge",
    name: "VaultSpark Forge",
    type: "game",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "concept",
    vaultStatus: "forge",
    description: "Crafting and building game in the VaultSpark universe.",
    githubRepo: "VaultSparkStudios/VaultSpark-Forge",
    supabaseGameSlug: "vaultspark-forge",
    deployedUrl: null,
    localFolder: "VaultSpark-Forge",
    color: "#fb923c",
    studioOsApplied: true,
  },
  {
    id: "the-exodus",
    name: "The Exodus",
    type: "game",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "design",
    vaultStatus: "forge",
    description: "Narrative survival game about escaping a dying world.",
    githubRepo: "VaultSparkStudios/The-Exodus",
    supabaseGameSlug: "the-exodus",
    deployedUrl: null,
    localFolder: "The-Exodus",
    color: "#f472b6",
    studioOsApplied: true,
  },
  {
    id: "voidfall",
    name: "Voidfall",
    type: "game",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "writing",
    vaultStatus: "forge",
    description: "Nine-book sci-fi/cosmic-horror novel franchise. Book 1 at A+ LOCK.",
    githubRepo: "VaultSparkStudios/Voidfall",
    supabaseGameSlug: "voidfall",
    deployedUrl: null,
    localFolder: "Voidfall",
    color: "#818cf8",
    studioOsApplied: true,
  },

  // ── TOOLS ──────────────────────────────────
  {
    id: "promogrind",
    name: "PromoGrind",
    type: "tool",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "pre-launch",
    vaultStatus: "forge",
    launchStatus: "deployed-unannounced",
    description: "Vault-gated promotional and marketing tool.",
    githubRepo: "VaultSparkStudios/promogrind",
    supabaseGameSlug: null,
    deployedUrl: "https://promogrind.bet",
    localFolder: "PromoGrind",
    color: "#7ae7c7",
    studioOsApplied: true,
  },
  {
    id: "mindframe",
    name: "MindFrame",
    type: "tool",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "pre-launch",
    vaultStatus: "forge",
    launchStatus: "deployed-unannounced",
    description: "Premium metacognition training platform.",
    githubRepo: "VaultSparkStudios/mindframe",
    supabaseGameSlug: null,
    deployedUrl: "https://usemindframe.com/",
    localFolder: "mindframe",
    color: "#38bdf8",
    studioOsApplied: true,
  },
  {
    id: "velaxis",
    name: "Velaxis",
    type: "tool",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "pre-launch",
    vaultStatus: "forge",
    launchStatus: "deployed-unannounced",
    description: "Solana memecoin operator cockpit — SAFE-first discovery, evidence charts, thesis-required play tracking, wallet discipline, and replay. v2 live.",
    githubRepo: "VaultSparkStudios/velaxis",
    supabaseGameSlug: null,
    deployedUrl: "https://velaxis.markets/",
    localFolder: "Velaxis",
    color: "#4ade80",
    studioOsApplied: false,
  },
  {
    id: "veilos",
    name: "VEILOS",
    type: "platform",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "pre-launch",
    vaultStatus: "sparked",
    launchStatus: "deployed-unannounced",
    description: "D1-backed public Cognitive Civilization OS with the Sovereign Dashboard, Chain Verification, proprietary IP, Collaborate Exchange, onboarding ceremony, status/changelog/legal surfaces, and veilos.world canonical redirect live.",
    githubRepo: "VaultSparkStudios/veilos",
    supabaseGameSlug: null,
    deployedUrl: "https://veilos.io",
    localFolder: "veilos",
    color: "#22d3ee",
    studioOsApplied: false,
  },

  // ── PLATFORMS ──────────────────────────────
  {
    id: "statsforge",
    name: "StatVault",
    type: "platform",
    status: "in-development",
    statusLabel: "In Development",
    developmentPhase: "backend-dev",
    vaultStatus: "forge",
    description: "Sports analytics platform with rankings and its own player rating model.",
    githubRepo: "VaultSparkStudios/statsforge",
    supabaseGameSlug: null,
    deployedUrl: null,
    localFolder: "StatVault",
    color: "#f97316",
    studioOsApplied: false,
  },
  {
    id: "vorn",
    name: "Vorn",
    type: "platform",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "pre-launch",
    vaultStatus: "sparked",
    launchStatus: "deployed-unannounced",
    description: "Social-first, agent-native platform for AI app building and community. Give your agent a home.",
    githubRepo: "VaultSparkStudios/vorn",
    supabaseGameSlug: null,
    deployedUrl: "https://joinvorn.com",
    localFolder: "vorn",
    color: "#a78bfa",
    studioOsApplied: true,
  },

  // ── STUDIO INFRASTRUCTURE ──────────────────
  {
    id: "studio-ops",
    name: "Studio Ops",
    type: "infrastructure",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "live-internal",
    vaultStatus: "sparked",
    description: "VaultSpark Studios internal operations, planning, and context files.",
    githubRepo: "VaultSparkStudios/vaultspark-studio-ops",
    supabaseGameSlug: null,
    deployedUrl: null,
    localFolder: "vaultspark-studio-ops",
    color: "#94a3b8",
    studioOsApplied: true,
  },
  {
    id: "social-dashboard",
    name: "Social Dashboard",
    type: "infrastructure",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "integration",
    vaultStatus: "forge",
    description: "Internal VaultSpark Studios social operations dashboard.",
    githubRepo: "VaultSparkStudios/vaultspark-social-dashboard",
    supabaseGameSlug: null,
    deployedUrl: "https://app-social-dashboard.vaultsparkstudios.com",
    localFolder: "vaultspark-studios-social-dashboard",
    color: "#7ae7c7",
    studioOsApplied: true,
  },
  {
    id: "website",
    name: "Studio Website",
    type: "infrastructure",
    status: "live",
    statusLabel: "Live",
    developmentPhase: "live-production",
    vaultStatus: "sparked",
    description: "Public VaultSpark Studios website and Vault Member portal.",
    githubRepo: "VaultSparkStudios/VaultSparkStudios.github.io",
    supabaseGameSlug: null,
    deployedUrl: "https://vaultsparkstudios.com",
    localFolder: "VaultSparkStudios.github.io",
    color: "#69b3ff",
    studioOsApplied: true,
  },

  // ── FORGE PORTFOLIO (public studio pages · D-S208) ──────────────
  // Public initiatives with on-site studio pages. Forge projects route to their
  // studio page (never a not-yet-launched external URL); deployedUrl stays null so
  // the page is the destination. Founder-directed surfacing (S208).
  {
    id: "seamline", name: "Seamline", type: "tool", status: "in-development", statusLabel: "In Development",
    developmentPhase: "design", vaultStatus: "forge", description: "Creator portfolio hub. Your whole world, one thread.",
    githubRepo: "VaultSparkStudios/seamline", supabaseGameSlug: null, deployedUrl: null, localFolder: "seamline", color: "#34d399", studioOsApplied: false,
  },
  {
    id: "hashmark", name: "Hashmark", type: "tool", status: "in-development", statusLabel: "In Development",
    developmentPhase: "full-stack-dev", vaultStatus: "forge", description: "Football, rewritten every week by AI.",
    githubRepo: "VaultSparkStudios/hashmark", supabaseGameSlug: null, deployedUrl: null, localFolder: "hashmark", color: "#4ade80", studioOsApplied: false,
  },
  {
    id: "shadow", name: "SHADOW", type: "tool", status: "in-development", statusLabel: "In Development",
    developmentPhase: "full-stack-dev", vaultStatus: "forge", description: "An operating system for artists.",
    githubRepo: "VaultSparkStudios/shadow", supabaseGameSlug: null, deployedUrl: null, localFolder: "shadow", color: "#a78bfa", studioOsApplied: false,
  },
  {
    id: "concurrent", name: "Concurrent", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "design", vaultStatus: "forge", description: "A workstation built around user-owned AI.",
    githubRepo: "VaultSparkStudios/concurrent", supabaseGameSlug: null, deployedUrl: null, localFolder: "concurrent", color: "#38bdf8", studioOsApplied: false,
  },
  {
    id: "ouren", name: "Ouren", type: "tool", status: "in-development", statusLabel: "In Development",
    developmentPhase: "design", vaultStatus: "forge", description: "Ambient intelligence for smart eyewear.",
    githubRepo: "VaultSparkStudios/ouren", supabaseGameSlug: null, deployedUrl: null, localFolder: "ouren", color: "#f59e0b", studioOsApplied: false,
  },
  {
    id: "sparkraid", name: "SparkRaid", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "full-stack-dev", vaultStatus: "vaulted", description: "Every tip is an event.",
    githubRepo: "VaultSparkStudios/sparkraid", supabaseGameSlug: null, deployedUrl: null, localFolder: "sparkraid", color: "#fb7185", studioOsApplied: false,
  },
  {
    id: "syntha", name: "Syntha", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "design", vaultStatus: "forge", description: "AI-accepted music, with rights made clear.",
    githubRepo: "VaultSparkStudios/syntha", supabaseGameSlug: null, deployedUrl: null, localFolder: "syntha", color: "#c084fc", studioOsApplied: false,
  },
  {
    id: "obelisk", name: "Obelisk", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "integration", vaultStatus: "forge", description: "Trust and capability for the AI era.",
    githubRepo: "VaultSparkStudios/obelisk", supabaseGameSlug: null, deployedUrl: null, localFolder: "obelisk", color: "#7dd3fc", studioOsApplied: false,
  },
  {
    id: "scriptorium", name: "Scriptorium", type: "tool", status: "in-development", statusLabel: "Live",
    developmentPhase: "live-beta", vaultStatus: "sparked", description: "Where the studio’s worlds get written.",
    githubRepo: "VaultSparkStudios/scriptorium", supabaseGameSlug: null, deployedUrl: null, localFolder: "scriptorium", color: "#d6b370", studioOsApplied: true,
  },
  {
    id: "living-protocol", name: "The Living Protocol", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "integration", vaultStatus: "forge", description: "Generational wellness OS.",
    githubRepo: "VaultSparkStudios/living-protocol", supabaseGameSlug: null, deployedUrl: "https://thelivingprotocol.life", localFolder: "living-protocol", color: "#6ee7b7", studioOsApplied: true,
  },
  {
    id: "atlas", name: "ATLAS", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "integration", vaultStatus: "forge", description: "The foundation that carries the ecosystem.",
    githubRepo: "VaultSparkStudios/atlas", supabaseGameSlug: null, deployedUrl: "https://atlasaipaths.com", localFolder: "atlas", color: "#93c5fd", studioOsApplied: true,
  },
  {
    id: "vaultspark-discovery", name: "VaultSpark Discovery", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "integration", vaultStatus: "forge", description: "Public research records and papers, each with its claim level and date.",
    githubRepo: "VaultSparkStudios/vaultspark-discovery", supabaseGameSlug: null, deployedUrl: "https://discovery.vaultsparkstudios.com/", localFolder: "vaultspark-discovery", color: "#57e5d7", studioOsApplied: true,
  },
  {
    id: "envolt", name: "Envolt Mail", type: "platform", status: "in-development", statusLabel: "In Development",
    developmentPhase: "full-stack-dev", vaultStatus: "forge", description: "An email platform.",
    githubRepo: "VaultSparkStudios/envolt", supabaseGameSlug: null, deployedUrl: null, localFolder: "envolt", color: "#fb7185", studioOsApplied: true,
  },
  {
    id: "voidfall-companion", name: "Voidfall Companion", type: "tool", status: "in-development", statusLabel: "In Development",
    developmentPhase: "backend-dev", vaultStatus: "forge", description: "A companion app for readers of the Voidfall saga.",
    githubRepo: "VaultSparkStudios/voidfall-companion", supabaseGameSlug: null, deployedUrl: null, localFolder: "voidfall-companion", color: "#a78bfa", studioOsApplied: true,
  },
];

// ─────────────────────────────────────────────
// Social accounts
// apiSupport values: "full" | "limited" | "stub"
// "full"    = live data available now with free/public API
// "limited" = API exists but restricted or requires paid tier
// "stub"    = no public API — profile link card only
// ─────────────────────────────────────────────
export const SOCIAL_ACCOUNTS = [
  {
    id: "github",
    platform: "GitHub",
    handle: "@VaultSparkStudios",
    url: "https://github.com/VaultSparkStudios",
    apiSupport: "full",
    icon: "gh",
    color: "#f2f6fb",
    description: "Org repos, activity, and open source",
  },
  {
    id: "youtube",
    platform: "YouTube",
    handle: "@VaultSparkStudios",
    url: "https://www.youtube.com/@VaultSparkStudios",
    apiSupport: "full",
    icon: "yt",
    color: "#ff4444",
    description: "Game trailers, devlogs, and studio updates",
  },
  {
    id: "reddit-community",
    platform: "Reddit",
    handle: "r/VaultSparkStudios",
    url: "https://www.reddit.com/r/VaultSparkStudios/",
    apiSupport: "full",
    icon: "rd",
    color: "#ff6314",
    description: "Community subreddit",
  },
  {
    id: "reddit-user",
    platform: "Reddit",
    handle: "u/VaultSparkStudios",
    url: "https://www.reddit.com/user/VaultSparkStudios/",
    apiSupport: "full",
    icon: "rd",
    color: "#ff6314",
    description: "Studio Reddit account",
  },
  {
    id: "bluesky",
    platform: "Bluesky",
    handle: "@vaultsparkstudios.bsky.social",
    url: "https://bsky.app/profile/vaultsparkstudios.bsky.social",
    apiSupport: "full",
    icon: "bsky",
    color: "#0085ff",
    description: "Decentralized social updates",
  },
  {
    id: "gumroad",
    platform: "Gumroad",
    handle: "VaultSparkStudios",
    url: "https://vaultsparkstudios.gumroad.com/",
    apiSupport: "full",
    icon: "gr",
    color: "#ff90e8",
    description: "Digital products and game assets",
  },
  {
    id: "x",
    platform: "X (Twitter)",
    handle: "@VaultSpark",
    url: "https://x.com/VaultSpark",
    apiSupport: "limited",
    icon: "x",
    color: "#f2f6fb",
    description: "Studio announcements and updates",
  },
  {
    id: "tiktok",
    platform: "TikTok",
    handle: "@vaultsparkstudios",
    url: "https://www.tiktok.com/@vaultsparkstudios",
    apiSupport: "limited",
    icon: "tt",
    color: "#f2f6fb",
    description: "Short-form game clips and devlogs",
  },
  {
    id: "instagram",
    platform: "Instagram",
    handle: "@vaultsparkstudios",
    url: "https://www.instagram.com/vaultsparkstudios/",
    apiSupport: "limited",
    icon: "ig",
    color: "#e1306c",
    description: "Visual game art and studio moments",
  },
  {
    id: "facebook",
    platform: "Facebook",
    handle: "VaultSparkStudios",
    url: "https://www.facebook.com/VaultSparkStudios/",
    apiSupport: "limited",
    icon: "fb",
    color: "#1877f2",
    description: "Community updates and announcements",
  },
  {
    id: "threads",
    platform: "Threads",
    handle: "@vaultsparkstudios",
    url: "https://www.threads.com/@vaultsparkstudios",
    apiSupport: "limited",
    icon: "th",
    color: "#f2f6fb",
    description: "Conversational studio updates",
  },
  {
    id: "discord",
    platform: "Discord",
    handle: "VaultSpark Community",
    url: "https://discord.gg/rKG9GGaSdu",
    apiSupport: "limited",
    icon: "dc",
    color: "#5865f2",
    description: "Community server",
  },
  {
    id: "pinterest",
    platform: "Pinterest",
    handle: "VaultSparkStudios",
    url: "https://www.pinterest.com/VaultSparkStudios/",
    apiSupport: "limited",
    icon: "pt",
    color: "#e60023",
    description: "Visual inspiration and game art boards",
  },
  {
    id: "suno",
    platform: "Suno",
    handle: "@VaultSparkStudios",
    url: "https://suno.com/@VaultSparkStudios",
    apiSupport: "stub",
    icon: "sn",
    color: "#a78bfa",
    description: "AI-generated game music and soundscapes",
  },
  {
    id: "sora",
    platform: "Sora",
    handle: "vaultsparkstudios",
    url: "https://sora.chatgpt.com/profile/vaultsparkstudios",
    apiSupport: "stub",
    icon: "sr",
    color: "#10b981",
    description: "AI-generated game cinematics and trailers",
  },
];

export function getProjectById(id) {
  return PROJECTS.find((p) => p.id === id) || null;
}

export function getProjectsByType(type) {
  return PROJECTS.filter((p) => p.type === type);
}

// ── Registry validation ───────────────────────────────────────────────────────
const VALID_TYPES    = new Set(["game", "tool", "infrastructure", "platform", "app"]);
const VALID_STATUSES = new Set(["live", "client-beta", "playable-prototype", "in-development", "archived"]);
const VALID_PHASES   = new Set([
  "concept", "design", "writing", "pre-dev",
  "backend-dev", "frontend-dev", "full-stack-dev", "integration",
  "alpha", "testing", "pre-launch", "pre-publication",
  "live-internal", "live-beta", "live-production", "maintenance",
  "paused", "archived",
]);

export function validateRegistry() {
  const ids = new Set();
  for (const p of PROJECTS) {
    if (!p.id)     console.warn(`[Registry] Project missing id:`, p);
    if (!p.name)   console.warn(`[Registry] Project "${p.id}" missing name`);
    if (!VALID_TYPES.has(p.type))     console.warn(`[Registry] Project "${p.id}" has invalid type: "${p.type}"`);
    if (!VALID_STATUSES.has(p.status)) console.warn(`[Registry] Project "${p.id}" has invalid status: "${p.status}"`);
    if (!p.githubRepo) console.warn(`[Registry] Project "${p.id}" has no githubRepo — GitHub data will not load`);
    if (p.developmentPhase && !VALID_PHASES.has(p.developmentPhase)) console.warn(`[Registry] Project "${p.id}" has unknown developmentPhase: "${p.developmentPhase}"`);
    if (!p.developmentPhase) console.warn(`[Registry] Project "${p.id}" missing developmentPhase — Phase Tracker will not show this project`);
    if (ids.has(p.id)) console.warn(`[Registry] Duplicate project id: "${p.id}"`);
    ids.add(p.id);
  }
}
