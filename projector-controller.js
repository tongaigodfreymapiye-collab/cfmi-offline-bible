(()=>{'use strict';const $=id=>document.getElementById(id);const panel=$('projectorPanel');if(!panel)return;let win=null,previewWin=null,channel=null,pendingBannerLive=null,liveVerseMode=false,projectorVersionData=null,projectorVersionCode='KJV',versionLoadToken=0,lastBackgroundPayload=null,lastVerseStylePayload=null,lastGraphicsPayload=null,previewChannel=('BroadcastChannel'in window)?new BroadcastChannel('cfmi-live-projector-preview'):null,slides=[],slideIndex=0,presentationMode='verse',pdfPage=1,uploadedUrl=null,serviceRecorder=null,serviceStream=null,serviceChunks=[],audioContext=null,lastRecordingUrl=null,logoUrl=null;function status(id,msg){const el=$(id);if(el)el.textContent=msg}function send(type,data={}){if(channel)channel.postMessage({type,...data});else status('presentationStatus','Open the projector screen first, then try again.')}const REC_DB='cfmi-recording-library',REC_STORE='recordings';function recDb(){return new Promise((resolve,reject)=>{const q=indexedDB.open(REC_DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(REC_STORE,{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}async function saveRecording(blob,format){const db=await recDb(),id=Date.now()+'-'+Math.random().toString(36).slice(2);await new Promise((res,rej)=>{const tx=db.transaction(REC_STORE,'readwrite');tx.objectStore(REC_STORE).put({id,blob,format,created:new Date().toISOString(),size:blob.size});tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});db.close();await renderRecordings()}async function listRecordings(){const db=await recDb(),items=await new Promise((res,rej)=>{const q=db.transaction(REC_STORE).objectStore(REC_STORE).getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)});db.close();return items.sort((a,b)=>b.created.localeCompare(a.created))}async function renderRecordings(){const host=$('recordingLibrary');if(!host)return;try{const items=await listRecordings();host.replaceChildren();if(!items.length){host.innerHTML='<p class="muted">No saved recordings yet.</p>';return}items.forEach(item=>{const row=document.createElement('div');row.className='recording-item';const info=document.createElement('div');const date=document.createElement('strong');date.textContent=new Date(item.created).toLocaleString();const meta=document.createElement('small');meta.textContent=(item.size/1048576).toFixed(1)+' MB · '+item.format.toUpperCase();info.append(date,meta);const actions=document.createElement('div');actions.className='recording-item-actions';const play=document.createElement('button');play.className='secondary-btn';play.textContent='Replay';play.onclick=()=>{const url=URL.createObjectURL(item.blob);const v=$('recordingReplay');if(lastRecordingUrl)URL.revokeObjectURL(lastRecordingUrl);lastRecordingUrl=url;v.src=url;v.hidden=false;v.play().catch(()=>{});$('downloadRecording').href=url;$('downloadRecording').download='CFMI-recording-'+item.id+'.'+item.format;$('downloadRecording').hidden=false};const dl=document.createElement('a');dl.className='secondary-btn';dl.textContent='Download';dl.href=URL.createObjectURL(item.blob);dl.download='CFMI-recording-'+item.id+'.'+item.format;const del=document.createElement('button');del.className='secondary-btn';del.textContent='Delete';del.onclick=async()=>{if(!confirm('Delete this saved recording from this device? This cannot be undone.'))return;const db=await recDb();await new Promise((res,rej)=>{const tx=db.transaction(REC_STORE,'readwrite');tx.objectStore(REC_STORE).delete(item.id);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});db.close();renderRecordings()};actions.append(play,dl,del);row.append(info,actions);host.append(row)})}catch(e){host.textContent='Could not load saved recordings: '+e.message}}async function detectCameras(){const selects=[$('cameraSelect1'),$('cameraSelect2'),$('cameraSelect3')];try{let permission;try{permission=await navigator.mediaDevices.getUserMedia({video:true,audio:false});permission.getTracks().forEach(t=>t.stop())}catch(e){status('cameraStatus','Camera permission is needed to list camera devices: '+e.message);return}const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput').slice(0,3);selects.forEach((sel,i)=>{sel.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=devices[i]?'Select camera':'No camera detected';sel.append(empty);devices.forEach((d,n)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||('Camera '+(n+1));sel.append(o)});if(devices[i])sel.value=devices[i].deviceId});status('cameraStatus',devices.length+' camera(s) detected. Choose one and select Start selected camera. Up to three are listed.')}catch(e){status('cameraStatus','Could not detect cameras: '+e.message)}}let detectedScreens=[];async function detectDisplays(){const select=$('liveDisplaySelect');const previewSelect=$('previewDisplaySelect');if(!select)return;if(!('getScreenDetails'in window)){status('displaySetupStatus','Automatic display detection is not supported by this browser. Open the live screen, drag it to the projector display, maximise it, then click Full screen inside that window. Keep this producer window on the laptop.');return}try{const details=await window.getScreenDetails();detectedScreens=details.screens||[];select.replaceChildren();detectedScreens.forEach((screen,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=(screen.isPrimary?'Main display':'External display')+' · '+screen.width+' × '+screen.height;select.append(option);if(previewSelect){const p=option.cloneNode(true);previewSelect.append(p)}});if(!detectedScreens.length){status('displaySetupStatus','No displays were reported by the browser.');return}const external=detectedScreens.findIndex(x=>!x.isPrimary);if(external>=0)select.value=String(external);const primary=detectedScreens.findIndex(x=>x.isPrimary);if(primary>=0&&previewSelect)previewSelect.value=String(primary);$('placeLiveDisplay').disabled=!win||win.closed;$('placePreviewDisplay').disabled=!previewWin||previewWin.closed;status('displaySetupStatus',detectedScreens.length+' display(s) detected. Choose the projector display and select Move live screen to display. Your producer preview and controls stay on this screen.')}catch(e){status('displaySetupStatus','Display access was not granted or is unavailable: '+e.message+'. You can still drag the live window to the projector display manually.')}}function placePreviewDisplay(){if(!previewWin||previewWin.closed){status('displaySetupStatus','First open the separate Preview Screen.');return}const screen=detectedScreens[Number($('previewDisplaySelect')?.value)];if(!screen){status('displaySetupStatus','Detect displays and select the preview display first.');return}try{previewWin.moveTo(screen.availLeft,screen.availTop);previewWin.resizeTo(screen.availWidth,screen.availHeight);previewWin.focus();status('displaySetupStatus','Preview window moved to the selected display. Keep the live projector on the second display.')}catch(e){status('displaySetupStatus','The browser blocked automatic preview placement. Drag the Preview Screen window to the first display manually.')}}function placeLiveDisplay(){if(!win||win.closed){status('displaySetupStatus','First click Open Live Screen, then detect displays.');return}const idx=Number($('liveDisplaySelect')?.value);const screen=detectedScreens[idx];if(!screen){status('displaySetupStatus','Detect displays and select the projector display first.');return}try{win.moveTo(screen.availLeft,screen.availTop);win.resizeTo(screen.availWidth,screen.availHeight);win.focus();status('displaySetupStatus','Live screen moved and maximised to the selected display. Click Full screen inside the live window if you want browser full-screen mode. Producer Preview remains on the laptop.')}catch(e){status('displaySetupStatus','The browser blocked automatic window placement. Drag the live window to the projector display and maximise it manually.')}}function openPreviewScreen(){previewWin=window.open('./projector.html?preview=1','CFMIPreview','popup,width=1000,height=650');if(!previewWin){status('presentationStatus','Preview popup was blocked. Allow pop-ups for this site. The embedded Producer Preview remains available.');return}status('presentationStatus','Separate Preview Screen opened. On a two-screen setup, place it on display 1.');if(lastBackgroundPayload)previewChannel?.postMessage({type:'verse-background',...lastBackgroundPayload});if(lastVerseStylePayload)previewChannel?.postMessage({type:'verse-style',...lastVerseStylePayload});if(lastGraphicsPayload)previewChannel?.postMessage({type:'graphics',...lastGraphicsPayload});}
function openProjector(){win=window.open('./projector.html','CFMIProjector','popup,width=1280,height=720,resizable=yes');if(!win){status('presentationStatus','Your browser blocked the projector pop-up. Allow pop-ups for this site and try again.');return}if('BroadcastChannel'in window){channel=new BroadcastChannel('cfmi-live-projector');channel.onmessage=e=>{const m=e.data||{};if(m.type==='projector-ready'){$('placeLiveDisplay').disabled=false;status('presentationStatus','Live screen connected. Place it on display 2 and click Full screen inside that window. For three displays, move this Preparation & Controls window to display 3.');try{const savedBg=localStorage.getItem('cfmi-projector-background');if(savedBg)send('verse-background',JSON.parse(savedBg));const savedStyle=localStorage.getItem('cfmi-projector-style');if(savedStyle)send('verse-style',JSON.parse(savedStyle))}catch{}if(lastGraphicsPayload)send('graphics',lastGraphicsPayload);if(pendingBannerLive){send('banner-live',pendingBannerLive);pendingBannerLive=null;}const v=$('projectorVerseSelect');if(v?.value)showVerse(v.value,true);}if(m.type==='next-verse')stepPresentation(1);if(m.type==='previous-verse')stepPresentation(-1);if(m.type==='next-slide')stepPresentation(1);if(m.type==='previous-slide')stepPresentation(-1);if(m.type==='camera-ready')status('recordingStatus','Camera and microphone are active on the projector screen.');if(m.type==='error')status('recordingStatus',m.message);if(m.type==='recording-started'){ $('startRecording').disabled=true;$('stopRecording').disabled=false;status('recordingStatus','Recording in progress ('+m.mime+'). The browser is capturing the projector window/screen and microphone audio.');}if(m.type==='recording-saved'){ $('startRecording').disabled=false;$('stopRecording').disabled=true;status('recordingStatus','Recording saved to your device. File size: '+(m.bytes/1048576).toFixed(1)+' MB. Format: '+m.format.toUpperCase()+'.');}if(m.type==='recording-stopping')status('recordingStatus','Finalising recording and saving the file…');}}else status('presentationStatus','This browser does not support live projector messaging. Use an up-to-date Chrome, Edge or Firefox browser.');}
function projectorBible(){return projectorVersionData||window.CFMI_KJV||null}
const MIDVASH_VERSION_SOURCES={
 ASV:{slug:'asv',name:'American Standard Version'},
 WEB:{slug:'web',name:'World English Bible'},
 DRA:{slug:'dra',name:'Douay-Rheims American Edition'},
 GENEVA1599:{slug:'geneva1599',name:'Geneva Bible (1599)'}
};
const MIDVASH_BIBLE_BASE='https://raw.githubusercontent.com/midvash/bible-data/main/versions/en/';
function normalizeMidvashBible(raw){
 const source=typeof raw==='string'?JSON.parse(raw):raw;
 if(!source||!Array.isArray(source.books))throw new Error('The downloaded Bible file has an unsupported format.');
 const data={};let count=0;
 source.books.forEach(book=>{
  const name=book.englishName||book.name||book.book;
  if(!name||!Array.isArray(book.chapters))return;
  const chapters={};
  book.chapters.forEach(ch=>{
   const chapterNo=Number(ch.chapter);
   if(!chapterNo||!Array.isArray(ch.verses))return;
   const verses={};
   ch.verses.forEach(v=>{const n=Number(v.number);if(n&&typeof v.text==='string'){verses[String(n)]=v.text;count++}});
   if(Object.keys(verses).length)chapters[String(chapterNo)]=verses;
  });
  if(Object.keys(chapters).length)data[name]={book:name,chapters};
 });
 if(Object.keys(data).length!==66||count<29000)throw new Error('The translation download is incomplete. Please try again.');
 return data;
}


const SHONA_BIBLE_URLS=[
 'https://cdn.jsdelivr.net/gh/thiagobodruk/bible@master/json/sn_bdrsc.json',
 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/sn_bdrsc.json'
];
function normalizeShonaBible(raw){
 const source=typeof raw==='string'?JSON.parse(raw):raw;
 if(!Array.isArray(source)||source.length!==66)throw new Error('The Shona Bible download is incomplete or has an unsupported format.');
 const englishBooks=Object.keys(window.CFMI_KJV||{});
 if(englishBooks.length!==66)throw new Error('The English Bible book index is unavailable.');
 const data={};let count=0;
 source.forEach((book,index)=>{
  if(!Array.isArray(book.chapters))return;
  const name=englishBooks[index],chapters={};
  book.chapters.forEach((chapter,chapterIndex)=>{
   if(!Array.isArray(chapter))return;
   const verses={};
   chapter.forEach((verse,verseIndex)=>{
    if(typeof verse==='string'&&verse.trim()){verses[String(verseIndex+1)]=verse.trim();count++;}
   });
   if(Object.keys(verses).length)chapters[String(chapterIndex+1)]=verses;
  });
  if(Object.keys(chapters).length)data[name]={book:name,chapters};
 });
 if(Object.keys(data).length!==66||count<29000)throw new Error('The Shona Bible download failed its completeness check.');
 return data;
}
async function downloadShonaBible(){
 let lastError;
 for(const url of SHONA_BIBLE_URLS){
  try{
   const response=await fetch(url,{cache:'no-store'});
   if(!response.ok)throw new Error('HTTP '+response.status);
   const raw=await response.text();
   JSON.parse(raw);
   return raw;
  }catch(error){lastError=error;}
 }
 throw new Error('Could not download the Shona Bible. '+(lastError?.message||'Check your internet connection.'));
}
function versionDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open('cfmi-bible-versions',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('versions'))req.result.createObjectStore('versions')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function getCachedVersion(code){const db=await versionDb();const value=await new Promise((resolve,reject)=>{const q=db.transaction('versions').objectStore('versions').get(code);q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>reject(q.error)});db.close();return value}
async function cacheVersion(code,raw){const db=await versionDb();await new Promise((resolve,reject)=>{const tx=db.transaction('versions','readwrite');tx.objectStore('versions').put(raw,code);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}
async function loadProjectorVersion(code){
 const requestToken=++versionLoadToken;
 const statusMsg=$('verseProjectionStatus');if(statusMsg){const label=code==='KJV'?'King James Version':code==='SHONA'?'Shona Contemporary Bible 2017':(MIDVASH_VERSION_SOURCES[code]?.name||code);statusMsg.textContent='Loading '+label+'…';}
 if(code==='KJV'){projectorVersionData=window.CFMI_KJV;projectorVersionCode='KJV';try{localStorage.setItem('cfmi-projector-bible-version','KJV')}catch{}setupProjectorBible();if(statusMsg)statusMsg.textContent='King James Version selected. Available offline.';return}
 try{
  let raw=await getCachedVersion(code);
  if(MIDVASH_VERSION_SOURCES[code]){
   const source=MIDVASH_VERSION_SOURCES[code];
   if(!raw){
    if(!navigator.onLine)throw new Error('Connect to the internet once to download '+source.name+'.');
    const response=await fetch(MIDVASH_BIBLE_BASE+source.slug+'/'+source.slug+'.json');
    if(!response.ok)throw new Error('Download failed (HTTP '+response.status+').');
    raw=await response.text();JSON.parse(raw);await cacheVersion(code,raw);
   }
   if(requestToken!==versionLoadToken)return;
   projectorVersionData=normalizeMidvashBible(raw);projectorVersionCode=code;
   try{localStorage.setItem('cfmi-projector-bible-version',code)}catch{}
   setupProjectorBible();
   if(statusMsg)statusMsg.textContent=source.name+' selected and saved on this device for offline use.';
   return;
  }
  if(code==='SHONA'){
   let shonaData;
   if(!raw){
    if(!navigator.onLine)throw new Error('Connect to the internet once to download the Shona Contemporary Bible.');
    raw=await downloadShonaBible();
    shonaData=normalizeShonaBible(raw);
    await cacheVersion(code,raw);
   }else{
    shonaData=normalizeShonaBible(raw);
   }
   if(requestToken!==versionLoadToken)return;
   projectorVersionData=shonaData;projectorVersionCode=code;
   try{localStorage.setItem('cfmi-projector-bible-version',code)}catch{}
   setupProjectorBible();
   if(statusMsg)statusMsg.textContent='Shona Contemporary Bible 2017 selected and saved on this device for offline use. Biblica® Open Shona Contemporary Bible™ · © 2005, 2018 Biblica, Inc. · CC BY-SA 4.0.';
   return;
  }
  throw new Error('This Bible version is not supported. Please choose one of the available translations.');
 }catch(error){if(requestToken!==versionLoadToken)return;projectorVersionData=window.CFMI_KJV;projectorVersionCode='KJV';try{localStorage.setItem('cfmi-projector-bible-version','KJV')}catch{}const sel=$('projectorVersionSelect');if(sel)sel.value='KJV';setupProjectorBible();if(statusMsg)statusMsg.textContent='Could not load '+code+': '+error.message+' The projector has returned to KJV.';console.error('CFMI Bible translation load failed',error)}
}
function setupProjectorBible(){
 const data=projectorBible(),bookSel=$('projectorBookSelect'),chapterSel=$('projectorChapterSelect');
 if(!data||!bookSel||!chapterSel)return;
 const books=Object.keys(data),preferred=bookSel.value||$('bookSelect')?.value||'Genesis';
 bookSel.replaceChildren();books.forEach(name=>{const o=document.createElement('option');o.value=name;o.textContent=name;bookSel.append(o)});
 bookSel.value=books.includes(preferred)?preferred:books[0];
 populateProjectorChapters($('projectorChapterSelect')?.value||$('chapterSelect')?.value||'1');
}
function populateProjectorChapters(preferred='1'){
 const data=projectorBible(),book=$('projectorBookSelect')?.value,sel=$('projectorChapterSelect');
 if(!data||!book||!sel||!data[book])return;
 const chapters=Object.keys(data[book].chapters).sort((a,b)=>Number(a)-Number(b));
 sel.replaceChildren();chapters.forEach(ch=>{const o=document.createElement('option');o.value=ch;o.textContent=`Chapter ${ch}`;sel.append(o)});
 sel.value=chapters.includes(String(preferred))?String(preferred):chapters[0];
 populateProjectorVerses('1');
}
function populateProjectorVerses(preferred='1'){
 const data=projectorBible(),book=$('projectorBookSelect')?.value,chapter=$('projectorChapterSelect')?.value,sel=$('projectorVerseSelect');
 if(!data||!book||!chapter||!sel||!data[book]?.chapters?.[chapter])return;
 const verses=data[book].chapters[chapter],nums=Object.keys(verses).sort((a,b)=>Number(a)-Number(b));
 sel.replaceChildren();nums.forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=`${book} ${chapter}:${n}`;sel.append(o)});
 const chosen=nums.includes(String(preferred))?String(preferred):nums[0]||'1';
 sel.value=chosen;syncVerseSelection(chosen);
}
function selectedProjectorVerse(){
 const data=projectorBible(),book=$('projectorBookSelect')?.value,chapter=$('projectorChapterSelect')?.value,n=currentVerseNumber();
 const text=data?.[book]?.chapters?.[chapter]?.[n];
 return text?{reference:`${book} ${chapter}:${n}`,text:String(text)}:null;
}
function currentVerseNumber(){return String($('projectorVerseSelect')?.value||$('projectorVerseNumber')?.value||'1');}
function verseData(n){
 const data=projectorBible(),book=$('projectorBookSelect')?.value,chapter=$('projectorChapterSelect')?.value;
 const text=data?.[book]?.chapters?.[chapter]?.[String(n)];
 return text?{reference:`${book} ${chapter}:${n}`,text:String(text)}:null;
}
function publishVisualSettings(){
 if(lastBackgroundPayload){try{localStorage.setItem('cfmi-projector-background',JSON.stringify(lastBackgroundPayload))}catch{}send('verse-background',lastBackgroundPayload);}
 if(lastVerseStylePayload){try{localStorage.setItem('cfmi-projector-style',JSON.stringify(lastVerseStylePayload))}catch{}send('verse-style',lastVerseStylePayload);}
}
function showVerse(n,previewOnly=false){const data=verseData(n);if(!data){status('verseProjectionStatus','Verse not found. Open the required Bible chapter first.');return}const payload={reference:data.reference,text:data.text};if(previewOnly){const frame=$('previewFrame');let delivered=false;if(frame?.contentWindow){try{frame.contentWindow.postMessage({type:'verse',...payload},location.origin);delivered=true}catch{}}if(previewChannel){previewChannel.postMessage({type:'verse',...payload});delivered=true}if(previewWin&&!previewWin.closed&&previewChannel){previewChannel.postMessage({type:'verse',...payload});delivered=true}status('verseProjectionStatus',delivered?`Previewing ${data.reference}. This is preview only; press GO LIVE to send it to the projector.`:'Preview screen is unavailable. Reload the embedded preview and try again.');return}presentationMode='verse';$('previousSlide').disabled=true;$('nextSlide').disabled=true;publishVisualSettings();send('verse',payload);liveVerseMode=true;status('verseProjectionStatus',`${data.reference} is LIVE. Previous/Next controls and projector-window arrow keys will change the live verse.`);}
function syncVerseSelection(n){const select=$('projectorVerseSelect'),input=$('projectorVerseNumber');if(select)select.value=String(n);if(input)input.value=n;const label=$('selectedProjectionVerse');const data=verseData(n);if(label&&data)label.textContent=`Selected: ${data.reference}`;}
function stepVerse(delta){const select=$('projectorVerseSelect');if(!select||!select.options.length)return;const current=select.selectedIndex>=0?select.selectedIndex:0;const next=Math.max(0,Math.min(select.options.length-1,current+delta));select.selectedIndex=next;syncVerseSelection(select.value);if(liveVerseMode&&next!==current)showVerse(select.value,false);else if(next!==current)status('verseProjectionStatus',`Selected ${verseData(select.value)?.reference||'verse'}. Preview or GO LIVE to display it.`);}
function projectChapter(){
 const data=projectorBible(),book=$('projectorBookSelect')?.value,chapter=$('projectorChapterSelect')?.value;
 const verses=data?.[book]?.chapters?.[chapter];
 if(!verses){status('presentationStatus','Choose a Bible book and chapter first.');return}
 const body=Object.entries(verses).sort((a,b)=>Number(a[0])-Number(b[0])).map(([n,t])=>`${book} ${chapter}:${n}\\n${t}`).join('\\n\\n');
 publishVisualSettings();send('slide',{text:body});status('verseProjectionStatus',`${book} ${chapter} sent to the live projector.`);
}
async function unzipEntries(file){const b=await file.arrayBuffer(),v=new DataView(b);let eocd=-1;for(let i=b.byteLength-22;i>=Math.max(0,b.byteLength-65558);i--){if(v.getUint32(i,true)===0x06054b50){eocd=i;break}}if(eocd<0)throw Error('This PowerPoint file is not a valid .pptx ZIP package.');const count=v.getUint16(eocd+10,true),offset=v.getUint32(eocd+16,true),out=[];let p=offset;for(let i=0;i<count;i++){if(v.getUint32(p,true)!==0x02014b50)break;const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nameLen=v.getUint16(p+28,true),extraLen=v.getUint16(p+30,true),commentLen=v.getUint16(p+32,true),local=v.getUint32(p+42,true);const name=new TextDecoder().decode(new Uint8Array(b,p+46,nameLen));if(/^ppt\/slides\/slide\d+\.xml$/.test(name)){const ln=v.getUint16(local+26,true),le=v.getUint16(local+28,true),start=local+30+ln+le,raw=b.slice(start,start+size);let data;if(method===0)data=raw;else if(method===8){if(!('DecompressionStream'in window))throw Error('This browser cannot unpack PowerPoint slides. Export the presentation as PDF and upload that instead.');const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));data=await new Response(stream).arrayBuffer()}else continue;out.push({name,text:new TextDecoder().decode(data)});}p+=46+nameLen+extraLen+commentLen;}out.sort((a,b)=>Number(a.name.match(/slide(\d+)/)[1])-Number(b.name.match(/slide(\d+)/)[1]));return out;}
function xmlText(xml){const doc=new DOMParser().parseFromString(xml,'application/xml');return [...doc.getElementsByTagNameNS('*','t')].map(n=>n.textContent).filter(Boolean).join(' ')}function showSlide(){if(!slides.length)return;presentationMode='pptx';const s=slides[slideIndex];send('slide',{text:s.text||`Slide ${slideIndex+1}`});status('presentationStatus',`PowerPoint slide ${slideIndex+1} of ${slides.length} is live. Use Previous/Next to navigate. Text-only conversion: for original slide layout, images, animations and fonts, upload a PDF export.`);$('previousSlide').disabled=slideIndex===0;$('nextSlide').disabled=slideIndex===slides.length-1;}
function stepPresentation(delta){
 if(presentationMode==='pptx'&&slides.length){
  const next=Math.max(0,Math.min(slides.length-1,slideIndex+delta));
  if(next!==slideIndex){slideIndex=next;showSlide();}
  return;
 }
 if(presentationMode==='pdf'){
  pdfPage=Math.max(1,pdfPage+delta);send('pdf-page',{page:pdfPage});
  status('presentationStatus','PDF page '+pdfPage+' requested on the projector.');return;
 }
 if(presentationMode==='verse'){stepVerse(delta);return;}
 status('presentationStatus','There are no slides to navigate. Upload a PowerPoint or PDF presentation.');
}
async function upload(file){if(uploadedUrl)URL.revokeObjectURL(uploadedUrl);uploadedUrl=URL.createObjectURL(file);slides=[];presentationMode='none';const ext=file.name.split('.').pop().toLowerCase();try{if(ext==='pptx'){status('presentationStatus','Reading PowerPoint slides…');const entries=await unzipEntries(file);slides=entries.map(e=>({text:xmlText(e.text)})).filter(s=>s.text.trim());if(!slides.length)throw Error('No readable slide text was found. Export the presentation as PDF for full visual presentation.');slideIndex=0;showSlide();}else if(ext==='pdf'){presentationMode='pdf';pdfPage=1;send('pdf',{url:uploadedUrl,page:pdfPage});status('presentationStatus','PDF presentation sent to the projector. Use Previous/Next or the arrow keys to change pages.');$('previousSlide').disabled=false;$('nextSlide').disabled=false;}else if(file.type.startsWith('image/')){presentationMode='image';$('previousSlide').disabled=true;$('nextSlide').disabled=true;send('image',{url:uploadedUrl});status('presentationStatus','Image sent to the projector.');}else if(file.type.startsWith('video/')){presentationMode='video';$('previousSlide').disabled=true;$('nextSlide').disabled=true;send('media',{url:uploadedUrl});status('presentationStatus','Video sent to the projector.');}else throw Error('Unsupported file. Upload PPTX, PDF, image or video.');}catch(e){status('presentationStatus',e.message)}}
function camera(){const id=$('cameraSelect1')?.value||'';send('camera',{deviceId:id})}async function startRecording(){const quality=$('recordQuality').value,format=$('recordFormat').value;if(!navigator.mediaDevices?.getDisplayMedia||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status('recordingStatus','Recording requires a modern browser on HTTPS.');return}const candidates=format==='mp4'?['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4']:format==='webm'?['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']:['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];const mime=candidates.find(t=>MediaRecorder.isTypeSupported(t));if(!mime){status('recordingStatus','This browser cannot record the selected format. Choose Best supported or WebM.');return}try{status('recordingStatus','Select the CFMI live projector window in the sharing prompt, then allow microphone access.');const display=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:quality==='1080'?1920:1280},height:{ideal:quality==='1080'?1080:720},frameRate:{ideal:30}},audio:false});let mic;try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:$('noiseSuppression').checked,noiseSuppression:$('noiseSuppression').checked,autoGainControl:$('noiseSuppression').checked,channelCount:1},video:false})}catch(e){display.getTracks().forEach(t=>t.stop());throw new Error('Microphone permission is required: '+e.message)}audioContext=new (window.AudioContext||window.webkitAudioContext)();const source=audioContext.createMediaStreamSource(mic);const gain=audioContext.createGain();gain.gain.value=Number($('micVolume').value)/100;const destination=audioContext.createMediaStreamDestination();source.connect(gain);gain.connect(destination);$('micVolume').oninput=()=>{gain.gain.setTargetAtTime(Number($('micVolume').value)/100,audioContext.currentTime,.03)};serviceStream=new MediaStream([...display.getVideoTracks(),...destination.stream.getAudioTracks()]);serviceChunks=[];serviceRecorder=new MediaRecorder(serviceStream,{mimeType:mime,videoBitsPerSecond:quality==='1080'?12000000:6000000});serviceRecorder.ondataavailable=e=>{if(e.data?.size)serviceChunks.push(e.data)};serviceRecorder.onerror=e=>status('recordingStatus','Recording failed: '+(e.error?.message||'unknown error'));serviceRecorder.onstop=()=>{const blob=new Blob(serviceChunks,{type:mime}),ext=mime.includes('mp4')?'mp4':'webm';saveRecording(blob,ext).catch(e=>status('recordingStatus','Recording created, but local library save failed: '+e.message));if(lastRecordingUrl)URL.revokeObjectURL(lastRecordingUrl);lastRecordingUrl=URL.createObjectURL(blob);const video=$('recordingReplay');video.src=lastRecordingUrl;video.hidden=false;const link=$('downloadRecording');link.href=lastRecordingUrl;link.download='CFMI-Service-Recording-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext;link.hidden=false;link.textContent='Download recording ('+ext.toUpperCase()+')';status('recordingStatus','Recording ready. Replay it below or select Download recording to save a local copy. '+(blob.size/1048576).toFixed(1)+' MB · '+ext.toUpperCase());$('startRecording').disabled=false;$('pauseRecording').disabled=true;$('resumeRecording').disabled=true;$('stopRecording').disabled=true;serviceStream?.getTracks().forEach(t=>t.stop());audioContext?.close();audioContext=null;};serviceRecorder.start(1000);$('startRecording').disabled=true;$('pauseRecording').disabled=false;$('resumeRecording').disabled=true;$('stopRecording').disabled=false;status('recordingStatus','Recording at '+quality+'p. Pause, resume or stop and save at any time. Noise suppression: '+($('noiseSuppression').checked?'on':'off')+'.');display.getVideoTracks()[0].addEventListener('ended',()=>{if(serviceRecorder?.state==='recording'||serviceRecorder?.state==='paused')serviceRecorder.stop()});}catch(e){status('recordingStatus','Could not start recording: '+e.message);$('startRecording').disabled=false;$('pauseRecording').disabled=true;$('resumeRecording').disabled=true;$('stopRecording').disabled=true}}
function pauseRecording(){if(serviceRecorder?.state==='recording'){serviceRecorder.pause();$('pauseRecording').disabled=true;$('resumeRecording').disabled=false;status('recordingStatus','Recording paused. Select Resume to continue.')}}function resumeRecording(){if(serviceRecorder?.state==='paused'){serviceRecorder.resume();$('pauseRecording').disabled=false;$('resumeRecording').disabled=true;status('recordingStatus','Recording resumed.')}}function stopRecording(){if(serviceRecorder&&(serviceRecorder.state==='recording'||serviceRecorder.state==='paused')){serviceRecorder.stop();status('recordingStatus','Finalising recording…')}}
function applyGraphics(){const payload={logo:logoUrl||'',clearLogo:!logoUrl,logoSize:$('logoSize').value,text:$('overlayText').value,font:$('overlayFont').value,fontSize:$('overlayFontSize').value,color:$('overlayColor').value};lastGraphicsPayload=payload;send('graphics',payload);previewChannel?.postMessage({type:'graphics',...payload})}
let verseBackgroundData=null,verseBackgroundKind='image';
function sendBackground(payload){
 lastBackgroundPayload=payload;
 previewChannel?.postMessage({type:'verse-background',...payload});
 $('previewFrame')?.contentWindow?.postMessage({type:'verse-background',...payload},location.origin);
}
function applySelectedBackground(){
 if(!verseBackgroundData){status('backgroundStatus','Choose a built-in background, solid colour, or upload an image/video first.');return}
 sendBackground({kind:verseBackgroundKind,url:verseBackgroundData,color:verseBackgroundData,shade:$('backgroundShade')?.value||42});
 status('backgroundStatus','Background preview updated. Press GO LIVE to publish it to the projector.');
}
$('verseBackgroundUpload')?.addEventListener('change',e=>{
 const f=e.target.files?.[0];if(!f)return;
 const kind=f.type.startsWith('video/')?'video':'image';
 const reader=new FileReader();
 reader.onload=()=>{verseBackgroundData=String(reader.result||'');verseBackgroundKind=kind;document.querySelectorAll('[data-bg-preset]').forEach(b=>b.classList.remove('selected'));status('backgroundStatus',f.name+' loaded. Select Apply background to preview it.');};
 reader.onerror=()=>status('backgroundStatus','Could not read the selected background file.');
 reader.readAsDataURL(f);
});
document.querySelectorAll('[data-bg-preset]').forEach(button=>button.addEventListener('click',()=>{
 const kind=button.dataset.bgKind||'image',value=button.dataset.bgPreset||'';
 verseBackgroundData=value;verseBackgroundKind=kind;
 document.querySelectorAll('[data-bg-preset]').forEach(b=>b.classList.toggle('selected',b===button));
 if(kind==='color')sendBackground({kind:'color',color:value,shade:0});
 else sendBackground({kind:'image',url:value,shade:$('backgroundShade')?.value||30});
 status('backgroundStatus','Selected '+(button.dataset.bgLabel||'background')+'. Preview updated; press GO LIVE to change the live screen.');
}));
$('applyVerseBackground')?.addEventListener('click',applySelectedBackground);
$('clearVerseBackground')?.addEventListener('click',()=>{
 verseBackgroundData=null;lastBackgroundPayload={clear:true};sendBackground({clear:true});
 status('backgroundStatus','Background removed from the preview. Press GO LIVE to remove it from the live projector.');
});
$('backgroundShade')?.addEventListener('input',()=>{
 if(verseBackgroundData&&verseBackgroundKind!=='color')sendBackground({kind:verseBackgroundKind,url:verseBackgroundData,shade:$('backgroundShade').value});
});
function applyVerseTextStyle(){
 const payload={referenceColor:$('verseReferenceColor')?.value||'#e5c16c',textColor:$('verseTextColor')?.value||'#ffffff',shadow:$('verseTextShadow')?.checked!==false};
 lastVerseStylePayload=payload;
 previewChannel?.postMessage({type:'verse-style',...payload});
 $('previewFrame')?.contentWindow?.postMessage({type:'verse-style',...payload},location.origin);
 status('backgroundStatus','Scripture text colours updated in the preview. Press GO LIVE to publish them.');
}
$('customSolidBackground')?.addEventListener('input',e=>{
 verseBackgroundData=e.target.value;verseBackgroundKind='color';
 document.querySelectorAll('[data-bg-preset]').forEach(b=>b.classList.remove('selected'));
 sendBackground({kind:'color',color:verseBackgroundData,shade:0});
 status('backgroundStatus','Custom solid colour previewed. Press GO LIVE to apply it to the live screen.');
});
$('verseTextColor')?.addEventListener('input',applyVerseTextStyle);
$('verseReferenceColor')?.addEventListener('input',applyVerseTextStyle);
$('verseTextShadow')?.addEventListener('change',applyVerseTextStyle);

let selectedPreServiceBanner=null;
function previewPreServiceBanner(){
 if(!selectedPreServiceBanner)return;
 const payload={url:selectedPreServiceBanner.url,logo:selectedPreServiceBanner.logo};
 previewChannel?.postMessage({type:'banner-preview',...payload});
 $('previewFrame')?.contentWindow?.postMessage({type:'banner-preview',...payload},location.origin);
 status('preServiceBannerStatus','Previewing '+selectedPreServiceBanner.name+'. This is preview only; the live screen has not changed.');
}
document.querySelectorAll('.pre-service-banner[data-banner]').forEach(button=>{
 button.addEventListener('click',()=>{
  selectedPreServiceBanner={
   url:button.dataset.banner,
   name:button.dataset.bannerName||'Selected banner',
   logo:button.dataset.bannerLogo!=='false'
  };
  document.querySelectorAll('.pre-service-banner').forEach(item=>item.classList.toggle('selected',item===button));
  $('preServiceSelected').textContent=selectedPreServiceBanner.name;
  $('previewPreServiceBanner').disabled=false;
  $('setPreServiceBannerLive').disabled=false;
  previewPreServiceBanner();
 });
});
$('previewPreServiceBanner')?.addEventListener('click',previewPreServiceBanner);
$('setPreServiceBannerLive')?.addEventListener('click',()=>{
 if(!selectedPreServiceBanner)return;
 const payload={url:selectedPreServiceBanner.url,logo:selectedPreServiceBanner.logo,countdownSeconds:120};
 if(channel&&win&&!win.closed){send('banner-live',payload);status('preServiceBannerStatus',selectedPreServiceBanner.name+' is LIVE. The two-minute countdown has started. Maximise the live projector window for the congregation.');}
 else{
  pendingBannerLive=payload;
  openProjector();
  if(win&&!win.closed){
   status('preServiceBannerStatus','Opening the live projector. The banner and two-minute countdown will start as soon as the projector connects.');
  }else{
   pendingBannerLive=null;
   status('preServiceBannerStatus','The projector pop-up was blocked. Allow pop-ups for this site, open the Live Projector, then press Set banner LIVE again.');
  }
 }
});
$('clearPreServiceBanner')?.addEventListener('click',()=>{
 selectedPreServiceBanner=null;
 document.querySelectorAll('.pre-service-banner').forEach(item=>item.classList.remove('selected'));
 $('preServiceSelected').textContent='No banner selected';
 $('previewPreServiceBanner').disabled=true;
 $('setPreServiceBannerLive').disabled=true;
 status('preServiceBannerStatus','Selection cleared. The current live projection is unchanged.');
});
$('openPreviewScreen')?.addEventListener('click',openPreviewScreen);$('openProjector').addEventListener('click',openProjector);$('detectDisplays')?.addEventListener('click',detectDisplays);$('placePreviewDisplay')?.addEventListener('click',placePreviewDisplay);$('placeLiveDisplay')?.addEventListener('click',placeLiveDisplay);$('detectCameras')?.addEventListener('click',detectCameras);$('saveStreamConfig')?.addEventListener('click',()=>{localStorage.setItem('cfmi-stream-config',JSON.stringify({platform:$('streamPlatform').value,url:$('streamUrl').value}));status('streamStatus','Platform and ingest URL saved. Stream key is not stored in the browser for security; enter it in your secure encoder when configured.');});$('clearStreamConfig')?.addEventListener('click',()=>{localStorage.removeItem('cfmi-stream-config');$('streamUrl').value='';$('streamKey').value='';status('streamStatus','Saved configuration cleared.');});try{const cfg=JSON.parse(localStorage.getItem('cfmi-stream-config')||'null');if(cfg){$('streamPlatform').value=cfg.platform||'youtube';$('streamUrl').value=cfg.url||'';$('streamKey').value=''}}catch{}renderRecordings();document.addEventListener('cfmi:bible-ready',()=>{projectorVersionData=window.CFMI_KJV;projectorVersionCode='KJV';setupProjectorBible();let saved='KJV';try{saved=localStorage.getItem('cfmi-projector-bible-version')||'KJV'}catch{}const versionSelect=$('projectorVersionSelect');if(versionSelect)versionSelect.value=saved;if(saved!=='KJV')loadProjectorVersion(saved);});
$('projectorVersionSelect')?.addEventListener('change',e=>loadProjectorVersion(e.target.value));
$('projectorBookSelect')?.addEventListener('change',()=>populateProjectorChapters('1'));
$('projectorChapterSelect')?.addEventListener('change',()=>populateProjectorVerses('1'));
$('projectCurrentVerse').addEventListener('click',()=>showVerse(currentVerseNumber(),false));$('previewSelectedVerse')?.addEventListener('click',()=>showVerse(currentVerseNumber(),true));$('projectorVerseSelect')?.addEventListener('change',e=>syncVerseSelection(e.target.value));$('projectorVerseNumber')?.addEventListener('change',e=>syncVerseSelection(e.target.value));$('previousVerse')?.addEventListener('click',()=>stepVerse(-1));$('nextVerse')?.addEventListener('click',()=>stepVerse(1));$('projectChapter').addEventListener('click',projectChapter);$('presentationUpload').addEventListener('change',e=>{const f=e.target.files?.[0];if(f)upload(f)});$('previousSlide').addEventListener('click',()=>stepPresentation(-1));$('nextSlide').addEventListener('click',()=>stepPresentation(1));$('projectCamera').addEventListener('click',camera);$('startCamera').addEventListener('click',camera);$('stopCamera').addEventListener('click',()=>send('stop-camera'));$('projectBlank').addEventListener('click',()=>send('blank'));$('startRecording').addEventListener('click',startRecording);$('stopRecording').addEventListener('click',stopRecording);$('pauseRecording').addEventListener('click',pauseRecording);$('resumeRecording').addEventListener('click',resumeRecording);$('applyOverlay').addEventListener('click',applyGraphics);$('broadcastLogo').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{logoUrl=String(reader.result||'');applyGraphics()};reader.onerror=()=>status('presentationStatus','Could not read the selected logo image.');reader.readAsDataURL(f)});$('minimizePreview').addEventListener('click',()=>{document.querySelector('.production-preview').classList.add('preview-minimized');$('minimizePreview').hidden=true;$('restorePreview').hidden=false});$('restorePreview').addEventListener('click',()=>{document.querySelector('.production-preview').classList.remove('preview-minimized');$('minimizePreview').hidden=false;$('restorePreview').hidden=true});$('fullscreenProjector').addEventListener('click',()=>{if(win&&!win.closed){win.focus();status('presentationStatus','Live screen focused. Click its own Full screen button to enter browser fullscreen; browsers require that direct click for security.')}else status('presentationStatus','Open the Live Screen first.')});$('resetProjectorLogo')?.addEventListener('click',()=>{logoUrl=null;applyGraphics();status('presentationStatus','Bundled CFMI logo restored on projector only. The application logo is unchanged.')});$('micVolume').addEventListener('input',()=>{if(audioContext)status('recordingStatus','Microphone gain: '+$('micVolume').value+'%.')});
document.querySelectorAll('.side-link[data-target="projectorPanel"]').forEach(b=>b.addEventListener('click',()=>{panel.classList.remove('hidden');document.querySelectorAll('.side-link').forEach(x=>x.classList.toggle('active',x===b));}));})();
