/* Load once in head after the stylesheet, without async or defer. */
(() => {
  // The full page stays visible on return visits, including CSS-only entrances.
  const base = document.createElement('style');
  base.textContent = `
      .yk-ready .profile :is(.name-row,.pronunciation,.bio,.social,.research-tags,.research-tags li,img),
      .yk-ready #research :is(h2,.group,article) { animation:none!important }
  `;
  document.head.append(base);
  document.documentElement.classList.add('yk-ready');

  // Prevent a flash before the DOM is ready. Never hide content indefinitely.
  const root = document.documentElement;
  const pending = document.createElement('style');
  pending.textContent = '@media screen and (prefers-reduced-motion:no-preference){html.yk-pending body{visibility:hidden}}';
  document.head.append(pending);
  let expired = false;
  function ready() { root.classList.remove('yk-pending'); }
  try {
    if (!location.hash && sessionStorage.getItem('introSeen') !== '1') {
      root.classList.add('yk-pending');
      setTimeout(() => { expired = true; ready(); }, 2500);
    }
  } catch {}
  function start() {
    ready();
    if (expired) return;
    const $ = s => document.querySelector(s);
    const all = s => Array.from(document.querySelectorAll(s));
    const profile = $('.profile'), bio = $('.profile .bio'), research = $('#research');
    const tags = $('.research-tags'), social = $('.social');
    const papers = all('#research article'), group = $('#research .group');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (!profile || !bio || !research || !tags || !social || !papers.length || !group ||
        !Element.prototype.animate || motion.matches || location.hash || window.scrollY > 50 ||
        document.body.classList.contains('yk-tour')) return;

    // Count the first start, including visits where the reader skips the tour.
    try {
      if (sessionStorage.getItem('introSeen') === '1') return;
      sessionStorage.setItem('introSeen', '1');
    } catch {
      // Storage is optional. Continue with the intro if it is unavailable.
    }

    const style = document.createElement('style');
    style.textContent = `
      .yk-tour .yk-wait { visibility:hidden!important }
      .yk-tour .yk-off, .yk-tour #research.yk-off { display:none!important }
      .yk-tour .yk-typed {display:block; position:relative; white-space:normal}
      .yk-tour .yk-written {display:block}
      .yk-tour .yk-caret {
        position:absolute; width:2px; height:1em; background:#3973a5; pointer-events:none;
      }
      .yk-tour .yk-cue { color:#44627c; font-size:1.04rem; margin:0;
        padding-top:14px; line-height:1.45; overflow:hidden }
      .yk-cue i { display:inline-block; width:4px; height:4px; margin-left:4px;
        border-radius:50%; background:#47799f; animation:yk-dot .96s ease-in-out infinite }
      .yk-cue i:nth-child(2) { animation-delay:.16s }
      .yk-cue i:nth-child(3) { animation-delay:.32s }
      @keyframes yk-dot { 0%,65%,100% {opacity:.35} 32% {opacity:1;transform:translateY(-3px)} }
      .yk-tour button { font:inherit; cursor:pointer; color:#245985 }
      .yk-tour button:focus-visible { outline:2px solid #3475ad;outline-offset:4px }
      .yk-tour .wrap { position:relative }
      .yk-tour .yk-skip { position:absolute; top:44px; right:44px; z-index:2;
        display:flex; align-items:center; gap:6px; min-height:42px; margin:0;
        padding:0; font-size:.91rem; background:transparent; border:0; color:#58697b }
      .yk-skip span {color:#245985; text-decoration:underline; text-underline-offset:3px}
      .yk-skip:hover span {color:#3973a5}
      @media(max-width:900px) {
        .yk-tour .yk-skip {top:2px; min-height:34px; font-size:.85rem}
      }
      @media(max-width:760px) {
        .yk-tour .yk-skip {right:20px; top:0; min-height:28px}
      }
      .yk-question { border-left:3px solid #94b5cf; padding:8px 0 8px 20px; margin:0 0 78px }
      .yk-question p {font-size:1.22rem; color:#193952; margin:0 0 14px; line-height:1.4}
      .yk-question p:only-child {margin:0}
      .yk-answers {display:flex;flex-wrap:wrap;gap:10px}
      .yk-answers button { padding:8px 19px; min-height:44px; border:1px solid #b6ccde;
        border-radius:9px; background:#f4f8fc; transition:background .2s,color .2s }
      .yk-tour .yk-answers button:hover { color:white; background:#245985 }
      .yk-tour .yk-sr {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      @media print {
        .yk-tour .yk-off,.yk-tour #research.yk-off {display:block!important}
        .yk-tour .yk-wait {visibility:visible!important}
        .yk-skip,.yk-question,.yk-cue,.yk-typed {display:none!important}
        .yk-tour .yk-sr {position:static;width:auto;height:auto;clip-path:none}
      }
    `;
    document.head.append(style);
    const make = (tag, cls, text) => {
      const node = document.createElement(tag);
      node.className = cls;
      if (text) node.textContent = text;
      return node;
    };
    const skip = make('button','yk-skip','Been here before?');
    skip.append(make('span','','Skip the drama.'));
    const ask = make('div','yk-question');
    const question = make('p','','Curious what I’m working on?');
    question.id = 'yk-question';
    ask.setAttribute('role','group');
    ask.setAttribute('aria-labelledby',question.id);
    const answers = make('div','yk-answers');
    answers.append(make('button','','Yes'),make('button','','Do I have a choice?'));
    ask.append(question,answers);
    const original = make('span','yk-sr');
    const copy = bio.textContent.trim();
    const typing = make('span','yk-typed');
    typing.setAttribute('aria-hidden','true');
    // Keep the entire text laid out. Only move a mask and an out-of-flow caret.
    const typed = make('span','yk-written',copy);
    const caret = make('span','yk-caret');
    typing.append(typed,caret);
    function paint(n) {
      const node = typed.firstChild;
      if (!node || !document.createRange) return;
      const rect = typed.getBoundingClientRect();
      if (!rect.width) return;
      const range = document.createRange();
      range.setStart(node,n);
      range.collapse(true);
      const pos = range.getBoundingClientRect();
      if (!pos.height) return;
      const x = Math.max(0, Math.min(rect.width,pos.left-rect.left));
      const y = pos.top-rect.top+pos.height/2;
      const half = parseFloat(getComputedStyle(typed).lineHeight)/2;
      const top = Math.max(0,y-half), bottom = Math.min(rect.height,y+half);
      typed.style.clipPath = 'polygon(0 0,100% 0,100% '+top+'px,'+x+'px '+top+'px,'+x+'px '+bottom+'px,0 '+bottom+'px)';
      caret.style.left = x+'px';
      caret.style.top = 'calc('+y+'px - .5em)';
    }
    const tail = all('#teaching, #contact, footer');
    const effects = new Set();
    let guard;
    let done = false, picked = false, cue;
    function finish(focus=false) {
      if (done) return;
      done = true;
      clearTimeout(guard);
      for (const effect of effects) effect.cancel();
      if (original.parentNode) original.replaceWith(...original.childNodes);
      typing.remove();
      cue?.remove();
      ask.remove();
      skip.remove();
      all('.yk-wait,.yk-off').forEach(el=>el.classList.remove('yk-wait','yk-off'));
      document.body.classList.remove('yk-tour');

      document.removeEventListener('keydown',escape);
      window.removeEventListener('hashchange',finishOnChange);
      window.removeEventListener('beforeprint',finishOnChange);
      window.removeEventListener('pagehide',finishOnChange);
      motion.removeEventListener?.('change',finishOnChange);
      if (focus) ($("summary") || group).focus();
    }
    function escape(e) { if(e.key==='Escape') finish(true) }
    function finishOnChange() {finish()}
    const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
    function play(el,frames,duration,delay=0,fill="backwards") {
      if(done) return;
      const anim=el.animate(frames,{duration,delay,easing:'cubic-bezier(.22,1,.36,1)',fill});
      effects.add(anim);
      anim.onfinish = ()=>effects.delete(anim);
      return anim.finished?.catch(()=>{});
    }
    function show(el,delay=0,duration=480) {
      if(done || !el) return;
      el.classList.remove('yk-wait','yk-off');
      play(el,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],duration,delay);
    }
    async function present(block, label, step) {
      if(done) return;
      cue = make('p','yk-cue',label);
      cue.setAttribute('aria-hidden','true');
      for(let i=0;i<3;i++) cue.append(document.createElement('i'));
      block.before(cue);
      show(cue);
      await pause(450);
      if(done) return;
      block.classList.remove('yk-wait');
      Array.from(block.children).forEach((el,i)=>show(el,i*step,420));
      const lastItemEnd = Math.max(0, block.children.length - 1) * step + 420;
      await pause(lastItemEnd + 3000);
      if(done) return;
      await play(cue,[{opacity:1,height:cue.offsetHeight+'px'},{opacity:0,height:'0px',paddingTop:'0px'}],550,0,'both');
      if (!done) cue.remove();
    }
    async function reveal(playReply) {
      if(done || picked) return;
      picked=true;
      const focus = ask.contains(document.activeElement);
      if (playReply) {
        answers.remove();
        question.textContent = 'Not really... 😉';
        if (focus) {
          question.setAttribute('tabindex','-1');
          question.focus({preventScroll:true});
        }
        show(question,0,240);
        await pause(1240);
        if(done) return;
        await play(ask,[{opacity:1},{opacity:0}],180,0,'both');
        if(done) return;
      }
      ask.remove();
      show(group);
      if(focus) {
        group.setAttribute('tabindex','-1');
        group.focus({preventScroll:true});
      }
      for(const paper of papers) {
        await pause(230);
        if(done) return;
        show(paper,0,580);
      }
      await pause(520);
      for(const section of tail) {
        if(done) return;
        show(section);
        await pause(200);
      }
      await pause(360);
      finish();
    }
    async function run() {
      skip.onclick=()=>finish(true);
      answers.onclick=e=>{const button=e.target.closest('button'); if(button) reveal(button===answers.children[1]).catch(finishOnChange)};
      document.addEventListener('keydown',escape);
      window.addEventListener('hashchange',finishOnChange);
      window.addEventListener('beforeprint',finishOnChange);
      window.addEventListener('pagehide',finishOnChange);
      motion.addEventListener?.('change',finishOnChange);
      document.body.classList.add('yk-tour','yk-ready');
      ($('.wrap') || document.body).prepend(skip);
      for(const el of [research,group,...papers,...tail]) el.classList.add('yk-off');
      for(const el of [tags,social]) el.classList.add('yk-wait');
      original.append(...bio.childNodes);
      bio.append(original,typing);
      typed.style.clipPath='inset(0 100% 0 0)';
      paint(0);
      show($('.profile img'),0,600);
      show($('.name-row'),50);
      show($('.pronunciation'),140);
      guard=setTimeout(finishOnChange, 24000);
      await pause(350);
      if(done) return;
      const t0 = performance.now();
      const duration = Math.min(7500,Math.max(2400,copy.length*30));
      for(let step=0; !done && step*20<=duration; step++) {
        const n=Math.min(copy.length,Math.floor(copy.length*Math.max(step*20,performance.now()-t0)/duration));
        paint(n);
        if(n===copy.length) break;
        await pause(20);
      }
      if(done) return;
      original.replaceWith(...original.childNodes);
      typing.remove();
      await present(tags,'My research in four keywords',205);
      await present(social,'You can also find me here',165);
      if(done) return;
      clearTimeout(guard);
      group.before(ask);
      show(research);
      show(ask,140);
    }
    run().catch(finishOnChange);
  }
  function boot() {
    if (document.fonts && root.classList.contains('yk-pending')) {
      document.body.getBoundingClientRect();
      Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,400))]).then(start,start);
    } else start();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();
