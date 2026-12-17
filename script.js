(() => {
  const buttons = Array.from(document.querySelectorAll('.ws[data-page]'));
  const pages = Array.from(document.querySelectorAll('.page'));
  const windowEl = document.getElementById('window');
  const titleText = document.getElementById('window-title-text');
  const meta = document.getElementById('window-meta');
  const gotoButtons = Array.from(document.querySelectorAll('[data-goto]'));
  const themeSelect = document.getElementById('theme-select');
  const wallpaperImg = document.querySelector('.wallpaper-img');

  const I18N = {
    fr: { 'site.name':'omacalc','theme.label':'thème','page.home':'calculatrice','page.desktop':'sommaire','dock.label':'sites','home.ov.title':'Oma<span class="accent">calc</span>.','home.ov.text':'Une calculatrice simple dans le style Omarchy.' },
    en: { 'site.name':'omacalc','theme.label':'theme','page.home':'calculator','page.desktop':'overview','dock.label':'sites','home.ov.title':'Oma<span class="accent">calc</span>.','home.ov.text':'A simple calculator in Omarchy style.' }
  };
  function detectLang(){ const p=Array.isArray(navigator.languages)&&navigator.languages.length?navigator.languages:[navigator.language||'en']; for(const l of p){ if(String(l).toLowerCase().startsWith('fr')) return 'fr'; } return 'en'; }
  let currentLang = detectLang();
  function t(key){ return (I18N[currentLang]&&I18N[currentLang][key]) || (I18N.en&&I18N.en[key]) || key; }
  function applyI18n(){
    document.documentElement.lang=currentLang;
    document.querySelectorAll('[data-i18n]').forEach(el=>{const v=t(el.getAttribute('data-i18n')); if(v) el.textContent=v;});
    document.querySelectorAll('[data-i18n-html]').forEach(el=>{const v=t(el.getAttribute('data-i18n-html')); if(v) el.innerHTML=v;});
    document.querySelectorAll('[data-i18n-title]').forEach(el=>{const v=t(el.getAttribute('data-i18n-title')); if(v) el.setAttribute('title',v);});
  }
  const labels = { home:()=>t('page.home'), desktop:()=>t('page.desktop') };
  function setActive(pageId, opts={}){
    const btn = buttons.find(b=>b.dataset.page===pageId); if(!btn) return;
    const isDesktop = pageId==='desktop'; const overview=document.getElementById('overview');
    buttons.forEach(b=>{const a=b.dataset.page===pageId; b.classList.toggle('active',a); b.setAttribute('aria-current',a?'page':'false');});
    windowEl.classList.toggle('hidden-window', isDesktop); if(overview) overview.hidden=!isDesktop;
    if(isDesktop){
      document.title = `${t('site.name')} — ${labels.desktop()}`;
      if(overview && !opts.silent){ overview.classList.remove('opening'); void overview.offsetWidth; overview.classList.add('opening'); }
    } else {
      pages.forEach(p=>{const a=p.id===`page-${pageId}`; p.classList.toggle('active',a); p.hidden=!a;});
      const name = labels[pageId]?labels[pageId]():pageId;
      titleText.textContent=name; meta.textContent=`${btn.dataset.index} / ${buttons.length}`; document.title=`${t('site.name')} — ${name}`;
      if(!opts.silent){ windowEl.classList.remove('opening'); void windowEl.offsetWidth; windowEl.classList.add('opening'); }
    }
    history.replaceState(null,'',`#${pageId}`);
  }
  buttons.forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.page)));
  gotoButtons.forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.goto)));
  window.addEventListener('keydown',(e)=>{ if(e.target.closest('input,textarea,select')) return; if(e.key==='1') setActive('home'); if(e.key==='2') setActive('desktop'); });

  // Calculator
  const exprEl=document.getElementById('calc-expr');
  const valueEl=document.getElementById('calc-value');
  let current='0', previous='', operator=null, justEval=false;
  function updateDisplay(){ valueEl.textContent=current; exprEl.innerHTML = previous ? `${previous} ${operator||''}` : '&nbsp;'; }
  function inputDigit(d){ if(justEval){ current=d; justEval=false; } else { current = current==='0'?d:current+d; } updateDisplay(); }
  function inputDot(){ if(justEval){ current='0.'; justEval=false; updateDisplay(); return;} if(!current.includes('.')){ current+='.'; updateDisplay(); } }
  function clearAll(){ current='0'; previous=''; operator=null; justEval=false; updateDisplay(); }
  function del(){ if(justEval){ current='0'; justEval=false; } else { current = current.length>1 ? current.slice(0,-1) : '0'; } updateDisplay(); }
  function percent(){ current = String(parseFloat(current)/100); updateDisplay(); }
  function setOp(op){
    if(operator && !justEval){ compute(); }
    previous=current; operator=op; justEval=false; current='0'; updateDisplay();
    // show pending
    exprEl.textContent = `${previous} ${op}`;
  }
  function compute(){
    const a=parseFloat(previous), b=parseFloat(current);
    if(isNaN(a)||isNaN(b)) return;
    let r=0;
    switch(operator){ case '+': r=a+b; break; case '-': r=a-b; break; case '*': r=a*b; break; case '/': r=b===0?NaN:a/b; break; default: return; }
    current = Number.isFinite(r) ? String(parseFloat(r.toPrecision(12))) : 'Error';
    previous=''; operator=null; justEval=true; updateDisplay();
  }
  function equals(){ if(operator){ compute(); } }
  document.querySelectorAll('.calc-btn').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const action=btn.dataset.action, value=btn.dataset.value;
      if(action==='digit') inputDigit(value);
      else if(action==='dot') inputDot();
      else if(action==='clear') clearAll();
      else if(action==='del') del();
      else if(action==='percent') percent();
      else if(action==='op') setOp(value);
      else if(action==='equals') equals();
    });
  });
  window.addEventListener('keydown',(e)=>{
    if(e.target.closest('input,textarea,select')) return;
    if(/^[0-9]$/.test(e.key)) inputDigit(e.key);
    else if(e.key==='.') inputDot();
    else if(['+','-','*','/'].includes(e.key)) setOp(e.key);
    else if(e.key==='Enter' || e.key==='=') { e.preventDefault(); equals(); }
    else if(e.key==='Backspace') del();
    else if(e.key==='Escape') clearAll();
  });

  // Themes
  const THEME_KEY='omarchy-site-theme';
  function hexToRgb(hex){ const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex||''); if(!m) return null; return {r:parseInt(m[1],16),g:parseInt(m[2],16),b:parseInt(m[3],16)}; }
  function rgba(hex,a){ const c=hexToRgb(hex); if(!c) return `rgba(0,0,0,${a})`; return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`; }
  function applyTheme(theme){
    const root=document.documentElement; const isLight=theme.mode==='light';
    root.style.setProperty('--bg',theme.bg); root.style.setProperty('--bg-dark',theme.bgDark); root.style.setProperty('--bg-darker',theme.bgDark); root.style.setProperty('--bg-lighter',theme.bgLighter); root.style.setProperty('--bg-selection',theme.selection);
    root.style.setProperty('--fg',theme.fg); root.style.setProperty('--fg-dark',theme.fgDark); root.style.setProperty('--fg-light',theme.fg); root.style.setProperty('--fg-bright',theme.fgBright);
    root.style.setProperty('--accent',theme.accent); root.style.setProperty('--accent-soft',rgba(theme.accent,0.14)); root.style.setProperty('--accent-glow',rgba(theme.accent,0.28));
    root.style.setProperty('--green',theme.green); root.style.setProperty('--cyan',theme.cyan); root.style.setProperty('--magenta',theme.magenta);
    root.style.setProperty('--border',theme.border); root.style.setProperty('--border-active',theme.accent); root.style.setProperty('--muted',theme.border);
    document.body.style.background=theme.bgDark;
    if(theme.wallpaper){ wallpaperImg.src=theme.wallpaper; wallpaperImg.alt=`Fond ${theme.name}`; }
    const overlay=document.querySelector('.wallpaper-overlay');
    if(overlay){ if(isLight){ overlay.style.background=`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bg,0.10)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bg,0.10)} 0%, ${rgba(theme.bgDark,0.30)} 100%)`; wallpaperImg.style.filter='saturate(0.85) brightness(0.95)'; } else { overlay.style.background=`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bgDark,0.08)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bgDark,0.08)} 0%, ${rgba(theme.bgDark,0.28)} 100%)`; wallpaperImg.style.filter='saturate(0.9) brightness(0.88)'; } }
    themeSelect.style.background=rgba(theme.bgLighter,0.85); themeSelect.style.color=theme.fg; themeSelect.style.borderColor=theme.border;
    try{ localStorage.setItem(THEME_KEY, theme.id);}catch(_){}
  }
  async function initThemes(){ if(!themeSelect) return; let themes=Array.isArray(window.OMARCHY_THEMES)?window.OMARCHY_THEMES:[]; if(!themes.length){ try{ const res=await fetch('assets/themes.json'); themes=await res.json(); }catch(e){ return; } } themeSelect.innerHTML=''; themes.forEach(t=>{ const opt=document.createElement('option'); opt.value=t.id; opt.textContent=t.name; themeSelect.appendChild(opt); }); const params=new URLSearchParams(location.search); const paramTheme=params.get('theme'); const saved=(()=>{try{return localStorage.getItem(THEME_KEY);}catch(_){return null;}})(); const picked=paramTheme&&themes.find(t=>t.id===paramTheme)?paramTheme:null; const initialId=picked||(themes.find(t=>t.id===saved)?saved:'tokyo-night'); themeSelect.value=initialId; const initialTheme=themes.find(t=>t.id===initialId)||themes[0]; if(initialTheme) applyTheme(initialTheme); themeSelect.addEventListener('change',()=>{ const t=themes.find(x=>x.id===themeSelect.value); if(t) applyTheme(t); }); }

  applyI18n(); updateDisplay();
  const initial=(location.hash||'#home').replace('#',''); const valid=buttons.some(b=>b.dataset.page===initial)?initial:'home'; setActive(valid,{silent:false});
  initThemes();
})();
