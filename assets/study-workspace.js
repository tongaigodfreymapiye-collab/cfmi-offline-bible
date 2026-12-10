/* CFMI Study Workspace — offline-first e-Sword-inspired dockable study desk. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const KEYS = {
    theme:'cfmi.workspace.theme.v1', font:'cfmi.workspace.font.v1', verseFont:'cfmi.workspace.verseFont.v1',
    layout:'cfmi.study.layout.v1', notes:'cfmi.study.notes.v1', songs:'cfmi.worship.songs.v1',
    playlist:'cfmi.service.playlist.v1', scenes:'cfmi.service.scenes.v1', selectedScene:'cfmi.service.sceneSelected.v1', songCollections:'cfmi.worship.collections.v1'
  };
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));if(key===KEYS.songs)window.dispatchEvent(new CustomEvent('cfmi:songs-updated'));return true}catch(error){console.warn('CFMI local save failed:',error);return false}};
  const text=(node,value)=>{if(node)node.textContent=value;};
  const uid=()=>window.crypto?.randomUUID?.()||('cfmi-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9));
  let initialised=false, currentEditor='study', currentSongId=null, currentDictionaryId='', selectedServiceIndex=-1, countdownTimer=null, countdownEnd=0, projectCountdownLive=false;
  let songs=read(KEYS.songs,[]), installedSongCollections=read(KEYS.songCollections,[]), serviceItems=read(KEYS.playlist,[]), scenes=read(KEYS.scenes,[]), noteCache=read(KEYS.notes,{}), activeNoteKey='';
  const themeNames=['dark','light','contrast','navy','forest','parchment'];
  const MEDIA_DB='cfmi-workspace-media-v1',MEDIA_STORE='files';
  function openMediaDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open(MEDIA_DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(MEDIA_STORE))req.result.createObjectStore(MEDIA_STORE,{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
  async function saveMediaFile(file){const db=await openMediaDb(),id=uid();return new Promise((resolve,reject)=>{const tx=db.transaction(MEDIA_STORE,'readwrite');tx.objectStore(MEDIA_STORE).put({id,name:file.name,type:file.type,size:file.size,blob:file,addedAt:new Date().toISOString()});tx.oncomplete=()=>{db.close();resolve(id)};tx.onerror=()=>{db.close();reject(tx.error)};});}
  async function getMediaFile(id){const db=await openMediaDb();return new Promise((resolve,reject)=>{const req=db.transaction(MEDIA_STORE,'readonly').objectStore(MEDIA_STORE).get(id);req.onsuccess=()=>{db.close();resolve(req.result||null)};req.onerror=()=>{db.close();reject(req.error)};});}

  function init(){
    if(initialised||!$('studyDesk')||!window.CFMI_BIBLE_API)return;
    initialised=true;
    moveExistingPanels();
    setupDockPanels(); setupThemesAndFonts(); setupWorkspaceTabs(); setupBooks(); setupBibleTabs(); setupDictionary(); setupEditors(); setupSongs(); setupServicePlanner();
    renderSongLibrary(); renderServicePlaylist(); renderScenes(); refreshNotesContext();
    document.querySelectorAll('[data-workspace-view]').forEach(button=>button.addEventListener('click',()=>showWorkspaceView(button.dataset.workspaceView)));
    showWorkspaceView('study');
  }
  document.addEventListener('cfmi:bible-ready',init);
  if(window.CFMI_BIBLE_API)init();

  function moveExistingPanels(){
    const bibleSlot=$('dockBibleSlot'), commentarySlot=$('dockCommentarySlot');
    ['bibleWorkspace','bibleControls','bibleTools','contentsPanel','searchStatus','selectionTools','verseList','ebookReader', 'chapterNavDockPlaceholder'].forEach(id=>{
      const node=$(id);if(node&&id!=='chapterNavDockPlaceholder')bibleSlot.appendChild(node);
    });
    const chapterNav=document.querySelector('.workspace-main>.chapter-nav');if(chapterNav)bibleSlot.appendChild(chapterNav);
    const commentary=$('commentaryStudyPanel');if(commentary)commentarySlot.appendChild(commentary);
    // Keep the remaining existing bookmarks, highlights, plan and alarm sections below the desk.
    const studyPanels=document.querySelector('.workspace-main>.study-panels');
    if(studyPanels)studyPanels.classList.add('study-panels-secondary');
  }

  function setupDockPanels(){
    const grid=$('dockGrid');if(!grid)return;
    const panels=[...grid.querySelectorAll('.dock-panel')];
    const saved=read(KEYS.layout,{});
    if(Array.isArray(saved.order))saved.order.forEach(id=>{const panel=$(id);if(panel&&panel.parentElement===grid)grid.appendChild(panel);});
    panels.forEach(panel=>{
      const id=panel.id,head=panel.querySelector('.dock-panel-head');
      if(saved.hidden?.includes(id))panel.classList.add('dock-closed');
      if(saved.collapsed?.includes(id))panel.classList.add('dock-collapsed');
      head?.querySelector('[data-close]')?.addEventListener('click',()=>{panel.classList.add('dock-closed');saveDockState();renderDockRestoreButtons();});
      head?.querySelector('[data-minimize]')?.addEventListener('click',()=>{panel.classList.toggle('dock-collapsed');saveDockState();});
      head?.querySelector('[data-maximize]')?.addEventListener('click',()=>{
        const was=panel.classList.contains('dock-maximized');
        grid.querySelectorAll('.dock-panel.dock-maximized').forEach(p=>p.classList.remove('dock-maximized'));
        if(!was)panel.classList.add('dock-maximized');
      });
      head?.addEventListener('dragstart',e=>{panel.classList.add('dock-dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id);});
      head?.addEventListener('dragend',()=>panel.classList.remove('dock-dragging'));
      panel.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';panel.classList.add('dock-drop-target');});
      panel.addEventListener('dragleave',()=>panel.classList.remove('dock-drop-target'));
      panel.addEventListener('drop',e=>{
        e.preventDefault();panel.classList.remove('dock-drop-target');const from=$(e.dataTransfer.getData('text/plain'));
        if(from&&from!==panel){const rect=panel.getBoundingClientRect();const after=(e.clientY-rect.top)>(rect.height/2);grid.insertBefore(from,after?panel.nextSibling:panel);saveDockState();}
      });
      // Persist user-resized panel dimensions using CSS resize handles.
      if('ResizeObserver'in window){let saveTimer;new ResizeObserver(entries=>{const r=entries[0]?.contentRect;if(!r||panel.classList.contains('dock-maximized'))return;clearTimeout(saveTimer);saveTimer=setTimeout(()=>{const s=read(KEYS.layout,{});s.sizes=s.sizes||{};s.sizes[id]={width:Math.round(r.width),height:Math.round(r.height)};write(KEYS.layout,s);},350);}).observe(panel);}
    });
    if(saved.sizes)Object.entries(saved.sizes).forEach(([id,size])=>{const panel=$(id);if(panel&&size.width>220&&size.width<1100){panel.style.width=size.width+'px';panel.style.height=Math.max(150,Math.min(900,size.height))+'px';}});
    $('dockGrid').addEventListener('keydown',e=>{if(e.key==='Escape')grid.querySelectorAll('.dock-maximized').forEach(p=>p.classList.remove('dock-maximized'));});
    $('resetStudyLayout')?.addEventListener('click',()=>{localStorage.removeItem(KEYS.layout);location.reload();});
    $('booksPaneWidth')?.addEventListener('input',e=>document.documentElement.style.setProperty('--books-pane',e.target.value+'px'));
    $('commentaryPaneWidth')?.addEventListener('input',e=>document.documentElement.style.setProperty('--commentary-pane',e.target.value+'px'));
    $('dockRestoreButtons')?.addEventListener('click',e=>{const b=e.target.closest('[data-restore-panel]');if(!b)return;const p=$(b.dataset.restorePanel);p?.classList.remove('dock-closed');saveDockState();renderDockRestoreButtons();});
    grid.addEventListener('click',e=>{const b=e.target.closest('[data-maximize]');if(!b)return;});
    renderDockRestoreButtons();
    window.addEventListener('keydown',e=>{if(e.key==='Escape')grid.querySelectorAll('.dock-maximized').forEach(p=>p.classList.remove('dock-maximized'));});
  }
  function saveDockState(){const grid=$('dockGrid');write(KEYS.layout,{order:[...grid.children].map(p=>p.id),hidden:[...grid.querySelectorAll('.dock-closed')].map(p=>p.id),collapsed:[...grid.querySelectorAll('.dock-collapsed')].map(p=>p.id),sizes:read(KEYS.layout,{}).sizes||{}});renderDockRestoreButtons();}
  function renderDockRestoreButtons(){const host=$('dockRestoreButtons');if(!host)return;host.replaceChildren();$('dockGrid').querySelectorAll('.dock-panel.dock-closed').forEach(panel=>{const b=document.createElement('button');b.type='button';b.dataset.restorePanel=panel.id;b.textContent='＋ '+(panel.querySelector('.dock-panel-head strong')?.textContent||panel.id);host.append(b);});}

  function setupThemesAndFonts(){
    const theme=read(KEYS.theme,'dark');applyTheme(theme);$('workspaceTheme').value=theme;
    $('workspaceTheme').addEventListener('change',e=>applyTheme(e.target.value));
    const font=Number(read(KEYS.font,15)),verse=Number(read(KEYS.verseFont,110));
    $('studyFontSize').value=font;$('verseFontSize').value=verse;applyStudyFont(font);applyVerseFont(verse);
    $('studyFontSize').addEventListener('input',e=>applyStudyFont(Number(e.target.value)));
    $('verseFontSize').addEventListener('input',e=>applyVerseFont(Number(e.target.value)));
    const themeBtn=$('themeBtn');themeBtn?.addEventListener('click',()=>{const order=themeNames;const current=read(KEYS.theme,'dark');applyTheme(order[(order.indexOf(current)+1)%order.length]);});
  }
  function applyTheme(theme){
    if(!themeNames.includes(theme))theme='dark';
    document.body.classList.remove(...themeNames.map(t=>'theme-'+t),'light');document.body.classList.add('theme-'+theme);
    if(theme==='light'||theme==='parchment')document.body.classList.add('light');
    write(KEYS.theme,theme);if($('workspaceTheme'))$('workspaceTheme').value=theme;
  }
  function applyStudyFont(size){size=Math.max(12,Math.min(22,size));document.documentElement.style.fontSize=size+'px';document.documentElement.style.setProperty('--study-font-size',size+'px');text($('studyFontValue'),size+'px');write(KEYS.font,size);}
  function applyVerseFont(value){value=Math.max(85,Math.min(160,value));document.documentElement.style.setProperty('--verse-size',(value/100)+'rem');text($('verseFontValue'),(value/100).toFixed(2)+'rem');write(KEYS.verseFont,value);}
  function setupWorkspaceTabs(){
    document.querySelectorAll('.workspace-view-tab').forEach(btn=>btn.addEventListener('click',()=>showWorkspaceView(btn.dataset.view)));
  }
  function showWorkspaceView(view){
    if(!['study','worship','service'].includes(view))view='study';
    ['study','worship','service'].forEach(name=>$(name==='study'?'studyView':name==='worship'?'worshipView':'serviceView').classList.toggle('hidden',name!==view));
    document.querySelectorAll('.workspace-view-tab').forEach(btn=>btn.classList.toggle('active',btn.dataset.view===view));
    document.querySelectorAll('[data-workspace-view]').forEach(btn=>btn.classList.toggle('active',btn.dataset.workspaceView===view));
    if(view==='worship')renderSongLibrary();if(view==='service'){renderServicePlaylist();renderScenes();}
    localStorage.setItem('cfmi.workspace.lastView',view);
  }

  function setupBooks(){
    const books=window.CFMI_BIBLE_API.getBooks(),host=$('bookNavigator');
    const filter=$('bookFilter');
    function render(){const q=filter.value.trim().toLowerCase();host.replaceChildren();books.filter(name=>name.toLowerCase().includes(q)).forEach(name=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.className=(name===window.CFMI_BIBLE_API.getCurrent().book?'active':'');b.addEventListener('click',()=>window.CFMI_BIBLE_API.changeBook(name,'1'));host.append(b);});}
    filter.addEventListener('input',render);window.addEventListener('cfmi:chapter-rendered',render);render();
  }
  let installedBibleResources=[];
  async function setupBibleTabs(){
    const host=$('bibleVersionTabs');if(!host)return;
    async function render(){
      const items=await window.CFMIResources.all();
      installedBibleResources=items.filter(x=>x.kind==='bible');
      const bibles=[{id:'KJV',name:'KJV'},...installedBibleResources.filter(x=>x.id!=='KJV').map(x=>({id:x.id,name:(x.name||x.id).replace(/Version/,'').slice(0,20)}))];
      host.replaceChildren();
      bibles.forEach(item=>{
        const b=document.createElement('button');b.type='button';b.textContent=item.name;b.dataset.translation=item.id;
        b.classList.toggle('active',item.id===window.CFMI_BIBLE_API.getTranslation());b.title=item.name+' · offline';
        b.addEventListener('click',()=>{const select=$('translationSelect');select.value=item.id;select.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(render,200);});
        host.append(b);
      });
      const parallel=$('parallelTranslationSelect');
      if(parallel){
        const selected=new Set([...parallel.selectedOptions].map(o=>o.value));
        const hasSavedChoice=selected.size>0;
        let defaultChosen=false;
        parallel.replaceChildren();
        installedBibleResources.forEach(item=>{
          const option=document.createElement('option');option.value=item.id;option.textContent=item.name||item.id;
          if(selected.has(item.id))option.selected=true;
          else if(!hasSavedChoice&&!defaultChosen&&item.id!==window.CFMI_BIBLE_API.getTranslation()){option.selected=true;defaultChosen=true;}
          parallel.append(option);
        });
      }
    }
    $('openParallelCompare')?.addEventListener('click',()=>{
      $('parallelBiblePanel').classList.remove('hidden');
      $('openParallelCompare').classList.add('hidden');
      $('closeParallelCompare').classList.remove('hidden');
      renderParallelBibleComparison();
    });
    $('closeParallelCompare')?.addEventListener('click',()=>{
      $('parallelBiblePanel').classList.add('hidden');
      $('openParallelCompare').classList.remove('hidden');
      $('closeParallelCompare').classList.add('hidden');
    });
    $('refreshParallelBibles')?.addEventListener('click',renderParallelBibleComparison);
    $('parallelTranslationSelect')?.addEventListener('change',renderParallelBibleComparison);
    window.addEventListener('cfmi:chapter-rendered',()=>{render();if(!$('parallelBiblePanel')?.classList.contains('hidden'))renderParallelBibleComparison();});
    await render();
  }
  function renderParallelBibleComparison(){
    const host=$('parallelBibleColumns');if(!host)return;
    const api=window.CFMI_BIBLE_API,current=api.getCurrent(),base=api.getChapter(current.book,current.chapter);
    const chosen=[...($('parallelTranslationSelect')?.selectedOptions||[])].map(option=>option.value);
    const columns=[{name:current.translation||'Current translation',verses:base}];
    chosen.forEach(id=>{
      if(id===current.translation)return;
      const resource=installedBibleResources.find(item=>item.id===id);
      if(!resource?.data)return;
      const matchingBook=Object.keys(resource.data).find(name=>name.toLowerCase()===current.book.toLowerCase());
      const verses=matchingBook?resource.data[matchingBook]?.chapters?.[String(current.chapter)]:null;
      if(verses)columns.push({name:resource.name||id,verses});
    });
    host.replaceChildren();
    if(columns.length===1){
      const p=document.createElement('p');p.className='parallel-bible-note';
      p.textContent='Select one or more additional installed translations above to compare this chapter.';
      host.append(p);
    }
    const numbers=[...new Set(columns.flatMap(column=>Object.keys(column.verses||{})))].sort((a,b)=>Number(a)-Number(b));
    columns.forEach(column=>{
      const section=document.createElement('section');section.className='parallel-bible-column';
      const heading=document.createElement('h4');heading.textContent=column.name;
      const body=document.createElement('div');body.className='parallel-bible-column-text';
      numbers.forEach(number=>{
        const value=column.verses?.[number];if(value===undefined)return;
        const paragraph=document.createElement('p');const marker=document.createElement('sup');marker.textContent=number+' ';
        const span=document.createElement('span');span.textContent=value;paragraph.append(marker,span);body.append(paragraph);
      });
      section.append(heading,body);host.append(section);
    });
  }

  function setupDictionary(){
    const select=$('studyDictionarySelect');
    async function load(){const items=await window.CFMIResources.all();const dictionaries=items.filter(x=>x.kind==='dictionary');select.replaceChildren();if(!dictionaries.length){const op=document.createElement('option');op.textContent='No dictionary installed';op.value='';select.append(op);currentDictionaryId='';return;}
      dictionaries.forEach(item=>{const op=document.createElement('option');op.value=item.id;op.textContent=item.name;select.append(op);});currentDictionaryId=dictionaries[0].id;
    }
    async function search(){const query=$('dictionaryQuery').value.trim(),host=$('dictionaryResults');host.replaceChildren();if(!query){text(host,'Enter a word or phrase to search the installed dictionaries.');return;}const id=select.value;if(!id){text(host,'Install a dictionary from Resource Library first.');return;}const results=await window.CFMIResources.searchDictionary(id,query);renderResultCards(host,results.map(x=>({title:x.term,body:x.definition,source:select.selectedOptions[0]?.textContent||id})));if(!results.length)text(host,'No matches in this installed dictionary.');}
    $('dictionarySearchBtn').addEventListener('click',search);$('dictionaryQuery').addEventListener('keydown',e=>{if(e.key==='Enter')search();});select.addEventListener('change',()=>{currentDictionaryId=select.value;});load().catch(err=>text($('dictionaryResults'),err.message));
    document.querySelectorAll('[data-dock-tab]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-dock-tab]').forEach(b=>b.classList.toggle('active',b===btn));$('dictionaryTab').classList.toggle('hidden',btn.dataset.dockTab!=='dictionary');$('assistantTab').classList.toggle('hidden',btn.dataset.dockTab!=='assistant');}));
    $('researchSearchBtn').addEventListener('click',runResearch);$('researchQuery').addEventListener('keydown',e=>{if(e.key==='Enter')runResearch();});
  }
  async function runResearch(){
    const q=$('researchQuery').value.trim().toLowerCase(),host=$('researchResults');host.replaceChildren();if(!q){text(host,'Enter a topic or word to search.');return;}
    const results=[];const api=window.CFMI_BIBLE_API;
    for(const book of api.getBooks()){
      for(const chapterNo of api.getChapters(book)){
        const c=chapterNo;const verses=api.getChapter(book,String(c));for(const [v,words] of Object.entries(verses)){if(String(words).toLowerCase().includes(q)){results.push({title:`${book} ${c}:${v}`,body:words,source:'Installed Bible'});if(results.length>=60)break;}}
        if(results.length>=60)break;
      }
      if(results.length>=60)break;
    }
    const resources=await window.CFMIResources.all();
    for(const dict of resources.filter(x=>x.kind==='dictionary')){
      const found=await window.CFMIResources.searchDictionary(dict.id,q);found.slice(0,12).forEach(item=>results.push({title:item.term,body:item.definition,source:dict.name}));
    }
    const current=api.getCurrent();
    for(const commentary of resources.filter(x=>x.kind==='commentary')){
      const match=(commentary.books||[]).find(b=>(b.commonName||b.name||'').toLowerCase()===current.book.toLowerCase());
      if(match){const record=await window.CFMIResources.getCommentaryChapter(commentary.id,match.id,Number(current.chapter));if(record){const body=[record.introduction||'',...Object.values(record.verses||{})].join('\n\n');if(body.toLowerCase().includes(q))results.push({title:`${commentary.name} · ${current.book} ${current.chapter}`,body:body.slice(0,2200),source:'Installed commentary'});}}
    }
    renderResultCards(host,results.slice(0,100));if(!results.length)text(host,'No matches found in the currently installed Bible, dictionaries or commentaries.');
    const status=document.createElement('p');status.className='research-footnote';status.textContent=`${Math.min(results.length,100)} result(s) · Searched on this device. No internet connection was used.`;host.append(status);
  }
  function renderResultCards(host,items){host.replaceChildren();items.forEach(item=>{const card=document.createElement('article');card.className='research-result';const head=document.createElement('strong');head.textContent=item.title;const body=document.createElement('p');body.textContent=item.body;const meta=document.createElement('small');meta.textContent=item.source||'';card.append(head,body,meta);host.append(card);});}

  function setupEditors(){
    document.querySelectorAll('[data-editor-tab]').forEach(btn=>btn.addEventListener('click',()=>switchEditor(btn.dataset.editorTab)));
    $('studyNoteEditor').addEventListener('input',scheduleNoteSave);$('topicNoteTitle').addEventListener('input',scheduleNoteSave);
    $('saveStudyNote').addEventListener('click',saveActiveNote);$('clearStudyNote').addEventListener('click',()=>{if(!confirm('Clear this note from this device?'))return;$('studyNoteEditor').value='';$('topicNoteTitle').value='';saveActiveNote();});
    $('exportStudyNotes').addEventListener('click',exportNotes);
    window.addEventListener('cfmi:chapter-rendered',refreshNotesContext);
    refreshNotesContext();renderSavedNotes();switchEditor('study');
  }
  function currentNoteContext(){const c=window.CFMI_BIBLE_API.getCurrent();return c.book+'|'+c.chapter;}
  function noteKey(tab){const ref=currentNoteContext();if(tab==='journal')return 'journal|'+new Date().toISOString().slice(0,10);return tab+'|'+ref;}
  function switchEditor(tab){
 if(activeNoteKey){clearTimeout(noteSaveTimer);saveActiveNote();}
 currentEditor=tab;
 document.querySelectorAll('[data-editor-tab]').forEach(b=>b.classList.toggle('active',b.dataset.editorTab===tab));
 $('topicTitleWrap').classList.toggle('hidden',tab!=='topic');
 activeNoteKey=noteKey(tab);
 const saved=noteCache[activeNoteKey]||{};
 $('studyNoteEditor').value=saved.body||'';
 $('topicNoteTitle').value=saved.title||'';
 text($('noteReference'),tab==='journal'?'Journal · '+new Date().toLocaleDateString():tab==='presenter'?'Private presenter notes · '+currentNoteContext():currentNoteContext()+' · '+tab+' notes');
 text($('noteSaveStatus'),saved.savedAt?'Saved '+new Date(saved.savedAt).toLocaleTimeString():'Not saved yet');
}
  let noteSaveTimer=null;
  function scheduleNoteSave(){text($('noteSaveStatus'),'Unsaved changes…');clearTimeout(noteSaveTimer);noteSaveTimer=setTimeout(saveActiveNote,450);}
  function saveActiveNote(){
 if(!activeNoteKey)activeNoteKey=noteKey(currentEditor);
 const parts=activeNoteKey.split('|');
 const reference=parts[0]==='journal'?currentNoteContext():(parts.length>=3?parts.slice(1).join('|'):currentNoteContext());
 noteCache[activeNoteKey]={title:$('topicNoteTitle').value.trim(),body:$('studyNoteEditor').value,savedAt:new Date().toISOString(),reference};
 const ok=write(KEYS.notes,noteCache);
 text($('noteSaveStatus'),ok?'Saved offline · '+new Date().toLocaleTimeString():'Could not save. Device storage may be full.');
 renderSavedNotes();
}
  function refreshNotesContext(){if(!$('studyNoteEditor'))return;saveActiveNote();switchEditor(currentEditor);}
  function renderSavedNotes(){
 const host=$('savedNotesList');if(!host)return;host.replaceChildren();
 const entries=Object.entries(noteCache).filter(([,v])=>v.body||v.title).sort((a,b)=>(b[1].savedAt||'').localeCompare(a[1].savedAt||'')).slice(0,12);
 text($('noteCount'),Object.keys(noteCache).length+' saved note record(s)');
 entries.forEach(([key,item])=>{
  const button=document.createElement('button');button.type='button';
  button.textContent=(item.title||item.reference||key)+' · '+new Date(item.savedAt||Date.now()).toLocaleDateString();
  button.addEventListener('click',()=>{
   clearTimeout(noteSaveTimer);if(activeNoteKey)saveActiveNote();
   const tab=key.split('|')[0];currentEditor=['journal','study','topic','presenter'].includes(tab)?tab:'study';
   document.querySelectorAll('[data-editor-tab]').forEach(b=>b.classList.toggle('active',b.dataset.editorTab===currentEditor));
   $('topicTitleWrap').classList.toggle('hidden',currentEditor!=='topic');
   const reference=String(item.reference||'').split('|');
   if(currentEditor!=='journal'&&reference.length>=2&&window.CFMI_BIBLE_API.getBooks().includes(reference[0])){
    const current=window.CFMI_BIBLE_API.getCurrent();
    if(current.book!==reference[0]||String(current.chapter)!==String(reference[1]))window.CFMI_BIBLE_API.changeBook(reference[0],reference[1]);
   }
   activeNoteKey=key;
   $('studyNoteEditor').value=item.body||'';
   $('topicNoteTitle').value=item.title||'';
   text($('noteReference'),item.reference||key);
   text($('noteSaveStatus'),item.savedAt?'Saved '+new Date(item.savedAt).toLocaleTimeString():'Not saved yet');
  });
  host.append(button);
 });
}
  function exportNotes(){const blob=new Blob([JSON.stringify(noteCache,null,2)],{type:'application/json'});downloadBlob(blob,'CFMI-Study-Notes.json');}

  const WORSHIPCOMMONS_CATALOG_URL='https://raw.githubusercontent.com/ChurchApps/WorshipCommonsContent/main/catalog.json';
  const WORSHIPCOMMONS_SOURCE_URL='https://github.com/ChurchApps/WorshipCommonsContent';
  const SHONA_KRISTU_JSON_URL='https://raw.githubusercontent.com/rejnac-foundation/shona-hymnal/main/Kristu%20MuNzwiyo%20Lyrics.json';
  const SONG_COLLECTIONS={
    'worshipcommons-en-pd':{name:'English public-domain hymns',language:'English',license:'PD',statusId:'englishPDResourceStatus'},
    'worshipcommons-en-wc':{name:'English WorshipCommons songs',language:'English',license:'WC 1.0',statusId:'englishWCResourceStatus'},
    'rejnac-kristu-munzwiyo-shona':{name:'Kristu MuNzwiyo · Shona',language:'Shona',license:'MIT repository · confirm hymn-text rights',statusId:'shonaResourceStatus'},
    'shona-local-import':{name:'Authorised Shona JSON songbooks',language:'Shona',license:'User-supplied · rights confirmed'}
  };
  function cleanPublicDomainChordPro(value){
    const chordPattern=/\[\s*[A-G](?:#|b)?(?:(?:maj|min|m|dim|aug|sus|add|M)?\d*)?(?:\/[A-G](?:#|b)?(?:maj|min|m)?\d*)?\s*\]/g;
    return String(value||'').replace(/\r/g,'').split('\n').map(line=>{
      const trimmed=line.trim();
      if(!trimmed)return '';
      if(/^\{(?:c|comment):\s*([^}]+)\}$/i.test(trimmed))return '['+trimmed.replace(/^\{(?:c|comment):\s*|\}$/gi,'').trim()+']';
      if(/^(?:Verse|Chorus|Bridge|Refrain|Pre-Chorus|Intro|Outro|Tag)\s*\d*$/i.test(trimmed))return '['+trimmed.replace(/\s+/g,' ').trim()+']';
      return line.replace(chordPattern,'').replace(/\{(?:[^{}]+)\}/g,'').replace(/[ \t]+$/,'');
    }).join('\n').replace(/\n{3,}/g,'\n\n').trim();
  }
  function mapKristuMuNzwiyo(data){
    const rawSongs=Array.isArray(data)?data:(Array.isArray(data?.Songs)?data.Songs:[]);
    return rawSongs.map((row,index)=>{
      const verses=Array.isArray(row?.Verses)?row.Verses:[];
      let verseNo=0;
      const parts=[];
      verses.forEach(part=>{
        const lyric=String(part?.Text||part?.text||'').trim();
        if(!lyric)return;
        if(Number(part?.Tag)===1||String(part?.Tag||'').toLowerCase()==='chorus'){
          parts.push('[Chorus]\n'+lyric);
        }else{
          verseNo++;
          parts.push('[Verse '+verseNo+']\n'+lyric);
        }
      });
      const title=String(row?.Text||row?.Title||row?.title||'').trim();
      const externalId=String(row?.ID??row?.id??index+1);
      const lyrics=parts.join('\n\n').trim()||String(row?.Lyrics||row?.lyrics||'').trim();
      if(!title||!lyrics)return null;
      return {
        id:uid(),title,language:'Shona',
        credit:'Kristu MuNzwiyo · Rejnac Foundation',
        lyrics,sourceId:'KM-'+externalId,sourceName:'Rejnac Foundation · Kristu MuNzwiyo',
        sourceUrl:'https://github.com/rejnac-foundation/shona-hymnal',
        license:'MIT (source repository); verify underlying hymnal rights',
        rightsNote:'The source repository declares MIT. Confirm permissions for the underlying hymn texts in your church and territory.',
        sourceCollectionId:'rejnac-kristu-munzwiyo-shona',
        sourceCollectionName:SONG_COLLECTIONS['rejnac-kristu-munzwiyo-shona'].name,
        createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()
      };
    }).filter(Boolean);
  }
  function getCollectionSongCount(collectionId){
    return songs.filter(song=>song.sourceCollectionId===collectionId).length;
  }
  function renderSongResources(){
    const definitions=[
      ['worshipcommons-en-pd','englishPDResourceStatus','removeEnglishPD','Install English PD hymns'],
      ['worshipcommons-en-wc','englishWCResourceStatus','removeEnglishWC','Install free-for-worship songs'],
      ['rejnac-kristu-munzwiyo-shona','shonaResourceStatus','removeShonaKristu','Install Shona hymnal']
    ];
    definitions.forEach(([collectionId,statusId,removeId])=>{
      const count=getCollectionSongCount(collectionId);
      const status=$(statusId),remove=$(removeId);
      const localShonaCount=collectionId==='rejnac-kristu-munzwiyo-shona'?getCollectionSongCount('shona-local-import'):0;
      if(status){
        if(count)status.textContent=`Installed · ${count} song(s) stored offline on this device.`;
        else if(localShonaCount)status.textContent=`Kristu MuNzwiyo is not installed. ${localShonaCount} song(s) from other authorised Shona JSON imports are stored offline below.`;
        else status.textContent='Not installed on this device.';
      }
      if(remove)remove.disabled=count===0;
    });
    const host=$('installedSongCollections');if(!host)return;
    host.replaceChildren();
    const collections=Object.keys(SONG_COLLECTIONS).map(id=>({id,...SONG_COLLECTIONS[id],count:getCollectionSongCount(id)})).filter(item=>item.count>0);
    if(!collections.length){text(host,'No external collections installed yet.');return;}
    collections.forEach(item=>{
      const line=document.createElement('div');line.className='installed-song-collection';
      const label=document.createElement('span');label.textContent=item.name+' · '+item.count+' songs';
      const remove=document.createElement('button');remove.type='button';remove.className='secondary-btn compact';remove.textContent='Remove';
      remove.addEventListener('click',()=>uninstallSongCollection(item.id));
      line.append(label,remove);host.append(line);
    });
  }
  function saveSongCollectionMetadata(collectionId,count,sourceUrl){
    const meta=SONG_COLLECTIONS[collectionId];if(!meta)return;
    installedSongCollections=installedSongCollections.filter(item=>item.id!==collectionId);
    installedSongCollections.push({id:collectionId,name:meta.name,language:meta.language,license:meta.license,count,sourceUrl,installedAt:new Date().toISOString()});
    write(KEYS.songCollections,installedSongCollections);
    renderSongResources();
  }
  function uninstallSongCollection(collectionId){
    const meta=SONG_COLLECTIONS[collectionId];if(!meta)return;
    const count=getCollectionSongCount(collectionId);if(!count)return;
    if(!confirm(`Remove ${count} songs from "${meta.name}" on this device? This does not affect your other songs. Export the songbook first if you want to keep a copy.`))return;
    songs=songs.filter(song=>song.sourceCollectionId!==collectionId);
    if(!write(KEYS.songs,songs)){text($('songStatus'),'Could not remove this collection. Device storage may be unavailable.');return;}
    installedSongCollections=installedSongCollections.filter(item=>item.id!==collectionId);
    write(KEYS.songCollections,installedSongCollections);
    renderSongLibrary();renderSongResources();
    text($('songStatus'),meta.name+' removed from this device. Other songs were preserved.');
  }
  function addImportedCollectionSongs(collectionId,records,sourceUrl){
    const existingIds=new Set(songs.map(song=>song.sourceId).filter(Boolean));
    const existingTitles=new Set(songs.map(song=>(song.language+'|'+song.title).toLowerCase()));
    const imported=[];let skipped=0,invalid=0;
    records.forEach(record=>{
      const sourceId=String(record.sourceId||'');
      const title=String(record.title||'').trim();
      const lyrics=String(record.lyrics||'').trim();
      const lang=record.language==='Shona'?'Shona':'English';
      if(!title||!lyrics){invalid++;return;}
      if((sourceId&&existingIds.has(sourceId))||existingTitles.has((lang+'|'+title).toLowerCase())){
        skipped++;
        const prior=songs.find(song=>(sourceId&&song.sourceId===sourceId)||((song.language+'|'+song.title).toLowerCase()===(lang+'|'+title).toLowerCase()));
        if(prior&&prior.sourceName===record.sourceName&&!prior.sourceCollectionId){
          prior.sourceCollectionId=collectionId;prior.sourceCollectionName=SONG_COLLECTIONS[collectionId]?.name||collectionId;
        }
        return;
      }
      imported.push({
        id:uid(),title,language:lang,credit:String(record.credit||''),
        lyrics,sourceId,sourceName:String(record.sourceName||''),
        sourceUrl:String(record.sourceUrl||sourceUrl||''),license:String(record.license||''),
        rightsNote:String(record.rightsNote||''),year:record.year||'',
        sourceCollectionId:collectionId,sourceCollectionName:SONG_COLLECTIONS[collectionId]?.name||collectionId,
        createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()
      });
      if(sourceId)existingIds.add(sourceId);
      existingTitles.add((lang+'|'+title).toLowerCase());
    });
    if(!imported.length&&skipped===0)return {imported:0,skipped,invalid};
    const merged=[...songs,...imported];
    if(!write(KEYS.songs,merged))throw new Error('The browser could not save the songs. Device storage may be full; export or remove some songs and retry.');
    songs=merged;
    saveSongCollectionMetadata(collectionId,getCollectionSongCount(collectionId),sourceUrl);
    renderSongLibrary();
    return {imported:imported.length,skipped,invalid};
  }
  async function installWorshipCommonsCollection(license){
    const collectionId=license==='PD'?'worshipcommons-en-pd':'worshipcommons-en-wc';
    const button=$(license==='PD'?'installEnglishPD':'installEnglishWC');
    if(!button)return;
    if(!navigator.onLine){text($(SONG_COLLECTIONS[collectionId].statusId),'Connect to the internet once to install this collection. It will remain available offline afterwards.');return;}
    const original=button.textContent;button.disabled=true;button.textContent='Downloading catalogue…';
    const meta=SONG_COLLECTIONS[collectionId];
    text($(meta.statusId),'Downloading the source catalogue and checking each song licence…');
    try{
      const response=await fetch(WORSHIPCOMMONS_CATALOG_URL,{mode:'cors',cache:'no-store',credentials:'omit'});
      if(!response.ok)throw new Error('Catalogue download failed (HTTP '+response.status+').');
      const catalogue=await response.json();
      if(!Array.isArray(catalogue?.rows))throw new Error('The catalogue does not contain a valid rows list.');
      const candidates=catalogue.rows.filter(row=>
        row&&row.status==='approved'&&row.license===license&&row.language==='English'&&
        typeof row.chordPro==='string'&&row.chordPro.trim()
      );
      candidates.sort((a,b)=>((Number(b.churchCount)||0)+(Number(b.hymnalCount)||0))-((Number(a.churchCount)||0)+(Number(a.hymnalCount)||0)));
      const records=candidates.map(row=>{
        const asset=String(row.midiUrl||row.artUrl||row.compositionZipUrl||'songs/en');
        const folder=asset.split('/').slice(0,3).join('/');
        const credits=[row.writer||'Traditional',row.attribution||''].filter(Boolean);
        const rights=license==='PD'
          ?'WorshipCommons marks this song PD (best-effort and US-centric). Check whether the specific text is public domain in your country.'
          :'WorshipCommons License 1.0: permitted for worship gatherings and related preparation/sharing. Commercial rights remain with the writer.';
        return {
          title:row.title,language:'English',credit:credits.join(' · ')||'Traditional',
          lyrics:cleanPublicDomainChordPro(row.chordPro),sourceId:String(row.id||''),
          sourceName:'WorshipCommons Content',sourceUrl:WORSHIPCOMMONS_SOURCE_URL+'/tree/main/'+folder,
          license:license==='PD'?'Public domain (WorshipCommons; US best-effort)':'WorshipCommons License 1.0 (worship use)',
          rightsNote:rights,year:row.year||''
        };
      });
      const result=addImportedCollectionSongs(collectionId,records,WORSHIPCOMMONS_SOURCE_URL);
      if(!result.imported&&!result.skipped)throw new Error('No approved English lyrics were available for this licence category.');
      const label=license==='PD'?'English public-domain hymns':'English free-for-worship songs';
      text($(meta.statusId),`Installed ${getCollectionSongCount(collectionId)} song(s) in this collection. ${result.imported} new, ${result.skipped} duplicates skipped. Available offline.`);
      text($('songStatus'),`${label}: ${result.imported} new song(s) installed; ${result.skipped} duplicates skipped. Source: WorshipCommons. Available offline.`);
    }catch(error){
      console.error('CFMI songbook installation failed:',error);
      const cors=/Failed to fetch|NetworkError|CORS/i.test(error.message||'');
      text($(meta.statusId),'Could not install this collection: '+error.message+(cors?' The browser may have blocked the source request; check your connection and try again.':''));
    }finally{
      button.disabled=false;button.textContent=original;
      renderSongResources();
    }
  }
  async function installShonaKristuCollection(){
    const button=$('installShonaKristu');
    if(!button)return;
    if(!$('confirmShonaSongRights')?.checked){
      text($('shonaResourceStatus'),'Please confirm that your church has checked and is permitted to use and project this hymnal before installing.');
      return;
    }
    if(!navigator.onLine){text($('shonaResourceStatus'),'Connect to the internet once to install the Shona hymnal. It will remain available offline afterwards.');return;}
    const original=button.textContent;button.disabled=true;button.textContent='Downloading Shona hymnal…';
    text($('shonaResourceStatus'),'Downloading the Kristu MuNzwiyo JSON songbook and formatting verses / choruses…');
    try{
      const response=await fetch(SHONA_KRISTU_JSON_URL,{mode:'cors',cache:'no-store',credentials:'omit'});
      if(!response.ok)throw new Error('Shona songbook download failed (HTTP '+response.status+').');
      const data=await response.json();
      if(!Array.isArray(data?.Songs))throw new Error('The downloaded Shona file has no Songs list.');
      const records=mapKristuMuNzwiyo(data);
      if(records.length<200)throw new Error('The Shona songbook returned only '+records.length+' readable songs; expected about 300. Nothing was installed.');
      const result=addImportedCollectionSongs('rejnac-kristu-munzwiyo-shona',records,SHONA_KRISTU_JSON_URL);
      if(!result.imported&&!result.skipped)throw new Error('No Shona songs were available to install.');
      const label=`Installed ${getCollectionSongCount('rejnac-kristu-munzwiyo-shona')} Shona songs. ${result.imported} new, ${result.skipped} duplicates skipped.`;
      text($('shonaResourceStatus'),label+' Saved offline on this device.');
      text($('songStatus'),'Kristu MuNzwiyo Shona collection installed. '+result.imported+' new songs imported; '+result.skipped+' duplicates skipped. Source and licence information are attached to each song.');
    }catch(error){
      console.error('CFMI Shona songbook installation failed:',error);
      const cors=/Failed to fetch|NetworkError|CORS/i.test(error.message||'');
      text($('shonaResourceStatus'),'Could not install Shona hymnal: '+error.message+(cors?' The browser may have blocked the source request; try again or use the authorised Shona JSON import below.':''));
    }finally{
      button.disabled=false;button.textContent=original;
      renderSongResources();
    }
  }
  async function importAuthorisedShonaSongbookFile(event){
    const file=event.target.files?.[0];if(!file)return;
    if(!$('confirmShonaSongRights')?.checked){
      text($('shonaResourceStatus'),'Confirm that you have permission to use and project this Shona songbook before importing.');
      event.target.value='';return;
    }
    try{
      const data=JSON.parse(await file.text());
      const records=data?.Songs?mapKristuMuNzwiyo(data):Array.isArray(data)?data.map(row=>{
        const title=String(row?.title||row?.Title||row?.Text||'').trim();
        let lyrics=String(row?.lyrics||row?.Lyrics||row?.chordPro||row?.ChordPro||'').trim();
        if(!lyrics&&Array.isArray(row?.Verses))lyrics=mapKristuMuNzwiyo({Songs:[row]})[0]?.lyrics||'';
        return {title,language:'Shona',credit:String(row?.credit||row?.author||row?.Author||'User-provided Shona songbook'),lyrics,sourceName:file.name,sourceUrl:'',license:'User supplied · rights confirmed by importer',sourceId:'LOCAL-SHONA-'+String(row?.id||row?.ID||uid())};
      }):Array.isArray(data?.songs)?data.songs.map(row=>{const title=String(row?.title||row?.Title||row?.Text||'').trim();let lyrics=String(row?.lyrics||row?.Lyrics||row?.chordPro||row?.ChordPro||'').trim();if(!lyrics&&Array.isArray(row?.Verses))lyrics=mapKristuMuNzwiyo({Songs:[row]})[0]?.lyrics||'';return {title,language:'Shona',credit:String(row?.credit||row?.author||row?.Author||'User-provided Shona songbook'),lyrics,sourceName:file.name,license:'User supplied · rights confirmed',sourceId:'LOCAL-SHONA-'+String(row?.id||row?.ID||uid())};}):[];
      const normalized=records.map(row=>({...row,language:'Shona'})).filter(row=>row.title&&row.lyrics);
      if(!normalized.length)throw new Error('No Shona songs were found. Use a JSON array with title/lyrics or a Kristu MuNzwiyo Songs list.');
      const result=addImportedCollectionSongs('shona-local-import',normalized,'User-provided authorised Shona JSON');
      text($('shonaResourceStatus'),`Imported ${result.imported} Shona song(s). ${result.skipped} duplicate(s) skipped. Available offline.`);
      text($('songStatus'),'Authorised Shona songbook installed from '+file.name+'.');
    }catch(error){
      text($('shonaResourceStatus'),'Could not import Shona JSON: '+error.message);
    }finally{
      event.target.value='';renderSongResources();
    }
  }

  function setupSongs(){
    $('songSearch').addEventListener('input',renderSongLibrary);$('songLanguageFilter').addEventListener('change',renderSongLibrary);
    $('saveSong').addEventListener('click',saveSong);$('newSong').addEventListener('click',clearSongEditor);$('deleteSong').addEventListener('click',deleteSong);
    $('songLibraryList').addEventListener('click',e=>{const card=e.target.closest('[data-song-id]');if(card)loadSong(card.dataset.songId);});
    document.querySelectorAll('[data-insert-section]').forEach(b=>b.addEventListener('click',()=>insertSongSection(b.dataset.insertSection)));
    $('importSongbook').addEventListener('click',()=>$('songbookFile').click());$('songbookFile').addEventListener('change',importSongs);
    $('installEnglishPD').addEventListener('click',()=>installWorshipCommonsCollection('PD'));
    $('installEnglishWC').addEventListener('click',()=>installWorshipCommonsCollection('WC'));
    $('installShonaKristu').addEventListener('click',installShonaKristuCollection);
    $('removeEnglishPD').addEventListener('click',()=>uninstallSongCollection('worshipcommons-en-pd'));
    $('removeEnglishWC').addEventListener('click',()=>uninstallSongCollection('worshipcommons-en-wc'));
    $('removeShonaKristu').addEventListener('click',()=>uninstallSongCollection('rejnac-kristu-munzwiyo-shona'));
    $('shonaSongbookFile').addEventListener('change',importAuthorisedShonaSongbookFile);
    $('confirmShonaSongRights').addEventListener('change',()=>{
      $('installShonaKristu').disabled=!$('confirmShonaSongRights').checked;
      if(!$('confirmShonaSongRights').checked)text($('shonaResourceStatus'),'Rights confirmation is required before installing this Shona hymnal.');
    });
    $('exportSongbook').addEventListener('click',()=>downloadBlob(new Blob([JSON.stringify(songs,null,2)],{type:'application/json'}),'CFMI-Worship-Songbook.json'));
    $('addSongToPlaylist').addEventListener('click',()=>{const song=songs.find(x=>x.id===currentSongId);if(song)addServiceItem({type:'song',title:song.title,text:song.lyrics,language:song.language});});
    $('previewSelectedSong').addEventListener('click',()=>projectSelectedSong(false));$('publishSelectedSong').addEventListener('click',()=>projectSelectedSong(true));
    renderSongResources();
  }
  function renderSongLibrary(){const host=$('songLibraryList');if(!host)return;host.replaceChildren();const q=$('songSearch')?.value?.trim().toLowerCase()||'',lang=$('songLanguageFilter')?.value||'all';const visible=songs.filter(s=>(lang==='all'||s.language===lang)&&(!q||[s.title,s.credit,s.language,s.lyrics].join(' ').toLowerCase().includes(q)));if(!visible.length){text(host,'No songs match. Add a song or import a songbook JSON. Only use lyrics you own or are licensed to use.');return;}visible.forEach(song=>{const b=document.createElement('button');b.type='button';b.className='song-library-item'+(song.id===currentSongId?' active':'');b.dataset.songId=song.id;const t=document.createElement('strong');t.textContent=song.title;const m=document.createElement('small');m.textContent=song.language+' · '+(song.credit||'Credit not supplied')+(song.license?' · '+song.license:'');b.append(t,m);host.append(b);});}
  function saveSong(){const title=$('songTitle').value.trim(),lyrics=$('songLyrics').value.trim();if(!title||!lyrics){text($('songStatus'),'Enter a song title and lyrics before saving.');return;}let song=songs.find(x=>x.id===currentSongId);if(!song){song={id:uid(),createdAt:new Date().toISOString()};songs.push(song);currentSongId=song.id;}Object.assign(song,{title,language:$('songLanguage').value,credit:$('songCredit').value.trim(),lyrics,updatedAt:new Date().toISOString()});write(KEYS.songs,songs);renderSongLibrary();$('deleteSong').disabled=false;$('addSongToPlaylist').disabled=false;$('previewSelectedSong').disabled=false;$('publishSelectedSong').disabled=false;text($('songStatus'),title+' saved offline.');}
  function loadSong(id){const song=songs.find(x=>x.id===id);if(!song)return;currentSongId=id;$('songId').value=id;$('songTitle').value=song.title;$('songLanguage').value=song.language;$('songCredit').value=song.credit||'';$('songLyrics').value=song.lyrics;$('deleteSong').disabled=false;$('addSongToPlaylist').disabled=false;$('previewSelectedSong').disabled=false;$('publishSelectedSong').disabled=false;renderSongLibrary();text($('songStatus'),song.title+' loaded from this device.'+(song.license?' Licence/source: '+song.license+'.':'')+(song.rightsNote?' '+song.rightsNote:''));}
  function projectSelectedSong(live){const song=songs.find(x=>x.id===currentSongId);if(!song)return;const api=window.CFMIProjector;if(!api)return;const background={kind:'color',color:'#14233a',shade:0};if(live){api.publishBackground?.(background);api.publishText(song.lyrics,song.title);}else{api.previewBackground?.(background);api.previewText(song.lyrics,song.title);}text($('songStatus'),song.title+(live?' sent to Live.':' sent to Preview only.'));}
  function clearSongEditor(){currentSongId=null;$('songId').value='';$('songTitle').value='';$('songCredit').value='';$('songLyrics').value='';$('songLanguage').value='English';$('deleteSong').disabled=true;$('addSongToPlaylist').disabled=true;$('previewSelectedSong').disabled=true;$('publishSelectedSong').disabled=true;renderSongLibrary();text($('songStatus'),'New song. Enter or paste lyrics, then save.');}
  function deleteSong(){if(!currentSongId)return;const song=songs.find(x=>x.id===currentSongId);if(!confirm('Delete '+(song?.title||'this song')+' from this device?'))return;songs=songs.filter(x=>x.id!==currentSongId);write(KEYS.songs,songs);clearSongEditor();}
  function insertSongSection(label){const box=$('songLyrics'),marker='['+label+']\n';const start=box.selectionStart,end=box.selectionEnd;box.setRangeText((box.value.trim()?'\n\n':'')+marker,start,end,'end');box.focus();}
  async function importSongs(e){
    const file=e.target.files?.[0];if(!file)return;
    try{
      const data=JSON.parse(await file.text());let records=[];
      if(Array.isArray(data))records=data;
      else if(data&&Array.isArray(data.rows)){
        records=data.rows.filter(row=>row&&row.status==='approved'&&row.license==='PD'&&row.language==='English'&&typeof row.chordPro==='string'&&row.chordPro.trim());
        records.sort((a,b)=>((Number(b.churchCount)||0)+(Number(b.hymnalCount)||0))-((Number(a.churchCount)||0)+(Number(a.hymnalCount)||0)));
        records=records.slice(0,100).map(row=>{
          const asset=String(row.midiUrl||row.artUrl||row.compositionZipUrl||'songs/en');
          const folder=asset.split('/').slice(0,3).join('/');
          return {id:uid(),title:row.title,language:'English',credit:[row.writer||'Traditional',row.attribution||'','Public domain (WorshipCommons)'].filter(Boolean).join(' · '),lyrics:cleanPublicDomainChordPro(row.chordPro),sourceId:row.id||'',sourceUrl:WORSHIPCOMMONS_SOURCE_URL+'/tree/main/'+folder,sourceName:'WorshipCommons Content',license:'PD',year:row.year||''};
        });
      }else throw new Error('Choose a CFMI songbook array or a supported WorshipCommons catalogue JSON file.');
      const existingIds=new Set(songs.map(song=>song.sourceId).filter(Boolean));
      const existingTitles=new Set(songs.map(song=>(song.language+'|'+song.title).toLowerCase()));
      const valid=records.filter(x=>x&&x.title&&x.lyrics).map(x=>({id:x.id||uid(),title:String(x.title),language:x.language==='Shona'?'Shona':'English',credit:String(x.credit||''),lyrics:String(x.lyrics),sourceId:x.sourceId||'',sourceUrl:x.sourceUrl||'',sourceName:x.sourceName||'',license:x.license||'',year:x.year||'',updatedAt:new Date().toISOString()})).filter(song=>{
        const titleKey=(song.language+'|'+song.title).toLowerCase();
        if((song.sourceId&&existingIds.has(song.sourceId))||existingTitles.has(titleKey))return false;
        if(song.sourceId)existingIds.add(song.sourceId);existingTitles.add(titleKey);return true;
      });
      const merged=[...songs,...valid];
      if(!write(KEYS.songs,merged))throw new Error('Could not save imported songs. Device storage may be full.');
      songs=merged;renderSongLibrary();text($('songStatus'),valid.length+' song(s) imported and stored offline.');
    }catch(error){text($('songStatus'),'Could not import songbook: '+error.message);}
    finally{e.target.value='';}
  }

  function setupServicePlanner(){
    $('addCurrentVerseToService').addEventListener('click',()=>{const current=window.CFMI_BIBLE_API.getCurrent();const pBook=current.book,pChapter=current.chapter,pVerse=window.CFMI_BIBLE_API.getSelectedVerse()||'1';const verse=window.CFMI_BIBLE_API.getVerse(pBook,pChapter,pVerse);if(verse)addServiceItem({type:'verse',title:pBook+' '+pChapter+':'+pVerse,text:verse,reference:pBook+' '+pChapter+':'+pVerse});else text($('serviceStatus'),'Select a Bible verse before adding it.');});
    $('addSelectedSongToService').addEventListener('click',()=>{const song=songs.find(x=>x.id===currentSongId);if(song)addServiceItem({type:'song',title:song.title,text:song.lyrics,language:song.language});else text($('serviceStatus'),'Select a song in the Worship Library first.');});
    $('addAnnouncementToService').addEventListener('click',()=>{const value=$('serviceAnnouncementText').value.trim();if(value)addServiceItem({type:'announcement',title:'Announcement',text:value});});
    $('serviceMediaUpload').addEventListener('change',importServiceMedia);
    $('servicePlaylist').addEventListener('click',e=>{const row=e.target.closest('[data-service-index]');if(!row)return;selectedServiceIndex=Number(row.dataset.serviceIndex);renderServicePlaylist();});
    $('servicePlaylist').addEventListener('dragstart',e=>{const row=e.target.closest('[data-service-index]');if(!row)return;e.dataTransfer.setData('text/plain',row.dataset.serviceIndex);e.dataTransfer.effectAllowed='move';});
    $('servicePlaylist').addEventListener('dragover',e=>{if(e.target.closest('[data-service-index]'))e.preventDefault();});
    $('servicePlaylist').addEventListener('drop',e=>{const target=e.target.closest('[data-service-index]');if(!target)return;e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain')),to=Number(target.dataset.serviceIndex);if(Number.isInteger(from)&&Number.isInteger(to)){const [item]=serviceItems.splice(from,1);serviceItems.splice(to,0,item);selectedServiceIndex=to;saveService();renderServicePlaylist();}});
    $('previewServiceItem').addEventListener('click',()=>projectServiceItem(false));$('publishServiceItem').addEventListener('click',()=>projectServiceItem(true));$('sendServiceItemOutput2').addEventListener('click',()=>projectServiceItemOnOutput2());$('removeServiceItem').addEventListener('click',()=>{if(selectedServiceIndex<0)return;serviceItems.splice(selectedServiceIndex,1);selectedServiceIndex=-1;saveService();renderServicePlaylist();});
    $('servicePrevious').addEventListener('click',()=>moveService(-1));$('serviceNext').addEventListener('click',()=>moveService(1));$('saveServicePlaylist').addEventListener('click',()=>{saveService();text($('serviceStatus'),'Service playlist saved on this device.');});$('clearServicePlaylist').addEventListener('click',()=>{if(!confirm('Clear the current service playlist?'))return;serviceItems=[];selectedServiceIndex=-1;saveService();renderServicePlaylist();});
    $('saveScene').addEventListener('click',saveScene);$('sceneTransition').addEventListener('change',e=>window.CFMIProjector?.setTransition(e.target.value));
    $('startServiceCountdown').addEventListener('click',startCountdown);$('stopServiceCountdown').addEventListener('click',stopCountdown);$('projectServiceCountdown').addEventListener('click',()=>{if(!countdownEnd)startCountdown();projectCountdownLive=true;updateProjectedCountdown();});
    $('emergencyBlackout').addEventListener('click',()=>{const blank=$('projectBlank');if(blank)blank.click();else window.CFMIProjector?.blank();text($('serviceStatus'),'Emergency blackout command sent to the primary Live output.');});
    $('openSecondaryOutput').addEventListener('click',()=>window.CFMIProjector?.openSecondary());
    $('sendSecondaryOutput').addEventListener('click',()=>{const value=$('secondaryOutputText').value.trim();if(!value){text($('secondaryOutputStatus'),'Enter content for Output 2 first.');return;}const ok=window.CFMIProjector?.sendSecondary('slide',{text:value});text($('secondaryOutputStatus'),ok?'Content sent to independent Output 2.':'Open Output 2 first.');});
    $('blankSecondaryOutput').addEventListener('click',()=>{window.CFMIProjector?.sendSecondary('blank',{});text($('secondaryOutputStatus'),'Blank command sent to Output 2.');});
    renderServicePlaylist();renderScenes();
  }
  async function importServiceMedia(e){
    const file=e.target.files?.[0];if(!file)return;
    if(file.size>500*1024*1024){text($('serviceMediaStatus'),'This file exceeds the 500 MB offline media limit.');e.target.value='';return;}
    try{const id=await saveMediaFile(file);const type=file.type.startsWith('image/')?'image':file.type==='application/pdf'?'pdf':file.type.startsWith('video/')?'video':'unsupported';if(type==='unsupported')throw new Error('Unsupported media type.');addServiceItem({type:'media-file',title:file.name,text:'',fileId:id,fileName:file.name,mime:file.type,size:file.size,mediaKind:type});text($('serviceMediaStatus'),file.name+' stored locally and added to the service playlist.');}
    catch(error){text($('serviceMediaStatus'),'Could not store media offline: '+error.message);}
    finally{e.target.value='';}
  }
  async function getServiceMediaPayload(item){
    const saved=await getMediaFile(item.fileId);if(!saved?.blob)throw new Error('This media file is not stored on this device. Re-import it from the Service Planner.');
    const url=URL.createObjectURL(saved.blob);mediaObjectUrls.push(url);
    if(item.mediaKind==='image')return {type:'image',data:{url}};
    if(item.mediaKind==='pdf')return {type:'pdf',data:{url,page:1}};
    return {type:'media',data:{url,muted:true,volume:.85}};
  }
  const mediaObjectUrls=[];
  function addServiceItem(item){item.id=uid();item.addedAt=new Date().toISOString();serviceItems.push(item);selectedServiceIndex=serviceItems.length-1;saveService();renderServicePlaylist();text($('serviceStatus'),item.title+' added to service order.');}
  function saveService(){write(KEYS.playlist,serviceItems);}
  function renderServicePlaylist(){const host=$('servicePlaylist');if(!host)return;host.replaceChildren();if(!serviceItems.length){text(host,'Your service playlist is empty. Add a Scripture, song or announcement.');}serviceItems.forEach((item,index)=>{const card=document.createElement('article');card.className='service-item'+(index===selectedServiceIndex?' active':'');card.dataset.serviceIndex=index;card.draggable=true;const num=document.createElement('span');num.className='service-item-number';num.textContent=String(index+1).padStart(2,'0');const body=document.createElement('div');body.className='service-item-body';const title=document.createElement('strong');title.textContent=item.title;const meta=document.createElement('small');meta.textContent=(item.mediaKind||item.type).toUpperCase()+' · '+(item.language||item.reference||item.fileName||'Offline item');body.append(title,meta);card.append(num,body);host.append(card);});const has=selectedServiceIndex>=0&&!!serviceItems[selectedServiceIndex];['previewServiceItem','publishServiceItem','sendServiceItemOutput2','removeServiceItem'].forEach(id=>$(id).disabled=!has);}
  async function projectServiceItem(live){const item=serviceItems[selectedServiceIndex];if(!item)return;const api=window.CFMIProjector;if(!api){text($('serviceStatus'),'Projector controls are not ready.');return;}try{if(item.type==='media-file'){const payload=await getServiceMediaPayload(item);if(live)api.publishMedia(payload.type,payload.data);else api.previewMedia(payload.type,payload.data);}else if(live){if(item.type==='song')api.publishBackground({kind:'color',color:'#111c2c',shade:4});api.publishText(item.text,item.title);}else{if(item.type==='song')api.previewBackground({kind:'color',color:'#111c2c',shade:4});api.previewText(item.text,item.title);}text($('serviceStatus'),item.title+(live?' sent to Live.':' sent to Preview only.'));}catch(error){text($('serviceStatus'),'Could not project '+item.title+': '+error.message);}}
  async function projectServiceItemOnOutput2(){const item=serviceItems[selectedServiceIndex];if(!item)return;const api=window.CFMIProjector;if(!api)return;try{if(item.type==='media-file'){const payload=await getServiceMediaPayload(item);api.sendSecondary(payload.type,payload.data);}else api.sendSecondary('slide',{text:(item.title+'\n\n'+item.text).trim()});text($('serviceStatus'),item.title+' sent to independent Output 2.');}catch(error){text($('serviceStatus'),'Could not send to Output 2: '+error.message);}}
  function moveService(delta){if(!serviceItems.length)return;selectedServiceIndex=Math.max(0,Math.min(serviceItems.length-1,(selectedServiceIndex<0?0:selectedServiceIndex)+delta));renderServicePlaylist();projectServiceItem(false);text($('serviceStatus'),'Selected '+serviceItems[selectedServiceIndex].title+' and sent it to Preview. Press GO LIVE to publish it.');}
  function snapshotScene(){const ids=['workspaceTheme','studyFontSize','verseFontSize','projectorVersionSelect','projectorBookSelect','projectorChapterSelect','projectorVerseSelect','overlayText','overlayColor','overlayFontSize','overlayFont','logoSize','announcementText','announcementTextColor','announcementBgColor','announcementFontSize','drawingColor','backgroundShade','customSolidBackground','verseTextColor','verseReferenceColor','sceneTransition'];const values={};ids.forEach(id=>{const el=$(id);if(el)values[id]=el.value;});const stored={};['cfmi-projector-background','cfmi-projector-style','cfmi-projector-graphics'].forEach(key=>{try{stored[key]=localStorage.getItem(key);}catch{}});return {id:uid(),name:$('sceneName').value.trim()||'Saved scene',createdAt:new Date().toISOString(),values,stored,serviceItems:JSON.parse(JSON.stringify(serviceItems)),selectedServiceIndex:selectedServiceIndex};}
  function saveScene(){const scene=snapshotScene();scenes.push(scene);write(KEYS.scenes,scenes);renderScenes();text($('serviceStatus'),scene.name+' saved.');}
  function renderScenes(){const host=$('savedScenes');if(!host)return;host.replaceChildren();scenes.forEach(scene=>{const row=document.createElement('div');row.className='saved-scene';const label=document.createElement('button');label.type='button';label.textContent=scene.name;label.addEventListener('click',()=>restoreScene(scene.id));const del=document.createElement('button');del.type='button';del.textContent='×';del.title='Delete saved scene';del.addEventListener('click',()=>{scenes=scenes.filter(x=>x.id!==scene.id);write(KEYS.scenes,scenes);renderScenes();});row.append(label,del);host.append(row);});}
  function restoreScene(id){
 const scene=scenes.find(x=>x.id===id);if(!scene)return;
 Object.entries(scene.values||{}).forEach(([key,value])=>{
  const el=$(key);if(!el)return;el.value=value;
  el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('input',{bubbles:true}));
 });
 Object.entries(scene.stored||{}).forEach(([key,value])=>{try{if(value!==null)localStorage.setItem(key,value);}catch{}});
 if(Array.isArray(scene.serviceItems)){
  serviceItems=JSON.parse(JSON.stringify(scene.serviceItems));
  selectedServiceIndex=Number.isInteger(scene.selectedServiceIndex)?scene.selectedServiceIndex:-1;
  saveService();renderServicePlaylist();
 }
 applyTheme(scene.values.workspaceTheme||'dark');
 text($('serviceStatus'),'Scene restored: '+scene.name+'. Its service playlist and visual settings are restored. Review Preview before publishing.');
}
  function startCountdown(){stopCountdown();const minutes=Math.max(1,Math.min(180,Number($('serviceCountdownMinutes').value)||5));countdownEnd=Date.now()+minutes*60000;countdownTimer=setInterval(()=>{const remain=Math.max(0,countdownEnd-Date.now());const total=Math.ceil(remain/1000);text($('serviceCountdownDisplay'),String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0'));if(projectCountdownLive)updateProjectedCountdown();if(remain<=0){stopCountdown();projectCountdownLive=false;text($('serviceStatus'),'Service countdown complete.');}},250);}
  function stopCountdown(){if(countdownTimer)clearInterval(countdownTimer);countdownTimer=null;countdownEnd=0;projectCountdownLive=false;const m=Math.max(0,Number($('serviceCountdownMinutes')?.value)||5);text($('serviceCountdownDisplay'),String(m).padStart(2,'0')+':00');}
  let lastProjectedCountdownValue='';function updateProjectedCountdown(){const total=Math.max(0,Math.ceil((countdownEnd-Date.now())/1000));const value=String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');if(value!==lastProjectedCountdownValue){lastProjectedCountdownValue=value;window.CFMIProjector?.publishText('SERVICE BEGINS IN\n'+value,'CFMI SERVICE COUNTDOWN');}}
  function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);}
})();
