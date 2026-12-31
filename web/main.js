import { bootGame } from './shell.js';

const STORAGE_KEY = 'hemorush_records_v1';
const SETTINGS_STORAGE_KEY = 'hemorush_settings_v1';

window.addEventListener('unhandledrejection', e => {
  if (e && e.reason && e.reason.name === 'SecurityError') {
    e.preventDefault();
  }
});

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
  './audio/soundtrack.mp3',
];

const TEXTURES = {
  1: { url: './textures/ui-atlas.png', filter: 'linear', wrap: 'clamp', srgb: false },
  2: { url: './textures/arena-cards.png', filter: 'linear', wrap: 'clamp', srgb: false },
  3: { url: './textures/vfx-atlas.png', filter: 'linear', wrap: 'clamp', srgb: true },
};

const GLB_CUSTOM_FS = `
vec3 evalVelodromeLights(vec3 worldPos, vec3 normal, vec3 viewDir, vec3 albedo, float roughness, float metallic) {
  if (uDynLightCount <= 0) return vec3(0.0);
  float r = clamp(roughness, 0.12, 1.0);
  float a = r * r;
  float a2 = a * a;
  float r1 = r + 1.0;
  float k = r1 * r1 * 0.125;
  float ndv = max(dot(normal, viewDir), 0.0);
  float gvDenom = ndv * (1.0 - k) + k;
  float m = clamp(metallic, 0.0, 1.0);
  vec3 f0 = mix(vec3(0.04), albedo, m);
  vec3 diffBase = (1.0 - m) * albedo * INV_PI;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    if (i >= uDynLightCount) break;
    vec4 posRad = uDynLightPosRad[i];
    vec4 colInt = uDynLightColInt[i];
    float rad = max(posRad.w, 0.001);
    vec3 toL = posRad.xyz - worldPos;
    float dist2 = dot(toL, toL);
    if (dist2 < rad * rad) {
      float dist = sqrt(dist2);
      vec3 L = toL / max(dist, 0.0001);
      float ratio = dist / rad;
      float window = max(1.0 - ratio * ratio, 0.0);
      float atten = (window * window) / (1.0 + 0.08 * dist2);
      acc += shadeGgx(L, colInt.rgb * (colInt.w * atten * 2.10), normal, viewDir, diffBase, f0, a2, k, gvDenom);
    }
  }
  return acc;
}

bool evalCustomGlbShading(int shadingId, vec3 worldPos, vec3 localPos, vec3 N, vec3 V, vec3 albedo, float alpha, vec3 emissive, float ao, float metallic, float roughness, float time, float isSkinned, out vec4 result) {
  vec3 keyDir = length(uKeyDirAmbient.xyz) > 0.001
    ? normalize(uKeyDirAmbient.xyz)
    : normalize(vec3(-0.46, 0.80, -0.38));
  float ndl = dot(N, keyDir);
  float ndv = max(dot(N, V), 0.0);
  float shadow = sampleShadowPcf(vShadowPos, N, keyDir);
  vec3 dyn = evalVelodromeLights(worldPos, N, V, albedo, roughness, metallic);
  vec3 bakedEmit = texture(uEmissiveMap, vUv).rgb * uEmissiveFactor;
  float odFlag = clamp(vEmissive.b, 0.0, 1.0);

  if (shadingId == 17 && (uMatPbr.z > 0.001 || alpha < 0.99)) {
    vec3 H = normalize(keyDir + V);
    float specSharp = pow(max(dot(N, H), 0.0), 160.0);
    float specBroad = pow(max(dot(N, H), 0.0), 24.0) * 0.24;
    float fres = pow(1.0 - ndv, 2.8);
    float inkRim = smoothstep(0.74, 0.93, 1.0 - ndv);
    vec3 baseGlass = mix(vec3(0.56, 0.12, 0.12), vec3(0.16, 0.72, 0.95), odFlag);
    vec3 odRim = vec3(0.22, 0.85, 1.0) * (fres * 1.15 * odFlag);
    vec3 glassCol = mix(baseGlass * (0.28 + 0.52 * fres), vec3(0.04, 0.05, 0.07), inkRim * 0.72)
      + vec3(1.65, 1.62, 1.60) * (specSharp * 2.8 + specBroad)
      + dyn * 0.95
      + bakedEmit * 1.4
      + odRim;
    float glassAlpha = clamp(0.10 + fres * 0.42 + specSharp * 0.82 + inkRim * 0.36, 0.0, 0.88);
    result = vec4(max(glassCol, vec3(0.0)), glassAlpha);
    return true;
  }

  if (shadingId == 16) {
    float litRaw = max(ndl, 0.0) * shadow;
    float bandHi = smoothstep(0.28, 0.37, litRaw);
    float bandMid = smoothstep(0.07, 0.16, litRaw);
    vec3 inkShadow = vec3(0.23, 0.26, 0.31);
    vec3 coolMid = vec3(0.76, 0.76, 0.77);
    vec3 warmSun = vec3(1.14, 1.12, 1.08);
    vec3 celLight = mix(inkShadow, coolMid, bandMid);
    celLight = mix(celLight, warmSun, bandHi);
    float skyFill = mix(0.88, 1.06, N.y * 0.5 + 0.5);
    float aoStep = mix(0.62, 1.0, smoothstep(0.22, 0.74, ao));
    vec3 H = normalize(keyDir + V);
    float spec = pow(max(dot(N, H), 0.0), mix(18.0, 64.0, 1.0 - roughness)) * (1.0 - roughness) * 0.20 * bandHi;
    vec3 lit = albedo * celLight * skyFill * aoStep + vec3(spec) + dyn * 1.85 + bakedEmit * 1.55;
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  if (shadingId == 17) {
    float litRaw = max(ndl, 0.0) * mix(0.45, 1.0, shadow);
    float bandHi = smoothstep(0.22, 0.32, litRaw);
    float bandMid = smoothstep(-0.10, 0.05, ndl);
    vec3 inkShadow = vec3(0.25, 0.27, 0.32);
    vec3 midTone = vec3(0.78, 0.79, 0.81);
    vec3 keyTone = vec3(1.16, 1.14, 1.10);
    vec3 cel = mix(inkShadow, midTone, bandMid);
    cel = mix(cel, keyTone, bandHi);
    vec3 H = normalize(keyDir + V);
    float specPow = mix(16.0, 72.0, clamp(1.0 - roughness + metallic * 0.4, 0.0, 1.0));
    float spec = smoothstep(0.35, 0.60, pow(max(dot(N, H), 0.0), specPow)) * (0.20 + metallic * 0.54) * bandHi;
    float aoStep = mix(0.68, 1.0, smoothstep(0.18, 0.70, ao));
    float rimInk = isSkinned > 0.5
      ? smoothstep(0.64, 0.86, 1.0 - ndv)
      : smoothstep(0.78, 0.94, 1.0 - ndv);
    float rimStrength = isSkinned > 0.5 ? 0.76 : 0.48;
    vec3 baseLit = albedo * cel * aoStep + mix(vec3(0.95), albedo, metallic) * spec + dyn * 1.95;
    baseLit = mix(baseLit, vec3(0.03, 0.04, 0.05), rimInk * rimStrength);
    float emitLum = max(bakedEmit.r, max(bakedEmit.g, bakedEmit.b));
    vec3 odFres = vec3(0.22, 0.85, 1.0) * (pow(1.0 - ndv, 4.0) * 0.95 * odFlag);
    vec3 finalEmit = mix(bakedEmit * 1.65, vec3(0.22, 0.85, 1.0) * (emitLum * 2.20), odFlag) + odFres;
    vec3 lit = baseLit + finalEmit;
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  result = vec4(0.0);
  return false;
}
`;

