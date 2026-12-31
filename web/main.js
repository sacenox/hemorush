import { bootGame } from './shell.js';

const STORAGE_KEY = 'hemorush_records_v1';

const AUDIO_CUES = [
  null,
  './audio/rocket_fire.wav',
  './audio/rocket_overdrive.wav',
  './audio/explosion.wav',
  './audio/midair_gib.wav',
  './audio/tier_bronze.wav',
  './audio/tier_silver.wav',
  './audio/tier_gold.wav',
  './audio/tier_platinum.wav',
  './audio/stomp.wav',
  './audio/vial_pickup.wav',
  './audio/overdrive_on.wav',
  './audio/jumppad.wav',
  './audio/jump.wav',
  './audio/land.wav',
  './audio/ui_click.wav',
];

const TEXTURES = {
  1: { url: './textures/ui-atlas.png', filter: 'linear', wrap: 'clamp', srgb: false },
  2: { url: './textures/arena-cards.png', filter: 'linear', wrap: 'clamp', srgb: false },
  3: { url: './textures/vfx-atlas.png', filter: 'linear', wrap: 'clamp', srgb: true },
};

const GLB_CUSTOM_FS = `
bool evalCustomGlbShading(int shadingId, vec3 worldPos, vec3 localPos, vec3 N, vec3 V, vec3 albedo, float alpha, vec3 emissive, float ao, float metallic, float roughness, float time, float isSkinned, out vec4 result) {
  vec3 keyDir = length(uKeyDirAmbient.xyz) > 0.001
    ? normalize(uKeyDirAmbient.xyz)
    : normalize(vec3(-0.46, 0.80, -0.38));
  float ndl = dot(N, keyDir);
  float ndv = max(dot(N, V), 0.0);
  float shadow = sampleShadowPcf(vShadowPos, N, keyDir);
  vec3 dyn = evalDynamicLights(worldPos, N, V, albedo, roughness, metallic);

  if (shadingId == 17 && uMatPbr.z > 0.5) {
    vec3 H = normalize(keyDir + V);
    float specSharp = pow(max(dot(N, H), 0.0), 140.0);
    float specBroad = pow(max(dot(N, H), 0.0), 28.0) * 0.20;
    float fres = pow(1.0 - ndv, 3.0);
    float inkRim = smoothstep(0.76, 0.94, 1.0 - ndv);
    vec3 glassTint = vec3(0.55, 0.14, 0.14);
    vec3 glassCol = mix(glassTint * (0.25 + 0.45 * fres), vec3(0.05, 0.06, 0.08), inkRim * 0.65)
      + vec3(1.55, 1.52, 1.50) * (specSharp * 2.4 + specBroad)
      + dyn * 0.9
      + emissive;
    float glassAlpha = clamp(0.06 + fres * 0.36 + specSharp * 0.78 + inkRim * 0.34, 0.0, 0.84);
    result = vec4(max(glassCol, vec3(0.0)), glassAlpha);
    return true;
  }

  if (shadingId == 16) {
    float litRaw = max(ndl, 0.0) * mix(0.32, 1.0, shadow);
    float bandHi = smoothstep(0.30, 0.38, litRaw);
    float bandMid = smoothstep(0.04, 0.13, litRaw);
    vec3 inkShadow = vec3(0.27, 0.29, 0.33);
    vec3 coolMid = vec3(0.76, 0.76, 0.77);
    vec3 warmSun = vec3(1.14, 1.12, 1.08);
    vec3 celLight = mix(inkShadow, coolMid, bandMid);
    celLight = mix(celLight, warmSun, bandHi);
    float skyFill = mix(0.88, 1.06, N.y * 0.5 + 0.5);
    float aoStep = mix(0.62, 1.0, smoothstep(0.22, 0.74, ao));
    vec3 H = normalize(keyDir + V);
    float spec = pow(max(dot(N, H), 0.0), mix(18.0, 64.0, 1.0 - roughness)) * (1.0 - roughness) * 0.20 * bandHi;
    vec3 lit = albedo * celLight * skyFill * aoStep + vec3(spec) + dyn * 1.75 + emissive * 1.55;
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  if (shadingId == 17) {
    float litRaw = max(ndl, 0.0) * mix(0.60, 1.0, shadow);
    float bandHi = smoothstep(0.22, 0.32, litRaw);
    float bandMid = smoothstep(-0.10, 0.05, ndl);
    vec3 inkShadow = vec3(0.26, 0.28, 0.32);
    vec3 midTone = vec3(0.78, 0.79, 0.81);
    vec3 keyTone = vec3(1.16, 1.14, 1.10);
    vec3 cel = mix(inkShadow, midTone, bandMid);
    cel = mix(cel, keyTone, bandHi);
    vec3 H = normalize(keyDir + V);
    float specPow = mix(16.0, 72.0, clamp(1.0 - roughness + metallic * 0.4, 0.0, 1.0));
    float spec = smoothstep(0.35, 0.60, pow(max(dot(N, H), 0.0), specPow)) * (0.18 + metallic * 0.52) * bandHi;
    float aoStep = mix(0.68, 1.0, smoothstep(0.18, 0.70, ao));
    float rimInk = smoothstep(0.78, 0.94, 1.0 - ndv);
    vec3 baseLit = albedo * cel * aoStep + mix(vec3(0.95), albedo, metallic) * spec + dyn * 1.95;
    baseLit = mix(baseLit, vec3(0.04, 0.05, 0.06), rimInk * 0.46);
    vec3 lit = baseLit + emissive * 1.65;
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  result = vec4(0.0);
  return false;
}
`;

