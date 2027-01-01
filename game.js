(function () {
      'use strict';

      // ---------- Persistent Storage & Progression ----------
      const STORAGE_KEY = 'neonDodge3DSave_v3';
      const LEGACY_V2_KEY = 'neonDodge3DSave_v2';
      const LEGACY_BEST_KEY = 'neonDodgeBest';

      const SHIPS = [
        {
          id: 'viper', name: 'Viper MK-I',
          desc: 'Brushed titanium interceptor. Balanced delta-wing aerodynamics & twin rotary cannons.',
          hullColor: 0xd8e4f2, trimColor: 0x1a2639, color: 0x00e5ff, accent: 0xff2bd6,
          cost: 0, strafeMult: 1.0, dashRegen: 1.0, fireMult: 1.0, startShield: false
        },
        {
          id: 'phantom', name: 'Phantom X',
          desc: 'Stealth carbon-fiber forward-swept starfighter. +22% strafe agility & +30% dash recharge.',
          hullColor: 0x262c3f, trimColor: 0x101422, color: 0xb84dff, accent: 0x00f0ff,
          cost: 0, strafeMult: 1.22, dashRegen: 1.3, fireMult: 1.05, startShield: false
        },
        {
          id: 'aegis', name: 'Aegis Prime',
          desc: 'Heavy armored gunship. Starts with an active Force-Field Dome + wide shard pull.',
          hullColor: 0x9aa8b8, trimColor: 0x1b2b22, color: 0x39ff14, accent: 0xffe600,
          cost: 120, strafeMult: 0.96, dashRegen: 1.05, fireMult: 1.0, startShield: true
        },
        {
          id: 'nova', name: 'Nova Striker',
          desc: 'Crimson-gold apex assault fighter. +40% rapid-fire plasma cannons & quad thrusters.',
          hullColor: 0x3a1420, trimColor: 0x180a10, color: 0xff3355, accent: 0xffd700,
          cost: 220, strafeMult: 1.08, dashRegen: 1.15, fireMult: 1.4, startShield: false
        }
      ];

      const CRESTS = [
        { id: 'hunter', name: "Duelist Core", desc: '+25% Parry window, +35% Boss Stagger & faster Photon Lance.' },
        { id: 'reaper', name: "Harvest Core", desc: '+30% Flux gained from hits/parries; Bind restores +2 Hull Cells.' },
        { id: 'architect', name: "Engineer Core", desc: 'Orbiting Wing-Drone auto-blasts enemies & -20% Flux skill cost.' }
      ];

      const UPGRADES = [
        { id: 'firepower', name: 'Plasma Firepower', desc: 'Boosts cannon fire rate & damage vs turrets and bosses.', baseCost: 60 },
        { id: 'capacitor', name: 'Thruster Capacitor', desc: 'Faster Phase Dash & Overdrive charge rate.', baseCost: 60 },
        { id: 'matrix', name: 'Power-Up Matrix', desc: 'Longer Slow-Mo, Magnet, and post-hit invulnerability.', baseCost: 65 },
        { id: 'economy', name: 'Credit Multiplier', desc: '+20% bonus Neon Credits earned from every run.', baseCost: 75 }
      ];

      const MODES = {
        standard: { label: 'Standard', speedMult: 1.0, scoreMult: 1.0, spawnMult: 1.0, freeShield: false },
        hyper: { label: 'Hyperdrift', speedMult: 1.35, scoreMult: 1.35, spawnMult: 0.82, freeShield: false },
        zen: { label: 'Zen Cruise', speedMult: 0.82, scoreMult: 0.85, spawnMult: 1.2, freeShield: true }
      };

      const BIOMES = [
        { name: 'NEON METROPOLIS', bg: 0x050814, fog: 0x060a18, rail: 0x00e5ff, archA: 0x00e5ff, archB: 0xff2bd6, sunTop: '#ff6ec7', sunBot: '#00d2ff', hemiSky: 0x4878b8, hemiGnd: 0x101428 },
        { name: 'SOLAR SYNTHWAVE', bg: 0x14081a, fog: 0x1a0b22, rail: 0xff9900, archA: 0xff6b2b, archB: 0xffe600, sunTop: '#ffe666', sunBot: '#ff2b6a', hemiSky: 0xff8c52, hemiGnd: 0x1d0b24 },
        { name: 'TOXIC MATRIX', bg: 0x04120d, fog: 0x061a12, rail: 0x39ff14, archA: 0x39ff14, archB: 0x00f0ff, sunTop: '#7dff7a', sunBot: '#009966', hemiSky: 0x38b878, hemiGnd: 0x071a12 },
        { name: 'CRIMSON ABYSS', bg: 0x14040a, fog: 0x1c060e, rail: 0xff2b55, archA: 0xff2b55, archB: 0xffd700, sunTop: '#fff0d6', sunBot: '#ff1e56', hemiSky: 0xff4b6e, hemiGnd: 0x1c060c }
      ];

      const MISSION_POOL = [
        { id: 'parries', label: 'Land 3 Perfect Parries', target: 3, reward: 95 },
        { id: 'kills', label: 'Destroy 6 Targets', target: 6, reward: 75 },
        { id: 'pogos', label: 'Perform 3 Pogo-Vaults', target: 3, reward: 85 },
        { id: 'grazes', label: 'Score 5 Near Misses', target: 5, reward: 70 },
        { id: 'rings', label: 'Fly Through 3 Rings', target: 3, reward: 80 },
        { id: 'shards', label: 'Collect 15 Shards', target: 15, reward: 65 },
        { id: 'boss', label: 'Defeat a Sector Boss', target: 1, reward: 140 }
      ];

      function loadSave() {
        let legacyBest = 0, v2 = null;
        try { legacyBest = Number(localStorage.getItem(LEGACY_BEST_KEY)) || 0; } catch (e) {}
        try { const r2 = localStorage.getItem(LEGACY_V2_KEY); if (r2) v2 = JSON.parse(r2); } catch (e) {}
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            return {
              best: Math.max(Number(p.best) || 0, legacyBest),
              credits: Number(p.credits) || 0,
              bossKills: Number(p.bossKills) || 0,
              unlocked: Array.isArray(p.unlocked) ? p.unlocked : ['viper', 'phantom'],
              shipId: p.shipId || 'viper',
              crestId: p.crestId || 'hunter',
              steelSoul: Boolean(p.steelSoul),
              mode: p.mode && MODES[p.mode] ? p.mode : 'standard',
              upgrades: Object.assign({ firepower: 1, capacitor: 1, matrix: 1, economy: 1 }, p.upgrades || {})
            };
          }
        } catch (e) {}
        return {
          best: Math.max(legacyBest, v2 ? (Number(v2.best) || 0) : 0),
          credits: v2 ? (Number(v2.credits) || 0) : 0,
          bossKills: v2 ? (Number(v2.bossKills) || 0) : 0,
          unlocked: v2 && Array.isArray(v2.unlocked) ? v2.unlocked : ['viper', 'phantom'],
          shipId: v2 && v2.shipId ? v2.shipId : 'viper',
          crestId: 'hunter',
          steelSoul: false,
          mode: v2 && v2.mode && MODES[v2.mode] ? v2.mode : 'standard',
          upgrades: v2 && v2.upgrades ? v2.upgrades : { firepower: 1, capacitor: 1, matrix: 1, economy: 1 }
        };
      }

      function persistSave() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
          localStorage.setItem(LEGACY_BEST_KEY, String(save.best));
        } catch (e) {}
      }

      const save = loadSave();

      // ---------- Procedural Web Audio Synth Engine ----------
      const AudioEngine = {
        ctx: null, sfxEnabled: true, musicEnabled: true, step: 0, musicAccum: 0,
        bassNotes: [55, 55, 65.41, 73.42, 55, 55, 82.41, 73.42, 49, 49, 65.41, 73.42, 55, 82.41, 73.42, 65.41],
        arpNotes: [220, 261.63, 329.63, 440, 392, 329.63, 293.66, 261.63],

        init() {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!this.ctx && AC) this.ctx = new AC();
          if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        },

        tone(freq, dur, type = 'sawtooth', vol = 0.08, slideTo = null) {
          if (!this.sfxEnabled || !this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
          gain.gain.setValueAtTime(vol, now);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
          osc.connect(gain).connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.01);
        },

        noiseBurst(dur, vol = 0.05) {
          if (!this.ctx) return;
          const bufSize = Math.floor(this.ctx.sampleRate * dur);
          const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          const gain = this.ctx.createGain();
          gain.gain.value = vol;
          src.connect(gain).connect(this.ctx.destination);
          src.start();
        },

        playStart() { this.tone(330, 0.1, 'triangle', 0.09, 660); setTimeout(() => this.tone(660, 0.18, 'triangle', 0.08, 990), 80); },
        playLaser() { this.tone(920, 0.07, 'square', 0.042, 280); },
        playParryClang() {
          this.tone(1480, 0.18, 'triangle', 0.14, 2200);
          this.tone(740, 0.24, 'sine', 0.11, 1110);
        },
        playPogo() { this.tone(320, 0.15, 'triangle', 0.1, 860); },
        playLance() {
          this.tone(1200, 0.32, 'sawtooth', 0.12, 180);
          this.noiseBurst(0.2, 0.08);
        },
        playBind() { this.tone(440, 0.4, 'sine', 0.09, 880); },
        playStagger() {
          this.tone(280, 0.45, 'sawtooth', 0.13, 62);
          setTimeout(() => this.tone(880, 0.25, 'triangle', 0.1, 1320), 100);
        },
        playExplosion() {
          if (!this.sfxEnabled) return;
          this.tone(160, 0.28, 'sawtooth', 0.1, 38);
          this.noiseBurst(0.18, 0.07);
        },
        playJump() { this.tone(210, 0.16, 'sine', 0.09, 540); },
        playRamp() { this.tone(240, 0.28, 'triangle', 0.1, 880); },
        playBoost() { this.tone(300, 0.22, 'sawtooth', 0.08, 760); },
        playRing() { this.tone(740, 0.1, 'sine', 0.08, 1110); setTimeout(() => this.tone(1110, 0.14, 'sine', 0.07, 1480), 65); },
        playDash() { this.tone(180, 0.24, 'sawtooth', 0.08, 920); },
        playOverdrive() { this.tone(220, 0.4, 'sawtooth', 0.1, 880); this.tone(440, 0.4, 'triangle', 0.09, 1320); },
        playBossAlarm() { this.tone(480, 0.18, 'sawtooth', 0.09, 260); setTimeout(() => this.tone(480, 0.18, 'sawtooth', 0.09, 260), 230); },
        playShard(combo) { const p = 620 + Math.min(combo, 10) * 65; this.tone(p, 0.1, 'sine', 0.07, p * 1.25); },
        playNearMiss(combo) { const p = 440 + Math.min(combo, 10) * 50; this.tone(p, 0.12, 'triangle', 0.08, p * 1.5); },
        playPowerUp(type) {
          if (type === 'emp') { this.tone(420, 0.45, 'sawtooth', 0.12, 48); this.noiseBurst(0.25, 0.08); }
          else { this.tone(520, 0.12, 'triangle', 0.09, 780); setTimeout(() => this.tone(780, 0.18, 'triangle', 0.08, 1040), 70); }
        },
        playShieldBreak() { this.tone(340, 0.22, 'sawtooth', 0.1, 95); },
        playMaskCrack() { this.tone(190, 0.28, 'sawtooth', 0.12, 68); this.noiseBurst(0.14, 0.08); },
        playGameOver() { this.tone(220, 0.45, 'sawtooth', 0.12, 55); setTimeout(() => this.tone(150, 0.5, 'square', 0.08, 42), 120); },

        tickMusic(dt, level, isSlow, isBoss) {
          if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
          const bpm = (126 + Math.min(level - 1, 8) * 5 + (isBoss ? 18 : 0)) * (isSlow ? 0.62 : 1.0);
          const stepDur = 60 / bpm / 2;
          this.musicAccum += dt;
          if (this.musicAccum < stepDur) return;
          this.musicAccum -= stepDur;

          const now = this.ctx.currentTime;
          const bFreq = this.bassNotes[this.step % this.bassNotes.length] * (isBoss ? 1.15 : 1) * (isSlow ? 0.85 : 1);
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(bFreq, now);
          gain.gain.setValueAtTime(0.03, now);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + stepDur * 0.9);
          osc.connect(gain).connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + stepDur);

          if (this.step % 2 === 0) {
            const aFreq = this.arpNotes[(this.step >> 1) % this.arpNotes.length] * (isSlow ? 0.75 : 1);
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(aFreq, now);
            gain2.gain.setValueAtTime(0.018, now);
            gain2.gain.exponentialRampToValueAtTime(0.0008, now + stepDur * 1.4);
            osc2.connect(gain2).connect(this.ctx.destination);
            osc2.start(now);
            osc2.stop(now + stepDur * 1.5);
          }
          if (this.step % 4 === 2) this.noiseBurst(0.055, 0.016);
          this.step++;
        }
      };

      // ---------- DOM References ----------
      const dom = {
        container: document.getElementById('game-container'),
        fxOverlay: document.getElementById('fx-overlay'),
        calloutLayer: document.getElementById('callout-layer'),
        hud: document.getElementById('hud'),
        hudScore: document.getElementById('hud-score'),
        hudCombo: document.getElementById('hud-combo'),
        hudMasks: document.getElementById('hud-masks'),
        hudBest: document.getElementById('hud-best'),
        hudShards: document.getElementById('hud-shards'),
        hudKills: document.getElementById('hud-kills'),
        hudParries: document.getElementById('hud-parries'),
        hudLevel: document.getElementById('hud-level'),
        hudBiome: document.getElementById('hud-biome'),
        hudLevelBar: document.getElementById('hud-level-bar'),
        hudMission: document.getElementById('hud-mission'),
        chipShield: document.getElementById('chip-shield'),
        chipSlow: document.getElementById('chip-slow'),
        chipMagnet: document.getElementById('chip-magnet'),
        chipOverdrive: document.getElementById('chip-overdrive'),
        bossBarWrap: document.getElementById('boss-bar-wrap'),
        bossName: document.getElementById('boss-name'),
        bossPhase: document.getElementById('boss-phase'),
        bossHpText: document.getElementById('boss-hp-text'),
        bossHpFill: document.getElementById('boss-hp-fill'),
        bossStaggerFill: document.getElementById('boss-stagger-fill'),
        hudSpeed: document.getElementById('hud-speed'),
        hudSilkLabel: document.getElementById('hud-silk-label'),
        hudSilkBar: document.getElementById('hud-silk-bar'),
        hudDashLabel: document.getElementById('hud-dash-label'),
        hudDashBar: document.getElementById('hud-dash-bar'),
        hudOdLabel: document.getElementById('hud-od-label'),
        hudOdBar: document.getElementById('hud-od-bar'),
        artBind: document.getElementById('art-bind'),
        artLance: document.getElementById('art-lance'),
        artNova: document.getElementById('art-nova'),
        btnAutofire: document.getElementById('btn-autofire'),
        btnCam: document.getElementById('btn-cam'),
        btnMusic: document.getElementById('btn-music'),
        btnSfx: document.getElementById('btn-sfx'),
        btnPause: document.getElementById('btn-pause'),
        btnSteelsoul: document.getElementById('btn-steelsoul'),
        steelsoulBadge: document.getElementById('steelsoul-badge'),
        menuScreen: document.getElementById('menu-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        gameoverScreen: document.getElementById('gameover-screen'),
        menuBest: document.getElementById('menu-best'),
        menuBosses: document.getElementById('menu-bosses'),
        menuCrest: document.getElementById('menu-crest'),
        menuCredits: document.getElementById('menu-credits'),
        hangarActive: document.getElementById('hangar-active'),
        hangarCredits: document.getElementById('hangar-credits'),
        upgradeCredits: document.getElementById('upgrade-credits'),
        crestGrid: document.getElementById('crest-grid'),
        shipList: document.getElementById('ship-list'),
        upgradeList: document.getElementById('upgrade-list'),
        goNewBest: document.getElementById('go-new-best'),
        goScore: document.getElementById('go-score'),
        goBest: document.getElementById('go-best'),
        goLevel: document.getElementById('go-level'),
        goKills: document.getElementById('go-kills'),
        goShards: document.getElementById('go-shards'),
        goGraze: document.getElementById('go-graze'),
        goCredits: document.getElementById('go-credits'),
        toast: document.getElementById('toast')
      };

      let toastTimer = null;
      function showToast(msg) {
        dom.toast.textContent = msg;
        dom.toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2300);
      }

      function spawnCallout(text, color) {
        const el = document.createElement('div');
        el.className = 'callout';
        el.textContent = text;
        el.style.color = color;
        el.style.top = (33 + Math.random() * 14) + '%';
        dom.calloutLayer.appendChild(el);
        setTimeout(() => el.remove(), 980);
      }

      // ---------- Procedural PBR Textures & Environment ----------
      const PBR = {};

      function buildProceduralAssets(rendererInstance) {
        try {
          const envC = document.createElement('canvas');
          envC.width = 512; envC.height = 256;
          const eg = envC.getContext('2d');
          const grad = eg.createLinearGradient(0, 0, 0, 256);
          grad.addColorStop(0.0, '#091229');
          grad.addColorStop(0.38, '#1a2f5c');
          grad.addColorStop(0.5, '#00c8ff');
          grad.addColorStop(0.56, '#ff2bd6');
          grad.addColorStop(0.7, '#14192e');
          grad.addColorStop(1.0, '#05070e');
          eg.fillStyle = grad;
          eg.fillRect(0, 0, 512, 256);
          eg.fillStyle = 'rgba(255, 255, 255, 0.85)';
          eg.fillRect(60, 42, 130, 14);
          eg.fillRect(310, 36, 140, 12);
          eg.fillStyle = 'rgba(0, 235, 255, 0.75)';
          eg.fillRect(0, 118, 512, 10);

          const envTex = new THREE.CanvasTexture(envC);
          envTex.mapping = THREE.EquirectangularReflectionMapping;
          const pmrem = new THREE.PMREMGenerator(rendererInstance);
          pmrem.compileEquirectangularShader();
          PBR.envMap = pmrem.fromEquirectangular(envTex).texture;
          envTex.dispose(); pmrem.dispose();
        } catch (e) { PBR.envMap = null; }

        const hullC = document.createElement('canvas');
        hullC.width = 512; hullC.height = 512;
        const hg = hullC.getContext('2d');
        hg.fillStyle = '#808080'; hg.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 1400; i++) {
          const y = Math.random() * 512, v = 116 + Math.floor(Math.random() * 24);
          hg.fillStyle = `rgb(${v},${v},${v})`; hg.fillRect(0, y, 512, 1);
        }
        hg.strokeStyle = '#383838'; hg.lineWidth = 3;
        for (let x = 0; x <= 512; x += 128) { hg.beginPath(); hg.moveTo(x, 0); hg.lineTo(x, 512); hg.stroke(); }
        for (let y = 0; y <= 512; y += 128) { hg.beginPath(); hg.moveTo(0, y); hg.lineTo(512, y); hg.stroke(); }
        hg.fillStyle = '#d4d4d4';
        for (let x = 14; x < 512; x += 128) {
          for (let y = 14; y < 512; y += 32) {
            hg.beginPath(); hg.arc(x, y, 2.2, 0, Math.PI * 2); hg.fill();
            hg.beginPath(); hg.arc(x + 100, y, 2.2, 0, Math.PI * 2); hg.fill();
          }
        }
        PBR.hullBump = new THREE.CanvasTexture(hullC);
        PBR.hullBump.wrapS = PBR.hullBump.wrapT = THREE.RepeatWrapping;

        const hazC = document.createElement('canvas');
        hazC.width = 256; hazC.height = 256;
        const hzg = hazC.getContext('2d');
        hzg.fillStyle = '#1b1e26'; hzg.fillRect(0, 0, 256, 256);
        hzg.fillStyle = '#f5b800';
        for (let i = -256; i < 512; i += 48) {
          hzg.beginPath(); hzg.moveTo(i, 0); hzg.lineTo(i + 24, 0); hzg.lineTo(i - 104, 256); hzg.lineTo(i - 128, 256); hzg.closePath(); hzg.fill();
        }
        PBR.hazardTex = new THREE.CanvasTexture(hazC);
        PBR.hazardTex.wrapS = PBR.hazardTex.wrapT = THREE.RepeatWrapping;

        const rCol = document.createElement('canvas');
        rCol.width = 512; rCol.height = 512;
        const rg = rCol.getContext('2d');
        rg.fillStyle = '#0d101c'; rg.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 5500; i++) {
          const v = 14 + Math.floor(Math.random() * 20);
          rg.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
          rg.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }
        rg.strokeStyle = 'rgba(120, 170, 220, 0.14)'; rg.lineWidth = 2;
        for (let y = 0; y < 512; y += 64) { rg.beginPath(); rg.moveTo(0, y); rg.lineTo(512, y); rg.stroke(); }
        [170, 342].forEach((x) => {
          rg.fillStyle = 'rgba(210, 235, 255, 0.45)';
          for (let y = 12; y < 512; y += 64) rg.fillRect(x - 3, y, 6, 30);
          rg.fillStyle = '#00e5ff';
          for (let y = 48; y < 512; y += 64) rg.fillRect(x - 4, y, 8, 6);
        });
        rg.fillStyle = '#00e5ff';
        rg.fillRect(10, 0, 7, 512); rg.fillRect(495, 0, 7, 512);
        PBR.roadMap = new THREE.CanvasTexture(rCol);
        PBR.roadMap.wrapS = PBR.roadMap.wrapT = THREE.RepeatWrapping;
        PBR.roadMap.repeat.set(1, 16);

        const rRough = document.createElement('canvas');
        rRough.width = 256; rRough.height = 256;
        const rrg = rRough.getContext('2d');
        rrg.fillStyle = '#707070'; rrg.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 45; i++) {
          const x = Math.random() * 256, y = Math.random() * 256, rad = 16 + Math.random() * 44;
          const g = rrg.createRadialGradient(x, y, 2, x, y, rad);
          g.addColorStop(0, '#181818'); g.addColorStop(1, 'rgba(112,112,112,0)');
          rrg.fillStyle = g; rrg.beginPath(); rrg.arc(x, y, rad, 0, Math.PI * 2); rrg.fill();
        }
        PBR.roadRough = new THREE.CanvasTexture(rRough);
        PBR.roadRough.wrapS = PBR.roadRough.wrapT = THREE.RepeatWrapping;
        PBR.roadRough.repeat.set(1, 16);

        const bldgC = document.createElement('canvas');
        bldgC.width = 256; bldgC.height = 512;
        const bg = bldgC.getContext('2d');
        bg.fillStyle = '#090c18'; bg.fillRect(0, 0, 256, 512);
        for (let y = 12; y < 500; y += 14) {
          for (let x = 10; x < 246; x += 16) {
            const lit = Math.random();
            bg.fillStyle = lit < 0.14 ? '#69e4ff' : (lit < 0.24 ? '#ff9ee8' : (lit < 0.34 ? '#ffe8a8' : '#12182b'));
            bg.fillRect(x, y, 10, 7);
          }
        }
        PBR.bldgTex = new THREE.CanvasTexture(bldgC);
        PBR.bldgTex.wrapS = PBR.bldgTex.wrapT = THREE.RepeatWrapping;

        const rockC = document.createElement('canvas');
        rockC.width = 256; rockC.height = 256;
        const rkg = rockC.getContext('2d');
        rkg.fillStyle = '#241c1a'; rkg.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 900; i++) {
          const v = 22 + Math.floor(Math.random() * 34);
          rkg.fillStyle = `rgb(${v + 8},${v},${v})`; rkg.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
        }
        rkg.strokeStyle = '#ff5500'; rkg.lineWidth = 3;
        for (let i = 0; i < 14; i++) {
          rkg.beginPath();
          let sx = Math.random() * 256, sy = Math.random() * 256;
          rkg.moveTo(sx, sy);
          for (let s = 0; s < 4; s++) { sx += (Math.random() - 0.5) * 70; sy += (Math.random() - 0.5) * 70; rkg.lineTo(sx, sy); }
          rkg.stroke();
        }
        PBR.meteorTex = new THREE.CanvasTexture(rockC);

        PBR.darkSteel = new THREE.MeshStandardMaterial({ color: 0x262e3d, metalness: 0.88, roughness: 0.34, bumpMap: PBR.hullBump, bumpScale: 0.04 });
        PBR.gunmetal = new THREE.MeshStandardMaterial({ color: 0x161b26, metalness: 0.92, roughness: 0.28, bumpMap: PBR.hullBump, bumpScale: 0.03 });
        PBR.chrome = new THREE.MeshStandardMaterial({ color: 0xdce6f2, metalness: 0.96, roughness: 0.14 });
        PBR.hazardMat = new THREE.MeshStandardMaterial({ map: PBR.hazardTex, metalness: 0.45, roughness: 0.5 });
        [PBR.darkSteel, PBR.gunmetal, PBR.chrome, PBR.hazardMat].forEach(tagShared);
      }

      // ---------- GPU Resource Disposal (prevents memory-leak freezes) ----------
      function tagShared(obj) { if (obj) { obj.userData = obj.userData || {}; obj.userData.shared = true; } return obj; }

      function disposeObject(root) {
        if (!root) return;
        root.traverse((node) => {
          if (node.geometry && !(node.geometry.userData && node.geometry.userData.shared)) node.geometry.dispose();
          const mats = node.material ? (Array.isArray(node.material) ? node.material : [node.material]) : [];
          mats.forEach((m) => { if (!(m.userData && m.userData.shared)) m.dispose(); });
        });
      }

      function despawn(root) {
        if (!scene || !root) return;
        scene.remove(root);
        disposeObject(root);
      }

      // Cached burst materials: one per color instead of a fresh clone per particle
      const burstMatCache = new Map();
      function burstMaterial(color) {
        if (!burstMatCache.has(color)) {
          const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
          tagShared(m);
          burstMatCache.set(color, m);
        }
        return burstMatCache.get(color);
      }

      let burstGeo = null;
      function getBurstGeo() {
        if (!burstGeo) { burstGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22); tagShared(burstGeo); }
        return burstGeo;
      }

      let exhaustGeo = null;
      function getExhaustGeo() {
        if (!exhaustGeo) { exhaustGeo = new THREE.SphereGeometry(0.11, 6, 6); tagShared(exhaustGeo); }
        return exhaustGeo;
      }

      const MAX_PARTICLES = 320;

      // ---------- Three.js Scene & Entities ----------
      const TRACK_HALF_W = 6.4;
      const SPAWN_Z = -148;
      const DESPAWN_Z = 18;

      let scene, camera, renderer, hemiLight, dirLight;
      let roadMesh, starPoints, horizonSun, railMeshes = [], arches = [], towers = [];
      let shipGroup, shieldMesh, overdriveMesh, parryMesh, bindMesh, wingDroneMesh, thrusterFlames = [], shipLight, exhaustTimer = 0;

      let obstacles = [], powerUps = [], shards = [], particles = [];
      let projectiles = [], enemyBolts = [], trackFeatures = [], meteors = [], laneLasers = [], lanceBeams = [];
      let activeBoss = null;

      const CAM_MODES = ['CHASE', 'COCKPIT', 'TACTICAL', 'CINEMATIC'];
      let camModeIndex = 0;

      function createSunTexture(topCol, botCol) {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, topCol); grad.addColorStop(1, botCol);
        g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
        g.globalCompositeOperation = 'destination-out';
        for (let y = 135; y < 245; y += 16) g.fillRect(0, y, 256, 3 + ((y - 135) / 110) * 7);
        return new THREE.CanvasTexture(c);
      }

      function applyBiome(sector) {
        const b = BIOMES[(sector - 1) % BIOMES.length];
        scene.background = new THREE.Color(b.bg);
        scene.fog = new THREE.FogExp2(b.fog, 0.0105);
        if (hemiLight) { hemiLight.color.setHex(b.hemiSky); hemiLight.groundColor.setHex(b.hemiGnd); }
        railMeshes.forEach((r) => r.material.color.setHex(b.rail));
        arches.forEach((a, idx) => {
          const col = idx % 2 === 0 ? b.archA : b.archB;
          a.userData.lights.forEach((m) => m.material.color.setHex(col));
        });
        if (horizonSun) {
          horizonSun.material.map = createSunTexture(b.sunTop, b.sunBot);
          horizonSun.material.needsUpdate = true;
        }
        dom.hudBiome.textContent = b.name;
      }

      function buildShipMesh(shipSpec) {
        if (shipGroup) despawn(shipGroup);
        shipGroup = new THREE.Group();
        thrusterFlames = [];

        const hullMat = new THREE.MeshStandardMaterial({
          color: shipSpec.hullColor, metalness: 0.82, roughness: 0.24, bumpMap: PBR.hullBump, bumpScale: 0.035
        });
        const trimMat = new THREE.MeshStandardMaterial({
          color: shipSpec.trimColor, metalness: 0.88, roughness: 0.32, bumpMap: PBR.hullBump, bumpScale: 0.025
        });
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0x0a1c36, emissive: shipSpec.color, emissiveIntensity: 0.18,
          metalness: 0.15, roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.05, transparent: true, opacity: 0.84
        });
        const glowMat = new THREE.MeshBasicMaterial({ color: shipSpec.color });
        const accentGlow = new THREE.MeshBasicMaterial({ color: shipSpec.accent });

        const lathePts = [
          new THREE.Vector2(0.01, -1.75), new THREE.Vector2(0.16, -1.35), new THREE.Vector2(0.36, -0.75),
          new THREE.Vector2(0.50, -0.15), new THREE.Vector2(0.54, 0.55), new THREE.Vector2(0.42, 1.15), new THREE.Vector2(0.28, 1.25)
        ];
        const fuselageGeo = new THREE.LatheGeometry(lathePts, 14);
        fuselageGeo.rotateX(Math.PI / 2);
        fuselageGeo.scale(1.18, 0.62, 1.0);
        const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
        fuselage.position.set(0, 0.44, 0);
        fuselage.castShadow = true;
        shipGroup.add(fuselage);

        const spine = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 1.55), trimMat);
        spine.position.set(0, 0.64, 0.25);
        spine.castShadow = true;
        shipGroup.add(spine);

        const noseStrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 1.1), accentGlow);
        noseStrip.position.set(0, 0.68, -0.68);
        shipGroup.add(noseStrip);

        const canopyGeo = new THREE.SphereGeometry(0.38, 16, 12);
        canopyGeo.scale(0.88, 0.68, 2.25);
        const canopy = new THREE.Mesh(canopyGeo, glassMat);
        canopy.position.set(0, 0.68, -0.18);
        shipGroup.add(canopy);

        const cockpitFrame = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 16, Math.PI), PBR.gunmetal);
        cockpitFrame.position.set(0, 0.62, -0.15);
        shipGroup.add(cockpitFrame);

        const pilotHud = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), glowMat);
        pilotHud.position.set(0, 0.68, -0.58);
        pilotHud.rotation.x = -0.35;
        shipGroup.add(pilotHud);

        const wingShape = new THREE.Shape();
        if (shipSpec.id === 'phantom') {
          wingShape.moveTo(0.35, -0.3); wingShape.lineTo(1.65, -0.95); wingShape.lineTo(1.75, -0.45); wingShape.lineTo(0.45, 0.75);
        } else if (shipSpec.id === 'aegis') {
          wingShape.moveTo(0.4, -0.5); wingShape.lineTo(1.65, 0.15); wingShape.lineTo(1.65, 0.78); wingShape.lineTo(0.42, 0.9);
        } else {
          wingShape.moveTo(0.35, -0.65); wingShape.lineTo(1.68, 0.42); wingShape.lineTo(1.55, 0.88); wingShape.lineTo(0.42, 0.82);
        }
        wingShape.closePath();

        const wingExtrude = new THREE.ExtrudeGeometry(wingShape, {
          depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2
        });
        wingExtrude.rotateX(Math.PI / 2);

        const rightWing = new THREE.Mesh(wingExtrude, hullMat);
        rightWing.position.set(0, 0.42, 0.08);
        rightWing.castShadow = true;
        shipGroup.add(rightWing);

        const leftWing = rightWing.clone();
        leftWing.scale.x = -1;
        shipGroup.add(leftWing);

        [-1, 1].forEach((side) => {
          const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.78), trimMat);
          tailFin.position.set(side * 0.68, 0.68, 0.74);
          tailFin.rotation.z = side * -0.32;
          tailFin.castShadow = true;
          shipGroup.add(tailFin);

          const intake = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 1.15), PBR.darkSteel);
          intake.position.set(side * 0.62, 0.4, 0.22);
          shipGroup.add(intake);

          const intakeGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.14), glowMat);
          intakeGlow.position.set(side * 0.62, 0.4, -0.36);
          shipGroup.add(intakeGlow);

          const cannonHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.72, 10), PBR.gunmetal);
          cannonHousing.rotation.x = Math.PI / 2;
          cannonHousing.position.set(side * 0.96, 0.30, -0.25);
          shipGroup.add(cannonHousing);

          const barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.45, 8), PBR.chrome);
          barrelTip.rotation.x = Math.PI / 2;
          barrelTip.position.set(side * 0.96, 0.30, -0.72);
          shipGroup.add(barrelTip);

          const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), accentGlow);
          muzzle.position.set(side * 0.96, 0.30, -0.95);
          shipGroup.add(muzzle);

          const strobe = new THREE.Mesh(
            new THREE.SphereGeometry(0.055, 8, 8),
            new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff2233 : 0x22ff55 })
          );
          strobe.position.set(side * 1.56, 0.42, shipSpec.id === 'phantom' ? -0.58 : 0.62);
          shipGroup.add(strobe);
        });

        const enginePositions = shipSpec.id === 'nova' ? [-0.55, -0.22, 0.22, 0.55] : [-0.36, 0.36];
        enginePositions.forEach((ex) => {
          const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.38, 12), PBR.gunmetal);
          nozzle.rotation.x = Math.PI / 2;
          nozzle.position.set(ex, 0.42, 1.15);
          shipGroup.add(nozzle);

          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 16), glowMat);
          ring.position.set(ex, 0.42, 1.33);
          shipGroup.add(ring);

          const outerFlame = new THREE.Mesh(
            new THREE.ConeGeometry(0.16, 1.05, 10),
            new THREE.MeshBasicMaterial({ color: shipSpec.color, transparent: true, opacity: 0.72 })
          );
          outerFlame.rotation.x = Math.PI / 2;
          outerFlame.position.set(ex, 0.42, 1.82);
          shipGroup.add(outerFlame);

          const innerFlame = new THREE.Mesh(
            new THREE.ConeGeometry(0.08, 0.65, 8),
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
          );
          innerFlame.rotation.x = Math.PI / 2;
          innerFlame.position.set(ex, 0.42, 1.62);
          shipGroup.add(innerFlame);

          thrusterFlames.push(outerFlame, innerFlame);
        });

        // Shield Dome
        shieldMesh = new THREE.Group();
        shieldMesh.add(
          new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.72, 2),
            new THREE.MeshPhysicalMaterial({ color: 0x39ff14, emissive: 0x168808, emissiveIntensity: 0.4, roughness: 0.1, transparent: true, opacity: 0.22 })
          ),
          new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.74, 1),
            new THREE.MeshBasicMaterial({ color: 0x55ff33, wireframe: true, transparent: true, opacity: 0.42 })
          )
        );
        shieldMesh.position.set(0, 0.48, 0.05);
        shieldMesh.visible = false;
        shipGroup.add(shieldMesh);

        // Perfect Parry Deflector Arc
        parryMesh = new THREE.Mesh(
          new THREE.TorusGeometry(1.65, 0.14, 10, 32),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
        );
        parryMesh.position.set(0, 0.48, -0.5);
        parryMesh.visible = false;
        shipGroup.add(parryMesh);

        // Silk Bind Channeling Cocoon
        bindMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.55, 1),
          new THREE.MeshBasicMaterial({ color: 0xf0f8ff, wireframe: true, transparent: true, opacity: 0.78 })
        );
        bindMesh.position.set(0, 0.5, 0.05);
        bindMesh.visible = false;
        shipGroup.add(bindMesh);

        // Engineer Core Orbiting Wing-Drone
        wingDroneMesh = new THREE.Group();
        wingDroneMesh.add(
          new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), PBR.chrome),
          new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 16), new THREE.MeshBasicMaterial({ color: 0x00f0ff }))
        );
        wingDroneMesh.visible = save.crestId === 'architect';
        shipGroup.add(wingDroneMesh);

        // Overdrive Halo Rings
        overdriveMesh = new THREE.Group();
        overdriveMesh.add(
          new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.85 })),
          new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 }))
        );
        overdriveMesh.children[1].rotation.x = Math.PI / 2;
        overdriveMesh.position.set(0, 0.45, 0.05);
        overdriveMesh.visible = false;
        shipGroup.add(overdriveMesh);

        shipLight = new THREE.PointLight(shipSpec.color, 3.0, 18);
        shipLight.position.set(0, 1.3, 0.5);
        shipGroup.add(shipLight);

        shipGroup.position.set(0, 0.18, 0);
        scene.add(shipGroup);
      }

      function initThree() {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x050814);
        scene.fog = new THREE.FogExp2(0x060a18, 0.0105);

        camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 320);
        camera.position.set(0, 4.1, 8.0);
        camera.lookAt(0, 1.0, -16);

        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        dom.container.innerHTML = '';
        dom.container.appendChild(renderer.domElement);

        buildProceduralAssets(renderer);
        if (PBR.envMap) scene.environment = PBR.envMap;

        hemiLight = new THREE.HemisphereLight(0x4878b8, 0x101428, 1.05);
        scene.add(hemiLight);

        dirLight = new THREE.DirectionalLight(0xdaf0ff, 1.45);
        dirLight.position.set(10, 22, 12);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 1024;
        dirLight.shadow.mapSize.height = 1024;
        dirLight.shadow.camera.near = 2; dirLight.shadow.camera.far = 75;
        dirLight.shadow.camera.left = -12; dirLight.shadow.camera.right = 12;
        dirLight.shadow.camera.top = 14; dirLight.shadow.camera.bottom = -28;
        scene.add(dirLight);

        const rimLight = new THREE.DirectionalLight(0xff2bd6, 0.9);
        rimLight.position.set(-14, 10, -28);
        scene.add(rimLight);

        roadMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(TRACK_HALF_W * 2 + 0.8, 250),
          new THREE.MeshStandardMaterial({ map: PBR.roadMap, roughnessMap: PBR.roadRough, roughness: 0.45, metalness: 0.55 })
        );
        roadMesh.rotation.x = -Math.PI / 2;
        roadMesh.position.set(0, 0, -102);
        roadMesh.receiveShadow = true;
        scene.add(roadMesh);

        railMeshes = [];
        [-TRACK_HALF_W - 0.55, TRACK_HALF_W + 0.55].forEach((x) => {
          const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 250), PBR.darkSteel);
          barrier.position.set(x, 0.36, -102);
          barrier.receiveShadow = true;
          scene.add(barrier);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 250), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
          strip.position.set(x, 0.56, -102);
          scene.add(strip);
          railMeshes.push(strip);
        });

        arches = [];
        for (let i = 0; i < 9; i++) {
          const archGroup = new THREE.Group();
          const col = i % 2 === 0 ? 0x00e5ff : 0xff2bd6;
          const lightMat = new THREE.MeshBasicMaterial({ color: col });
          const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.55), PBR.darkSteel);
          leftCol.position.set(-TRACK_HALF_W - 0.85, 3.6, 0);
          const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.55), PBR.darkSteel);
          rightCol.position.set(TRACK_HALF_W + 0.85, 3.6, 0);
          const topTruss = new THREE.Mesh(new THREE.BoxGeometry(TRACK_HALF_W * 2 + 2.2, 0.52, 0.55), PBR.darkSteel);
          topTruss.position.set(0, 7.2, 0);
          const lightL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.4, 0.62), lightMat);
          lightL.position.set(-TRACK_HALF_W - 0.62, 3.5, 0);
          const lightR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.4, 0.62), lightMat);
          lightR.position.set(TRACK_HALF_W + 0.62, 3.5, 0);
          const lightTop = new THREE.Mesh(new THREE.BoxGeometry(TRACK_HALF_W * 2 + 1.0, 0.14, 0.62), lightMat);
          lightTop.position.set(0, 6.95, 0);
          archGroup.add(leftCol, rightCol, topTruss, lightL, lightR, lightTop);
          archGroup.userData.lights = [lightL, lightR, lightTop];
          archGroup.position.z = -i * 24;
          scene.add(archGroup);
          arches.push(archGroup);
        }

        horizonSun = new THREE.Mesh(
          new THREE.PlaneGeometry(58, 58),
          new THREE.MeshBasicMaterial({ map: createSunTexture(BIOMES[0].sunTop, BIOMES[0].sunBot), transparent: true, fog: false, depthWrite: false })
        );
        horizonSun.position.set(0, 21, -220);
        scene.add(horizonSun);

        towers = [];
        const bldgMat = new THREE.MeshStandardMaterial({
          map: PBR.bldgTex, emissiveMap: PBR.bldgTex, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.35, metalness: 0.65
        });
        for (let i = 0; i < 34; i++) {
          const h = 12 + Math.random() * 32, w = 3.2 + Math.random() * 4.2, d = 3.2 + Math.random() * 4.2;
          const tGroup = new THREE.Group();
          tGroup.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat));
          const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 2.2, d * 0.68), PBR.gunmetal);
          crown.position.y = h / 2 + 1.1;
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.5, 6), PBR.chrome);
          mast.position.y = h / 2 + 4.2;
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0x00e5ff : 0xff2244 }));
          beacon.position.y = h / 2 + 6.5;
          tGroup.add(crown, mast, beacon);
          const side = i % 2 === 0 ? -1 : 1;
          tGroup.position.set(side * (TRACK_HALF_W + 6.5 + Math.random() * 18), h / 2 - 3, -Math.random() * 210);
          scene.add(tGroup);
          towers.push(tGroup);
        }

        const starCount = 520;
        const starPos = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount; i++) {
          starPos[i * 3] = (Math.random() - 0.5) * 105;
          starPos[i * 3 + 1] = 3 + Math.random() * 42;
          starPos[i * 3 + 2] = -Math.random() * 215;
        }
        const starGeo = new THREE.BufferGeometry();
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
        starPoints = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xc2eeff, size: 0.32, transparent: true, opacity: 0.85 }));
        scene.add(starPoints);

        buildShipMesh(getActiveShip());
        applyBiome(1);

      }

      function getActiveShip() { return SHIPS.find((s) => s.id === save.shipId) || SHIPS[0]; }
      function getActiveCrest() { return CRESTS.find((c) => c.id === save.crestId) || CRESTS[0]; }

      // ---------- Game State (Core Systems) ----------
      let state = 'menu';
      let overAt = 0;
      let autoFire = false;

      const game = {
        time: 0, bonusPoints: 0, level: 1,
        playerX: 0, playerY: 0, vy: 0, onGround: true, jumpsLeft: 2, roll: 0,
        masks: 5, maxMasks: 5,
        silk: 35, maxSilk: 100,
        parryTime: 0, parryCooldown: 0,
        bindChannel: 0,
        pogoCooldown: 0,
        hitStop: 0,
        droneFireTimer: 0,
        shield: false, slowTime: 0, magnetTime: 0, overdriveTime: 0, boostPadTime: 0, safeTime: 0,
        dashEnergy: 100, dashTime: 0, overdriveEnergy: 0, fireCooldown: 0,
        combo: 1, comboTimer: 0, maxCombo: 1, grazes: 0,
        parries: 0, pogos: 0, shardsCollected: 0, kills: 0, ringsPassed: 0, bossesDefeatedRun: 0,
        nextBossSector: 2, spawnTimer: 0.5, powerTimer: 7, shardTimer: 1.5, featureTimer: 4.0, meteorTimer: 6.0, sniperTimer: 7.5,
        shake: 0, fxHitTimer: 0, fxEmpTimer: 0, fxParryTimer: 0,
        missionIndex: 0, missionProgress: 0, missionBonusCredits: 0,
        slashCooldown: 0, slashStep: 0, slashChain: 0, dive: 0, jumpBuffer: 0, bossCount: 0
      };

      const keys = {};
      const touchInput = { left: false, right: false, fire: false };
      let mouseFiring = false;

      function currentScore() {
        const mode = MODES[save.mode] || MODES.standard;
        const steelMult = save.steelSoul ? 2.0 : 1.0;
        return Math.floor((game.time * 10 + game.bonusPoints) * mode.scoreMult * steelMult);
      }

      function addSilk(amount) {
        const mult = save.crestId === 'reaper' ? 1.3 : 1.0;
        game.silk = Math.min(game.maxSilk, game.silk + amount * mult);
      }

      function silkCost(base) {
        return save.crestId === 'architect' ? Math.round(base * 0.8) : base;
      }

      function renderMasksHUD() {
        dom.hudMasks.innerHTML = '';
        for (let i = 0; i < game.maxMasks; i++) {
          const pip = document.createElement('div');
          const cls = i < game.masks ? (save.steelSoul ? 'steel' : 'full') : '';
          pip.className = 'mask-pip ' + cls;
          dom.hudMasks.appendChild(pip);
        }
      }

      function clearEntities() {
        obstacles.forEach((o) => despawn(o.mesh));
        powerUps.forEach((p) => despawn(p.mesh));
        shards.forEach((s) => despawn(s.mesh));
        particles.forEach((p) => despawn(p.mesh));
        projectiles.forEach((b) => despawn(b.mesh));
        enemyBolts.forEach((b) => despawn(b.mesh));
        trackFeatures.forEach((f) => despawn(f.mesh));
        meteors.forEach((m) => { despawn(m.mesh); despawn(m.reticle); });
        laneLasers.forEach((l) => { despawn(l.warnMesh); despawn(l.beamMesh); });
        lanceBeams.forEach((l) => despawn(l.mesh));
        if (activeBoss) { despawn(activeBoss.mesh); activeBoss = null; }
        obstacles = []; powerUps = []; shards = []; particles = [];
        projectiles = []; enemyBolts = []; trackFeatures = []; meteors = []; laneLasers = []; lanceBeams = [];
        dom.bossBarWrap.classList.remove('active', 'staggered');
      }

      function resetRun() {
        clearEntities();
        const ship = getActiveShip();
        const mode = MODES[save.mode] || MODES.standard;
        buildShipMesh(ship);
        applyBiome(1);

        game.time = 0; game.bonusPoints = 0; game.level = 1;
        game.playerX = 0; game.playerY = 0; game.vy = 0; game.onGround = true; game.jumpsLeft = 2; game.roll = 0;
        game.maxMasks = save.steelSoul ? 1 : 5;
        game.masks = game.maxMasks;
        game.silk = 40;
        game.parryTime = 0; game.parryCooldown = 0; game.bindChannel = 0; game.pogoCooldown = 0; game.hitStop = 0; game.droneFireTimer = 0;
        game.shield = ship.startShield || mode.freeShield;
        game.slowTime = 0; game.magnetTime = 0; game.overdriveTime = 0; game.boostPadTime = 0; game.safeTime = 0.7;
        game.dashEnergy = 100; game.dashTime = 0; game.overdriveEnergy = 0; game.fireCooldown = 0;
        game.combo = 1; game.comboTimer = 0; game.maxCombo = 1; game.grazes = 0;
        game.parries = 0; game.pogos = 0; game.shardsCollected = 0; game.kills = 0; game.ringsPassed = 0; game.bossesDefeatedRun = 0;
        game.nextBossSector = 2;
        game.slashCooldown = 0; game.slashStep = 0; game.slashChain = 0; game.dive = 0; game.jumpBuffer = 0; game.bossCount = 0;
        game.spawnTimer = 0.55; game.powerTimer = 7.5; game.shardTimer = 1.3; game.featureTimer = 3.8; game.meteorTimer = 6.5; game.sniperTimer = 8.0;
        game.shake = 0; game.fxHitTimer = 0; game.fxEmpTimer = 0; game.fxParryTimer = 0;
        game.missionIndex = Math.floor(Math.random() * (MISSION_POOL.length - 1));
        game.missionProgress = 0; game.missionBonusCredits = 0;

        shieldMesh.visible = game.shield;
        overdriveMesh.visible = false;
        parryMesh.visible = false;
        bindMesh.visible = false;
        dom.fxOverlay.className = '';
        renderMasksHUD();
        updateMissionUI();
        updateHUD();
      }

      function advanceMission(type, amount = 1) {
        const m = MISSION_POOL[game.missionIndex];
        if (!m || m.id !== type) return;
        game.missionProgress += amount;
        if (game.missionProgress >= m.target) {
          game.missionBonusCredits += m.reward;
          game.bonusPoints += 300 * game.combo;
          AudioEngine.playRing();
          showToast(`BOUNTY COMPLETE! +${m.reward} CR`);
          spawnCallout(`BOUNTY +${m.reward} CR`, '#ffe600');
          game.missionIndex = (game.missionIndex + 1) % MISSION_POOL.length;
          game.missionProgress = 0;
        }
        updateMissionUI();
      }

      function updateMissionUI() {
        const m = MISSION_POOL[game.missionIndex];
        dom.hudMission.innerHTML = `BOUNTY: ${m.label} <strong>${game.missionProgress}/${m.target}</strong>`;
      }

      // ---------- Telegraphed Sniper / Boss Lane Laser ----------
      function spawnLaneLaser(targetX, telegraphDur = 0.85, trackPlayer = false) {
        const warnMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(2.1, 150),
          new THREE.MeshBasicMaterial({ color: 0xff1e56, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
        );
        warnMesh.rotation.x = -Math.PI / 2;
        warnMesh.position.set(targetX, 0.08, -68);
        scene.add(warnMesh);

        const beamMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 150, 12),
          new THREE.MeshBasicMaterial({ color: 0xff2b55, transparent: true, opacity: 0.92 })
        );
        beamMesh.rotation.x = Math.PI / 2;
        beamMesh.position.set(targetX, 0.85, -68);
        beamMesh.visible = false;
        scene.add(beamMesh);

        laneLasers.push({
          x: targetX, warnMesh, beamMesh,
          timer: telegraphDur, fireDur: 0.38, firing: false, trackPlayer, hitOnce: false
        });
        AudioEngine.tone(680, 0.14, 'sine', 0.05, 920);
      }

      // ---------- Choreographed Gauntlets & PBR Obstacles ----------
      function spawnObstacle(forcedKind = null, forcedX = null, forcedZ = null) {
        const lvl = game.level;
        const roll = Math.random();
        let kind = forcedKind || 'monolith';
        if (!forcedKind) {
          if (roll < 0.22) kind = 'destructible';
          else if (roll < 0.40) kind = 'lowLaser';
          else if (lvl >= 1 && roll < 0.56) kind = 'highGate';
          else if (lvl >= 1 && roll < 0.76) kind = 'strafer';
          else if (lvl >= 2 && roll < 0.90) kind = 'spinner';
        }

        let w = 2.0 + Math.random() * 1.2, h = 2.0 + Math.random() * 1.0, d = 1.7, y = h / 2;
        let x = forcedX !== null ? forcedX : (Math.random() * 2 - 1) * (TRACK_HALF_W - w / 2 - 0.35);
        let z = forcedZ !== null ? forcedZ : SPAWN_Z;
        let color = 0xff2bd6, vx = 0, hp = 0, destructible = false;

        const group = new THREE.Group();

        if (kind === 'monolith') {
          const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.35, d + 0.3), PBR.gunmetal);
          base.position.y = -h / 2 + 0.175;
          const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.35, d * 0.82), PBR.darkSteel);
          body.position.y = 0.15; body.castShadow = true;
          const stripeBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.36, d * 0.86), PBR.hazardMat);
          stripeBand.position.y = -h / 2 + 0.55;
          const coil = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.38, d * 0.88), new THREE.MeshBasicMaterial({ color: 0xff2bd6 }));
          coil.position.y = 0.25;
          const beaconL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 8), new THREE.MeshBasicMaterial({ color: 0xff2b55 }));
          beaconL.position.set(-w / 2 + 0.25, h / 2 + 0.1, 0);
          const beaconR = beaconL.clone(); beaconR.position.x = w / 2 - 0.25;
          group.add(base, body, stripeBand, coil, beaconL, beaconR);

        } else if (kind === 'destructible') {
          w = 2.1; h = 2.1; d = 2.0; y = 1.05;
          if (forcedX === null) x = (Math.random() * 2 - 1) * (TRACK_HALF_W - 1.5);
          color = 0xff9900; hp = 2 + Math.floor(lvl / 2); destructible = true;
          const cage = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), PBR.darkSteel); cage.castShadow = true;
          const core = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, h * 0.86, 12), new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff6600, emissiveIntensity: 1.0, roughness: 0.2 }));
          const capTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.22, d + 0.12), PBR.hazardMat); capTop.position.y = h / 2;
          const capBot = capTop.clone(); capBot.position.y = -h / 2;
          group.add(cage, core, capTop, capBot);

        } else if (kind === 'lowLaser') {
          w = forcedX !== null ? 5.6 : 4.0 + Math.random() * 2.2; h = 0.78; d = 0.75; y = 0.44;
          if (forcedX === null) x = (Math.random() * 2 - 1) * (TRACK_HALF_W - w / 2 - 0.25);
          color = 0xff6b2b;
          [-w / 2, w / 2].forEach((px) => {
            const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.05, 10), PBR.gunmetal);
            pylon.position.set(px, 0.08, 0); pylon.castShadow = true;
            const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff6b2b }));
            emitter.position.set(px, 0.15, 0);
            group.add(pylon, emitter);
          });
          const beamOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, w, 10), new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.7 }));
          beamOuter.rotation.z = Math.PI / 2; beamOuter.position.y = 0.14;
          const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, w, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          beamCore.rotation.z = Math.PI / 2; beamCore.position.y = 0.14;
          group.add(beamOuter, beamCore);

        } else if (kind === 'highGate') {
          w = 4.6 + Math.random() * 2.0; h = 1.25; d = 0.95; y = 2.42;
          if (forcedX === null) x = (Math.random() * 2 - 1) * (TRACK_HALF_W - w / 2 - 0.25);
          color = 0x00e5ff;
          const girder = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), PBR.darkSteel);
          const hazardTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.26, d + 0.05), PBR.hazardMat); hazardTrim.position.y = -0.35;
          const plasmaStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.16, d + 0.08), new THREE.MeshBasicMaterial({ color: 0x00e5ff })); plasmaStrip.position.y = 0.12;
          group.add(girder, hazardTrim, plasmaStrip);
          [-w / 2, w / 2].forEach((px) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.5, 8), PBR.gunmetal);
            leg.position.set(px, -1.25, 0); group.add(leg);
          });

        } else if (kind === 'strafer') {
          w = 2.1; h = 1.7; d = 1.7; y = 1.05;
          if (forcedX === null) x = (Math.random() * 2 - 1) * (TRACK_HALF_W - 2.0);
          color = 0xff2b6a; vx = (Math.random() < 0.5 ? -1 : 1) * (3.8 + lvl * 0.5);
          hp = 3 + Math.floor(lvl / 2); destructible = true;
          const chassis = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), PBR.gunmetal); chassis.castShadow = true;
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff1e56 })); eye.position.set(0, 0, 0.55);
          const armorRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.1, 8, 18), PBR.darkSteel); armorRing.rotation.x = Math.PI / 2;
          group.add(chassis, eye, armorRing);
          [-0.95, 0.95].forEach((px) => {
            const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.95, 10), PBR.darkSteel); pod.rotation.x = Math.PI / 2; pod.position.set(px, 0, 0);
            const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2b6a })); glow.position.set(px, 0, 0.48);
            group.add(pod, glow);
          });

        } else if (kind === 'spinner') {
          w = 4.8; h = 0.72; d = 0.72; y = 1.3;
          if (forcedX === null) x = (Math.random() * 2 - 1) * (TRACK_HALF_W - 2.6);
          color = 0xff2b55;
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.6, 12), PBR.gunmetal); hub.rotation.x = Math.PI / 2;
          const hubCore = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          const armH = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, w, 8), new THREE.MeshBasicMaterial({ color: 0xff2b55 })); armH.rotation.z = Math.PI / 2;
          const armV = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.5, 8), new THREE.MeshBasicMaterial({ color: 0xff2b55 }));
          group.add(hub, hubCore, armH, armV);
        }

        group.position.set(x, y, z);
        scene.add(group);
        obstacles.push({ mesh: group, kind, x, y, z, w, h, d, vx, hp, maxHp: hp, destructible, grazed: false, color });
      }

      function spawnGauntletFormation() {
        // Choreographed rhythmic obstacle sequences
        const pattern = Math.floor(Math.random() * 3);
        if (pattern === 0) {
          // Jump-then-Duck Rhythm: Low Laser followed closely by High Gate
          spawnObstacle('lowLaser', 0, SPAWN_Z);
          spawnObstacle('highGate', 0, SPAWN_Z - 16);
        } else if (pattern === 1) {
          // Twin Corridor Pinch with destructible center
          spawnObstacle('monolith', -4.2, SPAWN_Z);
          spawnObstacle('destructible', 0, SPAWN_Z);
          spawnObstacle('monolith', 4.2, SPAWN_Z);
        } else {
          // Counter-strafing Hunter-Killer Escort Squad
          spawnObstacle('strafer', -3.2, SPAWN_Z);
          spawnObstacle('strafer', 3.2, SPAWN_Z - 9);
        }
      }

      function spawnTrackFeature() {
        const r = Math.random();
        const x = (Math.random() * 2 - 1) * (TRACK_HALF_W - 1.7);
        if (r < 0.36) {
          const group = new THREE.Group();
          const deck = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 4.8), PBR.darkSteel);
          deck.rotation.x = 0.24; deck.position.y = 0.62; deck.receiveShadow = true;
          const chevron = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.2), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
          chevron.rotation.x = -Math.PI / 2 + 0.24; chevron.position.y = 0.73;
          [-1.0, 1.0].forEach((px) => {
            const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.15, 8), PBR.chrome);
            piston.position.set(px, 0.56, -1.9); group.add(piston);
          });
          group.add(deck, chevron); group.position.set(x, 0, SPAWN_Z); scene.add(group);
          trackFeatures.push({ mesh: group, type: 'ramp', x, y: 0.55, z: SPAWN_Z, used: false });
        } else if (r < 0.72) {
          const group = new THREE.Group();
          const frame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.1, 5.4), PBR.gunmetal); frame.position.y = 0.05;
          const core = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.8), new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.78, side: THREE.DoubleSide }));
          core.rotation.x = -Math.PI / 2; core.position.y = 0.11;
          group.add(frame, core); group.position.set(x, 0, SPAWN_Z); scene.add(group);
          trackFeatures.push({ mesh: group, type: 'boost', x, y: 0.08, z: SPAWN_Z, used: false });
        } else {
          const group = new THREE.Group();
          group.add(
            new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.18, 12, 28), PBR.darkSteel),
            new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.08, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffe600 }))
          );
          for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2;
            const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.42), PBR.chrome);
            clamp.position.set(Math.cos(ang) * 1.85, Math.sin(ang) * 1.85, 0); clamp.rotation.z = ang;
            group.add(clamp);
          }
          group.position.set(x, 2.45, SPAWN_Z); scene.add(group);
          trackFeatures.push({ mesh: group, type: 'ring', x, y: 2.45, z: SPAWN_Z, used: false });
        }
      }

      function spawnMeteor(forcedX = null) {
        const x = forcedX !== null ? forcedX : (Math.random() * 2 - 1) * (TRACK_HALF_W - 1.3);
        const targetZ = -58 - Math.random() * 30;
        const reticle = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.42, 24),
          new THREE.MeshBasicMaterial({ color: 0xff2b55, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        reticle.rotation.x = -Math.PI / 2; reticle.position.set(x, 0.06, targetZ); scene.add(reticle);

        const rockGeo = new THREE.IcosahedronGeometry(1.12, 2);
        const pos = rockGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
          const n = 0.82 + 0.32 * Math.sin(vx * 3.1 + vy * 2.7) * Math.cos(vz * 3.4);
          pos.setXYZ(i, vx * n, vy * n, vz * n);
        }
        rockGeo.computeVertexNormals();
        const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({
          map: PBR.meteorTex, emissiveMap: PBR.meteorTex, emissive: 0xff4500, emissiveIntensity: 0.65, roughness: 0.82, metalness: 0.15
        }));
        rock.castShadow = true; rock.position.set(x, 28, targetZ); scene.add(rock);
        meteors.push({ mesh: rock, reticle, x, y: 28, z: targetZ, landed: false });
      }

      function spawnPowerUp(forcedX = null, forcedZ = null) {
        const types = ['shield', 'slow', 'magnet', 'emp'];
        const weights = [0.30, 0.28, 0.22, 0.20];
        let r = Math.random(), type = 'shield';
        for (let i = 0; i < types.length; i++) { if (r < weights[i]) { type = types[i]; break; } r -= weights[i]; }
        const colorMap = { shield: 0x39ff14, slow: 0xffe600, magnet: 0xb84dff, emp: 0x00f0ff };
        const col = colorMap[type];

        const group = new THREE.Group();
        group.add(
          new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.15, 16), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.34 })),
          new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16), PBR.chrome).translateY(0.62),
          new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16), PBR.chrome).translateY(-0.62),
          new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), new THREE.MeshBasicMaterial({ color: col })),
          new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 24), new THREE.MeshBasicMaterial({ color: col })).rotateX(Math.PI / 2)
        );
        const x = forcedX !== null ? forcedX : (Math.random() * 2 - 1) * (TRACK_HALF_W - 1.2);
        const z = forcedZ !== null ? forcedZ : SPAWN_Z;
        group.position.set(x, 1.15, z); scene.add(group);
        powerUps.push({ mesh: group, type, x, y: 1.15, z, color: col });
      }

      function spawnShardLine() {
        const count = 4 + Math.floor(Math.random() * 3);
        const x = (Math.random() * 2 - 1) * (TRACK_HALF_W - 1.2);
        const isArc = Math.random() < 0.4;
        if (!PBR.shardGeo) {
          PBR.shardGeo = new THREE.OctahedronGeometry(0.38, 0);
          tagShared(PBR.shardGeo);
          PBR.shardMat = new THREE.MeshPhysicalMaterial({ color: 0xffd700, emissive: 0xff9900, emissiveIntensity: 0.75, metalness: 0.35, roughness: 0.1, clearcoat: 1.0 });
          tagShared(PBR.shardMat);
        }
        const geo = PBR.shardGeo;
        const mat = PBR.shardMat;
        for (let i = 0; i < count; i++) {
          const mesh = new THREE.Mesh(geo, mat);
          const y = isArc ? 0.9 + Math.sin((i / (count - 1)) * Math.PI) * 2.1 : 0.9;
          const z = SPAWN_Z - i * 4.0;
          mesh.position.set(x, y, z); scene.add(mesh);
          shards.push({ mesh, x, y, z });
        }
      }

      // ---------- 3-Phase Telegraphed Sector Boss with Stagger Break ----------
      function spawnBoss(sector) {
        const tier = Math.max(1, Math.floor(sector / 2));
        const maxHp = 32 + tier * 20;
        const group = new THREE.Group();

        const armorMat = new THREE.MeshStandardMaterial({ color: 0x222634, metalness: 0.88, roughness: 0.28, bumpMap: PBR.hullBump, bumpScale: 0.045 });
        const crimsonGlow = new THREE.MeshBasicMaterial({ color: 0xff1e56 });
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });

        const hull = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.9, 3.5), armorMat);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.2, 1.9), PBR.gunmetal); bridge.position.set(0, 1.38, -0.3);
        const bridgeVisor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 0.15), crimsonGlow); bridgeVisor.position.set(0, 1.48, 0.66);

        [-3.7, 3.7].forEach((wx) => {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.55, 2.5), armorMat); wing.position.set(wx, 0, 0.4);
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.85, 10), PBR.chrome); turret.rotation.x = Math.PI / 2; turret.position.set(wx, -0.25, 1.65);
          const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), crimsonGlow); muzzle.position.set(wx, -0.25, 2.55);
          group.add(wing, turret, muzzle);
        });

        const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.16, 8, 22), PBR.hazardMat); reactorRing.position.set(0, 0, 1.8);
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.98, 1), coreMat); core.position.set(0, 0, 1.78);

        group.add(hull, bridge, bridgeVisor, reactorRing, core);
        group.position.set(0, 2.8, -98);
        scene.add(group);

        const kinds = ['gunship', 'weaver', 'rammer'];
        const kind = kinds[game.bossCount++ % kinds.length];
        const names = { gunship: 'LEVIATHAN GUNSHIP', weaver: 'THE WEAVER', rammer: 'IRON RAMMER' };
        if (kind === 'weaver') {
          armorMat.color.setHex(0x3a1f5c);
          group.scale.set(0.8, 1.35, 0.8);
          [-1, 1].forEach((s) => [0, 1, 2].forEach((n) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 5, 8), PBR.chrome);
            leg.position.set(s * (3.6 + n * 0.5), -0.6 - n * 0.4, n - 1); leg.rotation.z = s * (0.7 + n * 0.25);
            group.add(leg);
          }));
        } else if (kind === 'rammer') {
          armorMat.color.setHex(0x6b2a12);
          group.scale.setScalar(0.58);
          [-2.2, 0, 2.2].forEach((px) => {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.8, 8), PBR.chrome);
            spike.rotation.x = Math.PI / 2; spike.position.set(px, -0.3, 3.1);
            group.add(spike);
          });
        }

        activeBoss = {
          kind, mode: 'aim', timer: 1.6, strike: false,
          mesh: group, core, reactorRing, tier, hp: maxHp, maxHp,
          stagger: 0, maxStagger: 100, staggerTime: 0, phase: 1,
          x: 0, targetZ: -38, z: -98, vx: 4.8 + tier * 0.9, attackTimer: 1.6, laserTimer: 3.5
        };

        dom.bossName.textContent = `⚠ ${names[kind]}`;
        dom.bossPhase.textContent = 'PHASE 1';
        dom.bossHpFill.style.width = '100%';
        dom.bossStaggerFill.style.width = '0%';
        dom.bossHpText.textContent = '100%';
        dom.bossBarWrap.classList.add('active');
        dom.bossBarWrap.classList.remove('staggered');
        AudioEngine.playBossAlarm();
        spawnCallout(`BOSS: ${names[kind]}!`, '#ff2b55');
        showToast({ gunship: 'Parry (X) or slash (J) orbs back at it', weaver: 'Find the gap in the laser wall', rammer: 'Dodge the charge, then strike. Parry it to stun' }[kind]);
      }

      function damageBoss(dmg, staggerAmt) {
        if (!activeBoss) return;
        const crestStagger = save.crestId === 'hunter' ? 1.35 : 1.0;
        const critMult = activeBoss.staggerTime > 0 ? 2.5 : 1.0;
        activeBoss.hp -= dmg * critMult;
        if (activeBoss.staggerTime <= 0) {
          activeBoss.stagger = Math.min(activeBoss.maxStagger, activeBoss.stagger + staggerAmt * crestStagger);
          if (activeBoss.stagger >= activeBoss.maxStagger) {
            activeBoss.staggerTime = 3.5;
            activeBoss.stagger = 0;
            dom.bossBarWrap.classList.add('staggered');
            AudioEngine.playStagger();
            spawnBurst(activeBoss.x, 2.6, activeBoss.z, 0xffe600, 34);
            spawnCallout('STAGGER BREAK! 2.5x CRIT', '#ffe600');
          }
        }
      }

      function spawnBossVolley(bx, bz, phase) {
        const spread = phase === 3 ? [-2.6, -1.3, 0, 1.3, 2.6] : [-1.8, 0, 1.8];
        spread.forEach((ox) => {
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.44, 12, 12),
            new THREE.MeshBasicMaterial({ color: phase === 3 ? 0xff00aa : 0xff2b55 })
          );
          orb.position.set(bx + ox, 0.9, bz + 2.2);
          scene.add(orb);
          enemyBolts.push({
            mesh: orb, x: bx + ox, y: 0.9, z: bz + 2.2,
            vx: ox * 0.45, vz: 35 + game.level * 2 + phase * 3,
            parryable: true
          });
        });
        AudioEngine.tone(240, 0.14, 'sawtooth', 0.06, 120);
      }

      function spawnBurst(x, y, z, color, count = 22) {
        if (particles.length > MAX_PARTICLES) count = Math.min(count, 4);
        const geo = getBurstGeo();
        const mat = burstMaterial(color);
        for (let i = 0; i < count; i++) {
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(x, y, z);
          scene.add(mesh);
          particles.push({ mesh, vx: (Math.random() - 0.5) * 18, vy: Math.random() * 12 + 1, vz: (Math.random() - 0.5) * 18, life: 0.5 + Math.random() * 0.35, baseScale: 0.6 + Math.random() * 0.7 });
        }
      }

      function spawnExhaustParticle(x, y, z, color) {
        if (particles.length > MAX_PARTICLES) return;
        const mesh = new THREE.Mesh(getExhaustGeo(), burstMaterial(color));
        mesh.position.set(x, y, z);
        scene.add(mesh);
        particles.push({ mesh, vx: (Math.random() - 0.5) * 0.8, vy: 0.4, vz: 14, life: 0.22, baseScale: 1 });
      }

      // ---------- Combat Arts, Parry & Pogo-Vault ----------
      function triggerParry() {
        if (state !== 'playing' || game.parryCooldown > 0) return;
        const windowDur = save.crestId === 'hunter' ? 0.30 : 0.24;
        game.parryTime = windowDur;
        game.parryCooldown = 0.62;
        AudioEngine.tone(760, 0.12, 'triangle', 0.07, 1180);
      }

      // Down-strike: dive, then bounce off whatever you hit
      function triggerPogoVault() {
        if (state !== 'playing' || game.onGround || game.pogoCooldown > 0) return;
        game.dive = 0.6;
        game.vy = -17;
        AudioEngine.tone(520, 0.12, 'sawtooth', 0.06, 160);
      }

      function pogoBounce() {
        game.dive = 0;
        game.vy = 14.5;
        game.jumpsLeft = 1;
        game.safeTime = Math.max(game.safeTime, 0.35);
        game.dashEnergy = Math.min(100, game.dashEnergy + 35);
        game.pogoCooldown = 0.25;
        game.pogos++;
        game.hitStop = 0.05;
        addSilk(22);
        game.bonusPoints += 120 * game.combo;
        advanceMission('pogos', 1);
        AudioEngine.playPogo();
        spawnBurst(game.playerX, game.playerY, 0, 0x00f0ff, 22);
        spawnCallout('POGO STRIKE!', '#00f0ff');
      }

      function checkPogo() {
        const near = (x, y, z, halfW) => Math.abs(z) < 3.6 && Math.abs(x - game.playerX) < halfW + 1.2 &&
          game.playerY >= y - 0.3 && game.playerY - y < 1.8;
        const i = obstacles.findIndex((o) => near(o.x, o.y + o.h / 2, o.z, o.w / 2));
        if (i >= 0) {
          const o = obstacles[i];
          if (o.destructible && (o.hp -= 3) <= 0) destroyObstacle(i);
          return pogoBounce();
        }
        if (enemyBolts.some((b) => near(b.x, b.y, b.z, 0.5)) || meteors.some((m) => near(m.x, m.y, m.z, 1.1))) pogoBounce();
      }

      function destroyObstacle(i) {
        const o = obstacles[i];
        spawnBurst(o.x, o.y, o.z, o.color, 26);
        AudioEngine.playExplosion();
        game.kills++;
        game.bonusPoints += 95 * game.combo;
        addSilk(10);
        advanceMission('kills', 1);
        despawn(o.mesh);
        obstacles.splice(i, 1);
      }

      function reflectBolt(b) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        orb.position.set(b.x, b.y, b.z);
        scene.add(orb);
        projectiles.push({ mesh: orb, x: b.x, y: b.y, z: b.z, dmg: 10, reflected: true });
        despawn(b.mesh);
      }

      // Three-hit blade combo: the third swing is wider and much stronger
      function triggerSlash() {
        if (state !== 'playing' || game.slashCooldown > 0) return;
        game.slashStep = game.slashChain > 0 ? (game.slashStep % 3) + 1 : 1;
        const finisher = game.slashStep === 3;
        game.slashCooldown = finisher ? 0.42 : 0.2;
        game.slashChain = 0.75;
        const reach = finisher ? 13 : 9, side = finisher ? 3.2 : 2.2, dmg = finisher ? 5 : 2;

        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(finisher ? 3.1 : 2.2, finisher ? 0.22 : 0.12, 6, 32, Math.PI),
          new THREE.MeshBasicMaterial({ color: finisher ? 0xffe600 : 0xbff6ff, transparent: true, opacity: 0.95 })
        );
        arc.rotation.x = -Math.PI / 2;
        arc.rotation.z = finisher ? 0 : (game.slashStep === 1 ? 0.35 : -0.35);
        arc.position.set(game.playerX, game.playerY + 0.7, -1.2);
        scene.add(arc);
        lanceBeams.push({ mesh: arc, life: 0.24 });

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          if (!o.destructible || o.z < -reach || o.z > 1.5) continue;
          if (Math.abs(o.x - game.playerX) > o.w / 2 + side || Math.abs(o.y - game.playerY - 0.6) > o.h / 2 + 1.4) continue;
          o.hp -= dmg;
          spawnBurst(o.x, o.y, o.z, 0xffffff, 8);
          if (o.hp <= 0) destroyObstacle(i);
        }
        enemyBolts = enemyBolts.filter((b) => {
          if (b.z < -reach || b.z > 1.5 || Math.abs(b.x - game.playerX) > side) return true;
          addSilk(12);
          AudioEngine.playParryClang();
          reflectBolt(b);
          return false;
        });
        if (activeBoss && activeBoss.z > -reach - 7 && Math.abs(activeBoss.x - game.playerX) < 4.6) {
          damageBoss(dmg * 2, finisher ? 18 : 6);
          addSilk(6);
          spawnBurst(game.playerX, game.playerY + 1, activeBoss.z + 2, 0xffffff, 16);
          game.hitStop = finisher ? 0.07 : 0.03;
        }
        game.shake = Math.max(game.shake, finisher ? 0.28 : 0.1);
        AudioEngine.tone(finisher ? 300 : 700 + game.slashStep * 120, finisher ? 0.22 : 0.09, 'sawtooth', 0.08, 120);
      }

      // The rammer boss aims at you, charges, then is exposed
      function updateRammer(boss, dt, slow) {
        const speed = 1 + (boss.phase - 1) * 0.2;
        boss.timer -= dt * slow;
        if (boss.mode === 'aim') {
          boss.x += (Math.max(-3.6, Math.min(3.6, game.playerX)) - boss.x) * Math.min(1, dt * 3);
          if (boss.timer <= 0) {
            boss.mode = 'charge';
            boss.hit = false;
            spawnLaneLaser(boss.x, 0.45, false);
            AudioEngine.playBossAlarm();
          }
        } else if (boss.mode === 'charge') {
          if (boss.timer > -0.45) return; // short pause so you can react
          boss.z += 62 * speed * dt * slow;
          if (!boss.hit && boss.z > -2 && Math.abs(boss.x - game.playerX) < 2.6 && game.playerY < 2.6) {
            boss.hit = true;
            if (game.parryTime > 0) {
              boss.mode = 'retreat'; boss.z = -8; boss.staggerTime = 3;
              game.parries++; addSilk(35); advanceMission('parries', 1);
              dom.bossBarWrap.classList.add('staggered');
              AudioEngine.playParryClang();
              spawnCallout('COUNTER! BOSS STUNNED', '#ffffff');
              return;
            }
            boss.strike = true;
          }
          if (boss.z >= 1) {
            boss.mode = 'retreat'; boss.z = -9; boss.staggerTime = 1.6;
            dom.bossBarWrap.classList.add('staggered');
            spawnCallout('EXPOSED! STRIKE NOW', '#ffe600');
          }
        } else {
          boss.z -= 34 * dt;
          if (boss.z <= boss.targetZ) {
            boss.z = boss.targetZ; boss.mode = 'aim';
            boss.timer = Math.max(0.8, 1.7 - boss.phase * 0.25);
          }
        }
      }

      // The weaver boss fills every lane but one
      function weaverWall(boss) {
        const lanes = [-4.2, -2.1, 0, 2.1, 4.2];
        const gap = Math.floor(Math.random() * lanes.length);
        lanes.forEach((x, i) => { if (i !== gap) spawnLaneLaser(x, boss.phase === 3 ? 0.9 : 1.15, false); });
      }

      function triggerBindHeal() {
        if (state !== 'playing') return;
        const cost = silkCost(50);
        if (game.silk < cost || game.masks >= game.maxMasks || game.bindChannel > 0) return;
        game.silk -= cost;
        game.bindChannel = 0.62;
        AudioEngine.playBind();
        spawnCallout('REPAIRING HULL...', '#f0f8ff');
      }

      function triggerNeedleLance() {
        if (state !== 'playing') return;
        const cost = silkCost(40);
        if (game.silk < cost) return;
        game.silk -= cost;

        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 160, 12),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
        );
        beam.rotation.x = Math.PI / 2;
        beam.position.set(game.playerX, game.playerY + 0.55, -80);
        scene.add(beam);
        lanceBeams.push({ mesh: beam, life: 0.28 });

        // Vaporize all obstacles in lane & stagger boss!
        obstacles = obstacles.filter((o) => {
          if (o.z < 2 && Math.abs(o.x - game.playerX) < o.w / 2 + 1.45) {
            spawnBurst(o.x, o.y, o.z, 0xffffff, 20);
            game.kills++;
            game.bonusPoints += 110 * game.combo;
            advanceMission('kills', 1);
            despawn(o.mesh);
            return false;
          }
          return true;
        });

        if (activeBoss && Math.abs(activeBoss.x - game.playerX) < 4.5) {
          damageBoss(12, 42);
          spawnBurst(activeBoss.x, 2.6, activeBoss.z, 0xffffff, 26);
        }

        game.shake = 0.32;
        AudioEngine.playLance();
        spawnCallout('PHOTON LANCE!', '#ffffff');
      }

      function triggerStasisNova() {
        if (state !== 'playing') return;
        const cost = silkCost(55);
        if (game.silk < cost) return;
        game.silk -= cost;

        // Clears all enemy projectiles & close threats + grants brief slow-mo!
        enemyBolts.forEach((b) => { spawnBurst(b.x, b.y, b.z, 0xb84dff, 8); despawn(b.mesh); });
        enemyBolts = [];
        obstacles = obstacles.filter((o) => {
          if (o.z > -42 && o.z < 5) {
            spawnBurst(o.x, o.y, o.z, 0xb84dff, 16);
            despawn(o.mesh);
            return false;
          }
          return true;
        });
        game.slowTime = Math.max(game.slowTime, 2.5);
        game.fxEmpTimer = 0.32;
        game.shake = 0.38;
        AudioEngine.playPowerUp('emp');
        spawnCallout('STASIS NOVA!', '#b84dff');
      }

      function fireWeapons(fromDrone = false) {
        if (state !== 'playing') return;
        if (!fromDrone && game.fireCooldown > 0) return;
        const ship = getActiveShip();
        const fpLvl = save.upgrades.firepower || 1;
        const isOD = game.overdriveTime > 0;
        if (!fromDrone) {
          const baseInterval = Math.max(0.085, (0.24 - fpLvl * 0.022) / ship.fireMult);
          game.fireCooldown = isOD ? baseInterval * 0.58 : baseInterval;
        }

        const dmg = (1 + (fpLvl - 1) * 0.45 + (isOD ? 0.6 : 0)) * (fromDrone ? 0.75 : 1.0);
        const col = fromDrone ? 0x00f0ff : (isOD ? 0xffd700 : ship.color);
        const offsets = fromDrone ? [Math.cos(game.time * 4) * 1.4] : (isOD ? [-0.98, 0, 0.98] : [-0.96, 0.96]);

        offsets.forEach((ox) => {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), new THREE.MeshBasicMaterial({ color: col }));
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(game.playerX + ox, game.playerY + (fromDrone ? 1.1 : 0.46), -1.3);
          scene.add(bolt);
          projectiles.push({ mesh: bolt, x: game.playerX + ox, y: game.playerY + (fromDrone ? 1.1 : 0.46), z: -1.3, dmg, reflected: false });
        });
        if (!fromDrone) AudioEngine.playLaser();
      }

      function triggerJump() {
        if (state !== 'playing') return;
        if (game.jumpsLeft <= 0) game.jumpBuffer = 0.15;
        if (game.jumpsLeft > 0) {
          game.vy = game.jumpsLeft === 2 ? 12.6 : 10.6;
          game.onGround = false;
          game.jumpsLeft--;
          AudioEngine.playJump();
          spawnBurst(game.playerX, game.playerY + 0.2, 0.4, 0x00e5ff, 8);
        }
      }

      function triggerDash() {
        if (state !== 'playing') return;
        if (game.dashEnergy >= 45 && game.dashTime <= 0) {
          game.dashEnergy = Math.max(0, game.dashEnergy - 45);
          game.dashTime = 0.68;
          game.safeTime = Math.max(game.safeTime, 0.78);
          game.bonusPoints += 30 * game.combo;
          game.shake = 0.22;
          AudioEngine.playDash();
          spawnCallout('PHASE DASH!', '#00e5ff');
        }
      }

      function triggerOverdrive() {
        if (state !== 'playing') return;
        if (game.overdriveEnergy >= 100 && game.overdriveTime <= 0) {
          game.overdriveEnergy = 0;
          game.overdriveTime = 8.0 + (save.upgrades.matrix - 1) * 0.7;
          game.safeTime = Math.max(game.safeTime, 1.0);
          game.shake = 0.35;
          AudioEngine.playOverdrive();
          spawnBurst(game.playerX, game.playerY + 0.6, 0, 0xffd700, 32);
          spawnCallout('HYPER-OVERDRIVE!!', '#ffd700');
        }
      }

      function triggerEMP() {
        let cleared = 0;
        for (const o of obstacles) {
          if (o.z > -105 && o.z < 5) { spawnBurst(o.x, o.y, o.z, o.color, 14); despawn(o.mesh); o.destroyed = true; cleared++; }
        }
        obstacles = obstacles.filter((o) => !o.destroyed);
        enemyBolts.forEach((b) => despawn(b.mesh)); enemyBolts = [];
        if (activeBoss) { damageBoss(10, 30); spawnBurst(activeBoss.x, 2.5, activeBoss.z, 0x00f0ff, 26); }
        const pts = Math.max(120, cleared * 50) * game.combo;
        game.bonusPoints += pts;
        game.fxEmpTimer = 0.45; game.shake = 0.45;
        AudioEngine.playPowerUp('emp');
        spawnCallout(`EMP BLAST +${pts}`, '#00f0ff');
      }

      // ---------- Main Update Loop ----------
      function update(dt) {
        // Hit-Stop freeze frame for visceral parry/stagger feel
        if (game.hitStop > 0) {
          game.hitStop -= dt;
          return;
        }

        for (const p of particles) {
          p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
          p.vy -= 18 * dt; p.mesh.rotation.x += 5 * dt; p.mesh.rotation.y += 5 * dt; p.life -= dt;
          const fade = Math.max(0, Math.min(1, p.life * 2.2));
          p.mesh.scale.setScalar(p.baseScale * fade);
        }
        particles = particles.filter((p) => { if (p.life <= 0) { despawn(p.mesh); return false; } return true; });

        lanceBeams = lanceBeams.filter((l) => {
          l.life -= dt;
          l.mesh.material.opacity = Math.max(0, l.life * 3.5);
          if (l.life <= 0) { despawn(l.mesh); return false; }
          return true;
        });

        if (state !== 'playing') {
          const idleSpeed = state === 'paused' ? 0 : 18;
          if (idleSpeed > 0) {
            PBR.roadMap.offset.y += idleSpeed * dt * 0.045;
            PBR.roadRough.offset.y += idleSpeed * dt * 0.045;
            arches.forEach((a) => { a.position.z += idleSpeed * dt; if (a.position.z > 14) a.position.z -= 9 * 24; });
            towers.forEach((t) => { t.position.z += idleSpeed * dt * 0.7; if (t.position.z > 20) t.position.z -= 210; });
            if (shipGroup) {
              shipGroup.position.y = 0.35 + Math.sin(performance.now() * 0.003) * 0.14;
              shipGroup.rotation.z = Math.sin(performance.now() * 0.0018) * 0.14;
            }
          }
          return;
        }

        const mode = MODES[save.mode] || MODES.standard;
        const ship = getActiveShip();
        const capMult = 1 + (save.upgrades.capacitor - 1) * 0.18;
        const matBonus = (save.upgrades.matrix - 1) * 0.9;

        const before = game.time;
        game.time += dt;
        [[0.5, 'A / D or arrows to steer'], [4, 'SPACE to jump'], [8, 'J to slash orange crates'], [12, 'SHIFT to dash through danger'], [16, 'X to parry. Boss ahead!']]
          .forEach(([at, tip]) => { if (before < at && game.time >= at) showToast(window.matchMedia('(pointer: coarse)').matches ? tip.replace(/A \/ D or arrows/, '\u25C0 \u25B6').replace('SPACE', 'Tap JUMP').replace(/^J /, 'Tap SLASH ').replace('SHIFT', 'Tap DASH').replace(/^X /, 'Tap PARRY ') : tip); });
        const newLevel = 1 + Math.floor(game.time / 20);
        if (newLevel > game.level) {
          game.level = newLevel;
          applyBiome(game.level);
          spawnCallout(`SECTOR ${game.level} — ${BIOMES[(game.level - 1) % BIOMES.length].name}`, '#ff2bd6');
          AudioEngine.playPowerUp('level');
          if (game.level >= game.nextBossSector && !activeBoss) {
            spawnBoss(game.level);
            game.nextBossSector = game.level + 2;
          }
        }

        game.slowTime = Math.max(0, game.slowTime - dt);
        game.magnetTime = Math.max(0, game.magnetTime - dt);
        game.overdriveTime = Math.max(0, game.overdriveTime - dt);
        game.boostPadTime = Math.max(0, game.boostPadTime - dt);
        game.safeTime = Math.max(0, game.safeTime - dt);
        game.dashTime = Math.max(0, game.dashTime - dt);
        game.fireCooldown = Math.max(0, game.fireCooldown - dt);
        game.parryTime = Math.max(0, game.parryTime - dt);
        game.parryCooldown = Math.max(0, game.parryCooldown - dt);
        game.pogoCooldown = Math.max(0, game.pogoCooldown - dt);
        game.fxHitTimer = Math.max(0, game.fxHitTimer - dt);
        game.fxEmpTimer = Math.max(0, game.fxEmpTimer - dt);
        game.fxParryTimer = Math.max(0, game.fxParryTimer - dt);
        game.shake = Math.max(0, game.shake - dt * 1.4);

        game.slashCooldown = Math.max(0, game.slashCooldown - dt);
        game.slashChain = Math.max(0, game.slashChain - dt);
        game.jumpBuffer = Math.max(0, game.jumpBuffer - dt);
        game.dive = Math.max(0, game.dive - dt);
        if (game.dive > 0) checkPogo();

        // Silk Bind Channeling completion
        if (game.bindChannel > 0) {
          game.bindChannel -= dt;
          if (game.bindChannel <= 0) {
            const healAmt = save.crestId === 'reaper' ? 2 : 1;
            game.masks = Math.min(game.maxMasks, game.masks + healAmt);
            renderMasksHUD();
            spawnBurst(game.playerX, game.playerY + 0.6, 0, 0xffffff, 24);
            AudioEngine.playRing();
            spawnCallout(`HULL REPAIRED +${healAmt}`, '#39ff14');
          }
        }

        // Engineer Core Orbiting Drone Auto-Fire
        if (save.crestId === 'architect' && wingDroneMesh) {
          wingDroneMesh.visible = true;
          wingDroneMesh.position.set(Math.cos(game.time * 4) * 1.55, 0.95 + Math.sin(game.time * 6) * 0.15, Math.sin(game.time * 4) * 0.7);
          wingDroneMesh.rotation.y += 4 * dt;
          game.droneFireTimer -= dt;
          if (game.droneFireTimer <= 0) {
            game.droneFireTimer = 0.65;
            fireWeapons(true);
          }
        } else if (wingDroneMesh) {
          wingDroneMesh.visible = false;
        }

        if (game.comboTimer > 0) { game.comboTimer -= dt; if (game.comboTimer <= 0) game.combo = 1; }
        const effectiveMult = game.combo * (game.overdriveTime > 0 ? 2 : 1);

        if (game.dashTime <= 0) game.dashEnergy = Math.min(100, game.dashEnergy + dt * 14 * ship.dashRegen * capMult);
        if (autoFire || keys.KeyF || touchInput.fire || mouseFiring || game.overdriveTime > 0) fireWeapons(false);

        const slowFactor = game.slowTime > 0 ? 0.45 : 1.0;
        const dashFactor = game.dashTime > 0 ? 1.85 : (game.boostPadTime > 0 ? 1.45 : (game.overdriveTime > 0 ? 1.25 : 1.0));
        const baseForward = (35 + game.level * 5.2) * mode.speedMult;
        const worldSpeed = baseForward * slowFactor * dashFactor;

        AudioEngine.tickMusic(dt, game.level, game.slowTime > 0, Boolean(activeBoss));

        // Steering
        let dir = 0;
        if (keys.ArrowLeft || keys.KeyA || touchInput.left) dir -= 1;
        if (keys.ArrowRight || keys.KeyD || touchInput.right) dir += 1;
        const strafeSpeed = 14.5 * ship.strafeMult * (game.dashTime > 0 ? 1.2 : 1.0) * (game.bindChannel > 0 ? 0.55 : 1.0);
        game.playerX = Math.max(-TRACK_HALF_W + 1.15, Math.min(TRACK_HALF_W - 1.15, game.playerX + dir * strafeSpeed * dt));

        // Jump physics
        if (!game.onGround || game.vy !== 0) {
          game.playerY += game.vy * dt;
          game.vy -= 30 * dt;
          if (game.playerY <= 0) { game.playerY = 0; game.vy = 0; game.onGround = true; game.jumpsLeft = 2; game.dive = 0; if (game.jumpBuffer > 0) { game.jumpBuffer = 0; triggerJump(); } }
        }

        // Ship visual states
        const targetRoll = -dir * 0.46;
        game.roll += (targetRoll - game.roll) * Math.min(1, dt * 12);
        shipGroup.position.set(game.playerX, 0.18 + game.playerY, 0);
        shipGroup.rotation.z = game.roll;
        shipGroup.rotation.x = game.vy * 0.025;

        exhaustTimer -= dt;
        if (exhaustTimer <= 0) {
          exhaustTimer = 0.04;
          const eCol = game.overdriveTime > 0 ? 0xffd700 : ship.color;
          spawnExhaustParticle(game.playerX - 0.36, 0.56 + game.playerY, 1.45, eCol);
          spawnExhaustParticle(game.playerX + 0.36, 0.56 + game.playerY, 1.45, eCol);
        }

        shipGroup.visible = (game.safeTime > 0 && game.dashTime <= 0 && game.overdriveTime <= 0) ? (Math.floor(performance.now() / 65) % 2 === 0) : true;

        shieldMesh.visible = game.shield;
        if (game.shield) { shieldMesh.rotation.y += dt * 1.6; shieldMesh.rotation.x += dt * 0.8; }

        parryMesh.visible = game.parryTime > 0;
        if (game.parryTime > 0) parryMesh.rotation.z += dt * 14;

        bindMesh.visible = game.bindChannel > 0;
        if (game.bindChannel > 0) { bindMesh.rotation.y += dt * 8; bindMesh.rotation.x += dt * 5; }

        overdriveMesh.visible = game.overdriveTime > 0;
        if (game.overdriveTime > 0) { overdriveMesh.rotation.z += dt * 5; overdriveMesh.rotation.y += dt * 3; }

        const pulse = (game.dashTime > 0 || game.overdriveTime > 0 ? 1.85 : 1.0) + Math.sin(performance.now() * 0.045) * 0.25;
        thrusterFlames.forEach((f) => f.scale.set(1, pulse, 1));

        if (game.parryTime > 0) shipLight.color.setHex(0xffffff);
        else if (game.overdriveTime > 0) shipLight.color.setHex(0xffd700);
        else if (game.dashTime > 0) shipLight.color.setHex(0x00f0ff);
        else if (game.shield) shipLight.color.setHex(0x39ff14);
        else shipLight.color.setHex(ship.color);

        // Scroll environment
        PBR.roadMap.offset.y += worldSpeed * dt * 0.045;
        PBR.roadRough.offset.y += worldSpeed * dt * 0.045;
        arches.forEach((a) => { a.position.z += worldSpeed * dt; if (a.position.z > 14) a.position.z -= 9 * 24; });
        towers.forEach((t) => { t.position.z += worldSpeed * dt * 0.72; if (t.position.z > 22) t.position.z -= 210; });
        const posAttr = starPoints.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          let z = posAttr.getZ(i) + worldSpeed * dt * 1.5;
          if (z > 18) z -= 215;
          posAttr.setZ(i, z);
        }
        posAttr.needsUpdate = true;

        // Spawning & Choreographed Gauntlets
        game.spawnTimer -= dt * slowFactor;
        if (game.spawnTimer <= 0) {
          if (!activeBoss && game.level >= 2 && Math.random() < 0.28) spawnGauntletFormation();
          else if (!activeBoss || activeBoss.kind === 'gunship') spawnObstacle();
          game.spawnTimer = Math.max(0.26, (activeBoss ? 1.1 : 0.78 - game.level * 0.055) * mode.spawnMult);
        }
        game.powerTimer -= dt;
        if (game.powerTimer <= 0) { spawnPowerUp(); game.powerTimer = 9.5; }
        game.shardTimer -= dt;
        if (game.shardTimer <= 0) { spawnShardLine(); game.shardTimer = 2.4; }
        game.featureTimer -= dt;
        if (game.featureTimer <= 0) { spawnTrackFeature(); game.featureTimer = 5.2; }

        if (game.level >= 2) {
          game.meteorTimer -= dt * slowFactor;
          if (game.meteorTimer <= 0) { spawnMeteor(); game.meteorTimer = Math.max(2.4, 5.8 - game.level * 0.4); }
        }

        if (game.level >= 2 && !activeBoss) {
          game.sniperTimer -= dt * slowFactor;
          if (game.sniperTimer <= 0) {
            spawnLaneLaser(game.playerX, save.steelSoul ? 0.68 : 0.88, true);
            game.sniperTimer = Math.max(3.5, 7.8 - game.level * 0.5);
          }
        }

        // Player Projectiles (including Reflected Parry Orbs!)
        projectiles = projectiles.filter((b) => {
          b.z -= (b.reflected ? 145 : 118) * dt;
          b.mesh.position.z = b.z;
          if (activeBoss && Math.abs(b.z - activeBoss.z) < 2.8 && Math.abs(b.x - activeBoss.x) < 4.6) {
            damageBoss(b.dmg, b.reflected ? 34 : 2.2);
            addSilk(b.reflected ? 10 : 2.5);
            spawnBurst(b.x, b.y, b.z, b.reflected ? 0xffffff : 0xffe600, b.reflected ? 16 : 6);
            despawn(b.mesh);
            return false;
          }
          for (let i = 0; i < obstacles.length; i++) {
            const o = obstacles[i];
            if (!o.destructible) continue;
            if (Math.abs(b.z - o.z) < o.d / 2 + 1.0 && Math.abs(b.x - o.x) < o.w / 2 + 0.5) {
              o.hp -= b.dmg;
              addSilk(3.5);
              spawnBurst(b.x, b.y, b.z, 0xff9900, 6);
              if (o.hp <= 0) {
                spawnBurst(o.x, o.y, o.z, o.color, 26);
                AudioEngine.playExplosion();
                const pts = 95 * effectiveMult;
                game.bonusPoints += pts;
                game.kills++;
                addSilk(12);
                game.overdriveEnergy = Math.min(100, game.overdriveEnergy + 10 * capMult);
                advanceMission('kills', 1);
                spawnCallout(`DESTROYED +${pts}`, '#ff9900');
                if (Math.random() < 0.25) spawnPowerUp(o.x, o.z);
                despawn(o.mesh);
                obstacles.splice(i, 1);
              }
              despawn(b.mesh);
              return false;
            }
          }
          if (b.z < -155) { despawn(b.mesh); return false; }
          return true;
        });

        // 3-Phase Boss AI
        if (activeBoss) {
          const hpRatio = activeBoss.hp / activeBoss.maxHp;
          const newPhase = hpRatio < 0.32 ? 3 : (hpRatio < 0.66 ? 2 : 1);
          if (newPhase > activeBoss.phase) {
            activeBoss.phase = newPhase;
            dom.bossPhase.textContent = newPhase === 3 ? 'PHASE 3 — ABYSSAL' : `PHASE ${newPhase}`;
            AudioEngine.playBossAlarm();
            spawnCallout(newPhase === 3 ? 'BOSS ENRAGED: PHASE 3!' : 'BOSS PHASE 2!', '#ff2b55');
            if (newPhase === 2) spawnObstacle('strafer', -3.4, -75);
          }

          if (activeBoss.staggerTime > 0) {
            activeBoss.staggerTime -= dt;
            if (activeBoss.staggerTime <= 0) dom.bossBarWrap.classList.remove('staggered');
          } else {
            if (activeBoss.z < activeBoss.targetZ && activeBoss.mode === 'aim' && !activeBoss.arrived) activeBoss.z += 28 * dt;
            else if (activeBoss.kind === 'rammer') { activeBoss.arrived = true; updateRammer(activeBoss, dt, slowFactor); }
            else {
              activeBoss.arrived = true;
              activeBoss.x += activeBoss.vx * (1 + (activeBoss.phase - 1) * 0.25) * dt * slowFactor;
              if (activeBoss.x > TRACK_HALF_W - 2.8 || activeBoss.x < -TRACK_HALF_W + 2.8) activeBoss.vx *= -1;

              activeBoss.attackTimer -= dt * slowFactor;
              if (activeBoss.attackTimer <= 0) {
                if (activeBoss.kind === 'weaver') {
                  weaverWall(activeBoss);
                  activeBoss.attackTimer = Math.max(1.8, 3.0 - activeBoss.phase * 0.3);
                } else {
                  spawnBossVolley(activeBoss.x, activeBoss.z, activeBoss.phase);
                  activeBoss.attackTimer = Math.max(0.85, 2.0 - activeBoss.phase * 0.28 - activeBoss.tier * 0.14);
                }
              }

              if (activeBoss.phase >= 2 && activeBoss.kind === 'gunship') {
                activeBoss.laserTimer -= dt * slowFactor;
                if (activeBoss.laserTimer <= 0) {
                  spawnLaneLaser(game.playerX, activeBoss.phase === 3 ? 0.68 : 0.85, false);
                  if (activeBoss.phase === 3) spawnMeteor((Math.random() * 2 - 1) * (TRACK_HALF_W - 1.5));
                  activeBoss.laserTimer = activeBoss.phase === 3 ? 2.4 : 3.4;
                }
              }
            }
          }

          const bossY = activeBoss.staggerTime > 0 ? 1.7 : 2.8 + Math.sin(performance.now() * 0.004) * 0.35;
          activeBoss.mesh.position.set(activeBoss.x, bossY, activeBoss.z);
          activeBoss.core.rotation.y += (activeBoss.staggerTime > 0 ? 1 : 4) * dt;
          activeBoss.reactorRing.rotation.z -= 2.6 * dt;

          const hpPct = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100);
          dom.bossHpFill.style.width = `${hpPct.toFixed(1)}%`;
          dom.bossHpText.textContent = `${Math.ceil(hpPct)}%`;
          dom.bossStaggerFill.style.width = activeBoss.staggerTime > 0 ? '100%' : `${Math.round(activeBoss.stagger)}%`;

          if (activeBoss.hp <= 0) {
            spawnBurst(activeBoss.x, 2.8, activeBoss.z, 0xff2b55, 55);
            spawnBurst(activeBoss.x, 2.8, activeBoss.z, 0xffe600, 40);
            AudioEngine.playExplosion(); AudioEngine.playOverdrive();
            game.hitStop = 0.08; game.shake = 0.7;
            const bossPts = 1800 * effectiveMult;
            game.bonusPoints += bossPts;
            game.bossesDefeatedRun++; game.kills++; game.shield = true;
            game.masks = Math.min(game.maxMasks, game.masks + 1);
            renderMasksHUD();
            addSilk(50);
            game.overdriveEnergy = Math.min(100, game.overdriveEnergy + 45);
            save.bossKills++; persistSave();
            advanceMission('boss', 1);
            spawnCallout(`WARSHIP SLAIN +${bossPts}!`, '#ffe600');
            showToast('Boss Defeated! +1 Hull Cell, Shield & +50 Credits!');
            despawn(activeBoss.mesh); activeBoss = null;
            dom.bossBarWrap.classList.remove('active', 'staggered');
          }
        }

        // Damage / Mask Loss Handler (5-Mask system!)
        const pHalfW = 0.78, pMinY = game.playerY, pMaxY = game.playerY + 0.95, pHalfD = 0.95;

        const handlePlayerHit = () => {
          if (game.overdriveTime > 0 || game.dashTime > 0 || game.safeTime > 0) return false;
          // Cancel Silk Bind if interrupted!
          if (game.bindChannel > 0) {
            game.bindChannel = 0;
            spawnCallout('BIND INTERRUPTED!', '#ff2b55');
          }
          spawnBurst(game.playerX, game.playerY + 0.5, 0, 0xff2b55, 32);
          game.shake = 0.58; game.fxHitTimer = 0.35; game.combo = 1;

          if (game.shield) {
            game.shield = false;
            game.safeTime = 1.3 + matBonus * 0.4;
            AudioEngine.playShieldBreak();
            spawnCallout('SHIELD ABSORBED!', '#39ff14');
            return false;
          }

          game.masks--;
          renderMasksHUD();
          if (game.masks > 0) {
            game.safeTime = 1.55 + matBonus * 0.35;
            game.hitStop = 0.05;
            AudioEngine.playMaskCrack();
            spawnCallout(`HULL CELL LOST (${game.masks} LEFT)`, '#ff2b55');
            return false;
          }

          triggerGameOver();
          return true;
        };

        if (activeBoss && activeBoss.strike) {
          activeBoss.strike = false;
          handlePlayerHit();
          if (state !== 'playing') return;
        }

        // Telegraphed Lane Lasers
        laneLasers = laneLasers.filter((l) => {
          if (!l.firing) {
            if (l.trackPlayer && l.timer > 0.32) {
              l.x += (game.playerX - l.x) * Math.min(1, dt * 4.5);
              l.warnMesh.position.x = l.x;
              l.beamMesh.position.x = l.x;
            }
            l.warnMesh.material.opacity = 0.25 + Math.abs(Math.sin(performance.now() * 0.025)) * 0.45;
            l.timer -= dt * slowFactor;
            if (l.timer <= 0) {
              l.firing = true;
              l.warnMesh.visible = false;
              l.beamMesh.visible = true;
              AudioEngine.tone(180, 0.26, 'sawtooth', 0.1, 75);
              game.shake = Math.max(game.shake, 0.2);
            }
          } else {
            l.fireDur -= dt;
            if (!l.hitOnce && Math.abs(game.playerX - l.x) < 1.35 && game.playerY < 1.65) {
              if (game.parryTime > 0) {
                l.hitOnce = true;
                game.parries++; addSilk(35); game.hitStop = 0.055; game.fxParryTimer = 0.25;
                advanceMission('parries', 1);
                AudioEngine.playParryClang();
                spawnCallout('LASER PARRIED! +FLUX', '#ffffff');
              } else {
                l.hitOnce = true;
                handlePlayerHit();
              }
            }
            if (l.fireDur <= 0) {
              despawn(l.warnMesh); despawn(l.beamMesh);
              return false;
            }
          }
          return true;
        });

        // Enemy Boss Projectiles (Parryable -> Reflect back at Boss!)
        enemyBolts = enemyBolts.filter((b) => {
          b.z += b.vz * dt * slowFactor;
          b.x += b.vx * dt * slowFactor;
          b.mesh.position.set(b.x, b.y, b.z);
          const nearPlayer = Math.abs(b.x - game.playerX) < 1.45 && Math.abs(b.y - (game.playerY + 0.5)) < 1.25 && Math.abs(b.z) < 1.65;
          if (nearPlayer) {
            if (game.parryTime > 0) {
              // PERFECT PARRY REFLECTION!
              game.parries++;
              addSilk(35);
              game.combo = Math.min(5, game.combo + 1);
              game.maxCombo = Math.max(game.maxCombo, game.combo);
              game.comboTimer = 5.0;
              game.bonusPoints += 180 * effectiveMult;
              game.hitStop = 0.055;
              game.fxParryTimer = 0.26;
              game.shake = 0.24;
              advanceMission('parries', 1);
              AudioEngine.playParryClang();
              spawnBurst(b.x, b.y, b.z, 0xffffff, 18);
              spawnCallout('PERFECT PARRY!!', '#ffffff');

              // Launch reflected golden orb back at Boss!
              const refOrb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
              refOrb.position.set(game.playerX, game.playerY + 0.6, -1.2);
              scene.add(refOrb);
              projectiles.push({ mesh: refOrb, x: game.playerX, y: game.playerY + 0.6, z: -1.2, dmg: 14, reflected: true });
              despawn(b.mesh);
              return false;
            }
            if (Math.abs(b.x - game.playerX) < 1.05 && Math.abs(b.z) < 1.1) {
              handlePlayerHit();
              despawn(b.mesh);
              return false;
            }
          }
          if (b.z > DESPAWN_Z) { despawn(b.mesh); return false; }
          return true;
        });

        // Meteors
        meteors = meteors.filter((m) => {
          m.z += worldSpeed * dt * 0.55;
          m.reticle.position.z = m.z; m.reticle.rotation.z += 4 * dt;
          if (!m.landed) {
            m.y -= 26 * dt * slowFactor;
            if (m.y <= 1.05) { m.y = 1.05; m.landed = true; spawnBurst(m.x, 0.4, m.z, 0xff4500, 14); despawn(m.reticle); }
          }
          m.mesh.position.set(m.x, m.y, m.z); m.mesh.rotation.x += 2.6 * dt; m.mesh.rotation.y += 1.8 * dt;
          if (Math.abs(m.x - game.playerX) < 1.42 && Math.abs(m.y - (game.playerY + 0.5)) < 1.25 && Math.abs(m.z) < 1.42) {
            if (game.overdriveTime > 0 || game.dashTime > 0) { spawnBurst(m.x, m.y, m.z, 0xffd700, 20); game.bonusPoints += 80 * effectiveMult; }
            else handlePlayerHit();
            despawn(m.mesh); despawn(m.reticle); return false;
          }
          if (m.z > DESPAWN_Z) { despawn(m.mesh); despawn(m.reticle); return false; }
          return true;
        });

        // Track Features
        trackFeatures = trackFeatures.filter((f) => {
          f.z += worldSpeed * dt; f.mesh.position.z = f.z;
          if (f.type === 'ring') f.mesh.rotation.z += 2.0 * dt;
          if (!f.used && Math.abs(f.z) < 1.9 && Math.abs(f.x - game.playerX) < 1.9) {
            if (f.type === 'ramp' && game.playerY < 1.2) {
              f.used = true; game.vy = 17.5; game.onGround = false; game.jumpsLeft = 1;
              game.bonusPoints += 60 * effectiveMult; AudioEngine.playRamp(); spawnCallout('MEGA LAUNCH!', '#00e5ff');
            } else if (f.type === 'boost' && game.playerY < 0.7) {
              f.used = true; game.boostPadTime = 1.6; game.dashEnergy = Math.min(100, game.dashEnergy + 28);
              game.bonusPoints += 50 * effectiveMult; AudioEngine.playBoost(); spawnCallout('TURBO PAD!', '#39ff14');
            } else if (f.type === 'ring' && Math.abs((game.playerY + 0.5) - f.y) < 1.8) {
              f.used = true; game.ringsPassed++; addSilk(18);
              const pts = 150 * effectiveMult; game.bonusPoints += pts;
              game.overdriveEnergy = Math.min(100, game.overdriveEnergy + 25 * capMult);
              advanceMission('rings', 1); AudioEngine.playRing(); spawnBurst(f.x, f.y, f.z, 0xffe600, 18); spawnCallout(`WARP RING +${pts}`, '#ffe600');
              despawn(f.mesh); return false;
            }
          }
          if (f.z > DESPAWN_Z) { despawn(f.mesh); return false; }
          return true;
        });

        // Obstacles
        obstacles = obstacles.filter((o) => {
          o.z += worldSpeed * dt;
          if (o.vx !== 0) {
            o.x += o.vx * dt * slowFactor;
            if (o.x > TRACK_HALF_W - o.w / 2 - 0.3 || o.x < -TRACK_HALF_W + o.w / 2 + 0.3) o.vx *= -1;
          }
          if (o.kind === 'spinner') o.mesh.rotation.z += 2.6 * dt * slowFactor;
          o.mesh.position.set(o.x, o.y, o.z);

          const overlapX = Math.abs(game.playerX - o.x) < (pHalfW + o.w / 2);
          const overlapY = pMaxY > (o.y - o.h / 2) && pMinY < (o.y + o.h / 2);
          const overlapZ = Math.abs(0 - o.z) < (pHalfD + o.d / 2);

          if (overlapX && overlapY && overlapZ) {
            if (game.parryTime > 0 && o.destructible) {
              // Parry-shatter drones/crates!
              game.parries++; addSilk(35); game.hitStop = 0.055; game.fxParryTimer = 0.25;
              game.kills++; game.bonusPoints += 160 * effectiveMult;
              advanceMission('parries', 1); advanceMission('kills', 1);
              AudioEngine.playParryClang(); spawnBurst(o.x, o.y, o.z, 0xffffff, 26);
              spawnCallout('PARRY SHATTER!', '#ffffff');
              despawn(o.mesh); return false;
            }
            if (game.dashTime > 0 || game.overdriveTime > 0) {
              spawnBurst(o.x, o.y, o.z, 0x00f0ff, 22); game.bonusPoints += 70 * effectiveMult; game.kills++;
              AudioEngine.playExplosion(); despawn(o.mesh); return false;
            }
            handlePlayerHit();
            despawn(o.mesh); return false;
          }

          if (!o.grazed && o.z > 0.6 && o.z < 3.5) {
            const dx = Math.abs(game.playerX - o.x) - (pHalfW + o.w / 2);
            const dy = Math.max(0, (o.y - o.h / 2) - pMaxY, pMinY - (o.y + o.h / 2));
            if (dx < 1.2 && dy < 1.2) {
              o.grazed = true; game.grazes++; addSilk(14);
              game.combo = Math.min(5, game.combo + 1); game.maxCombo = Math.max(game.maxCombo, game.combo);
              game.comboTimer = 4.6;
              const pts = 45 * effectiveMult; game.bonusPoints += pts;
              game.dashEnergy = Math.min(100, game.dashEnergy + 14 * capMult);
              game.overdriveEnergy = Math.min(100, game.overdriveEnergy + 12 * capMult);
              game.shake = Math.max(game.shake, 0.12);
              advanceMission('grazes', 1); AudioEngine.playNearMiss(game.combo); spawnCallout(`NEAR MISS +${pts}`, '#ffe600');
            }
          }
          if (o.z > DESPAWN_Z) { despawn(o.mesh); return false; }
          return true;
        });

        // Power-ups
        powerUps = powerUps.filter((p) => {
          p.z += worldSpeed * dt * 0.85;
          p.mesh.position.set(p.x, p.y + Math.sin(performance.now() * 0.005 + p.x) * 0.18, p.z);
          p.mesh.rotation.y += 2.2 * dt;
          if (Math.abs(game.playerX - p.x) < 1.5 && Math.abs((game.playerY + 0.5) - p.y) < 1.5 && Math.abs(p.z) < 1.5) {
            spawnBurst(p.x, p.y, p.z, p.color, 20);
            if (p.type === 'shield') { game.shield = true; AudioEngine.playPowerUp('shield'); spawnCallout('SHIELD ONLINE', '#39ff14'); }
            else if (p.type === 'slow') { game.slowTime = 6.0 + matBonus; AudioEngine.playPowerUp('slow'); spawnCallout('TIME WARP!', '#ffe600'); }
            else if (p.type === 'magnet') { game.magnetTime = 8.5 + matBonus; AudioEngine.playPowerUp('magnet'); spawnCallout('SHARD MAGNET', '#b84dff'); }
            else if (p.type === 'emp') triggerEMP();
            despawn(p.mesh); return false;
          }
          if (p.z > DESPAWN_Z) { despawn(p.mesh); return false; }
          return true;
        });

        // Shards
        const magnetRange = (game.magnetTime > 0 || game.overdriveTime > 0) ? 13 : (ship.id === 'aegis' ? 3.8 : 1.8);
        shards = shards.filter((s) => {
          s.z += worldSpeed * dt * 0.92;
          const dx = game.playerX - s.x, dy = (game.playerY + 0.5) - s.y, dz = 0 - s.z;
          const dist = Math.hypot(dx, dy, dz);
          if (dist < magnetRange && s.z < 2) {
            const pull = (game.magnetTime > 0 || game.overdriveTime > 0 ? 32 : 14) * dt;
            s.x += (dx / Math.max(0.1, dist)) * pull; s.y += (dy / Math.max(0.1, dist)) * pull;
          }
          s.mesh.position.set(s.x, s.y, s.z); s.mesh.rotation.y += 3.5 * dt;
          if (dist < 1.4) {
            game.shardsCollected++; addSilk(4);
            game.bonusPoints += 15 * effectiveMult;
            game.dashEnergy = Math.min(100, game.dashEnergy + 6 * capMult);
            game.overdriveEnergy = Math.min(100, game.overdriveEnergy + 4.5 * capMult);
            advanceMission('shards', 1); AudioEngine.playShard(game.combo); spawnBurst(s.x, s.y, s.z, 0xffe600, 6);
            despawn(s.mesh); return false;
          }
          if (s.z > DESPAWN_Z) { despawn(s.mesh); return false; }
          return true;
        });

        // Camera Rig
        const targetFov = game.dashTime > 0 ? 84 : (game.overdriveTime > 0 ? 76 : (game.slowTime > 0 ? 58 : 66 + Math.min(game.level, 8) * 1.1));
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
        camera.updateProjectionMatrix();

        const camPreset = CAM_MODES[camModeIndex];
        let cx = game.playerX * 0.56, cy = 3.9 + game.playerY * 0.45, cz = 7.8, lookY = 1.0 + game.playerY * 0.35, lookZ = -18;
        if (camPreset === 'COCKPIT') { cx = game.playerX; cy = 1.25 + game.playerY; cz = 0.25; lookY = 0.9 + game.playerY; lookZ = -26; }
        else if (camPreset === 'TACTICAL') { cx = game.playerX * 0.3; cy = 9.0; cz = 11.4; lookY = 0.4; lookZ = -16; }
        else if (camPreset === 'CINEMATIC') { cx = game.playerX * 0.85 + Math.sin(game.time * 0.7) * 1.2; cy = 2.5 + game.playerY * 0.5; cz = 6.2; lookY = 1.3; lookZ = -22; }

        if (game.shake > 0) { cx += (Math.random() - 0.5) * game.shake; cy += (Math.random() - 0.5) * game.shake; }
        camera.position.x += (cx - camera.position.x) * Math.min(1, dt * 10);
        camera.position.y += (cy - camera.position.y) * Math.min(1, dt * 10);
        camera.position.z += (cz - camera.position.z) * Math.min(1, dt * 10);
        camera.lookAt(game.playerX * 0.35, lookY, lookZ);

        dom.fxOverlay.className = '';
        if (game.fxParryTimer > 0) dom.fxOverlay.classList.add('parry-fx');
        else if (game.fxEmpTimer > 0) dom.fxOverlay.classList.add('emp-fx');
        else if (game.fxHitTimer > 0) dom.fxOverlay.classList.add('hit-fx');
        else if (game.bindChannel > 0) dom.fxOverlay.classList.add('bind-fx');
        else if (game.overdriveTime > 0) dom.fxOverlay.classList.add('overdrive-fx');
        else if (game.dashTime > 0) dom.fxOverlay.classList.add('dash-fx');
        else if (game.slowTime > 0) dom.fxOverlay.classList.add('slow-mo');
        else if (activeBoss) dom.fxOverlay.classList.add('boss-warn');

        updateHUD(worldSpeed);
      }

      function updateHUD(worldSpeed = 35) {
        const sc = currentScore();
        const effectiveMult = game.combo * (game.overdriveTime > 0 ? 2 : 1);
        dom.hudScore.textContent = sc.toLocaleString();
        dom.hudBest.textContent = Math.max(save.best, sc).toLocaleString();
        dom.hudShards.textContent = String(game.shardsCollected);
        dom.hudKills.textContent = String(game.kills);
        dom.hudParries.textContent = String(game.parries);

        dom.hudCombo.textContent = `x${effectiveMult}`;
        dom.hudCombo.classList.toggle('active', effectiveMult > 1);
        dom.hudCombo.classList.toggle('overdrive', game.overdriveTime > 0);

        dom.hudLevel.textContent = `SECTOR ${game.level}`;
        dom.hudLevelBar.style.width = `${(((game.time % 20) / 20) * 100).toFixed(1)}%`;

        dom.chipShield.classList.toggle('active', game.shield);
        dom.chipSlow.classList.toggle('active', game.slowTime > 0);
        if (game.slowTime > 0) dom.chipSlow.textContent = `SLOW ${game.slowTime.toFixed(1)}s`;
        dom.chipMagnet.classList.toggle('active', game.magnetTime > 0);
        if (game.magnetTime > 0) dom.chipMagnet.textContent = `MAGNET ${game.magnetTime.toFixed(1)}s`;
        dom.chipOverdrive.classList.toggle('active', game.overdriveTime > 0);
        if (game.overdriveTime > 0) dom.chipOverdrive.textContent = `OVERDRIVE ${game.overdriveTime.toFixed(1)}s`;

        dom.hudSpeed.textContent = `${Math.round(worldSpeed * 7.2)} KM/H`;

        dom.hudSilkBar.style.width = `${Math.round(game.silk)}%`;
        dom.hudSilkLabel.textContent = `${Math.round(game.silk)} / ${game.maxSilk}`;

        const cBind = silkCost(50), cLance = silkCost(40), cNova = silkCost(55);
        dom.artBind.textContent = `[H] REPAIR ${cBind}`;
        dom.artLance.textContent = `[1] LANCE ${cLance}`;
        dom.artNova.textContent = `[2] NOVA ${cNova}`;
        dom.artBind.classList.toggle('ready', game.silk >= cBind && game.masks < game.maxMasks);
        dom.artLance.classList.toggle('ready', game.silk >= cLance);
        dom.artNova.classList.toggle('ready', game.silk >= cNova);

        dom.hudDashBar.style.width = `${Math.round(game.dashEnergy)}%`;
        const dashReady = game.dashEnergy >= 45;
        dom.hudDashBar.classList.toggle('ready', dashReady);
        dom.hudDashLabel.textContent = game.dashTime > 0 ? 'ACTIVE' : (dashReady ? 'READY (SHIFT)' : `${Math.round(game.dashEnergy)}%`);

        dom.hudOdBar.style.width = `${Math.round(game.overdriveEnergy)}%`;
        const odReady = game.overdriveEnergy >= 100;
        dom.hudOdBar.classList.toggle('ready', odReady);
        dom.hudOdLabel.textContent = game.overdriveTime > 0 ? 'GOD MODE!' : (odReady ? 'PRESS E!' : `${Math.round(game.overdriveEnergy)}%`);
      }

      // ---------- Screen Transitions ----------
      function startRun() {
        AudioEngine.init(); AudioEngine.playStart();
        resetRun();
        state = 'playing';
        dom.menuScreen.classList.remove('visible');
        dom.pauseScreen.classList.remove('visible');
        dom.gameoverScreen.classList.remove('visible');
        dom.hud.classList.add('visible');
      }

      function pauseRun() { if (state !== 'playing') return; state = 'paused'; dom.pauseScreen.classList.add('visible'); }
      function resumeRun() { if (state !== 'paused') return; state = 'playing'; dom.pauseScreen.classList.remove('visible'); }

      function showMenu() {
        state = 'menu';
        dom.hud.classList.remove('visible');
        dom.pauseScreen.classList.remove('visible');
        dom.gameoverScreen.classList.remove('visible');
        dom.menuScreen.classList.add('visible');
        dom.fxOverlay.className = '';
        renderMenuUI();
      }

      function triggerGameOver() {
        state = 'gameover'; overAt = performance.now();
        AudioEngine.playGameOver();

        const finalScore = currentScore();
        const isNewBest = finalScore > save.best;
        if (isNewBest) save.best = finalScore;

        const econMult = (1 + (save.upgrades.economy - 1) * 0.2) * (save.steelSoul ? 2.0 : 1.0);
        const baseCredits = Math.max(15, Math.floor(finalScore / 15) + game.shardsCollected * 2 + game.kills * 4 + game.parries * 8 + game.bossesDefeatedRun * 50);
        const earnedCredits = Math.round(baseCredits * econMult) + game.missionBonusCredits;
        save.credits += earnedCredits;
        persistSave();

        dom.goNewBest.classList.toggle('visible', isNewBest);
        dom.goScore.textContent = finalScore.toLocaleString();
        dom.goBest.textContent = save.best.toLocaleString();
        dom.goLevel.textContent = String(game.level);
        dom.goKills.textContent = String(game.kills);
        dom.goShards.textContent = String(game.shardsCollected);
        dom.goGraze.textContent = `${game.parries} / x${game.maxCombo}`;
        dom.goCredits.textContent = `+${earnedCredits}`;

        dom.hud.classList.remove('visible');
        dom.gameoverScreen.classList.add('visible');
      }

      // ---------- Menu, Hangar, Crests & Tech Lab UI ----------
      function renderMenuUI() {
        dom.menuBest.textContent = save.best.toLocaleString();
        dom.menuBosses.textContent = String(save.bossKills);
        dom.menuCrest.textContent = getActiveCrest().name.replace("'s Crest", '');
        dom.menuCredits.textContent = save.credits.toLocaleString();
        dom.hangarCredits.textContent = save.credits.toLocaleString();
        dom.upgradeCredits.textContent = save.credits.toLocaleString();
        dom.hangarActive.textContent = getActiveShip().name;

        dom.btnSteelsoul.classList.toggle('on', save.steelSoul);
        dom.steelsoulBadge.textContent = save.steelSoul ? 'ACTIVE (2x)' : 'OFF';
        dom.steelsoulBadge.className = 'ship-action ' + (save.steelSoul ? 'equipped' : 'locked');

        document.querySelectorAll('.mode-btn').forEach((btn) => {
          btn.classList.toggle('selected', btn.dataset.mode === save.mode);
        });

        // Crests
        dom.crestGrid.innerHTML = '';
        CRESTS.forEach((cr) => {
          const card = document.createElement('div');
          card.className = 'crest-card' + (save.crestId === cr.id ? ' selected' : '');
          card.innerHTML = `<h5>${cr.name}</h5><p>${cr.desc}</p>`;
          card.addEventListener('click', () => {
            save.crestId = cr.id;
            persistSave();
            buildShipMesh(getActiveShip());
            renderMenuUI();
            showToast(`Equipped ${cr.name}`);
          });
          dom.crestGrid.appendChild(card);
        });

        // Ships
        dom.shipList.innerHTML = '';
        SHIPS.forEach((ship) => {
          const unlocked = save.unlocked.includes(ship.id);
          const equipped = save.shipId === ship.id;
          const card = document.createElement('div');
          card.className = 'ship-card' + (equipped ? ' selected' : '');
          const badgeClass = equipped ? 'equipped' : (unlocked ? '' : 'locked');
          const badgeText = equipped ? 'EQUIPPED' : (unlocked ? 'SELECT' : `UNLOCK ${ship.cost} CR`);

          card.innerHTML = `
            <div class="ship-info">
              <h4 style="color:#${ship.color.toString(16).padStart(6, '0')}">${ship.name}</h4>
              <p>${ship.desc}</p>
            </div>
            <div class="ship-action ${badgeClass}">${badgeText}</div>
          `;
          card.addEventListener('click', () => {
            AudioEngine.init();
            if (unlocked) {
              save.shipId = ship.id; persistSave(); buildShipMesh(ship); renderMenuUI(); showToast(`Equipped ${ship.name}`);
            } else if (save.credits >= ship.cost) {
              save.credits -= ship.cost; save.unlocked.push(ship.id); save.shipId = ship.id; persistSave();
              buildShipMesh(ship); AudioEngine.playPowerUp('unlock'); renderMenuUI(); showToast(`Unlocked & Equipped ${ship.name}!`);
            } else showToast(`Need ${ship.cost - save.credits} more credits!`);
          });
          dom.shipList.appendChild(card);
        });

        // Upgrades
        dom.upgradeList.innerHTML = '';
        UPGRADES.forEach((up) => {
          const lvl = save.upgrades[up.id] || 1;
          const isMax = lvl >= 5;
          const cost = up.baseCost * lvl;
          const card = document.createElement('div');
          card.className = 'upgrade-card';
          let pipsHtml = '';
          for (let i = 1; i <= 5; i++) pipsHtml += `<span class="pip ${i <= lvl ? 'on' : ''}"></span>`;

          card.innerHTML = `
            <div class="upgrade-info">
              <h4>${up.name} <span style="color:#00e5ff;font-size:11px;">LV ${lvl}/5</span></h4>
              <p>${up.desc}</p>
              <div class="pips">${pipsHtml}</div>
            </div>
            <div class="ship-action ${isMax ? 'maxed' : 'locked'}">${isMax ? 'MAXED' : `UPGRADE ${cost} CR`}</div>
          `;
          card.addEventListener('click', () => {
            AudioEngine.init();
            if (isMax) { showToast(`${up.name} is already maxed!`); return; }
            if (save.credits >= cost) {
              save.credits -= cost; save.upgrades[up.id] = lvl + 1; persistSave();
              AudioEngine.playPowerUp('upgrade'); renderMenuUI(); showToast(`${up.name} upgraded to Lv ${lvl + 1}!`);
            } else showToast(`Need ${cost - save.credits} more credits!`);
          });
          dom.upgradeList.appendChild(card);
        });
      }

      // ---------- Event Listeners ----------
      function bindUI() {
        document.querySelectorAll('.tab-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById('pane-' + btn.dataset.tab).classList.add('active');
          });
        });

        document.querySelectorAll('.mode-btn').forEach((btn) => {
          btn.addEventListener('click', () => { save.mode = btn.dataset.mode; persistSave(); renderMenuUI(); });
        });

        dom.btnSteelsoul.addEventListener('click', () => {
          save.steelSoul = !save.steelSoul;
          persistSave();
          renderMenuUI();
          showToast(save.steelSoul ? 'IRONCLAD ENABLED — 1 HULL CELL, 2x REWARDS!' : 'Ironclad Disabled (5 Hull Cells)');
        });

        document.getElementById('btn-start').addEventListener('click', startRun);
        document.getElementById('btn-retry').addEventListener('click', startRun);
        document.getElementById('btn-resume').addEventListener('click', resumeRun);
        document.getElementById('btn-restart-pause').addEventListener('click', startRun);
        document.getElementById('btn-quit-menu').addEventListener('click', showMenu);
        document.getElementById('btn-go-hangar').addEventListener('click', showMenu);

        dom.artBind.addEventListener('click', triggerBindHeal);
        dom.artLance.addEventListener('click', triggerNeedleLance);
        dom.artNova.addEventListener('click', triggerStasisNova);

        dom.btnAutofire.addEventListener('click', () => {
          autoFire = !autoFire;
          dom.btnAutofire.classList.toggle('active-toggle', autoFire);
          dom.btnAutofire.textContent = autoFire ? 'AUTO-FIRE: ON' : 'AUTO-FIRE: OFF';
        });

        dom.btnCam.addEventListener('click', () => {
          camModeIndex = (camModeIndex + 1) % CAM_MODES.length;
          dom.btnCam.textContent = `CAM: ${CAM_MODES[camModeIndex]}`;
          showToast(`Camera: ${CAM_MODES[camModeIndex]}`);
        });

        dom.btnMusic.addEventListener('click', () => {
          AudioEngine.init();
          AudioEngine.musicEnabled = !AudioEngine.musicEnabled;
          dom.btnMusic.classList.toggle('muted', !AudioEngine.musicEnabled);
          dom.btnMusic.textContent = AudioEngine.musicEnabled ? 'MUSIC' : 'MUSIC OFF';
        });

        dom.btnSfx.addEventListener('click', () => {
          AudioEngine.init();
          AudioEngine.sfxEnabled = !AudioEngine.sfxEnabled;
          dom.btnSfx.classList.toggle('muted', !AudioEngine.sfxEnabled);
          dom.btnSfx.textContent = AudioEngine.sfxEnabled ? 'SFX' : 'SFX OFF';
        });

        dom.btnPause.addEventListener('click', () => { if (state === 'playing') pauseRun(); else if (state === 'paused') resumeRun(); });

        dom.container.addEventListener('contextmenu', (e) => e.preventDefault());
        dom.container.addEventListener('pointerdown', (e) => {
          if (state !== 'playing') return;
          if (e.button === 2) { triggerParry(); }
          else if (e.button === 0) { mouseFiring = true; fireWeapons(false); }
        });
        window.addEventListener('pointerup', () => { mouseFiring = false; });

        window.addEventListener('keydown', (e) => {
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
          keys[e.code] = true;

          if (e.code === 'Enter' && !e.repeat) {
            if (state === 'menu') startRun();
            else if (state === 'gameover' && performance.now() - overAt > 450) startRun();
          }
          if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
            if (state === 'playing') pauseRun(); else if (state === 'paused') resumeRun();
          }
          if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !e.repeat) triggerJump();
          if ((e.code === 'KeyS' || e.code === 'ArrowDown') && !e.repeat) triggerPogoVault();
          if (e.code === 'KeyX' && !e.repeat) triggerParry();
          if ((e.code === 'KeyJ' || e.code === 'KeyZ') && !e.repeat) triggerSlash();
          if (e.code === 'KeyH' && !e.repeat) triggerBindHeal();
          if (e.code === 'Digit1' && !e.repeat) triggerNeedleLance();
          if (e.code === 'Digit2' && !e.repeat) triggerStasisNova();
          if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyB') && !e.repeat) triggerDash();
          if ((e.code === 'KeyE' || e.code === 'KeyQ') && !e.repeat) triggerOverdrive();
          if (e.code === 'KeyR' && !e.repeat) dom.btnAutofire.click();
          if (e.code === 'KeyC' && !e.repeat && state === 'playing') dom.btnCam.click();
          if (e.code === 'KeyM' && !e.repeat) dom.btnMusic.click();
        });

        window.addEventListener('keyup', (e) => {
          keys[e.code] = false;
          if (['Space', 'KeyW', 'ArrowUp'].includes(e.code) && game.vy > 7 && game.vy < 13) game.vy = 7;
        });
        window.addEventListener('blur', () => {
          for (const k in keys) keys[k] = false;
          touchInput.left = touchInput.right = touchInput.fire = false;
          mouseFiring = false;
          if (state === 'playing') pauseRun();
        });

        const bindHold = (id, key) => {
          const el = document.getElementById(id);
          const down = (e) => { e.preventDefault(); touchInput[key] = true; el.classList.add('pressed'); };
          const up = (e) => { e.preventDefault(); touchInput[key] = false; el.classList.remove('pressed'); };
          el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up);
          el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
        };

        bindHold('touch-left', 'left');
        bindHold('touch-right', 'right');
        bindHold('touch-fire', 'fire');

        document.getElementById('touch-slash').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerSlash(); });
        document.getElementById('touch-parry').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerParry(); });
        document.getElementById('touch-pogo').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerPogoVault(); });
        document.getElementById('touch-jump').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerJump(); });
        document.getElementById('touch-dash').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerDash(); });
        document.getElementById('touch-od').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerOverdrive(); });

        window.addEventListener('resize', () => {
          if (!renderer || !camera) return;
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
          renderer.render(scene, camera);
        });
      }

      // ---------- Animation Loop (crash-guarded + adaptive quality) ----------
      let lastTime = 0, rafId = null;
      let fpsAccum = 0, fpsFrames = 0, qualityStep = 0;

      function applyQualityStep() {
        qualityStep++;
        if (qualityStep === 1 && renderer) {
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
        } else if (qualityStep === 2 && renderer) {
          renderer.setPixelRatio(1);
        } else if (qualityStep >= 3 && renderer) {
          renderer.shadowMap.enabled = false;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.8));
        }
      }

      function animate(now) {
        rafId = requestAnimationFrame(animate);
        const rawDt = (now - lastTime) / 1000;
        const dt = Math.min(Math.max(rawDt, 0), 0.05);
        lastTime = now;

        // Adaptive quality: if sustained low FPS, shed pixel ratio / shadows
        if (state === 'playing' && dt > 0) {
          fpsAccum += dt; fpsFrames++;
          if (fpsAccum >= 2) {
            const avgFps = fpsFrames / fpsAccum;
            if (avgFps < 36 && qualityStep < 3) applyQualityStep();
            fpsAccum = 0; fpsFrames = 0;
          }
        }

        try {
          update(dt);
          renderer.render(scene, camera);
        } catch (err) {
          // Never let one bad frame kill the render loop (frozen screen)
          if (!animate._errCount) animate._errCount = 0;
          animate._errCount++;
          if (animate._errCount < 4) console.error('Frame error suppressed:', err);
          if (animate._errCount > 60) { cancelAnimationFrame(rafId); showToast('A critical error occurred. Please reload.'); }
        }
      }

      function guardContext() {
        renderer.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          showToast('Graphics context lost — attempting recovery...');
        }, false);
        renderer.domElement.addEventListener('webglcontextrestored', () => {
          showToast('Recovered! Resuming...');
        }, false);
      }

      window.onload = function () {
        if (typeof THREE === 'undefined') {
          dom.container.innerHTML = '<div style="color:#fff;padding:24px;text-align:center;">3D engine failed to load. Please check your connection and reload.</div>';
          return;
        }
        initThree();
        guardContext();
        bindUI();
        renderMenuUI();
        document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') pauseRun(); });
        if (rafId) cancelAnimationFrame(rafId);
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      };
    })();
