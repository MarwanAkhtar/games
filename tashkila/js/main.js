// Boot, settings, the frame loop and the way from one screen to the next.
import './gfx.js'; // before any material is made
import { View, QUALITY } from './view.js?v=b5eb79ff';
import { Stadium, skyReady } from './stadium.js?v=b5eb79ff';
import { loadPeople, loadHeads, preload, setAniso } from './people.js?v=b5eb79ff';
import { loadMoves } from './moves.js?v=b5eb79ff';
import { preloadKit } from './kit.js?v=b5eb79ff';
import { attach } from './portrait.js?v=b5eb79ff';
import { Sound } from './audio.js?v=b5eb79ff';
import { Show } from './play/show.js?v=b5eb79ff';
import { Lobby } from './play/lobby.js?v=b5eb79ff';
import { MatchDay } from './play/matchday.js?v=b5eb79ff';
import { Input } from './play/input.js?v=b5eb79ff';
import { Career } from './club/career.js?v=b5eb79ff';
import { CLUBS, DIFF, STYLES, club, kitFor, strength, bestXI } from './club/data.js?v=b5eb79ff';
import { siteHTML } from './ui/site.js?v=b5eb79ff';
import { Hub } from './ui/hub.js?v=b5eb79ff';
import { Create, Quick, Draft, LEN, MOOD, clubSide, skyOf } from './ui/modes.js?v=b5eb79ff';
import { crestURL } from './crest.js?v=b5eb79ff';
import { $, esc, modal, toast, dye, IC } from './ui/kit.js?v=b5eb79ff';

