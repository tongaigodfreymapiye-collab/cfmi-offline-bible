/* CFMI Bible Resource Manager — user-selected resources stored locally for offline study. */
(() => {
  'use strict';
  const DB_NAME='cfmi-bible-resources', DB_VERSION=2, STORE='resources', CHAPTER_STORE='commentaryChapters';
  const API='https://bible.helloao.org/api';
  const CATALOG=[
    {id:'KJV',name:'King James Version',kind:'bible',language:'English',description:'Original CFMI bundled Bible. Always included and available offline.',source:'CFMI Bible',sourceUrl:null,licenseUrl:null,builtin:true},
    {id:'BSB',name:'Berean Standard Bible',kind:'bible',language:'English',description:'Complete 66-book translation with audio links and chapter metadata.',endpoint:`${API}/BSB/complete.json`,source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/guide/getting-started.html',licenseUrl:'https://berean.bible/',size:'Download size varies'},
    {id:'matthew-henry',name:'Matthew Henry Commentary',kind:'commentary',language:'English',description:'Classic commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'adam-clarke',name:'Adam Clarke Bible Commentary',kind:'commentary',language:'English',description:'Classic commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'john-gill',name:'John Gill Exposition',kind:'commentary',language:'English',description:'Verse-by-verse exposition. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'tyndale',name:'Tyndale Bible Commentary',kind:'commentary',language:'English',description:'Commentary and biblical people profiles. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'jamieson-fausset-brown',name:'Jamieson-Fausset-Brown Commentary',kind:'commentary',language:'English',description:'Classic biblical commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'keil-delitzsch',name:'Keil and Delitzsch Commentary',kind:'commentary',language:'English',description:'Old Testament commentary. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'tsk',name:'Treasury of Scripture Knowledge',kind:'commentary',language:'English',description:'Extensive Scripture cross-references. Download the available books to read offline.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:null},
    {id:'eastons',name:"Easton's Bible Dictionary",kind:'dictionary',language:'English',description:'Biblical people, places, objects and terminology. JSON resource integration is planned.',source:'Public-domain edition; verify source edition',sourceUrl:'https://www.gutenberg.org/',licenseUrl:null},
    {id:'smiths',name:"Smith's Bible Dictionary",kind:'dictionary',language:'English',description:'Historical and theological dictionary. JSON resource integration is planned.',source:'Public-domain edition; verify source edition',sourceUrl:'https://www.gutenberg.org/',licenseUrl:null},
    {id:'open-cross-ref',name:'Open Cross References',kind:'cross-reference',language:'English',description:'Verse-level Scripture cross-references from the Free Use Bible API.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/datasets/',licenseUrl:null}
  ];
  let commentaryCatalog=null;
  function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'});if(!db.objectStoreNames.contains(CHAPTER_STORE))db.createObjectStore(CHAPTER_STORE,{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
  async function get(id){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  async function all(){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
  async function put(item){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(item);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);});}
  async function remove(id){
    const db=await openDB();
    await new Promise((resolve,reject)=>{const tx=db.transaction([STORE,CHAPTER_STORE],'readwrite');tx.objectStore(STORE).delete(id);const store=tx.objectStore(CHAPTER_STORE),req=store.openCursor();req.onsuccess=()=>{const cursor=req.result;if(cursor){if(cursor.value.commentaryId===id)cursor.delete();cursor.continue();}};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  }
  async function fetchJSON(url){const response=await fetch(url,{mode:'cors',cache:'no-store'});if(!response.ok)throw new Error(`Download failed (HTTP ${response.status})`);return response.json();}
  function normalizeComplete(raw){
    if(!raw?.books?.length)throw new Error('The downloaded file did not contain a complete Bible.');
    const result={};
    raw.books.filter(b=>!b.isApocryphal).forEach(book=>{const chapters={};(book.chapters||[]).forEach(ch=>{const verses={};(ch.chapter?.content||[]).forEach(item=>{if(item.type==='verse'){const value=(item.content||[]).map(part=>typeof part==='string'?part:(part?.text||part?.heading||'')).join('');verses[String(item.number)]=value;}});chapters[String(ch.chapter.number)]=verses;});result[book.name]={chapters};});
    if(Object.keys(result).length!==66)throw new Error(`Expected 66 books; received ${Object.keys(result).length}.`);return result;
  }
  async function installBible(id,onProgress=()=>{}){
    const item=CATALOG.find(x=>x.id===id&&x.kind==='bible');if(!item)throw new Error('Unknown Bible resource.');
    onProgress('Connecting to the Bible data source…');const raw=await fetchJSON(item.endpoint);onProgress('Preparing 66 books for offline use…');const data=normalizeComplete(raw);
    await put({id:item.id,name:item.name,kind:item.kind,installedAt:new Date().toISOString(),licenseUrl:raw.translation?.licenseUrl||item.licenseUrl,sourceUrl:item.sourceUrl,translation:raw.translation||{},data});
    onProgress('Installed successfully. This Bible is now stored on this device.');return {id:item.id,name:item.name,books:Object.keys(data).length};
  }
  async function getAvailableCommentaries(force=false){
    if(commentaryCatalog&&!force)return commentaryCatalog;
    const raw=await fetchJSON(`${API}/available_commentaries.json`);commentaryCatalog=raw.commentaries||[];return commentaryCatalog;
  }
  async function installCommentary(id,onProgress=()=>{}){
    const catalogue=await getAvailableCommentaries(),info=catalogue.find(x=>x.id===id);if(!info)throw new Error('This commentary is not listed by the API.');
    const booksUrl=info.listOfBooksApiLink?.startsWith('http')?info.listOfBooksApiLink:info.listOfBooksApiLink?`https://bible.helloao.org${info.listOfBooksApiLink}`:`${API}/c/${id}/books.json`;
    onProgress('Retrieving commentary book list…');const bookData=await fetchJSON(booksUrl),books=bookData.books||[];
    if(!books.length)throw new Error('No books were listed for this commentary.');
    const total=books.reduce((n,b)=>n+Number(b.numberOfChapters||0),0);let completed=0;
    const db=await openDB();
    for(const book of books){
      const count=Number(book.numberOfChapters||0),first=Number(book.firstChapterNumber||1),last=Number(book.lastChapterNumber||first+count-1);if(!book.id||!count)continue;
      for(let chapter=first;chapter<=last;chapter++){
        const url=`${API}/c/${encodeURIComponent(id)}/${encodeURIComponent(book.id)}/${chapter}.simple.json`;
        const raw=await fetchJSON(url);
        const content=raw.chapter?.content||raw.content||[];const verses={};
        content.forEach((v,index)=>{if(v?.number!==undefined){const parts=v.content??v.text??'';verses[String(v.number)]=typeof parts==='string'?parts:Array.isArray(parts)?parts.map(p=>typeof p==='string'?p:(p?.text||p?.heading||'')).join(''):String(parts||'');}else if(typeof v==='string')verses[String(index+1)]=v;});
        const record={id:`${id}|${book.id}|${chapter}`,commentaryId:id,bookId:book.id,chapter,bookName:book.commonName||book.name||book.id,introduction:raw.chapter?.introduction||raw.introduction||(chapter===1?book.introduction||'':''),verses,sourceUrl:url};
        await new Promise((resolve,reject)=>{const tx=db.transaction(CHAPTER_STORE,'readwrite');tx.objectStore(CHAPTER_STORE).put(record);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
        completed++;onProgress(`Downloading ${info.name}: ${book.commonName||book.name||book.id} ${chapter} (${completed}/${total} chapters)…`);
      }
    }
    const installed={id,name:info.name||info.englishName||id,kind:'commentary',language:info.languageEnglishName||'English',installedAt:new Date().toISOString(),source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:info.licenseUrl||null,bookCount:books.length,totalChapters:total,books:books.map(b=>({id:b.id,name:b.name,commonName:b.commonName||b.name,numberOfChapters:b.numberOfChapters}))};
    await put(installed);onProgress(`${installed.name} installed for offline study.`);return installed;
  }
  async function getCommentaryChapter(commentaryId,bookId,chapter){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(CHAPTER_STORE).objectStore(CHAPTER_STORE).get(`${commentaryId}|${bookId}|${chapter}`);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  window.CFMIResources={catalog:CATALOG,all,get,put,remove,installBible,installCommentary,getAvailableCommentaries,getCommentaryChapter};
})();
