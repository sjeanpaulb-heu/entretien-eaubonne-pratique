'use strict';
const view=document.getElementById('view');
const max=1200;
const stops=['Entretien','Accueil','Bilan'];
const speaking=['Camille · Recruteuse fictive','Camille · Recruteuse fictive','Visitor 1','Camille · Mise en situation'];
const hero=document.getElementById('hero');
let rounds, stage='intro', index=0, focusOnRender=false;
let answers=[], retries={}, draft='', checks={};

function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function button(label,go,{secondary=false,disabled=false}={}){const b=el('button',label,secondary?'secondary':'');b.type='button';b.disabled=disabled;b.addEventListener('click',go);return b;}
function box(parent,cls){const n=el('div',undefined,cls);parent.append(n);return n;}
function title(label){const h=el('h2',label);h.tabIndex=-1;view.append(h);return h;}
function map(current){
  const list=el('ol',undefined,'map');list.setAttribute('aria-label','Parcours de la simulation');
  stops.forEach((name,i)=>{const item=el('li');if(i===current)item.setAttribute('aria-current','step');item.append(el('span',`0${i+1}`,'map-number'),document.createTextNode(name));list.append(item);});
  view.append(list);
}
function voice(q){
  const wrap=box(view,'voice');
  if(index===2){const badge=el('span','V1','role-icon');badge.setAttribute('aria-hidden','true');wrap.append(badge);}
  else {const avatar=el('img',undefined,'portrait');avatar.src='./camille-avatar.jpg';avatar.alt='';wrap.append(avatar);}
  const line=box(wrap,'voice-line');line.append(el('p',speaking[index],'voice-name'));
  const prompt=el('blockquote',q.prompt,'prompt');prompt.lang=q.lang;line.append(prompt);
}
function set(s,i=index){index=i;stage=s;focusOnRender=true;render();}
function reset(){answers=rounds.map(()=> '');retries={};checks={};set('intro',0);}
function render(){
  view.replaceChildren();
  hero.hidden=stage!=='intro';
  if(stage==='intro'){
    map(-1);
    title('Votre parcours');
    view.append(el('p','Quatre questions : deux avec Camille en français, puis deux scènes d’accueil en anglais. Répondez à voix haute et notez ce que vous avez dit. Au bilan, cochez vos points forts puis rejouez une scène.'));
    view.append(button('Commencer',()=>set('interview',0)));
    box(view,'note').append(el('p','Les réponses restent sur cette page et ne sont ni enregistrées ni envoyées.'),el('p','Pas de micro ni d’enregistrement. Si vous rechargez la page, vos réponses seront effacées.','hint'));
  }else if(stage==='interview'||stage==='retry'){
    const q=rounds[index], retry=stage==='retry';
    map(index<2?0:1);
    view.append(el('p',retry?'DEUXIÈME ESSAI EN ANGLAIS':`QUESTION ${index+1} SUR ${rounds.length}`,'eyebrow'));
    title(q.title).lang=q.lang;
    view.append(el('p',`${q.timing} à l’oral · durée indicative`,'hint'));
    const progress=el('progress',undefined,'progress');progress.max=4;progress.value=index+1;progress.setAttribute('aria-label','Progression sur les quatre questions');view.append(progress);
    if(index>=2) {const scene=box(view,'scene');const place=el('img');place.src='./reception.jpg';place.alt='';scene.append(place,el('span','Au comptoir · Espace visiteurs'));}
    voice(q);
    const label=el('label','Ce que vous avez dit','field');label.htmlFor='answer';view.append(label);
    const entry=el('textarea');entry.id='answer';entry.maxLength=max;entry.rows=5;entry.lang=q.lang;entry.placeholder=q.lang==='en'?'Type your answer in English…':'Notez votre réponse en français…';entry.value=retry?draft:answers[index];view.append(entry);
    const count=el('p',`${entry.value.length} / ${max} caractères`,'hint');view.append(count);
    const row=box(view,'row');
    const next=button(retry?'Comparer les essais':index===rounds.length-1?'Faire le bilan':'Question suivante',()=>{
      if(retry) {
        retries[index]=draft;
        const old=Object.keys(retries).filter(k=>Number(k)!==index);
        for(const k of old) delete retries[k];
        set('review');
      } else if(index===rounds.length-1) set('review');else set('interview',index+1);
    },{disabled:!entry.value.trim()});
    entry.addEventListener('input',()=>{if(retry)draft=entry.value; else answers[index]=entry.value;count.textContent=`${entry.value.length} / ${max} caractères`;next.disabled=!entry.value.trim();});
    row.append(next);
    entry.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!next.disabled){e.preventDefault();next.click();}});
    if(index>0||retry)row.append(button('Retour',()=>retry?set('review'):set('interview',index-1),{secondary:true}));
  }else{
    map(2);
    title('Faites le bilan');
    view.append(el('p','Relisez vos réponses et cochez ce que vous avez fait. Choisissez deux choses à améliorer avant de rejouer une scène en anglais.'));
    view.append(el('p','Grille d’auto-évaluation. Ce site ne donne pas de retour automatique.','mode'));
    rounds.forEach((q,i)=>{
      const details=el('details');details.open=!!retries[i];
      const summary=el('summary',`${i+1}. ${q.title}`);summary.lang=q.lang;details.append(summary);
      details.append(el('h3','Premier essai'));const a=el('p',answers[i],'text answerbox');a.lang=q.lang;details.append(a);
      if(retries[i]){details.append(el('h3','Deuxième essai'));const b=el('p',retries[i],'text answerbox');b.lang='en';details.append(b);}
      q.checks.forEach((check,j)=>{
        const l=el('label',undefined,'option'), cb=el('input');cb.type='checkbox';cb.checked=!!checks[`${i}-${j}`];cb.addEventListener('change',()=>checks[`${i}-${j}`]=cb.checked);l.append(cb,el('span',check));details.append(l);
      });
      details.append(el('h3',q.lang==='en'?'Exemple à adapter':'Structure possible'));
      const example=el('p',q.example);example.lang=q.lang;details.append(example);
      if(q.lang==='en')box(details,'row').append(button('Rejouer cette scène',()=>{draft=retries[i]??'';set('retry',i);},{secondary:true}));
      view.append(details);
    });
    const footer=box(view,'row');
    const copy=button('Copier mes réponses',async()=>{
      const text=rounds.map((q,i)=>`${i+1}. ${q.title}\n${answers[i]}${retries[i]?`\nNouvel essai : ${retries[i]}`:''}`).join('\n\n');
      try{await navigator.clipboard.writeText(text);copy.textContent='Réponses copiées';}
      catch{let field=view.querySelector('.copyhelp');if(!field){field=el('textarea',undefined,'copyhelp');field.rows=4;field.readOnly=true;field.setAttribute('aria-label','Vos réponses à copier');footer.after(field);}field.value=text;field.focus();field.select();}
    },{secondary:true});
    footer.append(copy);
    footer.append(button('Nouvel entretien',()=>{
      footer.replaceChildren(button('Effacer et recommencer',reset),button('Garder mes réponses',render,{secondary:true}));
      footer.querySelector('button').focus();
    },{secondary:true}));
  }
  if(focusOnRender){focusOnRender=false;view.querySelector('h2')?.focus();}
}
fetch('./rounds.json').then(response=>{if(!response.ok)throw Error();return response.json();}).then(questions=>{
  rounds=questions;answers=rounds.map(()=> '');render();
}).catch(()=>view.replaceChildren(el('p','Impossible de charger les questions. Rechargez la page pour réessayer.')));
