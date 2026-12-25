/* Aminas — how the breeding roster moves: a temper, a quirk and styles for each family, on the engine in bestiary-forms.js. */
import { family, FORMS } from './bestiary-forms.js';
import { SHOWCASE_IDS, LIVING } from './showcase.js';
import { LINE_FX } from './roster.js';

family('pentric pentric2 pentric3', { tempo: 1.18, quirk: 'bounce', atk: 'ram', sp: 'cast', vic: 'bound', heavy: 0.35, sway: 0.2, view: -0.62 });
/* Light */
family('solclipse solclipse2 solclipse3', { tempo: 0.94, quirk: 'shake', atk: 'spring', sp: 'roar', vic: 'howl', heavy: 0.5, view: -0.78 });
family('pearlume pearlume2 pearlume3', { tempo: 0.8, quirk: 'drift', atk: 'ram', sp: 'cast', vic: 'loop', heavy: 0.6, hover: 0.03, beat: 0.2, beats: 0.6, view: -0.8 });
family('bloomveil bloomveil2 bloomveil3', { tempo: 1.04, quirk: 'listen', atk: 'spring', sp: 'cast', vic: 'twirl', heavy: 0.25, sway: 0.2, view: -0.75 });
family('sunflare sunflare2 sunflare3', { tempo: 1.3, quirk: 'drift', atk: 'dive', sp: 'storm', vic: 'loop', heavy: 0.05, hover: 0.045, beat: 0.42, beats: 5, view: -0.62 });
family('aurustone aurustone2 aurustone3', { tempo: 0.86, quirk: 'paw', atk: 'ram', sp: 'quake', vic: 'stomp', heavy: 0.8, look: 0.18, view: -0.8 });
family('luxvolt luxvolt2 luxvolt3', { tempo: 1.14, quirk: 'listen', atk: 'ram', sp: 'rear', vic: 'bound', heavy: 0.15, view: -0.8 });
family('haloft haloft2 haloft3', { tempo: 0.86, quirk: 'preen', atk: 'peck', sp: 'storm', vic: 'display', heavy: 0.3, view: -0.7 });
family('prismara prismara2 prismara3', { tempo: 0.96, quirk: 'preen', atk: 'peck', sp: 'cast', vic: 'display', heavy: 0.25, view: -0.55 });
/* Dark */
family('noctyra noctyra2 noctyra3', { tempo: 0.98, quirk: 'stretch', atk: 'swipe', sp: 'rear', vic: 'howl', heavy: 0.25, sway: 0.24, view: -0.8 });
family('abysskin abysskin2 abysskin3', { tempo: 0.84, quirk: 'drift', atk: 'snap', sp: 'beam', vic: 'loop', heavy: 0.4, hover: 0.05, gape: 1.2, view: -0.72 });
family('thornshade thornshade2 thornshade3', { tempo: 1.02, quirk: 'shake', atk: 'ram', sp: 'cast', vic: 'stomp', heavy: 0.5, view: -0.8 });
family('ashmaw ashmaw2 ashmaw3', { tempo: 1.1, quirk: 'sniff', atk: 'snap', sp: 'roar', vic: 'howl', heavy: 0.35, gape: 1.15, view: -0.8 });
family('nightsoar nightsoar2 nightsoar3', { tempo: 1.06, quirk: 'tilt', atk: 'talon', sp: 'storm', vic: 'display', heavy: 0.2, view: -0.66 });
family('gravescur gravescur2 gravescur3', { tempo: 1.08, quirk: 'sniff', atk: 'swipe', sp: 'quake', vic: 'drum', heavy: 0.6, view: -0.78 });
family('duskvolt duskvolt2 duskvolt3', { tempo: 1.04, quirk: 'flick', atk: 'spring', sp: 'roar', vic: 'stomp', heavy: 0.55, view: -0.8 });
family('umbrafang umbrafang2 umbrafang3', { tempo: 1.12, quirk: 'claws', atk: 'snap', sp: 'spit', vic: 'display', heavy: 0.4, view: -0.78 });
family('voidloom voidloom2 voidloom3', { tempo: 1.0, quirk: 'twitch', atk: 'stab', sp: 'cast', vic: 'drum', heavy: 0.3, view: -0.7 });
/* Water */
family('luminaut luminaut2 luminaut3', { tempo: 0.78, quirk: 'drift', atk: 'pulse', sp: 'cast', vic: 'twirl', heavy: 0.1, hover: 0.06, view: -0.6 });
family('tidereaper tidereaper2 tidereaper3', { tempo: 0.86, quirk: 'drift', atk: 'ram', sp: 'roar', vic: 'loop', heavy: 0.6, hover: 0.04, view: -0.86 });
family('reedfin reedfin2 reedfin3', { tempo: 1.12, quirk: 'juggle', atk: 'spring', sp: 'cast', vic: 'twirl', heavy: 0.2, sway: 0.26, view: -0.8 });
family('steamjaw steamjaw2 steamjaw3', { tempo: 0.92, quirk: 'puff', atk: 'swipe', sp: 'quake', vic: 'display', heavy: 0.65, view: -0.7 });
family('mudmantle mudmantle2 mudmantle3', { tempo: 1.02, quirk: 'puff', atk: 'ram', sp: 'quake', vic: 'bound', heavy: 0.5, view: -0.85 });
family('voltafin voltafin2 voltafin3', { tempo: 1.12, quirk: 'charge', atk: 'snap', sp: 'beam', vic: 'loop', heavy: 0.15, hover: 0.05, view: -0.85 });
family('zephray zephray2 zephray3', { tempo: 0.8, quirk: 'drift', atk: 'dive', sp: 'storm', vic: 'loop', heavy: 0.2, hover: 0.06, beat: 0.24, beats: 1, view: -0.75 });
family('tinclaw tinclaw2 tinclaw3', { tempo: 0.86, quirk: 'claws', atk: 'punch', sp: 'quake', vic: 'drum', heavy: 0.8, view: -0.6 });
family('chromatide chromatide2 chromatide3', { tempo: 0.98, quirk: 'juggle', atk: 'lash', sp: 'cast', vic: 'twirl', heavy: 0.2, view: -0.65 });
/* Grass */
family('nightbriar nightbriar2 nightbriar3', { tempo: 0.88, quirk: 'shake', atk: 'lash', sp: 'cast', vic: 'display', heavy: 0.4, gape: 0.8, view: -0.5 });
family('lotushel lotushel2 lotushel3', { tempo: 0.7, quirk: 'scan', atk: 'ram', sp: 'cast', vic: 'twirl', heavy: 0.6, view: -0.8 });
family('emberleaf emberleaf2 emberleaf3', { tempo: 0.76, quirk: 'scan', atk: 'snap', sp: 'beam', vic: 'howl', heavy: 0.3, view: -0.85 });
family('sparkvine sparkvine2 sparkvine3', { tempo: 1.26, quirk: 'twitch', atk: 'spring', sp: 'storm', vic: 'bound', heavy: 0.1, beat: 0.14, beats: 8, view: -0.85 });
family('rootusk rootusk2 rootusk3', { tempo: 0.72, quirk: 'flick', atk: 'ram', sp: 'quake', vic: 'stomp', heavy: 0.95, view: -0.8 });
family('plumefern plumefern2 plumefern3', { tempo: 1.2, quirk: 'flick', atk: 'dive', sp: 'spin', vic: 'twirl', heavy: 0.05, sway: 0.2, view: -0.62 });
family('ironbloom ironbloom2 ironbloom3', { tempo: 0.92, quirk: 'claws', atk: 'ram', sp: 'storm', vic: 'display', heavy: 0.6, beat: 0.12, beats: 5, view: -0.8 });
family('glitchsprig glitchsprig2 glitchsprig3', { tempo: 1.04, quirk: 'bounce', atk: 'ram', sp: 'cast', vic: 'twirl', heavy: 0.2, view: -0.5 });
/* Fire */
family('helior helior2 helior3', { tempo: 1.14, quirk: 'stretch', atk: 'spring', sp: 'roar', vic: 'bound', heavy: 0.15, sway: 0.2, view: -0.8 });
family('cinderbloom cinderbloom2 cinderbloom3', { tempo: 0.96, quirk: 'stretch', atk: 'swipe', sp: 'cast', vic: 'twirl', heavy: 0.25, view: -0.42 });
family('magmusk magmusk2 magmusk3', { tempo: 0.92, quirk: 'paw', atk: 'ram', sp: 'quake', vic: 'stomp', heavy: 0.85, view: -0.8 });
family('blitzpyre blitzpyre2 blitzpyre3', { tempo: 1.2, quirk: 'tilt', atk: 'snap', sp: 'roar', vic: 'howl', heavy: 0.2, view: -0.85 });
family('forgadon forgadon2 forgadon3', { tempo: 0.74, quirk: 'puff', atk: 'lash', sp: 'quake', vic: 'stomp', heavy: 0.95, view: -0.85 });
family('fluxflare fluxflare2 fluxflare3', { tempo: 1.0, quirk: 'flick', atk: 'snap', sp: 'beam', vic: 'howl', heavy: 0.3, view: -0.82 });
/* Air */
family('skylume skylume2 skylume3', { tempo: 0.86, quirk: 'scan', atk: 'talon', sp: 'cast', vic: 'display', heavy: 0.3, view: -0.4 });
family('whisperwind whisperwind2 whisperwind3', { tempo: 1.08, quirk: 'flutter', atk: 'dive', sp: 'storm', vic: 'display', heavy: 0.1, view: -0.55 });
family('cloudfin cloudfin2 cloudfin3', { tempo: 0.94, quirk: 'drift', atk: 'ram', sp: 'beam', vic: 'loop', heavy: 0.15, hover: 0.06, view: -0.85 });
family('whirlpetal whirlpetal2 whirlpetal3', { tempo: 1.12, quirk: 'drift', atk: 'dive', sp: 'storm', vic: 'twirl', heavy: 0.02, hover: 0.06, beat: 0.34, beats: 3, view: -0.5 });
family('sirocco sirocco2 sirocco3', { tempo: 1.04, quirk: 'scan', atk: 'dive', sp: 'storm', vic: 'howl', heavy: 0.25, view: -0.66 });
family('dustdrift dustdrift2 dustdrift3', { tempo: 1.14, quirk: 'tilt', atk: 'dive', sp: 'spin', vic: 'bound', heavy: 0.05, sway: 0.26, view: -0.6 });
family('stormcrest stormcrest2 stormcrest3', { tempo: 0.92, quirk: 'charge', atk: 'talon', sp: 'storm', vic: 'howl', heavy: 0.45, view: -0.62 });
family('aerowing aerowing2 aerowing3', { tempo: 1.3, quirk: 'scan', atk: 'dive', sp: 'beam', vic: 'loop', heavy: 0.05, hover: 0.04, beat: 0.2, beats: 9, view: -0.75 });
family('riftail riftail2 riftail3', { tempo: 1.16, quirk: 'drift', atk: 'dive', sp: 'storm', vic: 'loop', heavy: 0.1, hover: 0.05, beat: 0.3, beats: 2, view: -0.75 });
/* Metal */
family('argentaur argentaur2 argentaur3', { tempo: 0.94, quirk: 'paw', atk: 'ram', sp: 'rear', vic: 'bound', heavy: 0.4, view: -0.8 });
family('obsidrill obsidrill2 obsidrill3', { tempo: 0.96, quirk: 'claws', atk: 'stab', sp: 'quake', vic: 'drum', heavy: 0.6, view: -0.72 });
family('maridion maridion2 maridion3', { tempo: 0.98, quirk: 'bounce', atk: 'ram', sp: 'beam', vic: 'howl', heavy: 0.55, view: -0.72 });
family('verdigris verdigris2 verdigris3', { tempo: 0.62, quirk: 'yawn', atk: 'ram', sp: 'quake', vic: 'stomp', heavy: 1, view: -0.8 });
family('ferrablaze ferrablaze2 ferrablaze3', { tempo: 0.84, quirk: 'paw', atk: 'ram', sp: 'roar', vic: 'stomp', heavy: 0.9, view: -0.78 });
family('oreback oreback2 oreback3', { tempo: 0.7, quirk: 'puff', atk: 'ram', sp: 'quake', vic: 'stomp', heavy: 1, view: -0.8 });
family('magnetrix magnetrix2 magnetrix3', { tempo: 1.1, quirk: 'charge', atk: 'spring', sp: 'cast', vic: 'bound', heavy: 0.35, view: -0.8 });
family('aervault aervault2 aervault3', { tempo: 0.98, quirk: 'scan', atk: 'talon', sp: 'storm', vic: 'howl', heavy: 0.4, view: -0.68 });
family('chromex chromex2 chromex3', { tempo: 0.9, quirk: 'scan', atk: 'pulse', sp: 'beam', vic: 'twirl', heavy: 0.2, hover: 0.05, view: -0.5 });
/* Ground */
family('sunburrow sunburrow2 sunburrow3', { tempo: 1.2, quirk: 'scan', atk: 'swipe', sp: 'cast', vic: 'salute', heavy: 0.1, view: -0.6 });
family('dreadune dreadune2 dreadune3', { tempo: 0.8, quirk: 'coil', atk: 'snap', sp: 'spit', vic: 'display', heavy: 0.3, gape: 1.3, view: -0.6 });
family('mossback mossback2 mossback3', { tempo: 0.7, quirk: 'shake', atk: 'ram', sp: 'quake', vic: 'stomp', heavy: 0.95, view: -0.78 });
family('mirejaw mirejaw2 mirejaw3', { tempo: 0.78, quirk: 'yawn', atk: 'snap', sp: 'roar', vic: 'stomp', heavy: 0.75, gape: 1.3, view: -0.85 });
family('lavaro lavaro2 lavaro3', { tempo: 0.9, quirk: 'twitch', atk: 'stab', sp: 'quake', vic: 'drum', heavy: 0.55, view: -0.7 });
family('geoforge geoforge2 geoforge3', { tempo: 1.0, quirk: 'sniff', atk: 'ram', sp: 'quake', vic: 'bound', heavy: 0.6, view: -0.8 });
family('quakevolt quakevolt2 quakevolt3', { tempo: 0.78, quirk: 'thump', atk: 'slam', sp: 'quake', vic: 'drum', heavy: 0.95, view: -0.62 });
family('duneveil duneveil2 duneveil3', { tempo: 1.12, quirk: 'listen', atk: 'spring', sp: 'spin', vic: 'howl', heavy: 0.1, sway: 0.22, view: -0.75 });
family('geoprism geoprism2 geoprism3', { tempo: 0.9, quirk: 'tilt', atk: 'snap', sp: 'cast', vic: 'howl', heavy: 0.5, view: -0.8 });
/* Electric */
family('rayvolt rayvolt2 rayvolt3', { tempo: 1.1, quirk: 'drift', atk: 'dive', sp: 'beam', vic: 'twirl', heavy: 0.05, hover: 0.05, beat: 0.22, beats: 8, view: -0.55 });
family('shockshade shockshade2 shockshade3', { tempo: 1.2, quirk: 'flutter', atk: 'dive', sp: 'storm', vic: 'loop', heavy: 0.05, hover: 0.05, beat: 0.42, beats: 2, view: -0.5 });
family('ampora ampora2 ampora3', { tempo: 0.84, quirk: 'bounce', atk: 'punch', sp: 'storm', vic: 'drum', heavy: 0.5, view: -0.5 });
family('zapshoal zapshoal2 zapshoal3', { tempo: 0.92, quirk: 'puff', atk: 'ram', sp: 'storm', vic: 'twirl', heavy: 0.25, hover: 0.05, view: -0.6 });
family('fusefang fusefang2 fusefang3', { tempo: 1.24, quirk: 'sniff', atk: 'spring', sp: 'spit', vic: 'bound', heavy: 0.1, sway: 0.26, view: -0.82 });
family('coilix coilix2 coilix3', { tempo: 0.86, quirk: 'coil', atk: 'snap', sp: 'beam', vic: 'display', heavy: 0.45, view: -0.58 });
family('tremorix tremorix2 tremorix3', { tempo: 0.8, quirk: 'rumble', atk: 'snap', sp: 'quake', vic: 'howl', heavy: 0.7, gape: 1.3, view: -0.66 });
family('thunderskip thunderskip2 thunderskip3', { tempo: 1.22, quirk: 'thump', atk: 'spring', sp: 'storm', vic: 'bound', heavy: 0.05, view: -0.68 });
family('bytebolt bytebolt2 bytebolt3', { tempo: 1.26, quirk: 'twitch', atk: 'stab', sp: 'spin', vic: 'salute', heavy: 0.1, view: -0.72 });
/* Iridescent */
family('halobyte halobyte2 halobyte3', { tempo: 0.88, quirk: 'paw', atk: 'ram', sp: 'cast', vic: 'howl', heavy: 0.25, view: -0.78 });
family('nullshade nullshade2 nullshade3', { tempo: 0.82, quirk: 'tilt', atk: 'lash', sp: 'cast', vic: 'twirl', heavy: 0.1, hover: 0.05, view: -0.4 });
family('fractifern fractifern2 fractifern3', { tempo: 0.68, quirk: 'shake', atk: 'slam', sp: 'cast', vic: 'drum', heavy: 0.6, view: -0.45 });
family('mirageel mirageel2 mirageel3', { tempo: 1.06, quirk: 'drift', atk: 'ram', sp: 'beam', vic: 'loop', heavy: 0.05, hover: 0.06, view: -0.95 });
family('chromapyr chromapyr2 chromapyr3', { tempo: 1.04, quirk: 'tilt', atk: 'spring', sp: 'spit', vic: 'howl', heavy: 0.15, sway: 0.22, view: -0.72 });
family('shardelle shardelle2 shardelle3', { tempo: 0.86, quirk: 'sniff', atk: 'ram', sp: 'spin', vic: 'bound', heavy: 0.6, view: -0.85 });
family('datavolt datavolt2 datavolt3', { tempo: 1.02, quirk: 'charge', atk: 'spring', sp: 'storm', vic: 'howl', heavy: 0.35, view: -0.72 });
family('aetherbyte aetherbyte2 aetherbyte3', { tempo: 0.8, quirk: 'drift', atk: 'pulse', sp: 'storm', vic: 'twirl', heavy: 0.02, hover: 0.06, beat: 0.6, beats: 2, view: -0.5 });

