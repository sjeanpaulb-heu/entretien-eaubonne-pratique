'use strict';
const view=document.getElementById('view');
const max=1200;
const stops=['Entretien','Accueil','Bilan'];
const speaking=['Camille · Recruteuse fictive','Camille · Recruteuse fictive','Visitor 1','Camille · Mise en situation'];
const hero=document.getElementById('hero');
let stopVoice=()=>{};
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
function set(s,i=index){stopVoice();index=i;stage=s;focusOnRender=true;render();}
function reset(){answers=rounds.map(()=> '');retries={};checks={};set('intro',0);}
function appleBrowser(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
function speechControls(q,entry){
  const lang=q.lang==='fr'?'fr-FR':'en-GB';
  const languageName=q.lang==='fr'?'français':'anglais';
  const container=box(view,'speech');
  const iphoneAudio='Si le micro ou le son ne marche pas ici, ouvrez le lien dans Safari. Pour écouter, vérifiez aussi le volume et le mode silencieux.';
  if(appleBrowser())container.append(el('p',iphoneAudio,'speech-phone-alert'));
  const buttons=box(container,'speech-actions');
  const info=el('p',undefined,'speech-info');info.id='speech-privacy';
  const status=el('p','','speech-status');status.setAttribute('role','status');
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const appleMobile=appleBrowser();
  let recognizer=null;
  let playing=false;
  let speechWatch;
  const playbackError=()=>appleMobile?'Lecture indisponible. Essayez dans Safari ou lisez la question affichée.':'Lecture indisponible. La question reste affichée.';
  let utterance=null;
  let readButton;
  const stopPlayback=()=>{
    clearTimeout(speechWatch);
    if(!playing)return;
    playing=false;
    utterance=null;
    if(readButton)readButton.textContent='Écouter la question';
    window.speechSynthesis?.cancel();
  };
  if(window.speechSynthesis && window.SpeechSynthesisUtterance){
    readButton=button('Écouter la question',()=>{
      if(playing){stopPlayback();status.textContent='Lecture arrêtée.';return;}
      if(recognizer){status.textContent='Arrêtez la dictée avant d’écouter la question.';return;}
      const current=new SpeechSynthesisUtterance(q.prompt);utterance=current;current.lang=lang;current.rate=.93;
      const voices=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(q.lang+'-')||v.lang.toLowerCase()===q.lang);
      const chosen=voices.find(v=>v.localService&&v.lang.toLowerCase()===lang.toLowerCase())||voices.find(v=>v.localService)||voices.find(v=>v.lang.toLowerCase()===lang.toLowerCase())||voices[0];
      if(chosen)current.voice=chosen;
      playing=true;readButton.textContent='Arrêter la lecture';status.textContent='Lecture de la question…';
      current.onstart=()=>clearTimeout(speechWatch);
      current.onend=()=>{if(utterance!==current)return;clearTimeout(speechWatch);playing=false;utterance=null;readButton.textContent='Écouter la question';status.textContent='Lecture terminée.';};
      current.onerror=()=>{if(utterance!==current)return;stopPlayback();status.textContent=playbackError();};
      speechWatch=setTimeout(()=>{if(utterance!==current)return;stopPlayback();status.textContent=playbackError();},3500);
      try{window.speechSynthesis.speak(current);}catch{stopPlayback();status.textContent=playbackError();}
    },{secondary:true});buttons.append(readButton);
  }
  if(Recognition){
    info.textContent='Le navigateur peut transmettre votre voix à son service de dictée. Le texte reconnu reste modifiable. Vous pouvez aussi utiliser le micro de votre clavier ou écrire.';
    const idle=`Dicter en ${languageName}`;
    const mic=button(idle,()=>{
      if(recognizer){try{recognizer.stop();status.textContent='Fin de la dictée…';mic.disabled=true;}catch{status.textContent='La dictée s’est arrêtée. Vous pouvez écrire.';}return;}
      if(entry.value.length>=max){status.textContent='La réponse est pleine. Raccourcissez-la avant de reprendre la dictée.';return;}
      stopPlayback();
      let current;
      try{current=new Recognition();}catch{status.textContent='Dictée indisponible. Utilisez le micro du clavier ou écrivez.';return;}
      recognizer=current;current.lang=lang;current.interimResults=false;current.continuous=false;current.maxAlternatives=1;
      let heard=false,hadError=false;
      mic.textContent='Arrêter la dictée';status.textContent='Ouverture du micro…';
      current.onstart=()=>{if(recognizer===current)status.textContent=`Parlez en ${languageName}…`;};
      current.onresult=event=>{
        if(recognizer!==current)return;
        const parts=[];
        for(let i=event.resultIndex??0;i<event.results.length;i++){
          const result=event.results[i];if(result.isFinal!==false && result[0]?.transcript)parts.push(result[0].transcript.trim());
        }
        const words=parts.filter(Boolean).join(' ');if(!words)return;
        heard=true;const before=entry.value.trimEnd();entry.value=(before+(before?' ':'')+words).slice(0,max);
        entry.dispatchEvent(new Event('input',{bubbles:true}));
        status.textContent='Texte ajouté. Vérifiez-le avant de continuer.';
      };
      current.onerror=event=>{
        if(recognizer!==current)return;hadError=true;recognizer=null;mic.textContent=idle;mic.disabled=false;
        if(event.error==='not-allowed'||event.error==='service-not-allowed')status.textContent=appleMobile?'Accès au micro refusé ou indisponible. Essayez dans Safari, ou utilisez le micro du clavier.':'Accès au micro refusé ou indisponible. Autorisez-le dans le navigateur, utilisez le micro du clavier ou écrivez.';
        else if(event.error==='no-speech')status.textContent='Je n’ai pas entendu de réponse. Relancez la dictée ou écrivez.';
        else status.textContent='Dictée indisponible dans ce navigateur. Utilisez le micro du clavier ou écrivez.';
      };
      current.onend=()=>{
        if(recognizer!==current)return;recognizer=null;mic.textContent=idle;mic.disabled=false;
        if(!heard&&!hadError)status.textContent='Dictée terminée sans texte. Réessayez ou écrivez.';
      };
      try{current.start();}catch{recognizer=null;mic.textContent=idle;mic.disabled=false;status.textContent='Impossible d’ouvrir le micro. Utilisez le micro du clavier ou écrivez.';}
    });
    mic.setAttribute('aria-describedby','speech-privacy');buttons.prepend(mic);
  }else{
    info.textContent=appleMobile?'Dictée intégrée indisponible dans ce navigateur.':`Dictée intégrée indisponible. Touchez le micro de votre clavier si votre appareil le propose, choisissez le ${languageName}, ou tapez votre réponse.`;
  }
  if(appleMobile||!Recognition){
    const keyboard=button('Ouvrir le clavier',()=>{entry.focus();},{secondary:true});
    buttons.append(keyboard);
  }
  container.append(info);
  if(appleMobile){
    const keyboardHint=el('p',`Sur iPhone ou iPad : ouvrez le clavier, choisissez le ${languageName} avec la touche globe si besoin, puis touchez le micro du clavier.`,'speech-info keyboard-hint');
    container.append(keyboardHint);
  }
  container.append(status);
  stopVoice=()=>{stopPlayback();const current=recognizer;recognizer=null;if(current)try{current.abort();}catch{}};
}
function render(){
  view.replaceChildren();
  hero.hidden=stage!=='intro';
  if(stage==='intro'){
    map(-1);
    title('Avant de commencer');
    view.append(el('p','Deux questions en français avec Camille, puis deux scènes d’accueil en anglais. Faites le premier tour sans regarder les exemples.'));
    const advice=box(view,'advice-grid');
    const tips=[
      ['01','Présentez-vous en 45 secondes','Dites pourquoi ce poste vous intéresse. Donnez un exemple réel : une situation, ce que vous avez fait et le résultat.'],
      ['02','Répondez comme au comptoir','Accueillez le visiteur, posez une question utile et dites ce que vous allez vérifier. Si deux personnes attendent, donnez une prochaine étape à chacune, sans promettre un délai que vous ne maîtrisez pas.'],
      ['03','Faites le bilan et rejouez','Repérez un point fort et choisissez deux choses à améliorer. Rejouez une scène en anglais et comparez les deux essais. Visez des mots clairs et chaleureux, pas un accent parfait.'],
    ];
    for(const [number,heading,description] of tips){const card=box(advice,'advice');card.append(el('span',number,'advice-number'),el('h3',heading),el('p',description));}
    const speech=box(view,'note prep');
    speech.append(el('h3','Répondez à voix haute'),el('p','Touchez « Écouter la question » pour entendre la réplique, puis « Dicter en français » ou « Dicter en anglais ». Si la dictée du site n’est pas disponible, utilisez le micro du clavier ou tapez. Relisez le texte avant de continuer.'),el('p','La dictée est facultative. Le navigateur peut envoyer la voix à son service de reconnaissance. Ce site ne sauvegarde ni audio ni texte et n’envoie pas les réponses à Claude.','hint'));
    view.append(button('Commencer',()=>set('interview',0)));
    const ideas=box(view,'note ideas');
    ideas.append(el('h3','Une autre situation à travailler ?'),el('p','Si vos Instincts sont connectés, vous pouvez demander au vôtre de transmettre vos idées à l’Instinct de la personne qui vous a partagé ce lien. Par exemple : « Ajoute une scène où je réponds au téléphone en anglais. » Cette page ne transmet rien automatiquement.'));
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
    speechControls(q,entry);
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

window.addEventListener('pagehide',()=>stopVoice());