const SHOT_IDS = {
  velodrome: 1,
  gameplay: 1,
  'spire-pit': 2,
  'amphi-ring': 3,
  'midair-gib': 4,
  'arena-select': 5,
  'telemetry-slip': 6,
};

function sanitizeInt(val, maxVal) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  const n = Math.trunc(val);
  if (n < 0 || n > maxVal) return 0;
  return n;
}

const persistence = {
  load(blood, statePtr) {
    if (typeof blood.hemorush_load_records !== 'function') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw || raw.length > 512) return;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return;
      const bestScore = sanitizeInt(obj.bestScore, 9999);
      const bestHeight = sanitizeInt(obj.bestHeight, 10000);
      const bestMidairs = sanitizeInt(obj.bestMidairs, 999);
      const matchesWon = sanitizeInt(obj.matchesWon, 99999);
      blood.hemorush_load_records(statePtr, bestScore, bestHeight, bestMidairs >>> 0, matchesWon >>> 0);
    } catch {}
  },
  isDirty(blood, statePtr) {
    return typeof blood.hemorush_records_dirty === 'function' && blood.hemorush_records_dirty(statePtr) !== 0;
  },
  save(blood, statePtr) {
    try {
      const payload = {
        bestScore: sanitizeInt(blood.hemorush_get_best_score?.(statePtr), 9999),
        bestHeight: sanitizeInt(blood.hemorush_get_best_height?.(statePtr), 10000),
        bestMidairs: sanitizeInt(blood.hemorush_get_best_midairs?.(statePtr), 999),
        matchesWon: sanitizeInt(blood.hemorush_get_matches_won?.(statePtr), 99999),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      blood.hemorush_clear_records_dirty?.(statePtr);
    } catch {}
  },
};

function parseQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const shotRaw = params.get('shot');
  let shotId = 0;
  if (shotRaw) {
    if (SHOT_IDS[shotRaw]) {
      shotId = SHOT_IDS[shotRaw];
    } else {
      const n = Number(shotRaw);
      if (Number.isInteger(n) && n > 0 && n <= 6) shotId = n;
    }
  }
  const arenaRaw = params.get('arena');
  let arenaId = -1;
  if (arenaRaw !== null && arenaRaw !== '') {
    const a = Number(arenaRaw);
    if (Number.isInteger(a) && a >= 0 && a <= 2) arenaId = a;
  }
  const modeRaw = params.get('mode');
  let gameMode = -1;
  if (modeRaw === 'ffa') gameMode = 1;
  else if (modeRaw === 'duel') gameMode = 0;
  return { shotId, arenaId, gameMode };
}

bootGame({
  wasmUrl: './hemorush.wasm',
  ffiPrefix: 'hemorush',
  manifestUrl: './models/manifest.json',
  fontUrl: './textures/font-sdf.png',
  textures: TEXTURES,
  audioCues: AUDIO_CUES,
  audioOptions: { masterGain: 0.72, debounceMs: 18 },
  shaders: { glbCustomFs: GLB_CUSTOM_FS },
  pointerLock: true,
  persistence,
  onInit({ blood, statePtr }) {
    const { shotId, arenaId, gameMode } = parseQueryParams();
    if (arenaId >= 0 && typeof blood.hemorush_set_arena === 'function') {
      blood.hemorush_set_arena(statePtr, arenaId >>> 0);
    }
    if (gameMode >= 0 && typeof blood.hemorush_set_game_mode === 'function') {
      blood.hemorush_set_game_mode(statePtr, gameMode >>> 0);
    }
    if (shotId > 0 && typeof blood.hemorush_set_shot === 'function') {
      blood.hemorush_set_shot(statePtr, shotId >>> 0);
    }
  },
  debugHooks({ blood, statePtr }) {
    return {
      setShot(id) {
        const sid = typeof id === 'string' ? (SHOT_IDS[id] || 0) : (Number(id) || 0);
        if (typeof blood.hemorush_set_shot === 'function') {
          blood.hemorush_set_shot(statePtr, sid >>> 0);
        }
      },
      setArena(id) {
        const aid = Number(id);
        if (Number.isInteger(aid) && aid >= 0 && aid <= 2 && typeof blood.hemorush_set_arena === 'function') {
          blood.hemorush_set_arena(statePtr, aid >>> 0);
        }
      },
      setGameMode(gm) {
        const val = gm === 'ffa' || gm === 1 ? 1 : 0;
        if (typeof blood.hemorush_set_game_mode === 'function') {
          blood.hemorush_set_game_mode(statePtr, val >>> 0);
        }
      },
      getStats() {
        return {
          mode: blood.hemorush_get_mode ? blood.hemorush_get_mode(statePtr) : 0,
          arena: blood.hemorush_get_arena ? blood.hemorush_get_arena(statePtr) : 0,
          score: blood.hemorush_get_score ? blood.hemorush_get_score(statePtr) : 0,
          botScore: blood.hemorush_get_bot_score ? blood.hemorush_get_bot_score(statePtr) : 0,
          vials: blood.hemorush_get_vials ? blood.hemorush_get_vials(statePtr) : 0,
          wantsLock: blood.hemorush_wants_pointer_lock ? blood.hemorush_wants_pointer_lock(statePtr) : 0,
          bestScore: blood.hemorush_get_best_score ? blood.hemorush_get_best_score(statePtr) : 0,
        };
      },
    };
  },
});