/* On stage: every form uses the choreographed moves (roster.js), in the colours of its own two elements, the first one
   leading; its glow breathes, and it stands on a ring of light or a pool of its element. */
const TINT = { light: ['#ffd05a', '#ffe9a6', '#fffbe6'], dark: ['#7a4ae0', '#a884ff', '#dccaff'], water: ['#1f8ff0', '#6fd2ff', '#e2f8ff'], nature: ['#5fae34', '#9fe36a', '#e6ffc8'], fire: ['#ff5a14', '#ffa62e', '#fff0b0'],
  wind: ['#6fdcd0', '#b4f4ee', '#ffffff'], metal: ['#93a4ba', '#cbd7e6', '#ffffff'], earth: ['#a87a46', '#d9b176', '#f6e4c0'], electric: ['#f2dc2e', '#fff27a', '#ffffff'], resonance: ['#ff7ad6', '#74f0e0', '#f0e2ff'] };
const POOL = { dark: '#1c1034', water: '#0c3a6e', nature: '#1d3c16', earth: '#3a2a18' };
const ROUND = ['dustdrift', 'duneveil', 'chromex', 'glitchsprig'];   // their loose blocks are a ring or a swirl about the body
{ const D = window.A && window.A.Data; if (D) Object.values(D.SPECIES).forEach((s) => { if (!s.added || !FORMS[s.id]) return; const a = s.els[0], b = s.els[1] || a, pool = POOL[a];
  LINE_FX[s.line] = [TINT[a][0], b === a ? TINT[a][1] : TINT[b][0], TINT[a][2]]; if (SHOWCASE_IDS.indexOf(s.id) < 0) SHOWCASE_IDS.push(s.id);
  LIVING[s.id] = { rate: [1.5, 1.3, 1.1][s.stage - 1], base: 0.88, amp: 0.13, ground: pool ? 'pool' : 'ring', col: pool || TINT[a][0], drift: ROUND.indexOf(s.line) >= 0 ? 'round' : 'sway' }; }); }