const WORLD_CUSTOM_FS = `
bool evalCustomWorldShading(int shadingId, vec3 worldPos, vec3 localPos, vec3 N, vec3 V, vec4 color, vec3 emissive, float time, out vec4 result) {
  if (shadingId == 17) {
    vec3 keyDir = length(uKeyDirAmbient.xyz) > 0.001
      ? normalize(uKeyDirAmbient.xyz)
      : normalize(vec3(-0.46, 0.80, -0.38));
    float ndl = dot(N, keyDir);
    float ndv = max(dot(N, V), 0.0);
    float bandHi = smoothstep(0.18, 0.30, max(ndl, 0.0));
    float bandMid = smoothstep(-0.12, 0.05, ndl);
    vec3 cel = mix(vec3(0.25, 0.27, 0.32), vec3(0.80, 0.80, 0.82), bandMid);
    cel = mix(cel, vec3(1.15, 1.13, 1.10), bandHi);
    vec3 albedo = pow(max(color.rgb, vec3(0.0)), vec3(2.2));
    float rimInk = smoothstep(0.68, 0.88, 1.0 - ndv);
    vec3 lit = mix(albedo * cel + evalDynamicLights(worldPos, N, V, albedo, 0.35, 0.15) * 1.5, vec3(0.03, 0.04, 0.05), rimInk * 0.65) + emissive;
    result = vec4(max(lit, vec3(0.0)), color.a);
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
  settings: 7,
  pause: 8,
  'mp-lobby': 9,
  'mp-hud': 10,
};

function sanitizeInt(val, maxVal) {
  if (typeof val !== 'number' || !Number.isInteger(val)) return 0;
  if (val < 0 || val > maxVal) return 0;
  return val;
}

function sanitizeFloat(val, lo, hi, fallback) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(lo, Math.min(hi, val));
}

const persistence = {
  load(blood, statePtr) {
    if (typeof blood.hemorush_load_records === 'function') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw && raw.length <= 512) {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === 'object') {
            const bestScore = sanitizeInt(obj.bestScore, 9999);
            const bestHeight = sanitizeInt(obj.bestHeight, 10000);
            const bestMidairs = sanitizeInt(obj.bestMidairs, 999);
            const matchesWon = sanitizeInt(obj.matchesWon, 99999);
            blood.hemorush_load_records(statePtr, bestScore, bestHeight, bestMidairs >>> 0, matchesWon >>> 0);
          }
        }
      } catch {}
    }
    if (typeof blood.hemorush_load_settings === 'function') {
      try {
        const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (raw && raw.length <= 512) {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === 'object') {
            const sensitivity = sanitizeFloat(obj.sensitivity, 0.2, 3.0, 1.0);
            const fovDeg = sanitizeFloat(obj.fovDeg, 85.0, 120.0, 105.0);
            const musicVol = sanitizeFloat(obj.musicVol, 0.0, 1.0, 0.55);
            const sfxVol = sanitizeFloat(obj.sfxVol, 0.0, 1.0, 1.0);
            const invertY = obj.invertY === true || obj.invertY === 1 ? 1 : 0;
            blood.hemorush_load_settings(statePtr, sensitivity, fovDeg, musicVol, sfxVol, invertY >>> 0);
          }
        }
      } catch {}
    }
  },
  isDirty(blood, statePtr) {
    const recDirty = typeof blood.hemorush_records_dirty === 'function' && blood.hemorush_records_dirty(statePtr) !== 0;
    const setDirty = typeof blood.hemorush_settings_dirty === 'function' && blood.hemorush_settings_dirty(statePtr) !== 0;
    return recDirty || setDirty;
  },
  save(blood, statePtr) {
    if (typeof blood.hemorush_records_dirty === 'function' && blood.hemorush_records_dirty(statePtr) !== 0) {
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
    }
    if (typeof blood.hemorush_settings_dirty === 'function' && blood.hemorush_settings_dirty(statePtr) !== 0) {
      try {
        const payload = {
          sensitivity: sanitizeFloat(blood.hemorush_get_sensitivity?.(statePtr), 0.2, 3.0, 1.0),
          fovDeg: sanitizeFloat(blood.hemorush_get_fov_deg?.(statePtr), 85.0, 120.0, 105.0),
          musicVol: sanitizeFloat(blood.hemorush_get_music_vol?.(statePtr), 0.0, 1.0, 0.55),
          sfxVol: sanitizeFloat(blood.hemorush_get_sfx_vol?.(statePtr), 0.0, 1.0, 1.0),
          invertY: (blood.hemorush_get_invert_y?.(statePtr) || 0) !== 0,
        };
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
        blood.hemorush_clear_settings_dirty?.(statePtr);
      } catch {}
    }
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
      if (Number.isInteger(n) && n > 0 && n <= 10) shotId = n;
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
  else if (modeRaw === 'mp' || modeRaw === 'multiplayer') gameMode = 2;
  const signalUrl = (params.get('signal') || '').trim();
  const relayUrl = (params.get('relay') || '').trim();
  const playerName = (params.get('name') || '').trim();
  return { shotId, arenaId, gameMode, signalUrl, relayUrl, playerName };
}

function buildNetConfig() {
  const { signalUrl, relayUrl } = parseQueryParams();
  if (signalUrl) {
    return {
      mode: 'webrtc',
      signalingUrl: signalUrl,
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      channelPrefix: 'hemorush-room-',
    };
  }
  if (relayUrl) {
    return {
      mode: 'ws',
      relayUrl,
      channelPrefix: 'hemorush-room-',
    };
  }
  return {
    mode: 'broadcast',
    channelPrefix: 'hemorush-room-',
  };
}

function passUtf8ToWasm(blood, statePtr, fn, text, maxLen) {
  if (typeof fn !== 'function' || !text) return;
  const bytes = new TextEncoder().encode(text.slice(0, maxLen));
  if (bytes.length === 0) return;
  const ptr = blood.blood_alloc(bytes.length, 1) >>> 0;
  if (!ptr) return;
  new Uint8Array(blood.memory.buffer, ptr, bytes.length).set(bytes);
  fn(statePtr, ptr, bytes.length);
  blood.blood_free?.(ptr);
}

bootGame({
  wasmUrl: './hemorush.wasm',
  ffiPrefix: 'hemorush',
  manifestUrl: './models/manifest.json',
  fontUrl: './textures/font-sdf.png',
  textures: TEXTURES,
  audioCues: AUDIO_CUES,
  audioOptions: { masterGain: 0.72, debounceMs: 6 },
  shaders: { glbCustomFs: GLB_CUSTOM_FS, worldCustomFs: WORLD_CUSTOM_FS },
  pointerLock: true,
  net: buildNetConfig(),
  persistence,
  onInit({ blood, statePtr }) {
    const { shotId, arenaId, gameMode, playerName } = parseQueryParams();
    if (playerName) {
      passUtf8ToWasm(blood, statePtr, blood.hemorush_set_callsign, playerName, 24);
    }
    if (arenaId >= 0 && typeof blood.hemorush_set_arena === 'function') {
      blood.hemorush_set_arena(statePtr, arenaId >>> 0);
    }
    if (gameMode >= 0 && typeof blood.hemorush_set_game_mode === 'function') {
      blood.hemorush_set_game_mode(statePtr, gameMode >>> 0);
    }
    if (shotId > 0 && typeof blood.hemorush_set_shot === 'function') {
      blood.hemorush_set_shot(statePtr, shotId >>> 0);
    }
    window.addEventListener('paste', e => {
      if (typeof blood.hemorush_get_mode === 'function' && blood.hemorush_get_mode(statePtr) === 4) {
        const txt = (e.clipboardData?.getData('text') || '').trim();
        if (txt) {
          e.preventDefault();
          passUtf8ToWasm(blood, statePtr, blood.hemorush_paste_code, txt, 64);
        }
      }
    });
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
        const val = gm === 'mp' || gm === 'multiplayer' || gm === 2 ? 2 : (gm === 'ffa' || gm === 1 ? 1 : 0);
        if (typeof blood.hemorush_set_game_mode === 'function') {
          blood.hemorush_set_game_mode(statePtr, val >>> 0);
        }
      },
      mpHost() {
        blood.hemorush_mp_host?.(statePtr);
      },
      mpStart() {
        blood.hemorush_mp_start?.(statePtr);
      },
      pasteCode(code) {
        passUtf8ToWasm(blood, statePtr, blood.hemorush_paste_code, String(code || ''), 64);
      },
      setSettings(opts = {}) {
        if (typeof blood.hemorush_load_settings !== 'function') return;
        const sensitivity = sanitizeFloat(opts.sensitivity ?? blood.hemorush_get_sensitivity?.(statePtr), 0.2, 3.0, 1.0);
        const fovDeg = sanitizeFloat(opts.fovDeg ?? blood.hemorush_get_fov_deg?.(statePtr), 85.0, 120.0, 105.0);
        const musicVol = sanitizeFloat(opts.musicVol ?? blood.hemorush_get_music_vol?.(statePtr), 0.0, 1.0, 0.55);
        const sfxVol = sanitizeFloat(opts.sfxVol ?? blood.hemorush_get_sfx_vol?.(statePtr), 0.0, 1.0, 1.0);
        const invertY = opts.invertY !== undefined ? (opts.invertY ? 1 : 0) : (blood.hemorush_get_invert_y?.(statePtr) || 0);
        blood.hemorush_load_settings(statePtr, sensitivity, fovDeg, musicVol, sfxVol, invertY >>> 0);
      },
      getStats() {
        return {
          mode: blood.hemorush_get_mode ? blood.hemorush_get_mode(statePtr) : 0,
          arena: blood.hemorush_get_arena ? blood.hemorush_get_arena(statePtr) : 0,
          score: blood.hemorush_get_score ? blood.hemorush_get_score(statePtr) : 0,
          botScore: blood.hemorush_get_bot_score ? blood.hemorush_get_bot_score(statePtr) : 0,
          vials: blood.hemorush_get_vials ? blood.hemorush_get_vials(statePtr) : 0,
          wantsLock: blood.hemorush_wants_pointer_lock ? blood.hemorush_wants_pointer_lock(statePtr) : 0,
          isMuted: blood.hemorush_is_muted ? blood.hemorush_is_muted(statePtr) : 0,
          bestScore: blood.hemorush_get_best_score ? blood.hemorush_get_best_score(statePtr) : 0,
          sensitivity: blood.hemorush_get_sensitivity ? blood.hemorush_get_sensitivity(statePtr) : 1.0,
          fovDeg: blood.hemorush_get_fov_deg ? blood.hemorush_get_fov_deg(statePtr) : 105.0,
          musicVol: blood.hemorush_get_music_vol ? blood.hemorush_get_music_vol(statePtr) : 0.55,
          sfxVol: blood.hemorush_get_sfx_vol ? blood.hemorush_get_sfx_vol(statePtr) : 1.0,
          invertY: blood.hemorush_get_invert_y ? blood.hemorush_get_invert_y(statePtr) !== 0 : false,
          isMp: blood.hemorush_is_mp ? blood.hemorush_is_mp(statePtr) !== 0 : false,
          mpHumans: blood.hemorush_get_mp_humans ? blood.hemorush_get_mp_humans(statePtr) : 0,
          pingMs: blood.hemorush_get_ping_ms ? blood.hemorush_get_ping_ms(statePtr) : 0,
        };
      },
    };
  },
});
