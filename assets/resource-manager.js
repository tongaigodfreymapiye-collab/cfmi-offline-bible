/* CFMI Bible Resource Manager — stores user-selected study resources locally. */
(() => {
  'use strict';
  const DB_NAME='cfmi-bible-resources', DB_VERSION=1, STORE='resources';
  const CATALOG=[
    {id:'KJV',name:'King James Version',kind:'bible',language:'English',description:'Original CFMI bundled Bible. Always included and available offline.',source:'CFMI Bible',sourceUrl:null,licenseUrl:null,builtin:true},
    {id:'BSB',name:'Berean Standard Bible',kind:'bible',language:'English',description:'Complete 66-book translation with audio links and chapter metadata.',endpoint:'https://bible.helloao.org/api/BSB/complete.json',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/guide/getting-started.html',licenseUrl:'https://berean.bible/',size:'Download size varies'},
    {id:'matthew-henry',name:'Matthew Henry Commentary',kind:'commentary',language:'English',description:'Classic verse and chapter commentary. Import a compatible JSON module when available.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/guide/getting-started.html',licenseUrl:null},
    {id:'adam-clarke',name:'Adam Clarke Commentary',kind:'commentary',language:'English',description:'Classic Bible commentary. Import a compatible JSON module when available.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/guide/getting-started.html',licenseUrl:null},
    {id:'john-gill',name:'John Gill Exposition',kind:'commentary',language:'English',description:'Classic verse-by-verse exposition. Import a compatible JSON module when available.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/guide/getting-started.html',licenseUrl:null},
    {id:'eastons',name:"Easton's Bible Dictionary",kind:'dictionary',language:'English',description:'Biblical people, places, objects and terminology. JSON import support planned.',source:'Public-domain edition; verify source edition',sourceUrl:'https://www.gutenberg.org/',licenseUrl:null},
    {id:'smiths',name:"Smith's Bible Dictionary",kind:'dictionary',language:'English',description:'Historical and theological dictionary. JSON import support planned.',source:'Public-domain edition; verify source edition',sourceUrl:'https://www.gutenberg.org/',licenseUrl:null},
    {id:'tsk',name:'Treasury of Scripture Knowledge',kind:'cross-reference',language:'English',description:'Scripture cross-references. JSON import support planned.',source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/guide/getting-started.html',licenseUrl:null}
  ];
  function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
  async function get(id){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  async function all(){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
  async function put(item){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(item);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);});}
  async function remove(id){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).delete(id);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);});}
  function normalizeComplete(raw){
    if(!raw?.books?.length)throw new Error('The downloaded file did not contain a complete Bible.');
    const result={};
    raw.books.filter(b=>!b.isApocryphal).forEach(book=>{
      const chapters={};
      (book.chapters||[]).forEach(ch=>{
        const verses={};
        (ch.chapter?.content||[]).forEach(item=>{
          if(item.type==='verse'){
            const value=(item.content||[]).map(part=>typeof part==='string'?part:(part?.text||part?.heading||'')).join('');
            verses[String(item.number)]=value;
          }
        });
        chapters[String(ch.chapter.number)]=verses;
      });
      result[book.name]= {chapters};
    });
    if(Object.keys(result).length!==66)throw new Error(`Expected 66 books; received ${Object.keys(result).length}.`);
    return result;
  }
  async function installBible(id,onProgress=()=>{}){
    const item=CATALOG.find(x=>x.id===id&&x.kind==='bible');if(!item)throw new Error('Unknown Bible resource.');
    onProgress('Connecting to the Bible data source…');
    const response=await fetch(item.endpoint,{mode:'cors',cache:'no-store'});
    if(!response.ok)throw new Error(`Download failed (HTTP ${response.status}).`);
    onProgress('Downloading the complete translation…');
    const raw=await response.json();
    onProgress('Preparing 66 books for offline use…');
    const data=normalizeComplete(raw);
    await put({id:item.id,name:item.name,kind:item.kind,installedAt:new Date().toISOString(),licenseUrl:raw.translation?.licenseUrl||item.licenseUrl,sourceUrl:item.sourceUrl,translation:raw.translation||{},data});
    onProgress('Installed successfully. This Bible is now stored on this device.');
    return {id:item.id,name:item.name,books:Object.keys(data).length};
  }
  window.CFMIResources={catalog:CATALOG,all,get,put,remove,installBible};
})();
