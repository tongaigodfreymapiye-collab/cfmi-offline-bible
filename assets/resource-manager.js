/* CFMI Bible Resource Manager — user-selected resources stored locally for offline study. */
(() => {
  'use strict';
  const DB_NAME='cfmi-bible-resources', DB_VERSION=5, STORE='resources', CHAPTER_STORE='commentaryChapters', EBOOK_STORE='ebooks';
  const MANAGER_VERSION='5.0.0';
  const API='https://bible.helloao.org/api';
  const CATALOG=[
    {id:'KJV',name:'King James Version',kind:'bible',language:'English',description:'Original CFMI bundled Bible. Always included and available offline.',source:'CFMI Bible',sourceUrl:null,licenseUrl:null,builtin:true},
    {id:'BSB',name:'Berean Standard Bible',kind:'bible',language:'English',description:'Complete 66-book translation with audio links and chapter metadata.',endpoint:`${API}/BSB/complete.json`,source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/guide/getting-started.html',licenseUrl:'https://berean.bible/',size:'Download size varies'},
    {id:'pg-131',name:"The Pilgrim's Progress",kind:'ebook',language:'English',description:'John Bunyan · Christian classic · Plain-text edition.',source:'Project Gutenberg eBook 131',sourceUrl:'https://www.gutenberg.org/ebooks/131',downloadUrl:'https://www.gutenberg.org/cache/epub/131/pg131.txt',licenseUrl:'https://www.gutenberg.org/ebooks/131'},
    {id:'pg-3296',name:"The Confessions of St. Augustine",kind:'ebook',language:'English',description:'Augustine of Hippo · translated by E. B. Pusey.',source:'Project Gutenberg eBook 3296',sourceUrl:'https://www.gutenberg.org/ebooks/3296',downloadUrl:'https://www.gutenberg.org/cache/epub/3296/pg3296.txt',licenseUrl:'https://www.gutenberg.org/ebooks/3296'},
    {id:'pg-5831',name:'The Riches of Bunyan',kind:'ebook',language:'English',description:'John Bunyan · selected doctrinal and practical writings.',source:'Project Gutenberg eBook 5831',sourceUrl:'https://www.gutenberg.org/ebooks/5831',downloadUrl:'https://www.gutenberg.org/cache/epub/5831/pg5831.txt',licenseUrl:'https://www.gutenberg.org/ebooks/5831'},
    {id:'pg-6049',name:'Works of John Bunyan — Complete',kind:'ebook',language:'English',description:'John Bunyan · collection of Christian writings.',source:'Project Gutenberg eBook 6049',downloadUrl:'https://www.gutenberg.org/cache/epub/6049/pg6049.txt',sourceUrl:'https://www.gutenberg.org/ebooks/6049',licenseUrl:'https://www.gutenberg.org/ebooks/6049'},
    {id:'pg-45001',name:'Institutes of the Christian Religion — Volume 1',kind:'ebook',language:'English',description:'John Calvin · translated by John Allen.',source:'Project Gutenberg eBook 45001',downloadUrl:'https://www.gutenberg.org/cache/epub/45001/pg45001.txt',sourceUrl:'https://www.gutenberg.org/ebooks/45001',licenseUrl:'https://www.gutenberg.org/ebooks/45001'},
    {id:'pg-64392',name:'Institutes of the Christian Religion — Volume 2',kind:'ebook',language:'English',description:'John Calvin · translated by John Allen.',source:'Project Gutenberg eBook 64392',downloadUrl:'https://www.gutenberg.org/cache/epub/64392/pg64392.txt',sourceUrl:'https://www.gutenberg.org/ebooks/64392',licenseUrl:'https://www.gutenberg.org/ebooks/64392'},
    {id:'matthew-henry',name:'Matthew Henry Commentary',kind:'commentary',language:'English',description:'Classic commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'adam-clarke',name:'Adam Clarke Bible Commentary',kind:'commentary',language:'English',description:'Classic commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'john-gill',name:'John Gill Exposition',kind:'commentary',language:'English',description:'Verse-by-verse exposition. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'tyndale',name:'Tyndale Bible Commentary',kind:'commentary',language:'English',description:'Commentary and biblical people profiles. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'jamieson-fausset-brown',name:'Jamieson-Fausset-Brown Commentary',kind:'commentary',language:'English',description:'Classic biblical commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'keil-delitzsch',name:'Keil and Delitzsch Commentary',kind:'commentary',language:'English',description:'Old Testament commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'tsk',name:'Treasury of Scripture Knowledge',kind:'commentary',language:'English',description:'Extensive Scripture cross-references. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'eastons',name:"Easton's Bible Dictionary",kind:'dictionary',language:'English',description:'3,962 dictionary entries. Download once and search offline.',source:'Easton (1897) · NEUU structured dataset',sourceUrl:'https://github.com/neuu-org/bible-dictionary-dataset',licenseUrl:'https://github.com/neuu-org/bible-dictionary-dataset#license'},
    {id:'smiths',name:"Smith's Bible Dictionary",kind:'dictionary',language:'English',description:'4,561 dictionary entries. Download once and search offline.',source:'Smith (1863) · NEUU structured dataset',sourceUrl:'https://github.com/neuu-org/bible-dictionary-dataset',licenseUrl:'https://github.com/neuu-org/bible-dictionary-dataset#license'},
    {id:'open-cross-ref',name:'Open Cross References',kind:'cross-reference',language:'English',description:'Download verse-level Scripture cross-references for offline study.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/datasets/',licenseUrl:null},
    {id:'stepbible-lexicon',name:'STEP Bible Hebrew & Greek Lexicon',kind:'dictionary',language:'Hebrew / Greek / English',description:'Original-language lexical entries and Strong’s-number lookup data.',source:'Free Use Bible API · STEP Bible dataset',sourceUrl:'https://bible.helloao.org/docs/reference/datasets/',licenseUrl:null}
  ];
  let commentaryCatalog=null;
  function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'});if(!db.objectStoreNames.contains(CHAPTER_STORE))db.createObjectStore(CHAPTER_STORE,{keyPath:'id'});if(!db.objectStoreNames.contains(EBOOK_STORE))db.createObjectStore(EBOOK_STORE,{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
  async function get(id){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  async function all(){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
  async function put(item){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(item);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);});}
  async function remove(id){
    const db=await openDB();
    await new Promise((resolve,reject)=>{const tx=db.transaction([STORE,CHAPTER_STORE,EBOOK_STORE],'readwrite');tx.objectStore(STORE).delete(id);tx.objectStore(EBOOK_STORE).delete(id);const store=tx.objectStore(CHAPTER_STORE),req=store.openCursor();req.onsuccess=()=>{const cursor=req.result;if(cursor){if(cursor.value.commentaryId===id||cursor.value.resourceId===id)cursor.delete();cursor.continue();}};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  }
  async function fetchJSON(url){const response=await fetch(url,{mode:'cors',cache:'no-store'});if(!response.ok)throw new Error(`Download failed (HTTP ${response.status})`);return response.json();}
  function normalizeComplete(raw){
    if(!raw?.books?.length)throw new Error('The downloaded file did not contain a complete Bible.');
    const result={};
    raw.books.filter(b=>!b.isApocryphal).forEach(book=>{const chapters={};(book.chapters||[]).forEach(ch=>{const verses={};(ch.chapter?.content||[]).forEach(item=>{if(item.type==='verse'){const value=(item.content||[]).map(part=>typeof part==='string'?part:(part?.text||part?.heading||'')).join('');verses[String(item.number)]=value;}});chapters[String(ch.chapter.number)]=verses;});result[book.name]={chapters};});
    if(Object.keys(result).length!==66)throw new Error(`Expected 66 books; received ${Object.keys(result).length}.`);return result;
  }
  let translationCatalog=null;
  async function getAvailableTranslations(force=false){
    if(translationCatalog&&!force)return translationCatalog;
    const raw=await fetchJSON(`${API}/available_translations.json`);
    translationCatalog=(raw.translations||[]).filter(t=>{
      const full=Number(t.numberOfBooks||0)===66;
      const license=t.license||{};
      const languageCode=String(t.language||'').trim().toLowerCase();
      const languageName=String(t.languageEnglishName||t.languageName||'').trim().toLowerCase();
      const language=languageCode==='eng'||languageCode==='en'||languageName==='english'?'English':(languageCode==='sna'||languageName==='shona'?'Shona':null);
      return full&&language&&(license.publicDomain===true || (license.commercialUse==='allowed'&&license.derivatives==='allowed'));
    }).map(t=>{const code=String(t.language||'').trim().toLowerCase();const label=code==='sna'||String(t.languageEnglishName||t.languageName||'').trim().toLowerCase()==='shona'?'Shona':'English';return {id:t.id,name:t.name||t.englishName||t.id,kind:'bible',language:label,description:`${t.numberOfBooks||66} books · ${t.totalNumberOfChapters||'—'} chapters · ${t.license?.publicDomain?'Public domain':'Open licence; see terms'}`,endpoint:`${API}/${encodeURIComponent(t.id)}/complete.json`,source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/translations/',licenseUrl:t.licenseUrl||null,license:t.license||{},licenseNotice:t.licenseNotice||'',coverage:t};});
    return translationCatalog;
  }
  async function installBible(id,onProgress=()=>{}){
    const item=CATALOG.find(x=>x.id===id&&x.kind==='bible') || (await getAvailableTranslations()).find(x=>x.id===id);
    if(!item)throw new Error('This translation is not in the verified full English/Shona open-licence catalogue.');
    onProgress(`Downloading ${item.name}…`);const raw=await fetchJSON(item.endpoint||`${API}/${encodeURIComponent(id)}/complete.json`);
    onProgress('Preparing the complete translation for offline reading…');const data=normalizeComplete(raw);
    const translation=raw.translation||{};
    await put({id:item.id,name:item.name,kind:'bible',installedAt:new Date().toISOString(),licenseUrl:translation.licenseUrl||item.licenseUrl,license:translation.license||item.license||{},licenseNotice:translation.licenseNotice||item.licenseNotice||'',sourceUrl:item.sourceUrl,translation,data});
    onProgress(`${item.name} installed: ${Object.keys(data).length} books available offline.`);return {id:item.id,name:item.name,books:Object.keys(data).length};
  }
  async function installEbook(itemId,onProgress=()=>{}){
    const item=CATALOG.find(x=>x.id===itemId&&x.kind==='ebook');
    if(!item)throw new Error('Unknown eBook.');
    const id=(String(item.id).match(/(\d+)/)||[])[1];
    if(!id)throw new Error('The book source identifier is missing.');
    const direct=[
      `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt.utf-8`, 
      `https://www.gutenberg.org/files/${id}/${id}-0.txt`,
      `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`
    ];
    // Gutenberg's web cache can reject browser CORS requests. The text proxy is a fallback only.
    const urls=[...new Set([item.downloadUrl,...direct,`https://r.jina.ai/http://www.gutenberg.org/cache/epub/${id}/pg${id}.txt.utf-8`].filter(Boolean))];
    let text='',lastError='No download URL is available.';
    for(let i=0;i<urls.length;i++){
      const url=urls[i];
      onProgress(`Connecting to book source (${i+1}/${urls.length})…`);
      const controller=new AbortController();
      const timeoutMs=i===urls.length-1?30000:18000;
      const timer=setTimeout(()=>controller.abort(),timeoutMs);
      try{
        const response=await fetch(url,{mode:'cors',cache:'no-store',signal:controller.signal,headers:{'Accept':'text/plain,text/*;q=0.9,*/*;q=0.5'}});
        if(!response.ok)throw new Error(`Source returned HTTP ${response.status}`);
        onProgress('Receiving book text…');
        const body=await response.text();
        const cleaned=body.replace(/^\uFEFF/,'').trim();
        if(cleaned.length<1200||/^\s*<!doctype html|^\s*<html/i.test(cleaned))throw new Error('The source did not return readable book text.');
        text=cleaned;break;
      }catch(error){lastError=error.name==='AbortError'?`Source timed out after ${Math.round(timeoutMs/1000)} seconds.`:(error.message||'Network or browser CORS error.');}
      finally{clearTimeout(timer);}
    }
    if(!text)throw new Error(`Download failed: ${lastError} Check your connection and retry. If this continues, the source may be blocking browser downloads.`);
    onProgress('Saving book for offline reading…');
    const record={id:item.id,title:item.name,author:item.description.split(' · ')[0],format:'txt',text,source:item.source,sourceUrl:item.sourceUrl,licenseUrl:item.licenseUrl,downloadedAt:new Date().toISOString(),bytes:new Blob([text]).size};
    const db=await openDB();
    await new Promise((resolve,reject)=>{
      let settled=false;const finish=(fn,value)=>{if(settled)return;settled=true;clearTimeout(watchdog);fn(value);};
      const watchdog=setTimeout(()=>{try{db.close();}catch(_){}finish(reject,new Error('Saving timed out. Check browser storage permissions and available space.'));},20000);
      let tx;
      try{tx=db.transaction(EBOOK_STORE,'readwrite');tx.objectStore(EBOOK_STORE).put(record);}
      catch(error){finish(reject,error);return;}
      tx.oncomplete=()=>finish(resolve);
      tx.onerror=()=>finish(reject,tx.error||new Error('Could not save the book.'));
      tx.onabort=()=>finish(reject,tx.error||new Error('Saving was cancelled by browser storage.'));
    });
    onProgress(`${item.name} saved for offline reading.`);
    return record;
  }
  async function importEbook(file){
    const ext=(file.name.split('.').pop()||'').toLowerCase();if(!['txt','html','htm','pdf','epub'].includes(ext))throw new Error('Supported formats: TXT, HTML, PDF and EPUB.');
    const data=await file.arrayBuffer();if(!data.byteLength)throw new Error('The selected file is empty.');
    const record={id:`import-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,title:file.name.replace(/\.[^.]+$/,''),author:'Imported book',format:ext,blob:new Blob([data],{type:file.type||'application/octet-stream'}),source:'User imported',downloadedAt:new Date().toISOString(),bytes:data.byteLength};
    const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(EBOOK_STORE,'readwrite');tx.objectStore(EBOOK_STORE).put(record);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});return record;
  }
  async function getEbooks(){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(EBOOK_STORE).objectStore(EBOOK_STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
  async function getEbook(id){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(EBOOK_STORE).objectStore(EBOOK_STORE).get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  async function deleteEbook(id){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(EBOOK_STORE,'readwrite');tx.objectStore(EBOOK_STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
  async function getAvailableCommentaries(force=false){
    if(commentaryCatalog&&!force)return commentaryCatalog;
    const raw=await fetchJSON(`${API}/available_commentaries.json`);commentaryCatalog=raw.commentaries||[];return commentaryCatalog;
  }
  function chapterText(value){
    if(typeof value==='string')return value;
    if(Array.isArray(value))return value.map(part=>typeof part==='string'?part:(part?.text||part?.heading||'')).join('');
    return value?.text||value?.heading||'';
  }
  async function saveChapter(record){
    const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(CHAPTER_STORE,'readwrite');tx.objectStore(CHAPTER_STORE).put(record);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  }
  async function installCommentary(id,onProgress=()=>{}){
    const catalogue=await getAvailableCommentaries(),info=catalogue.find(x=>x.id===id);if(!info)throw new Error('This commentary is not listed by the API.');
    const booksUrl=info.listOfBooksApiLink?.startsWith('http')?info.listOfBooksApiLink:info.listOfBooksApiLink?`https://bible.helloao.org${info.listOfBooksApiLink}`:`${API}/c/${id}/books.json`;
    onProgress('Retrieving commentary book list…');const bookData=await fetchJSON(booksUrl),books=bookData.books||[];
    if(!books.length)throw new Error('No books were listed for this commentary.');
    const validBooks=books.filter(b=>b.id&&Number(b.numberOfChapters)>0);
    const total=validBooks.reduce((n,b)=>n+Number(b.numberOfChapters||0),0);
    await put({id,name:info.name||info.englishName||id,kind:'commentary',language:info.languageEnglishName||'English',installedAt:new Date().toISOString(),source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:info.licenseUrl||null,bookCount:validBooks.length,totalChapters:total,books:validBooks.map(b=>({id:b.id,name:b.name,commonName:b.commonName||b.name,numberOfChapters:b.numberOfChapters})) ,installing:true,completedChapters:0});
    // Resume interrupted installations by retaining chapters already saved in IndexedDB.
    const jobs=[];let completed=0;for(const book of validBooks){const first=Number(book.firstChapterNumber||1),last=Number(book.lastChapterNumber||first+Number(book.numberOfChapters)-1);for(let chapter=first;chapter<=last;chapter++){const cached=await getCommentaryChapter(id,book.id,chapter);if(cached)completed++;else jobs.push({book,chapter});}}
    onProgress(`${info.name||id}: ${completed} of ${total} chapters already saved; downloading the remainder…`);
    let cursor=0;const worker=async()=>{while(cursor<jobs.length){const job=jobs[cursor++];const {book,chapter}=job;const candidates=[`${API}/c/${encodeURIComponent(id)}/${encodeURIComponent(book.id)}/${chapter}.simple.json`,`${API}/c/${encodeURIComponent(id)}/${encodeURIComponent(book.id)}/${chapter}.json`];let raw,lastError;
      for(const url of candidates){try{raw=await fetchJSON(url);break;}catch(e){lastError=e;}}
      if(!raw)throw new Error(`Could not download ${book.commonName||book.name} ${chapter}: ${lastError?.message||'unknown error'}`);
      const content=raw.chapter?.content||raw.content||[],verses={};
      content.forEach((v,index)=>{if(v?.number!==undefined)verses[String(v.number)]=chapterText(v.content??v.text??'');else if(typeof v==='string')verses[String(index+1)]=v;});
      await saveChapter({id:`${id}|${book.id}|${chapter}`,commentaryId:id,bookId:book.id,chapter,bookName:book.commonName||book.name||book.id,introduction:raw.chapter?.introduction||raw.introduction||(chapter===1?book.introduction||'':''),verses,sourceUrl:raw.thisChapterLink||candidates[0]});
      completed++;
      await put({id,name:info.name||info.englishName||id,kind:'commentary',language:info.languageEnglishName||'English',installedAt:new Date().toISOString(),source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:info.licenseUrl||null,bookCount:validBooks.length,totalChapters:total,books:validBooks.map(b=>({id:b.id,name:b.name,commonName:b.commonName||b.name,numberOfChapters:b.numberOfChapters})),installing:completed<total,completedChapters:completed});
      onProgress(`Downloading ${info.name||id}: ${book.commonName||book.name} ${chapter} (${completed}/${total})…`);
    }};
    try{if(jobs.length)await Promise.all(Array.from({length:Math.min(4,jobs.length)},worker));}catch(error){const partial=await get(id);if(partial)await put({...partial,installing:true,installError:error.message});throw error;}
    const installed=await get(id);await put({...installed,installing:false,completedChapters:total});onProgress(`${installed.name} installed for offline study.`);return installed;
  }
  async function installCrossReferences(id,onProgress=()=>{}){
    const dataset=id==='open-cross-ref'?'open-cross-ref':id;onProgress('Loading cross-reference dataset catalogue…');
    const bookData=await fetchJSON(`${API}/d/${encodeURIComponent(dataset)}/books.json`),books=bookData.books||[];if(!books.length)throw new Error('The dataset did not return any books.');
    const valid=books.filter(b=>Number(b.numberOfChapters)>0),total=valid.reduce((n,b)=>n+Number(b.numberOfChapters),0);let done=0;
    await put({id,name:'Open Cross References',kind:'cross-reference',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/datasets/',installedAt:new Date().toISOString(),books:valid.map(b=>({id:b.id,name:b.commonName||b.name,numberOfChapters:b.numberOfChapters})),totalChapters:total,installing:true});
    for(const book of valid){for(let ch=1;ch<=Number(book.numberOfChapters);ch++){const raw=await fetchJSON(`${API}/d/${dataset}/${book.id}/${ch}.json`);await saveChapter({id:`${id}|${book.id}|${ch}`,resourceId:id,bookId:book.id,chapter:ch,bookName:book.commonName||book.name,data:raw});done++;onProgress(`Downloading cross-references: ${book.commonName||book.name} ${ch} (${done}/${total})…`);}}
    const saved=await get(id);await put({...saved,installing:false});return saved;
  }
  function normalizeDictionary(raw,id){
    const source=Array.isArray(raw)?raw:(raw.entries||raw.terms||raw.data||null);let entries=[];
    if(Array.isArray(source))entries=source.map(x=>({term:String(x.term||x.word||x.title||x.key||'').trim(),definition:String(x.definition||x.text||x.content||'').trim(),references:x.references||x.refs||[]})).filter(x=>x.term&&x.definition);
    else if(raw&&typeof raw==='object')entries=Object.entries(raw).map(([term,value])=>({term,definition:typeof value==='string'?value:String(value?.definition||value?.text||''),references:value?.references||[]})).filter(x=>x.term&&x.definition);
    if(!entries.length)throw new Error('No dictionary entries found. Expected an array of {term, definition} records or a term-to-definition object.');
    return {id,name:raw.name||raw.title||(id==='eastons'?"Easton's Bible Dictionary":id==='smiths'?"Smith's Bible Dictionary":id),kind:'dictionary',author:raw.author||'',source:raw.source||'User-imported public-domain resource',license:raw.license||'Verify the source edition before redistribution',installedAt:new Date().toISOString(),entryCount:entries.length,entries};
  }
  async function installDictionary(id,onProgress=()=>{}){
    const sources={
      eastons:{url:"https://huggingface.co/datasets/JWBickel/BibleDictionaries/resolve/b4c25f2eb8d3da7f2cc38b3233f27ef81eb80f9c/Easton%27s%20Bible%20Dictionary.jsonl",name:"Easton's Bible Dictionary",expected:3900},
      smiths:{url:"https://huggingface.co/datasets/JWBickel/BibleDictionaries/resolve/abab2b5dd49858e32de68e43d34ac6795c449903/Smith%27s%20Bible%20Dictionary.jsonl",name:"Smith's Bible Dictionary",expected:4500}
    };
    const source=sources[id];if(!source)throw new Error('Unknown dictionary resource.');
    onProgress(`Downloading ${source.name}…`);
    const response=await fetch(source.url,{mode:'cors',cache:'no-store'});if(!response.ok)throw new Error(`Dictionary download failed (HTTP ${response.status}).`);
    const body=await response.text();const rows=[];
    for(const line of body.split(/\r?\n/)){if(!line.trim())continue;let row;try{row=JSON.parse(line)}catch{continue;}
      const term=String(row.term||row.name||row.title||'').trim();const defs=Array.isArray(row.definitions)?row.definitions:[row.definition||row.text||row.content||''];
      const definition=defs.map(x=>typeof x==='string'?x:String(x?.text||x?.definition||'')).filter(Boolean).join('\n\n');
      if(term&&definition)rows.push({term,definition,references:row.scripture_refs||row.references||[]});
    }
    if(rows.length<source.expected)throw new Error(`Downloaded dictionary appears incomplete (${rows.length} entries). Nothing was installed.`);
    const item={id,name:source.name,kind:'dictionary',author:id==='eastons'?'M. G. Easton':'William Smith',source:'NEUU Bible Dictionary Dataset',sourceUrl:'https://github.com/neuu-org/bible-dictionary-dataset',license:'Dataset CC BY 4.0; underlying historical dictionary text is public domain. Preserve dataset attribution.',installedAt:new Date().toISOString(),entryCount:rows.length,entries:rows};
    await put(item);onProgress(`${source.name}: ${rows.length.toLocaleString()} entries installed for offline search.`);return item;
  }
  async function importDictionary(id,file){const raw=JSON.parse(await file.text());const item=normalizeDictionary(raw,id);await put(item);return item;}
  async function searchDictionary(id,query){const item=await get(id);const q=String(query||'').trim().toLowerCase();if(!item||!q)return[];if(item.entries)return item.entries.filter(e=>e.term.toLowerCase().includes(q)||e.definition.toLowerCase().includes(q)).slice(0,100);if(id==='stepbible-lexicon'&&item.data?.lexicon){return item.data.lexicon.filter(e=>e.id.toLowerCase().includes(q)||e.name.toLowerCase().includes(q)).slice(0,50).map(e=>({term:`${e.id} · ${e.name}`,definition:`${e.language} lexicon entry. Open the Strong’s reference ${e.id} in the word-study panel to retrieve its full senses and definitions.`}));}return[];}
  async function installStepLexicon(onProgress=()=>{}){
    onProgress('Downloading STEP Bible lexicon…');const raw=await fetchJSON(`${API}/d/stepbible-lexicon/lexicon.json`);const item={id:'stepbible-lexicon',name:'STEP Bible Hebrew & Greek Lexicon',kind:'dictionary',source:'Free Use Bible API · STEP Bible dataset',sourceUrl:'https://bible.helloao.org/docs/reference/datasets/',installedAt:new Date().toISOString(),data:raw};await put(item);return item;
  }
  async function getCommentaryChapter(commentaryId,bookId,chapter){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(CHAPTER_STORE).objectStore(CHAPTER_STORE).get(`${commentaryId}|${bookId}|${chapter}`);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  window.CFMIResources={version:MANAGER_VERSION,catalog:CATALOG,all,get,put,remove,installBible,installCommentary,installCrossReferences,installDictionary,importDictionary,searchDictionary,installStepLexicon,getAvailableCommentaries,getCommentaryChapter,getAvailableTranslations,installEbook,importEbook,getEbooks,getEbook,deleteEbook};
})();