const OK = 'tashkila.opt', q = new URLSearchParams(location.search);
class App {
  constructor() {
    this.ui = $('#ui'); this.opt = { diff: 'mid', half: 180, mood: 'auto', snd: true, cam: 'tv', q: null }; try { Object.assign(this.opt, JSON.parse(localStorage.getItem(OK)) || {}); } catch (e) { } if (!this.opt.v) { this.opt.v = 2; this.opt.mood = 'auto'; } this.mode = 'boot'; this.career = Career.load(); if (this.career) this.career.diff = this.opt.diff; this.sound = new Sound(); this.sound.on = this.opt.snd !== false; this.home(); this.ready = this.boot(); addEventListener('pointerdown', () => this.sound.start(), { capture: true }); addEventListener('keydown', () => this.sound.start(), { capture: true });
  }
  setOpt(k, v) { this.opt[k] = v; try { localStorage.setItem(OK, JSON.stringify(this.opt)); } catch (e) { } if (k === 'snd') this.sound.mute(!v); if (k === 'diff' && this.career) { this.career.diff = v; this.career.save(); } }
  quality() { const f = q.get('q') || (this.opt.q !== 'auto' && this.opt.q) || this.opt.autoQ; if (QUALITY[f]) return f; const m = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches; let soft = false; try { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); soft = e && /swiftshader|llvmpipe|software/i.test(g.getParameter(e.UNMASKED_RENDERER_WEBGL)); g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { } return soft ? 'low' : m ? 'mid' : 'high'; }
  // the pieces that share a mood, what the reflection leaves out, and who moves fast enough to blur
  wire() { const v = this.view, st = this.stadium, s = this.show, fx = s.fx, c = new v.fx.tint.constructor(); st.onMood = (m, name) => { v.haze = m.haze; v.shaft = m.shaft; v.glare = { day: 2, dusk: 1.5, cloud: 1.3 }[name] || 1; v.bank = c.set(m.L.at(-1).c); v.cut = true; s.mood(m); this.sound.rain(this.mode === 'boot' ? 0 : m.rain); }; v.fx.vig = .36; v.mirHide = [st.pitch, st.blades?.mesh, s.blobs, fx.bits, fx.splash, fx.motes, s.ring, s.ring2, s.arrow, s.aim]; v.actors = () => s.all; v.rigid = () => [s.ballM]; }
  async boot() {
    let n = 0; const total = 34, step = () => { n++; const b = $('#bootbar'); if (b) b.style.transform = `scaleX(${Math.min(1, n / total)})`; }; try {
      await Promise.all([document.fonts.load('800 40px Alexandria', 'سالم').then(step), document.fonts.load('40px Anton', '10').then(step), loadPeople().then(step).then(() => loadMoves()).then(step), preload().then(step), this.sound.load(step)]); preloadKit(); this.view = new View($('#c'), this.quality()); setAniso(this.view.q.low ? 4 : 8); attach(this.view.r); await loadHeads([10, 4, 0, 25, 14, 1, 2, 9], step); this.stadium = new Stadium(this.view.scene, this.view.q); this.show = new Show(this.view, this.stadium, this.sound); this.wire(); await skyReady('night'); this.stadium.setMood('night', this.view.r); this.mood = 'night'; this.input = new Input(document.body); this.lobby = new Lobby(this); this.day = new MatchDay(this); this.hub = new Hub(this); this.create = new Create(this); this.quick = new Quick(this); this.draft = new Draft(this); this.mode = 'ui'; if (this.at === 'home') await this.openLobby(); this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); document.body.classList.add('ready'); this.stadium.warm?.(); loadHeads([3, 5, 6, 7, 8, 11, 13, 16, 17, 18, 19, 20, 21, 22, 23, 24]).catch(() => { });
    } catch (e) { console.error(e); this.fail(e); throw e; }
  }
  fail(e) { const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (_) { return false; } })(); const d = $('#boot'); d.hidden = false; d.innerHTML = `<div class="bootin"><h2>ما قدرنا نفتح الملعب</h2><p>${gl ? 'تأكد من الاتصال وحدّث الصفحة.' : 'متصفحك ما يدعم الرسم ثلاثي الأبعاد (WebGL2). جرّب متصفح أحدث.'}</p><button class="btn go" onclick="location.reload()">حدّث الصفحة</button></div>`; void e; }
  async openLobby() { const c = this.career; const kit = c ? kitFor(c.club) : kitFor(club('falcons')); const L = c ? c.lineup.filter(p => p && p.pos !== 'GK').slice(-5).reverse() : null; const names = L ? L.map(p => p.sh) : ['سالم', 'ماجد', 'نواف', 'هتان', 'راكان']; names.club = c ? c.club.n : 'الصقور'; await this.lobby.open(kit, L && L.length === 5 ? L.map(p => p.look.h) : undefined, names); if (this.at !== 'home' && !(this.at === 'create')) this.lobby.close(); }
  // waits for the 3D part when somebody is quicker than the download
  async need() { if (this.mode !== 'boot') return; const d = $('#boot'); d.hidden = false; await this.ready; d.hidden = true; }
  page(el) { this.ui.innerHTML = ''; this.ui.append(el); el.classList.add('pg'); this.at = el.classList[0]; }
  home() {
    this.at = 'home'; const c = this.career; dye(c ? c.club.kit : club('falcons').kit); this.ui.innerHTML = siteHTML({ c, sound: this.opt.snd !== false }); const h = this.ui.firstElementChild, nav = $('.nav', h); h.addEventListener('scroll', () => { nav.classList.toggle('on', h.scrollTop > innerHeight * .55); this.hid = h.scrollTop > innerHeight * 1.05; }, { passive: true }); this.hid = false; h.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) return g.dataset.go === 'top' ? h.scrollTo({ top: 0, behavior: 'smooth' }) : $('#' + g.dataset.go).scrollIntoView({ behavior: 'smooth' }); const b = e.target.closest('[data-club]'); if (b) return this.clubCard(b.dataset.club); const a = e.target.closest('[data-a]')?.dataset.a; if (a) this.go(a, e.target.closest('[data-a]')); }); if (this.mode !== 'boot') this.openLobby();
  }
  async go(a, el) {
    if (a === 'snd') { const on = this.opt.snd === false; this.setOpt('snd', on); el.innerHTML = on ? IC.snd : IC.mute; return; } if (a === 'set') return this.settings(); await this.need(); this.sound.level('amb', .16); if (a === 'start') return this.career ? this.hub.open() : $('#modes') ? $('#modes').scrollIntoView({ behavior: 'smooth' }) : this.create.open(); if (a === 'career') return this.career ? this.hub.open('match') : this.create.open(); if (a === 'quick') return this.quick.open(); if (a === 'draft') return this.draft.open();
  }
  clubCard(id, c) { if (id === 'me') return; const k = club(id), S = STYLES[k.style], sq = c ? c.xiOf(id) : clubSide(id, this).people.slice(0, 11).map(p => p.src), s = strength(sq, S.tac.form); const m = modal(`<div class="pc"><div class="ph"><img src="${crestURL(k.crest, 192)}" width="110" height="110" alt=""><div><h2>${k.n}</h2><p>${S.n}، ${S.tac.form.split('').join('-')}</p><p>${k.city}</p></div></div><h3>كيف يلعبون</h3><p>${S.see}.</p><h3>وش يضربهم</h3><p>${S.hurt}</p><dl><div><dt>هجوم</dt><dd class="num">${Math.round(s.a)}</dd></div><div><dt>وسط</dt><dd class="num">${Math.round(s.m)}</dd></div><div><dt>دفاع</dt><dd class="num">${Math.round(s.d)}</dd></div></dl>${c ? '' : `<button class="btn go" data-vs="${id}">العب ضدهم</button>`}</div>`); m.el.addEventListener('click', async e => { if (e.target.closest('[data-vs]')) { m.close(); await this.need(); this.quick.open(id); } }); }
  settings() {
    const o = this.opt, seg = (k, L, v) => `<div class="seg" data-seg="${k}">${L.map(([a, n]) => `<button data-v="${a}" class="${String(a) === String(v) ? 'on' : ''}" aria-pressed="${String(a) === String(v)}">${n}</button>`).join('')}</div>`; const m = modal(`<h2>الإعدادات</h2><div class="set"><h3>الصعوبة</h3>${seg('diff', DIFF.map(d => [d.k, d.n]), o.diff)}<p class="note" data-dn>${DIFF.find(d => d.k === o.diff).d}</p><h3>مدة المباراة</h3>${seg('half', LEN, o.half)}<h3>الجو</h3>${seg('mood', MOOD, o.mood)}<h3>الكاميرا</h3>${seg('cam', [['tv', 'تلفزيون'], ['near', 'قريبة'], ['far', 'بعيدة']], o.cam)}<h3>الصوت</h3>${seg('snd', [[true, 'شغال'], [false, 'مقفل']], o.snd !== false)}<h3>جودة الصورة</h3>${seg('q', [['auto', 'تلقائي'], ['low', 'خفيفة'], ['mid', 'متوسطة'], ['high', 'عالية']], o.q || 'auto')}<p class="note">تغيير الجودة يحتاج تحديث الصفحة.</p>${this.career ? `<button class="btn warn" data-wipe>احذف مسيرتي وابدأ من جديد</button>` : ''}</div>`); m.el.addEventListener('click', e => { const b = e.target.closest('[data-seg] [data-v]'); if (b) { const k = b.parentElement.dataset.seg; let v = b.dataset.v; if (k === 'half') v = +v; if (k === 'snd') v = v === 'true'; this.setOpt(k, v); if (k === 'q') this.setOpt('autoQ', null); b.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (k === 'diff') $('[data-dn]', m.el).textContent = DIFF.find(d => d.k === v).d; } const w = e.target.closest('[data-wipe]'); if (w) { if (!w.sure) { w.sure = 1; w.textContent = 'متأكد؟ ما يمديك ترجعها'; return; } Career.wipe(); this.career = null; m.close(); this.home(); toast('حذفنا المسيرة'); } });
  }
  // one match, whatever the mode: resolves with the result
  async play(spec) { this.lobby.close(); const b = $('#boot'); b.hidden = false; b.classList.add('load'); await new Promise(r => setTimeout(r, 30)); this.ui.innerHTML = ''; this.at = 'match'; const p = this.day.run(spec); setTimeout(() => { b.hidden = true; }, 60); await 0; const r = await p; return r; }
  async careerMatch(a) {
    const c = this.career, hm = c.home, o = c.meta(c.opp); if (a === 'sim') { const r = c.instant(), g = r.g; const rep = c.finishRound(r); this.hub.report(rep); const w = rep.w; toast(`${w > 0 ? 'فزت' : w < 0 ? 'خسرت' : 'تعادلت'} ${Math.max(...g)} - ${Math.min(...g)} مع ${o.n}`); return; }
    const me = c.side('me'), op = c.side(c.opp); const r = await this.play({ home: hm ? me : op, away: hm ? op : me, user: hm ? 0 : 1, play: a === 'play', half: this.opt.half, mood: skyOf(this.opt.mood, c.round + c.season * 5), title: `${c.div === 1 ? 'دوري الأضواء' : 'الدرجة الأولى'}، الجولة ${c.round + 1}`, next: 'كمّل' }); const rep = c.finishRound(r); this.hub.report(rep);
  }
  loop(t) {
    requestAnimationFrame(t => this.loop(t)); if (document.hidden) { this.last = 0; return; } const dt = Math.min(.1, this.last ? (t - this.last) / 1000 : .016); this.last = t; let on = false; if (this.mode === 'lobby' && !(this.at === 'home' && this.hid)) { this.lobby.frame(dt); on = true; } else if (this.mode === 'match') { this.day.frame(dt); on = !this.day.dlg || (this.kick = (this.kick || 0) + 1) % 8 === 0; } if (!on) return; this.view.render(dt); if (q.has('fps')) this.fps(dt); this.adapt(dt);
  }
  // slow frames: give up one costly effect at a time. If that changes nothing, the phone itself holds 30 pictures a second, so everything comes back
  adapt(dt) {
    if (this.steady || dt > .2 || this.day?.dlg || q.has('q')) return; const raw = dt * 1000; this.pace = (this.pace ?? 16) + (raw - (this.pace ?? 16)) * .05; if (raw > 26) this.slowN = (this.slowN || 0) + 1; else this.slowN = Math.max(0, (this.slowN || 0) - .6); if (this.slowN < 50) return; this.slowN = 0; const v = this.view, p = this.pace;
    if (this.gave && p > 31 && p < 36 && Math.abs(p - this.gave) < 1.6) { if (++this.held > 1) { v.restore(); this.steady = true; } } else this.held = 0; if (this.steady) return; this.gave = p; if (!v.lighten() && (!this.opt.q || this.opt.q === 'auto') && !this.opt.autoQ && p > 34) { this.setOpt('autoQ', v.qname === 'high' ? 'mid' : 'low'); this.steady = true; }
  }
  fps(dt) { const d = this.fd ??= Object.assign(document.createElement('div'), { style: 'position:fixed;left:4px;bottom:4px;background:#000;color:#fff;padding:2px 6px;font:12px monospace;z-index:99' }); if (!d.parentNode) document.body.append(d); this.fa = (this.fa || .016) * .95 + dt * .05; d.textContent = (1 / this.fa).toFixed(0) + ' ' + this.view.r.info.render.triangles + ' x' + this.view.scale.toFixed(2); }
}
export const app = window.app = new App(); void esc; void CLUBS; void bestXI;
