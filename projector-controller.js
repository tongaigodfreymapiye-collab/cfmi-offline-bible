(()=>{'use strict';const $=id=>document.getElementById(id);const panel=$('projectorPanel');if(!panel)return;let win=null,previewWin=null,channel=null,secondaryProjectorWindow=null,secondaryProjectorChannel=null,secondaryOutputReady=false,secondaryOutputPayload=null,pendingBannerLive=null,livePresentationMode='none',liveSlides=[],liveSlideIndex=0,livePdfPage=1,livePdfUrl=null,liveVerseSequence=[],liveVerseIndex=0,projectorVersionData=null,projectorVersionCode='KJV',versionLoadToken=0,lastBackgroundPayload=null,lastVerseStylePayload=null,lastGraphicsPayload=null,lastPreviewGraphicsPayload=null,lastLiveImageOverlay=null,lastPreviewImageOverlay=null,projectorImageOverlayData=null,previewChannel=('BroadcastChannel'in window)?new BroadcastChannel('cfmi-live-projector-preview'):null,slides=[],slideIndex=0,presentationMode='verse',pdfPage=1,uploadedUrl=null,pendingPresentation=null,lastLivePayload=null,lastPreviewPayload=null,videoMuted=true,retainedObjectUrls=[],announcementImageData=null,lastLiveAnnouncement=null,lastPreviewAnnouncement=null,lastLiveDrawing=null,lastPreviewDrawing=null,drawingHistory=[],serviceRecorder=null,serviceStream=null,serviceChunks=[],audioContext=null,lastRecordingUrl=null,logoUrl=null;function status(id,msg){const el=$(id);if(el)el.textContent=msg}function send(type,data={}){
 const message={type,...data};
 if(type==='graphics')lastGraphicsPayload={...data};
 if(type==='clear-graphics')lastGraphicsPayload=null;
 if(type==='image-overlay')lastLiveImageOverlay={...data};
 if(type==='clear-image-overlay')lastLiveImageOverlay=null;
 if(['verse','slide','image','media','pdf','banner-live','blank','camera'].includes(type))lastLivePayload={type,data:{...data}};
 if(type==='announcement')lastLiveAnnouncement={type,data:{...data}};
 if(type==='clear-announcement')lastLiveAnnouncement=null;
 if(type==='drawing-overlay')lastLiveDrawing={type,data:{...data}};
 if(type==='clear-drawing')lastLiveDrawing=null;
 if(channel){channel.postMessage(message);return true;}
 let delivered=false;
 if(win&&!win.closed){try{win.postMessage(message,location.origin);delivered=true}catch{}}
 const monitor=$('liveMonitorFrame');
 if(monitor?.contentWindow){try{monitor.contentWindow.postMessage(message,location.origin);delivered=true}catch{}}
 if(delivered)return true;
 status('presentationStatus','Open the Live Screen first, then try again.');
 return false;
}
function previewSend(type,data={}){
 const message={type,...data};
 if(type==='graphics')lastPreviewGraphicsPayload={...data};
 if(type==='clear-graphics')lastPreviewGraphicsPayload=null;
 if(type==='image-overlay')lastPreviewImageOverlay={...data};
 if(type==='clear-image-overlay')lastPreviewImageOverlay=null;
 if(['verse','slide','image','media','pdf','banner-preview'].includes(type)){
  lastPreviewPayload={type,data:{...data}};
  updateMonitorActionState();
 }
 if(type==='announcement')lastPreviewAnnouncement={type,data:{...data}};
 if(type==='clear-announcement')lastPreviewAnnouncement=null;
 if(type==='drawing-overlay')lastPreviewDrawing={type,data:{...data}};
 if(type==='clear-drawing')lastPreviewDrawing=null;
 if(previewChannel){previewChannel.postMessage(message);return true;}
 let delivered=false;
 const frame=$('previewFrame');
 if(frame?.contentWindow){try{frame.contentWindow.postMessage(message,location.origin);delivered=true}catch{}}
 if(previewWin&&!previewWin.closed){try{previewWin.postMessage(message,location.origin);delivered=true}catch{}}
 return delivered;
}
function replayPreviewState(){
 if(lastBackgroundPayload)previewSend('verse-background',lastBackgroundPayload);
 if(lastVerseStylePayload)previewSend('verse-style',lastVerseStylePayload);
 if(lastPreviewGraphicsPayload)previewSend('graphics',lastPreviewGraphicsPayload);
 if(lastPreviewImageOverlay)previewSend('image-overlay',lastPreviewImageOverlay);
 if(lastPreviewPayload)previewSend(lastPreviewPayload.type,lastPreviewPayload.data);
 if(lastPreviewAnnouncement)previewSend(lastPreviewAnnouncement.type,lastPreviewAnnouncement.data);
 if(lastPreviewDrawing)previewSend(lastPreviewDrawing.type,lastPreviewDrawing.data);
}
$('previewFrame')?.addEventListener('load',()=>{window.setTimeout(replayPreviewState,120)});
// Detachable private Preview monitor. It remains in the projector workspace,
// but floats above any controller section so operators can keep it in view.
const previewMonitorCard=$('previewMonitorCard'),previewMonitorPlaceholder=$('previewMonitorPlaceholder');
function setPreviewFloatButtons(floating,minimized=false){
 $('detachPreview')?.toggleAttribute('hidden',floating);
 $('dockPreview')?.toggleAttribute('hidden',!floating);
 $('minimizeFloatingPreview')?.toggleAttribute('hidden',!floating||minimized);
 $('restoreFloatingPreview')?.toggleAttribute('hidden',!floating||!minimized);
}
function floatPreviewMonitor(restoreSaved=true){
 if(!previewMonitorCard)return;
 previewMonitorCard.classList.add('is-floating');
 if(previewMonitorPlaceholder)previewMonitorPlaceholder.hidden=false;
 const saved=restoreSaved?(()=>{try{return JSON.parse(localStorage.getItem('cfmi.preview.float.position.v1')||'null')}catch{return null}})():null;
 const width=Math.min(Math.max(340,Number(saved?.width)||460),Math.max(300,window.innerWidth-24));
 const height=Math.min(Math.max(230,Number(saved?.height)||330),Math.max(200,window.innerHeight-24));
 const left=Math.max(8,Math.min(Number(saved?.left??(window.innerWidth-width-22)),window.innerWidth-width-8));
 const top=Math.max(8,Math.min(Number(saved?.top??(window.innerHeight-height-22)),window.innerHeight-height-8));
 previewMonitorCard.style.left=left+'px';previewMonitorCard.style.top=top+'px';
 previewMonitorCard.style.right='auto';previewMonitorCard.style.bottom='auto';
 previewMonitorCard.style.width=width+'px';previewMonitorCard.style.height=height+'px';
 previewMonitorCard.classList.toggle('is-minimized',!!saved?.minimized);
 setPreviewFloatButtons(true,!!saved?.minimized);
}
function savePreviewFloatPosition(){
 if(!previewMonitorCard?.classList.contains('is-floating'))return;
 const rect=previewMonitorCard.getBoundingClientRect();
 try{localStorage.setItem('cfmi.preview.float.position.v1',JSON.stringify({left:rect.left,top:rect.top,width:rect.width,height:rect.height,minimized:previewMonitorCard.classList.contains('is-minimized')}))}catch{}
}
function dockPreviewMonitor(){
 if(!previewMonitorCard)return;
 previewMonitorCard.classList.remove('is-floating','is-minimized');
 ['left','top','right','bottom','width','height'].forEach(key=>previewMonitorCard.style.removeProperty(key));
 if(previewMonitorPlaceholder)previewMonitorPlaceholder.hidden=true;
 setPreviewFloatButtons(false,false);
 try{localStorage.removeItem('cfmi.preview.float.position.v1')}catch{}
}
$('detachPreview')?.addEventListener('click',()=>floatPreviewMonitor(false));
$('dockPreview')?.addEventListener('click',dockPreviewMonitor);
$('dockPreviewFromPlaceholder')?.addEventListener('click',dockPreviewMonitor);
$('minimizeFloatingPreview')?.addEventListener('click',()=>{
 previewMonitorCard?.classList.add('is-minimized');setPreviewFloatButtons(true,true);savePreviewFloatPosition();
});
$('restoreFloatingPreview')?.addEventListener('click',()=>{
 previewMonitorCard?.classList.remove('is-minimized');setPreviewFloatButtons(true,false);savePreviewFloatPosition();
});
$('previewDragHandle')?.addEventListener('pointerdown',event=>{
 if(!previewMonitorCard?.classList.contains('is-floating')||event.target.closest('button'))return;
 const rect=previewMonitorCard.getBoundingClientRect(),startX=event.clientX,startY=event.clientY;
 const offsetX=startX-rect.left,offsetY=startY-rect.top;
 event.preventDefault();
 const move=moveEvent=>{
  const width=previewMonitorCard.offsetWidth,height=previewMonitorCard.offsetHeight;
  const left=Math.max(6,Math.min(window.innerWidth-width-6,moveEvent.clientX-offsetX));
  const top=Math.max(6,Math.min(window.innerHeight-height-6,moveEvent.clientY-offsetY));
  previewMonitorCard.style.left=left+'px';previewMonitorCard.style.top=top+'px';
 };
 const finish=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);savePreviewFloatPosition();};
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);
});
previewMonitorCard?.addEventListener('pointerup',()=>{if(previewMonitorCard.classList.contains('is-floating'))window.setTimeout(savePreviewFloatPosition,100)});
window.addEventListener('resize',()=>{if(previewMonitorCard?.classList.contains('is-floating')){
 const rect=previewMonitorCard.getBoundingClientRect();
 previewMonitorCard.style.left=Math.max(6,Math.min(window.innerWidth-rect.width-6,rect.left))+'px';
 previewMonitorCard.style.top=Math.max(6,Math.min(window.innerHeight-rect.height-6,rect.top))+'px';savePreviewFloatPosition();
}});
try{if(localStorage.getItem('cfmi.preview.float.position.v1'))floatPreviewMonitor(true)}catch{}

function replayLiveMonitorState(){
 const frame=$('liveMonitorFrame');if(!frame?.contentWindow)return;
 try{
  const bg=localStorage.getItem('cfmi-projector-background');if(bg)frame.contentWindow.postMessage({type:'verse-background',...JSON.parse(bg)},location.origin);
  const style=localStorage.getItem('cfmi-projector-style');if(style)frame.contentWindow.postMessage({type:'verse-style',...JSON.parse(style)},location.origin);
  const graphics=localStorage.getItem('cfmi-projector-graphics');if(graphics)frame.contentWindow.postMessage({type:'graphics',...JSON.parse(graphics)},location.origin);
 }catch{}
 if(lastGraphicsPayload)frame.contentWindow.postMessage({type:'graphics',...lastGraphicsPayload},location.origin);
 if(lastLiveImageOverlay)frame.contentWindow.postMessage({type:'image-overlay',...lastLiveImageOverlay},location.origin);
 if(lastLivePayload)frame.contentWindow.postMessage({type:lastLivePayload.type,...lastLivePayload.data},location.origin);
 if(lastLiveAnnouncement)frame.contentWindow.postMessage({type:lastLiveAnnouncement.type,...lastLiveAnnouncement.data},location.origin);
 if(lastLiveDrawing)frame.contentWindow.postMessage({type:lastLiveDrawing.type,...lastLiveDrawing.data},location.origin);
}
$('liveMonitorFrame')?.addEventListener('load',()=>window.setTimeout(replayLiveMonitorState,150));
window.setTimeout(replayLiveMonitorState,900);
function updateMonitorActionState(message){
 const button=$('publishMonitorPreview');
 const statusNode=$('monitorActionStatus');
 if(button)button.disabled=!lastPreviewPayload;
 if(statusNode){
  if(message)statusNode.textContent=message;
  else if(lastPreviewPayload){
   const names={verse:'Scripture verse',slide:'Slide or commentary',image:'Image',media:'Video',pdf:'PDF page','banner-preview':'Pre-service banner'};
   statusNode.textContent=(names[lastPreviewPayload.type]||'Content')+' is ready in Preview. It is not live yet.';
  }else statusNode.textContent='Select content in Preview, then publish it to the Live output.';
 }
}
function publishCurrentPreview(){
 if(!lastPreviewPayload){status('monitorActionStatus','Nothing is selected in Preview yet.');return false;}
 publishVisualSettings();
 const item=lastPreviewPayload;
 const type=item.type==='banner-preview'?'banner-live':item.type;
 const data={...(item.data||{})};
 const ok=send(type,data);
 if(!ok){status('monitorActionStatus','Live Screen is not connected. Open the Live Screen, then try GO LIVE again.');return false;}
 if(type==='verse'){
  livePresentationMode='verse';liveSlides=[];liveSlideIndex=0;livePdfUrl=null;
  // Build navigation from the verse actually being published, not whichever
  // book/chapter happens to be selected in the producer controls.
  const match=String(data.reference||'').match(/^(.*)\s+(\d+):(\d+)$/);
  liveVerseSequence=match?getCurrentChapterVerseSequence(match[1],match[2]):getCurrentChapterVerseSequence();
  const targetNumber=match?Number(match[3]):NaN;
  liveVerseIndex=liveVerseSequence.findIndex(v=>v.number===targetNumber);
  if(liveVerseIndex<0)liveVerseIndex=0;
 }else if(type==='slide'){
  livePresentationMode=presentationMode==='chapter'?'chapter':'pptx';
  liveSlides=slides.slice();liveSlideIndex=slideIndex;livePdfUrl=null;liveVerseSequence=[];
 }else if(type==='pdf'){
  livePresentationMode='pdf';livePdfUrl=data.url||uploadedUrl;livePdfPage=Number(data.page)||pdfPage;liveSlides=[];liveVerseSequence=[];
 }else if(type==='media'){
  livePresentationMode='video';liveSlides=[];livePdfUrl=null;liveVerseSequence=[];
 }else if(type==='image'){
  livePresentationMode='image';liveSlides=[];livePdfUrl=null;liveVerseSequence=[];
 }else if(type==='banner-live'){
  livePresentationMode='banner';liveSlides=[];livePdfUrl=null;liveVerseSequence=[];
 }
 if(type==='slide'&&pendingPresentation?.source==='song')liveProjectorSongId=previewedProjectorSongId;
 else liveProjectorSongId='';
 setPresentationButtons();updateProjectorSongSelection();
 updateMonitorActionState((type==='banner-live'?'Banner':type==='verse'?'Scripture':type==='slide'?'Presentation':type==='media'?'Video':type.toUpperCase())+' is now LIVE.');
 window.CFMI_setPresentationActive?.(true,'live-projector' );
 status('presentationStatus','Preview content published to the Live projector.');
 return true;
}
function stopLiveProjection(){
 const ok=send('blank');
 window.CFMI_setPresentationActive?.(false,'live-projector-stopped');
 liveProjectorSongId='';livePresentationMode='none';liveSlides=[];liveSlideIndex=0;livePdfUrl=null;livePdfPage=1;liveVerseSequence=[];liveVerseIndex=0;
 setPresentationButtons();updateProjectorSongSelection();
 updateMonitorActionState(ok?'Live output stopped and blanked. Preview is unchanged.':'Live output stop is queued. Open the Live Screen to apply it.');
 status('presentationStatus',ok?'Live presentation stopped. The projector is blank; Preview remains unchanged.':'Stop command queued. Open the Live Screen to blank it.');
 return ok;
}
$('publishMonitorPreview')?.addEventListener('click',publishCurrentPreview);
$('stopLiveProjection')?.addEventListener('click',stopLiveProjection);
updateMonitorActionState();
const REC_DB='cfmi-recording-library',REC_STORE='recordings';function recDb(){return new Promise((resolve,reject)=>{const q=indexedDB.open(REC_DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(REC_STORE,{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}async function saveRecording(blob,format){const db=await recDb(),id=Date.now()+'-'+Math.random().toString(36).slice(2);await new Promise((res,rej)=>{const tx=db.transaction(REC_STORE,'readwrite');tx.objectStore(REC_STORE).put({id,blob,format,created:new Date().toISOString(),size:blob.size});tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});db.close();await renderRecordings()}async function listRecordings(){const db=await recDb(),items=await new Promise((res,rej)=>{const q=db.transaction(REC_STORE).objectStore(REC_STORE).getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)});db.close();return items.sort((a,b)=>b.created.localeCompare(a.created))}async function renderRecordings(){const host=$('recordingLibrary');if(!host)return;try{const items=await listRecordings();host.replaceChildren();if(!items.length){host.innerHTML='<p class="muted">No saved recordings yet.</p>';return}items.forEach(item=>{const row=document.createElement('div');row.className='recording-item';const info=document.createElement('div');const date=document.createElement('strong');date.textContent=new Date(item.created).toLocaleString();const meta=document.createElement('small');meta.textContent=(item.size/1048576).toFixed(1)+' MB · '+item.format.toUpperCase();info.append(date,meta);const actions=document.createElement('div');actions.className='recording-item-actions';const play=document.createElement('button');play.className='secondary-btn';play.textContent='Replay';play.onclick=()=>{const url=URL.createObjectURL(item.blob);const v=$('recordingReplay');if(lastRecordingUrl)URL.revokeObjectURL(lastRecordingUrl);lastRecordingUrl=url;v.src=url;v.hidden=false;v.play().catch(()=>{});$('downloadRecording').href=url;$('downloadRecording').download='CFMI-recording-'+item.id+'.'+item.format;$('downloadRecording').hidden=false};const dl=document.createElement('a');dl.className='secondary-btn';dl.textContent='Download';dl.href=URL.createObjectURL(item.blob);dl.download='CFMI-recording-'+item.id+'.'+item.format;const del=document.createElement('button');del.className='secondary-btn';del.textContent='Delete';del.onclick=async()=>{if(!confirm('Delete this saved recording from this device? This cannot be undone.'))return;const db=await recDb();await new Promise((res,rej)=>{const tx=db.transaction(REC_STORE,'readwrite');tx.objectStore(REC_STORE).delete(item.id);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});db.close();renderRecordings()};actions.append(play,dl,del);row.append(info,actions);host.append(row)})}catch(e){host.textContent='Could not load saved recordings: '+e.message}}async function detectCameras(){const selects=[$('cameraSelect1'),$('cameraSelect2'),$('cameraSelect3')];try{let permission;try{permission=await navigator.mediaDevices.getUserMedia({video:true,audio:false});permission.getTracks().forEach(t=>t.stop())}catch(e){status('cameraStatus','Camera permission is needed to list camera devices: '+e.message);return}const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput').slice(0,3);selects.forEach((sel,i)=>{sel.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=devices[i]?'Select camera':'No camera detected';sel.append(empty);devices.forEach((d,n)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||('Camera '+(n+1));sel.append(o)});if(devices[i])sel.value=devices[i].deviceId});status('cameraStatus',devices.length+' camera(s) detected. Choose one and select Start selected camera. Up to three are listed.')}catch(e){status('cameraStatus','Could not detect cameras: '+e.message)}}let detectedScreens=[],screenDetailsObject=null,screenChangeHandler=null,manualDisplayMode=false;
function populateDisplaySelectors(screens){
 const liveSelect=$('liveDisplaySelect'),previewSelect=$('previewDisplaySelect');
 if(!liveSelect||!previewSelect)return;
 liveSelect.replaceChildren();previewSelect.replaceChildren();
 screens.forEach((screen,index)=>{
  const label=(screen.isPrimary?'Main display':'External display')+' · '+screen.width+' × '+screen.height;
  const liveOption=document.createElement('option');liveOption.value='screen:'+index;liveOption.textContent=label;liveSelect.append(liveOption);
  const previewOption=liveOption.cloneNode(true);previewSelect.append(previewOption);
 });
 const externalIndex=screens.findIndex(screen=>!screen.isPrimary);
 const primaryIndex=screens.findIndex(screen=>screen.isPrimary);
 if(externalIndex>=0)liveSelect.value='screen:'+externalIndex;
 else if(screens.length>1)liveSelect.value='screen:1';
 else if(screens.length)liveSelect.value='screen:0';
 if(primaryIndex>=0)previewSelect.value='screen:'+primaryIndex;
 $('placeLiveDisplay').disabled=!win||win.closed;
 $('placePreviewDisplay').disabled=!previewWin||previewWin.closed;
}
function populateManualDisplayFallback(reason){
 manualDisplayMode=true;detectedScreens=[];
 const liveSelect=$('liveDisplaySelect'),previewSelect=$('previewDisplaySelect');
 if(!liveSelect||!previewSelect)return;
 liveSelect.replaceChildren();previewSelect.replaceChildren();
 const primary=document.createElement('option');primary.value='manual-primary';primary.textContent='Primary display · manual placement';liveSelect.append(primary);
 const external=document.createElement('option');external.value='manual-external';external.textContent='External projector · drag window manually';liveSelect.append(external);liveSelect.value='manual-external';
 const primaryPreview=primary.cloneNode(true);previewSelect.append(primaryPreview);
 const externalPreview=external.cloneNode(true);previewSelect.append(externalPreview);previewSelect.value='manual-primary';
 $('placeLiveDisplay').disabled=!win||win.closed;
 $('placePreviewDisplay').disabled=!previewWin||previewWin.closed;
 const extended=typeof screen.isExtended==='boolean'?screen.isExtended:null;
 const displayHint=extended===true?'The browser confirms an extended display is connected.':'This browser does not expose the external display coordinates to the app.';
 status('displaySetupStatus',displayHint+' '+(reason||'Automatic placement is unavailable.')+' The embedded Preview and Live monitors remain side by side. Open the separate Preview and Live windows, choose the external projector, then drag the Live window onto it and maximise. No monitor is falsely reported as detected.');
}
async function detectDisplays(){
 const liveSelect=$('liveDisplaySelect');
 if(!liveSelect)return;
 if(typeof window.getScreenDetails!=='function'){
  populateManualDisplayFallback('Multi-screen enumeration is not supported in this browser.');
  return;
 }
 status('displaySetupStatus','Requesting permission to view connected displays…');
 try{
  // Must be called directly from the Detect displays click so the browser can show its permission prompt.
  screenDetailsObject=await window.getScreenDetails();
  const refresh=()=>{
   detectedScreens=Array.from(screenDetailsObject.screens||[]);
   if(detectedScreens.length){
    manualDisplayMode=false;
    populateDisplaySelectors(detectedScreens);
    status('displaySetupStatus',detectedScreens.length+' extended display(s) detected. Choose a target for Preview and Live. Mirrored displays are reported as one display by the browser.');
   }else{
    populateManualDisplayFallback('The browser returned no separately addressable extended displays. Check your operating system display mode.');
   }
  };
  refresh();
  if(screenDetailsObject&&screenChangeHandler&&screenDetailsObject.removeEventListener)screenDetailsObject.removeEventListener('screenschange',screenChangeHandler);
  screenChangeHandler=refresh;
  if(screenDetailsObject.addEventListener)screenDetailsObject.addEventListener('screenschange',screenChangeHandler);
 }catch(error){
  populateManualDisplayFallback('Display permission was denied or could not be used ('+error.name+'). Grant Window Management permission in the browser site settings, then retry Detect displays.');
 }
}
function placePreviewDisplay(){
 if(!previewWin||previewWin.closed){status('displaySetupStatus','First open the separate Preview Screen.');return}
 const selection=$('previewDisplaySelect')?.value||'';
 if(selection.startsWith('screen:')){
  const screen=detectedScreens[Number(selection.split(':')[1])];
  if(!screen){status('displaySetupStatus','The selected Preview display is no longer available. Detect displays again.');return}
  try{previewWin.moveTo(screen.availLeft,screen.availTop);previewWin.resizeTo(screen.availWidth,screen.availHeight);previewWin.focus();status('displaySetupStatus','Preview window moved to the selected display. Live remains independent.');}
  catch(error){status('displaySetupStatus','The browser blocked automatic placement. Drag the Preview window to the selected display manually.');}
 }else{
  previewWin.focus();status('displaySetupStatus','Preview window focused. Drag it to the selected display and maximise it. Automatic positioning is not exposed by this browser.');
 }
}
function placeLiveDisplay(){
 if(!win||win.closed){status('displaySetupStatus','First click Open Live Screen, then select Detect displays.');return}
 const selection=$('liveDisplaySelect')?.value||'';
 if(selection.startsWith('screen:')){
  const screen=detectedScreens[Number(selection.split(':')[1])];
  if(!screen){status('displaySetupStatus','The selected Live display is no longer available. Detect displays again.');return}
  try{win.moveTo(screen.availLeft,screen.availTop);win.resizeTo(screen.availWidth,screen.availHeight);win.focus();status('displaySetupStatus','Live window moved to the selected display. Click Full screen inside the Live window if required.');}
  catch(error){win.focus();status('displaySetupStatus','The browser blocked automatic placement. Drag the Live window to the projector display and maximise it manually.');}
 }else{
  win.focus();status('displaySetupStatus','Live window focused. Drag it onto the external projector display and maximise it. Preview remains in its separate window and in the side-by-side producer monitors.');
 }
}
function openPreviewScreen(){
 previewWin=window.open('./projector.html?preview=1','CFMIPreview','popup,width=1000,height=650,resizable=yes');
 if(!previewWin){status('presentationStatus','Preview popup was blocked. The embedded side-by-side Preview remains available.');return}
 $('placePreviewDisplay').disabled=false;
 status('presentationStatus','Separate Preview Screen opened. It receives Preview-only content and never changes the Live output.');
 window.setTimeout(replayPreviewState,300);
}
function handleLiveProjectorMessage(m){
 if(!m||typeof m!=='object')return;
 if(m.type==='projector-ready'){
  $('placeLiveDisplay').disabled=false;
  try{const savedTransition=localStorage.getItem('cfmi.sceneTransition.v1');if(savedTransition)send('transition-config',{mode:savedTransition});}catch{}
  status('presentationStatus','Live output connected. The side-by-side Live monitor mirrors this screen. Move the separate Live window to your projector and maximise it.');
  try{
   const savedBg=localStorage.getItem('cfmi-projector-background');if(savedBg)send('verse-background',JSON.parse(savedBg));
   const savedStyle=localStorage.getItem('cfmi-projector-style');if(savedStyle)send('verse-style',JSON.parse(savedStyle));
  }catch{}
  if(lastGraphicsPayload)send('graphics',lastGraphicsPayload);
  if(lastLiveImageOverlay)send('image-overlay',lastLiveImageOverlay);
  if(pendingBannerLive){send('banner-live',pendingBannerLive);pendingBannerLive=null;}
  else if(lastLivePayload){send(lastLivePayload.type,lastLivePayload.data);setPresentationButtons();}
  if(lastLiveAnnouncement)send(lastLiveAnnouncement.type,lastLiveAnnouncement.data);
  if(lastLiveDrawing)send(lastLiveDrawing.type,lastLiveDrawing.data);
 }
 if(m.type==='next-live'||m.type==='next-verse'||m.type==='next-slide')stepLivePresentation(1);
 if(m.type==='previous-live'||m.type==='previous-verse'||m.type==='previous-slide')stepLivePresentation(-1);
 if(m.type==='camera-ready')status('recordingStatus','Camera is active on the live projector.');
 if(m.type==='media-status')status('presentationStatus',m.message||'Live video status updated.');
 if(m.type==='error')status('recordingStatus',m.message);
 if(m.type==='recording-started'){$('startRecording').disabled=true;$('stopRecording').disabled=false;status('recordingStatus','Recording in progress ('+m.mime+').');}
 if(m.type==='recording-saved'){$('startRecording').disabled=false;$('stopRecording').disabled=true;status('recordingStatus','Recording saved. File size: '+(m.bytes/1048576).toFixed(1)+' MB. Format: '+m.format.toUpperCase()+'.');}
 if(m.type==='recording-stopping')status('recordingStatus','Finalising recording and saving the file…');
}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||!win||event.source!==win)return;
 handleLiveProjectorMessage(event.data||{});
});
window.addEventListener('message',event=>{if(event.origin===location.origin&&secondaryProjectorWindow&&event.source===secondaryProjectorWindow&&event.data?.type==='projector-ready'){secondaryOutputReady=true;if(secondaryOutputPayload)secondaryProjectorWindow.postMessage(secondaryOutputPayload,location.origin);}});
function openProjector(){
 if(win&&!win.closed){win.focus();$('placeLiveDisplay').disabled=false;status('presentationStatus','Live projector window is already open and connected.');return}
 win=window.open('./projector.html','CFMIProjector','popup,width=1280,height=720,resizable=yes');
 if(!win){status('presentationStatus','Your browser blocked the projector pop-up. Allow pop-ups for this site and try again.');return}
 $('placeLiveDisplay').disabled=false;
 if('BroadcastChannel'in window){
  if(channel)channel.close();
  channel=new BroadcastChannel('cfmi-live-projector');
  channel.onmessage=e=>handleLiveProjectorMessage(e.data||{});
 }else{
  status('presentationStatus','Live projector opened using same-origin window messaging. Browser display placement may need manual drag.');
 }
}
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
function getCurrentChapterVerseSequence(bookOverride,chapterOverride){
 const data=projectorBible(),book=bookOverride||$('projectorBookSelect')?.value,chapter=chapterOverride||$('projectorChapterSelect')?.value;
 const verses=data?.[book]?.chapters?.[chapter];
 if(!verses)return [];
 return Object.entries(verses).sort((a,b)=>Number(a[0])-Number(b[0])).map(([number,text])=>({
  reference:`${book} ${chapter}:${number}`,text,number:Number(number)
 }));
}
function showVerse(n,previewOnly=false){
 const data=verseData(n);
 if(!data){status('verseProjectionStatus','Verse not found. Open the required Bible chapter first.');return}
 const payload={reference:data.reference,text:data.text};
 if(previewOnly){
  // Preview navigation replaces only the private Preview selection.
  presentationMode='verse';slides=[];slideIndex=0;pendingPresentation=null;pendingChapterPayload=null;previewedProjectorSongId='';
  $('projectChapterLive').disabled=true;
  previewSend('verse',payload);
  setPresentationButtons();updateProjectorSongSelection();
  status('verseProjectionStatus',`Previewing ${data.reference}. The Live output is unchanged. Press GO LIVE to publish this verse.`);
  return;
 }
 // Live publishing snapshots the chosen verse without changing Preview.
 publishVisualSettings();
 const sequence=getCurrentChapterVerseSequence();
 liveVerseSequence=sequence;
 liveVerseIndex=Math.max(0,sequence.findIndex(item=>item.number===Number(n)));
 liveProjectorSongId='';livePresentationMode='verse';liveSlides=[];liveSlideIndex=0;livePdfUrl=null;
 const delivered=send('verse',payload);
 setPresentationButtons();updateProjectorSongSelection();
 status('verseProjectionStatus',delivered?`${data.reference} is LIVE. Use the Live Previous/Next verse buttons or projector-window arrow keys to navigate Live independently of Preview.`:'Open the Live Screen first; this verse is queued to publish when it connects.');
}
function syncVerseSelection(n){const select=$('projectorVerseSelect'),input=$('projectorVerseNumber');if(select)select.value=String(n);if(input)input.value=n;const label=$('selectedProjectionVerse');const data=verseData(n);if(label&&data)label.textContent=`Selected: ${data.reference}`;}
function stepVerse(delta){
 const select=$('projectorVerseSelect');if(!select||!select.options.length)return;
 const current=select.selectedIndex>=0?select.selectedIndex:0;
 const next=Math.max(0,Math.min(select.options.length-1,current+delta));
 select.selectedIndex=next;syncVerseSelection(select.value);
 if(next!==current)showVerse(select.value,true);
}
let pendingChapterPayload=null;
function updateChapterNavigation(){
 const isChapter=presentationMode==='chapter'&&slides.length>1;
 $('previewPreviousSlide').disabled=!isChapter||slideIndex<=0;
 $('previewNextSlide').disabled=!isChapter||slideIndex>=slides.length-1;
}
function projectChapter(){
 const data=projectorBible(),book=$('projectorBookSelect')?.value,chapter=$('projectorChapterSelect')?.value;
 const verses=data?.[book]?.chapters?.[chapter];
 if(!verses){status('presentationStatus','Choose a Bible book and chapter first.');return}
 slides=Object.entries(verses).sort((a,b)=>Number(a[0])-Number(b[0])).map(([n,t])=>({text:`${book} ${chapter}:${n}\n${t}`}));
 if(!slides.length){status('presentationStatus','No verses were found in this chapter.');return}
 slideIndex=0;
 pendingChapterPayload={text:slides[0].text};
 presentationMode='chapter';pendingPresentation=null;previewedProjectorSongId='';
 $('projectChapterLive').disabled=false;
 previewSend('slide',pendingChapterPayload);
 setPresentationButtons();updateChapterNavigation();updateProjectorSongSelection();
 status('verseProjectionStatus',`${book} ${chapter} is ready in Preview (${slides.length} verse slides). Use Previous/Next to review, then GO LIVE – Project chapter.`);
}
function publishChapter(){
 if(!pendingChapterPayload){status('verseProjectionStatus','Preview a chapter first.');return}
 publishVisualSettings();
 const ok=send('slide',pendingChapterPayload);
 liveProjectorSongId='';livePresentationMode='chapter';liveSlides=slides.slice();liveSlideIndex=slideIndex;livePdfUrl=null;liveVerseSequence=[];
 updateChapterNavigation();setPresentationButtons();updateProjectorSongSelection();
 status('verseProjectionStatus',ok?'Chapter is LIVE, one verse per slide. Use Live Previous/Next to navigate Live; Preview Previous/Next remains independent.':'Chapter is queued. Open the Live Screen to publish it.');
}

async function unzipEntries(file){const b=await file.arrayBuffer(),v=new DataView(b);let eocd=-1;for(let i=b.byteLength-22;i>=Math.max(0,b.byteLength-65558);i--){if(v.getUint32(i,true)===0x06054b50){eocd=i;break}}if(eocd<0)throw Error('This PowerPoint file is not a valid .pptx ZIP package.');const count=v.getUint16(eocd+10,true),offset=v.getUint32(eocd+16,true),out=[];let p=offset;for(let i=0;i<count;i++){if(v.getUint32(p,true)!==0x02014b50)break;const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nameLen=v.getUint16(p+28,true),extraLen=v.getUint16(p+30,true),commentLen=v.getUint16(p+32,true),local=v.getUint32(p+42,true);const name=new TextDecoder().decode(new Uint8Array(b,p+46,nameLen));if(/^ppt\/slides\/slide\d+\.xml$/.test(name)){const ln=v.getUint16(local+26,true),le=v.getUint16(local+28,true),start=local+30+ln+le,raw=b.slice(start,start+size);let data;if(method===0)data=raw;else if(method===8){if(!('DecompressionStream'in window))throw Error('This browser cannot unpack PowerPoint slides. Export the presentation as PDF and upload that instead.');const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));data=await new Response(stream).arrayBuffer()}else continue;out.push({name,text:new TextDecoder().decode(data)});}p+=46+nameLen+extraLen+commentLen;}out.sort((a,b)=>Number(a.name.match(/slide(\d+)/)[1])-Number(b.name.match(/slide(\d+)/)[1]));return out;}
function xmlText(xml){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw Error('A PowerPoint slide contains invalid XML.');
 const paragraphs=[...doc.getElementsByTagNameNS('*','p')].map(paragraph=>
  [...paragraph.getElementsByTagNameNS('*','t')].map(node=>node.textContent||'').join('')
 ).map(text=>text.trim()).filter(Boolean);
 return paragraphs.join('\n');
}function setPresentationButtons(){
 const hasPreview=!!pendingPresentation&&pendingPresentation.source!=='song';
 $('previewPresentation').disabled=!hasPreview;
 $('publishPresentation').disabled=!hasPreview;
 $('clearPresentationSelection').disabled=!hasPreview;

 const previewPaged=((presentationMode==='pptx'||presentationMode==='chapter')&&slides.length>1&&pendingPresentation?.source!=='song')||presentationMode==='pdf';
 $('previewPreviousSlide').disabled=!previewPaged||
  (presentationMode==='pdf'&&pdfPage<=1)||
  ((presentationMode==='pptx'||presentationMode==='chapter')&&slideIndex<=0);
 $('previewNextSlide').disabled=!previewPaged||
  ((presentationMode==='pptx'||presentationMode==='chapter')&&slideIndex>=slides.length-1);

 const livePaged=((livePresentationMode==='pptx'||livePresentationMode==='chapter')&&liveSlides.length>1&&!liveProjectorSongId)||
  livePresentationMode==='pdf';
 $('previousSlide').disabled=!livePaged||
  (livePresentationMode==='pdf'&&livePdfPage<=1)||
  ((livePresentationMode==='pptx'||livePresentationMode==='chapter')&&liveSlideIndex<=0);
 $('nextSlide').disabled=!livePaged||
  ((livePresentationMode==='pptx'||livePresentationMode==='chapter')&&liveSlideIndex>=liveSlides.length-1);

 $('previousLiveVerse').disabled=livePresentationMode!=='verse'||liveVerseIndex<=0;
 $('nextLiveVerse').disabled=livePresentationMode!=='verse'||liveVerseIndex>=liveVerseSequence.length-1;

 const liveVideo=livePresentationMode==='video';
 $('mediaPlaybackControls').classList.toggle('hidden',!liveVideo);
 ['playPresentationMedia','pausePresentationMedia','stopPresentationMedia','seekVideoBack','seekVideoForward','mutePresentationMedia','presentationVolume','presentationPlaybackRate'].forEach(id=>{
  const el=$(id);if(el)el.disabled=!liveVideo;
 });
}
function presentationPayload(){
 if(!pendingPresentation)return null;
 if(presentationMode==='pptx')return {type:'slide',data:{text:slides[slideIndex]?.text||`Slide ${slideIndex+1}`}};
 if(presentationMode==='chapter')return {type:'slide',data:pendingChapterPayload||{text:''}};
 if(presentationMode==='pdf')return {type:'pdf',data:{url:uploadedUrl,page:pdfPage}};
 if(presentationMode==='image')return {type:'image',data:{url:uploadedUrl}};
 if(presentationMode==='video')return {type:'media',data:{url:uploadedUrl,muted:true}};
 return null;
}
function previewPresentation(){
 const item=presentationPayload();
 if(!item){status('presentationStatus','Upload a presentation first.');return}
 if(presentationMode==='pptx'&&pendingPresentation?.source==='pptx')applyPptxBackground('preview');
 const ok=previewSend(item.type,item.data);
 if(ok){
  const detail=presentationMode==='pptx'?`PowerPoint slide ${slideIndex+1} of ${slides.length}`:
   presentationMode==='pdf'?`PDF page ${pdfPage}`:
   presentationMode==='video'?'Video preview (muted)':'Selected media';
  status('presentationStatus',detail+' is in PREVIEW only. The live projector has not changed.');
 }else status('presentationStatus','Preview is unavailable. Reload the Preview monitor and try again.');
}
function publishPresentation(){
 const item=presentationPayload();
 if(!item){status('presentationStatus','Upload a presentation first.');return}
 if(presentationMode==='pptx'&&pendingPresentation?.source==='pptx')applyPptxBackground('live');
 const data=presentationMode==='video'?{...item.data,muted:videoMuted}:item.data;
 const ok=send(item.type,data);
 liveProjectorSongId='';
 livePresentationMode=presentationMode;
 liveSlides=(presentationMode==='pptx'||presentationMode==='chapter')?slides.slice():[];
 liveSlideIndex=slideIndex;livePdfPage=pdfPage;
 livePdfUrl=presentationMode==='pdf'?uploadedUrl:null;liveVerseSequence=[];
 setPresentationButtons();
 status('presentationStatus',ok?'Presentation is LIVE. Previous/Next and video controls now operate on the live output.':'Open the Live Screen first, then publish again.');
}
function showSlide(){
 if(!slides.length)return;
 presentationMode='pptx';
 previewedProjectorSongId='';
 pendingPresentation={name:'PowerPoint',type:'pptx',source:'pptx'};
 previewPresentation();
 status('presentationStatus',`PowerPoint slide ${slideIndex+1} of ${slides.length} is in Preview. Editable text-slide mode is active; export from PowerPoint to PDF for original slide layout and visuals.`);
 setPresentationButtons();updateProjectorSongSelection();
}
function stepPresentation(delta){
 if((presentationMode==='pptx'||presentationMode==='chapter')&&slides.length){
  const next=Math.max(0,Math.min(slides.length-1,slideIndex+delta));
  if(next!==slideIndex){
   slideIndex=next;
   if(presentationMode==='chapter'){
    pendingChapterPayload={text:slides[slideIndex].text};
    previewSend('slide',pendingChapterPayload);
    status('verseProjectionStatus',`Preview chapter slide ${slideIndex+1} of ${slides.length}. Live output is unchanged.`);
   }else{
    previewPresentation();
   }
  }
  updateChapterNavigation();
  setPresentationButtons();
  return;
 }
 if(presentationMode==='pdf'){
  pdfPage=Math.max(1,pdfPage+delta);
  setPresentationButtons();
  previewPresentation();
  status('presentationStatus',`Preview PDF page ${pdfPage}. Live output is unchanged.`);
  return;
 }
 if(presentationMode==='verse'){
  stepVerse(delta);
  return;
 }
 status('presentationStatus','There are no preview slides/pages to navigate in the current selection.');
}

function stepLivePresentation(delta){
 if((livePresentationMode==='pptx'||livePresentationMode==='chapter')&&liveSlides.length){
  const next=Math.max(0,Math.min(liveSlides.length-1,liveSlideIndex+delta));
  if(next!==liveSlideIndex){
   liveSlideIndex=next;
   send('slide',{text:liveSlides[liveSlideIndex].text||`Slide ${liveSlideIndex+1}`});
   status('presentationStatus',`LIVE slide ${liveSlideIndex+1} of ${liveSlides.length}. Preview remains independent.`);
  }
  setPresentationButtons();
  return;
 }
 if(livePresentationMode==='pdf'&&livePdfUrl){
  livePdfPage=Math.max(1,livePdfPage+delta);
  send('pdf',{url:livePdfUrl,page:livePdfPage});
  status('presentationStatus',`LIVE PDF page ${livePdfPage}. Preview remains independent.`);
  setPresentationButtons();
  return;
 }
 if(livePresentationMode==='verse'&&liveVerseSequence.length){
  const current=Math.max(0,Math.min(liveVerseSequence.length-1,Number(liveVerseIndex)||0));
  const next=Math.max(0,Math.min(liveVerseSequence.length-1,current+Math.sign(delta)));
  if(next!==current){
   liveVerseIndex=next;
   const item=liveVerseSequence[liveVerseIndex];
   if(item&&item.text){send('verse',{reference:item.reference,text:item.text});status('verseProjectionStatus',`${item.reference} is LIVE. Preview selection is unchanged.`);}
  }
  setPresentationButtons();
  return;
 }
 status('presentationStatus','There is no navigable content currently published to Live.');
}

async function upload(file){
 if(!file)return;
 if(uploadedUrl){retainedObjectUrls.push(uploadedUrl);uploadedUrl=null;}
 slides=[];slideIndex=0;pdfPage=1;pendingChapterPayload=null;previewedProjectorSongId='';$('projectChapterLive').disabled=true;presentationMode='none';pendingPresentation=null;updateProjectorSongSelection();
 const ext=file.name.split('.').pop().toLowerCase();
 try{
  if(file.size>500*1024*1024)throw Error('This file is larger than 500 MB. Please use a smaller presentation or video.');
  uploadedUrl=URL.createObjectURL(file);
  if(ext==='pptx'){
   status('presentationStatus','Reading PowerPoint slide text for editable projection. For original layout, export this file to PDF and upload the PDF instead.');
   const entries=await unzipEntries(file);
   slides=entries.map(e=>({text:xmlText(e.text)})).filter(s=>s.text.trim());
   if(!slides.length)throw Error('No readable slide text was found. Export the presentation as PDF and upload that file.');
   presentationMode='pptx';pendingPresentation={name:file.name,type:'pptx',source:'pptx'};
   slideIndex=0;showSlide();
  }else if(ext==='pdf'){
   presentationMode='pdf';pendingPresentation={name:file.name,type:'pdf'};
   previewPresentation();setPresentationButtons();
   status('presentationStatus',file.name+' loaded. PDF opens in Preview first; publish it when ready. Use Previous/Next to navigate pages.');
  }else if(file.type.startsWith('image/')){
   presentationMode='image';pendingPresentation={name:file.name,type:'image'};
   previewPresentation();setPresentationButtons();
   status('presentationStatus',file.name+' loaded in Preview. Publish it when ready.');
  }else if(file.type.startsWith('video/')){
   presentationMode='video';pendingPresentation={name:file.name,type:'video'};
   videoMuted=true;$('mutePresentationMedia').textContent='Unmute';previewPresentation();setPresentationButtons();
   status('presentationStatus',file.name+' loaded in muted Preview. Publish it, then use the live video controls.');
  }else throw Error('Unsupported file. Upload PPTX, PDF, PNG/JPG/WebP image, or MP4/WebM/MOV video.');
  $('projectChapterLive').disabled=presentationMode!=='chapter'||!pendingChapterPayload;
 }catch(error){
  if(uploadedUrl){URL.revokeObjectURL(uploadedUrl);uploadedUrl=null;}
  pendingPresentation=null;presentationMode='none';setPresentationButtons();
  status('presentationStatus','Could not load presentation: '+error.message);
 }
}
function camera(){const id=$('cameraSelect1')?.value||'';const ok=send('camera',{deviceId:id});liveProjectorSongId='';livePresentationMode='camera';liveSlides=[];liveSlideIndex=0;livePdfUrl=null;liveVerseSequence=[];setPresentationButtons();updateProjectorSongSelection();status('presentationStatus',ok?'Camera is being sent to the Live output. Preview is unchanged.':'Open the Live Screen first; the camera selection is ready to publish.');}async function startRecording(){const quality=$('recordQuality').value,format=$('recordFormat').value;if(!navigator.mediaDevices?.getDisplayMedia||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status('recordingStatus','Recording requires a modern browser on HTTPS.');return}const candidates=format==='mp4'?['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4']:format==='webm'?['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']:['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];const mime=candidates.find(t=>MediaRecorder.isTypeSupported(t));if(!mime){status('recordingStatus','This browser cannot record the selected format. Choose Best supported or WebM.');return}try{status('recordingStatus','Select the CFMI live projector window in the sharing prompt, then allow microphone access.');const display=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:quality==='1080'?1920:1280},height:{ideal:quality==='1080'?1080:720},frameRate:{ideal:30}},audio:false});let mic;try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:$('noiseSuppression').checked,noiseSuppression:$('noiseSuppression').checked,autoGainControl:$('noiseSuppression').checked,channelCount:1},video:false})}catch(e){display.getTracks().forEach(t=>t.stop());throw new Error('Microphone permission is required: '+e.message)}audioContext=new (window.AudioContext||window.webkitAudioContext)();const source=audioContext.createMediaStreamSource(mic);const gain=audioContext.createGain();gain.gain.value=Number($('micVolume').value)/100;const destination=audioContext.createMediaStreamDestination();source.connect(gain);gain.connect(destination);$('micVolume').oninput=()=>{gain.gain.setTargetAtTime(Number($('micVolume').value)/100,audioContext.currentTime,.03)};serviceStream=new MediaStream([...display.getVideoTracks(),...destination.stream.getAudioTracks()]);serviceChunks=[];serviceRecorder=new MediaRecorder(serviceStream,{mimeType:mime,videoBitsPerSecond:quality==='1080'?12000000:6000000});serviceRecorder.ondataavailable=e=>{if(e.data?.size)serviceChunks.push(e.data)};serviceRecorder.onerror=e=>status('recordingStatus','Recording failed: '+(e.error?.message||'unknown error'));serviceRecorder.onstop=()=>{const blob=new Blob(serviceChunks,{type:mime}),ext=mime.includes('mp4')?'mp4':'webm';saveRecording(blob,ext).catch(e=>status('recordingStatus','Recording created, but local library save failed: '+e.message));if(lastRecordingUrl)URL.revokeObjectURL(lastRecordingUrl);lastRecordingUrl=URL.createObjectURL(blob);const video=$('recordingReplay');video.src=lastRecordingUrl;video.hidden=false;const link=$('downloadRecording');link.href=lastRecordingUrl;link.download='CFMI-Service-Recording-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext;link.hidden=false;link.textContent='Download recording ('+ext.toUpperCase()+')';status('recordingStatus','Recording ready. Replay it below or select Download recording to save a local copy. '+(blob.size/1048576).toFixed(1)+' MB · '+ext.toUpperCase());$('startRecording').disabled=false;$('pauseRecording').disabled=true;$('resumeRecording').disabled=true;$('stopRecording').disabled=true;serviceStream?.getTracks().forEach(t=>t.stop());audioContext?.close();audioContext=null;window.CFMI_setPresentationActive?.(false,'service-recording-stopped');};serviceRecorder.start(1000);window.CFMI_setPresentationActive?.(true,'service-recording');$('startRecording').disabled=true;$('pauseRecording').disabled=false;$('resumeRecording').disabled=true;$('stopRecording').disabled=false;status('recordingStatus','Recording at '+quality+'p. Pause, resume or stop and save at any time. Noise suppression: '+($('noiseSuppression').checked?'on':'off')+'.');display.getVideoTracks()[0].addEventListener('ended',()=>{if(serviceRecorder?.state==='recording'||serviceRecorder?.state==='paused')serviceRecorder.stop()});}catch(e){window.CFMI_setPresentationActive?.(false,'service-recording-failed');status('recordingStatus','Could not start recording: '+e.message);$('startRecording').disabled=false;$('pauseRecording').disabled=true;$('resumeRecording').disabled=true;$('stopRecording').disabled=true}}
function pauseRecording(){if(serviceRecorder?.state==='recording'){serviceRecorder.pause();$('pauseRecording').disabled=true;$('resumeRecording').disabled=false;status('recordingStatus','Recording paused. Select Resume to continue.')}}function resumeRecording(){if(serviceRecorder?.state==='paused'){serviceRecorder.resume();$('pauseRecording').disabled=false;$('resumeRecording').disabled=true;status('recordingStatus','Recording resumed.')}}function stopRecording(){if(serviceRecorder&&(serviceRecorder.state==='recording'||serviceRecorder.state==='paused')){serviceRecorder.stop();status('recordingStatus','Finalising recording…')}}
function buildGraphicsPayload(){return {logo:logoUrl||'',clearLogo:!logoUrl,logoSize:$('logoSize').value,text:$('overlayText').value,font:$('overlayFont').value,fontSize:$('overlayFontSize').value,color:$('overlayColor').value};}
function applyGraphics(){const payload=buildGraphicsPayload();const ok=send('graphics',payload);status('presentationStatus',ok?'Church graphics updated on LIVE output. Preview remains unchanged.':'Graphics are ready; open the Live Screen before applying them.');return ok;}
function previewGraphics(){const ok=previewSend('graphics',buildGraphicsPayload());status('presentationStatus',ok?'Church graphics visible in Preview only. Live output is unchanged.':'Preview is not connected.');return ok;}
function clearGraphicsPreview(){const ok=previewSend('clear-graphics');status('presentationStatus',ok?'Preview graphics cleared. Live graphics remain unchanged.':'Preview is not connected.');}
function clearGraphicsLive(){const ok=send('clear-graphics');status('presentationStatus',ok?'Live graphics text and custom logo cleared. Preview remains unchanged.':'Open the Live Screen first.');}
let verseBackgroundData=null,verseBackgroundKind='image';
function sendBackground(payload){
 lastBackgroundPayload=payload;
 previewSend('verse-background',payload);
}
function selectedBackgroundPayload(){
 if(!verseBackgroundData)return null;
 return {kind:verseBackgroundKind,url:verseBackgroundKind==='color'?'':verseBackgroundData,color:verseBackgroundKind==='color'?verseBackgroundData:undefined,shade:verseBackgroundKind==='color'?0:Number($('backgroundShade')?.value||42)};
}

function getPptxBackgroundPayload(){
 const mode=$('pptxBackgroundMode')?.value||'keep';
 const shade=Math.max(0,Math.min(85,Number($('pptxBackgroundShade')?.value??24)));
 if(mode==='keep')return null;
 if(mode==='solid')return {kind:'color',color:$('pptxBackgroundColor')?.value||'#101d36',shade};
 if(mode==='selected'){
  const payload=selectedBackgroundPayload();
  if(payload)payload.shade=shade;
  return payload;
 }
 return null;
}
function applyPptxBackground(target){
 if(presentationMode!=='pptx'||pendingPresentation?.source!=='pptx')return false;
 const payload=getPptxBackgroundPayload();
 if(!payload){
  if(target==='preview')status('pptxBackgroundStatus','No custom PPTX background applied. The existing projector background is unchanged.');
  return true;
 }
 if(target==='live'){
  lastBackgroundPayload=payload;
  try{localStorage.setItem('cfmi-projector-background',JSON.stringify(payload))}catch{}
  const ok=send('verse-background',payload);
  status('pptxBackgroundStatus',ok?'PPTX background applied to Live. Slide text will remain transparent over this background.':'Open the Live Screen first; the PPTX background is ready.');
  return ok;
 }
 const ok=previewSend('verse-background',payload);
 status('pptxBackgroundStatus',ok?'PPTX background updated in Preview only. Live is unchanged.':'Preview is not connected.');
 return ok;
}
$('previewPptxBackground')?.addEventListener('click',()=>applyPptxBackground('preview'));
$('publishPptxBackground')?.addEventListener('click',()=>applyPptxBackground('live'));
['pptxBackgroundMode','pptxBackgroundColor','pptxBackgroundShade'].forEach(id=>{
 const control=$(id);
 control?.addEventListener('change',()=>{
  status('pptxBackgroundStatus','PPTX background settings changed. Preview the selected background before applying it to Live.');
 });
});
function applySelectedBackground(){
 const payload=selectedBackgroundPayload();
 if(!payload){status('backgroundStatus','Choose a built-in background, solid colour, or upload an image/video first.');return false;}
 sendBackground(payload);
 status('backgroundStatus','Background preview updated. Live output is unchanged until APPLY BACKGROUND – LIVE is pressed.');
 return true;
}
function publishSelectedBackground(){
 const payload=selectedBackgroundPayload();
 if(!payload){status('backgroundStatus','Choose a built-in background, solid colour, or upload an image/video first.');return false;}
 lastBackgroundPayload=payload;
 try{localStorage.setItem('cfmi-projector-background',JSON.stringify(payload));}catch{}
 const ok=send('verse-background',payload);
 status('backgroundStatus',ok?'Background applied to LIVE and saved for projector reconnects. Preview remains independent.':'Open the Live Screen first. The selected background remains ready to apply.');
 return ok;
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
$('publishVerseBackground')?.addEventListener('click',publishSelectedBackground);
$('clearVerseBackground')?.addEventListener('click',()=>{
 verseBackgroundData=null;
 lastBackgroundPayload={clear:true};
 try{localStorage.setItem('cfmi-projector-background',JSON.stringify({clear:true}));}catch{}
 previewSend('verse-background',{clear:true});
 const liveOk=send('verse-background',{clear:true});
 document.querySelectorAll('[data-bg-preset]').forEach(button=>button.classList.remove('selected'));
 status('backgroundStatus',liveOk?'Background removed from both Preview and LIVE. The clear setting is saved for projector reconnects.':'Background removed from Preview. Open Live Screen and press Remove again to clear its background.');
});
$('backgroundShade')?.addEventListener('input',()=>{
 if(verseBackgroundData&&verseBackgroundKind!=='color')sendBackground({kind:verseBackgroundKind,url:verseBackgroundData,shade:$('backgroundShade').value});
});
function applyVerseTextStyle(){
 const payload={referenceColor:$('verseReferenceColor')?.value||'#e5c16c',textColor:$('verseTextColor')?.value||'#ffffff',shadow:$('verseTextShadow')?.checked!==false};
 lastVerseStylePayload=payload;
 previewSend('verse-style',payload);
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
 previewSend('banner-preview',payload);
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
 const payload={url:selectedPreServiceBanner.url,logo:selectedPreServiceBanner.logo,countdownSeconds:120};livePresentationMode='banner';liveSlides=[];liveSlideIndex=0;livePdfUrl=null;liveVerseSequence=[];setPresentationButtons();
 if(win&&!win.closed){
  const ok=send('banner-live',payload);
  status('preServiceBannerStatus',ok?selectedPreServiceBanner.name+' is LIVE. The two-minute countdown has started.':"The banner is selected. Reopen the Live Screen to publish it.");
 }else{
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
$('openPreviewScreen')?.addEventListener('click',openPreviewScreen);$('openProjector').addEventListener('click',openProjector);$('detectDisplays')?.addEventListener('click',detectDisplays);$('placePreviewDisplay')?.addEventListener('click',placePreviewDisplay);$('placeLiveDisplay')?.addEventListener('click',placeLiveDisplay);$('detectCameras')?.addEventListener('click',detectCameras);$('saveStreamConfig')?.addEventListener('click',()=>{localStorage.setItem('cfmi-stream-config',JSON.stringify({platform:$('streamPlatform').value,url:$('streamUrl').value}));status('streamStatus','Platform and ingest URL saved. Stream key is not stored in the browser for security; enter it in your secure encoder when configured.');});$('clearStreamConfig')?.addEventListener('click',()=>{localStorage.removeItem('cfmi-stream-config');$('streamUrl').value='';$('streamKey').value='';status('streamStatus','Saved configuration cleared.');});try{const cfg=JSON.parse(localStorage.getItem('cfmi-stream-config')||'null');if(cfg){$('streamPlatform').value=cfg.platform||'youtube';$('streamUrl').value=cfg.url||'';$('streamKey').value=''}}catch{}window.addEventListener('beforeunload',()=>retainedObjectUrls.forEach(url=>URL.revokeObjectURL(url)));function sendSecondaryProjector(type,data={}){
 const message={type,...data};secondaryOutputPayload=message;
 if(secondaryProjectorChannel){secondaryProjectorChannel.postMessage(message);return true;}
 if(secondaryProjectorWindow&&!secondaryProjectorWindow.closed){try{secondaryProjectorWindow.postMessage(message,location.origin);return true}catch{}}
 return false;
}
function openSecondaryProjector(){
 if(secondaryProjectorWindow&&!secondaryProjectorWindow.closed){secondaryProjectorWindow.focus();return true;}
 secondaryProjectorWindow=window.open('./projector.html?output=2','CFMIProjectorOutput2','popup,width=1280,height=720,resizable=yes');
 if(!secondaryProjectorWindow){status('secondaryOutputStatus','Browser blocked Output 2. Allow pop-ups for this site and retry.');return false;}
 if('BroadcastChannel'in window){if(secondaryProjectorChannel)secondaryProjectorChannel.close();secondaryProjectorChannel=new BroadcastChannel('cfmi-live-projector-output-2');secondaryProjectorChannel.onmessage=e=>{if(e.data?.type==='projector-ready'){secondaryOutputReady=true;status('secondaryOutputStatus','Output 2 connected. It has an independent presentation channel.');if(secondaryOutputPayload)secondaryProjectorChannel.postMessage(secondaryOutputPayload);}};}
 status('secondaryOutputStatus','Output 2 window opened. Move it to a separate display and maximise.');return true;
}
window.CFMIProjector={
 previewText:function(text,title,songId){
  const body=String(text||'').trim();if(!body)return false;
  const pages=body.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
  presentationMode='pptx';
  pendingPresentation={name:title||'Text slides',type:'pptx',source:songId?'song':'text'};
  slides=pages.map((page,index)=>({text:(title&&index===0?title+'\n\n':'')+page}));
  slideIndex=0;
  previewedProjectorSongId=songId||'';
  setPresentationButtons();
  const ok=previewSend('slide',{text:slides[0]?.text||body});
  if(songId)updateProjectorSongSelection();
  return ok;
 },
 publishText:function(text,title,songId){
  const body=String(text||'').trim();if(!body)return false;
  const pages=body.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
  livePresentationMode='pptx';
  liveSlides=pages.map((page,index)=>({text:(title&&index===0?title+'\n\n':'')+page}));
  liveSlideIndex=0;liveVerseSequence=[];livePdfUrl=null;
  liveProjectorSongId=songId||'';
  setPresentationButtons();
  const ok=send('slide',{text:liveSlides[0]?.text||body});
  if(songId)updateProjectorSongSelection();
  return ok;
 },
 previewBackground:function(payload){
  if(!payload)return false;
  lastBackgroundPayload=payload;
  return previewSend('verse-background',payload);
 },
 publishBackground:function(payload){
  if(!payload)return false;
  lastBackgroundPayload=payload;
  try{localStorage.setItem('cfmi-projector-background',JSON.stringify(payload));}catch{}
  return send('verse-background',payload);
 },
 previewMedia:function(type,data){
  if(!['image','pdf','media'].includes(type)||!data)return false;
  presentationMode=type==='media'?'video':type;
  previewedProjectorSongId='';slides=[];slideIndex=0;setPresentationButtons();updateProjectorSongSelection();
  if(data.url&&String(data.url).startsWith('blob:'))retainedObjectUrls.push(data.url);
  return previewSend(type,data);
 },
 publishMedia:function(type,data){
  if(!['image','pdf','media'].includes(type)||!data)return false;
  livePresentationMode=type==='media'?'video':type;
  liveProjectorSongId='';liveSlides=[];liveSlideIndex=0;liveVerseSequence=[];livePdfUrl=type==='pdf'?data.url:null;setPresentationButtons();updateProjectorSongSelection();
  if(data.url&&String(data.url).startsWith('blob:'))retainedObjectUrls.push(data.url);
  return send(type,data);
 },
 blank:function(){return send('blank');},
 setTransition:function(mode){
  const payload={mode:['cut','fade','slide'].includes(mode)?mode:'cut'};
  send('transition-config',payload);previewSend('transition-config',payload);
 },
 openSecondary:function(){return openSecondaryProjector();},
 sendSecondary:function(type,data){return sendSecondaryProjector(type,data||{});},
 closeSecondary:function(){
  if(secondaryProjectorWindow&&!secondaryProjectorWindow.closed)secondaryProjectorWindow.close();
 }
};
renderRecordings();document.addEventListener('cfmi:bible-ready',()=>{projectorVersionData=window.CFMI_KJV;projectorVersionCode='KJV';setupProjectorBible();let saved='KJV';try{saved=localStorage.getItem('cfmi-projector-bible-version')||'KJV'}catch{}const versionSelect=$('projectorVersionSelect');if(versionSelect)versionSelect.value=saved;if(saved!=='KJV')loadProjectorVersion(saved);});
$('projectorVersionSelect')?.addEventListener('change',e=>loadProjectorVersion(e.target.value));
$('projectorBookSelect')?.addEventListener('change',()=>populateProjectorChapters('1'));
$('projectorChapterSelect')?.addEventListener('change',()=>populateProjectorVerses('1'));
$('projectCurrentVerse').addEventListener('click',()=>showVerse(currentVerseNumber(),false));$('previewSelectedVerse')?.addEventListener('click',()=>showVerse(currentVerseNumber(),true));$('projectorVerseSelect')?.addEventListener('change',e=>syncVerseSelection(e.target.value));$('projectorVerseNumber')?.addEventListener('change',e=>syncVerseSelection(e.target.value));
// -----------------------------------------------------------------------------
// Offline announcement overlays: independent Preview and Live, never replacing the scene.
function hexToRgba(hex,opacity){
 const value=String(hex||'#101010').replace('#','');
 const safe=value.length===3?value.split('').map(c=>c+c).join(''):value;
 const n=parseInt(safe,16);if(!Number.isFinite(n))return `rgba(16,16,16,${opacity})`;
 return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${Math.max(0,Math.min(1,opacity))})`;
}
// Independent transparent image layer: never replaces the current scene.
function buildProjectorImageOverlayPayload(){
 if(!projectorImageOverlayData){status('projectorImageOverlayStatus','Choose an image first.');return null;}
 return {
  dataUrl:projectorImageOverlayData,
  width:Number($('projectorImageOverlayWidth').value),
  opacity:Number($('projectorImageOverlayOpacity').value)/100,
  x:Number($('projectorImageOverlayX').value),
  y:Number($('projectorImageOverlayY').value)
 };
}
function updateProjectorImageOverlayLabels(){
 $('projectorImageOverlayWidthValue').textContent=$('projectorImageOverlayWidth').value+'%';
 $('projectorImageOverlayOpacityValue').textContent=$('projectorImageOverlayOpacity').value+'%';
 $('projectorImageOverlayXValue').textContent=$('projectorImageOverlayX').value+'%';
 $('projectorImageOverlayYValue').textContent=$('projectorImageOverlayY').value+'%';
}
['projectorImageOverlayWidth','projectorImageOverlayOpacity','projectorImageOverlayX','projectorImageOverlayY'].forEach(id=>{
 $(id)?.addEventListener('input',updateProjectorImageOverlayLabels);
});
$('projectorImageOverlayUpload')?.addEventListener('change',e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(file.size>20*1024*1024){status('projectorImageOverlayStatus','Image is larger than 20 MB. Resize it before uploading.');e.target.value='';return;}
 const reader=new FileReader();
 reader.onload=()=>{projectorImageOverlayData=String(reader.result||'');status('projectorImageOverlayStatus',file.name+' loaded locally. Preview the image layer or publish it over the current Live scene.');};
 reader.onerror=()=>status('projectorImageOverlayStatus','Could not read the selected image.');
 reader.readAsDataURL(file);
});
$('previewImageOverlay')?.addEventListener('click',()=>{
 const payload=buildProjectorImageOverlayPayload();if(!payload)return;
 const ok=previewSend('image-overlay',payload);
 status('projectorImageOverlayStatus',ok?'Image overlay is visible in Preview only. Live is unchanged.':'Preview is not connected.');
});
$('publishImageOverlay')?.addEventListener('click',()=>{
 const payload=buildProjectorImageOverlayPayload();if(!payload)return;
 const ok=send('image-overlay',payload);
 status('projectorImageOverlayStatus',ok?'Image overlay is LIVE above the current scene. It does not replace the video, Scripture or presentation.':'Open the Live Screen first, then publish the image overlay.');
});
$('clearImageOverlayPreview')?.addEventListener('click',()=>{
 previewSend('clear-image-overlay');
 status('projectorImageOverlayStatus','Preview image layer cleared. Live image remains unchanged.');
});
$('clearImageOverlayLive')?.addEventListener('click',()=>{
 const ok=send('clear-image-overlay');
 status('projectorImageOverlayStatus',ok?'Live image layer cleared. Preview remains unchanged.':'Open the Live Screen first.');
});
updateProjectorImageOverlayLabels();

function buildAnnouncementPayload(){
 const text=$('announcementText').value.trim();
 if(!text&&!announcementImageData){status('announcementStatus','Enter announcement text or choose an image first.');return null;}
 return {text,image:announcementImageData||'',textColor:$('announcementTextColor').value,bgColor:$('announcementBgColor').value,
  fontSize:Number($('announcementFontSize').value),width:Number($('announcementWidth').value),opacity:Number($('announcementOpacity').value)/100,
  imageWidth:Number($('announcementImageWidth').value),position:$('announcementPosition').value,alignment:$('announcementAlignment').value};
}
function updateAnnouncementLabels(){
 $('announcementFontSizeValue').textContent=$('announcementFontSize').value+' px';
 $('announcementWidthValue').textContent=$('announcementWidth').value+'%';
 $('announcementOpacityValue').textContent=$('announcementOpacity').value+'%';
 $('announcementImageWidthValue').textContent=$('announcementImageWidth').value+'%';
}
['announcementFontSize','announcementWidth','announcementOpacity','announcementImageWidth'].forEach(id=>$(id)?.addEventListener('input',updateAnnouncementLabels));
$('announcementImageUpload')?.addEventListener('change',e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(file.size>15*1024*1024){status('announcementStatus','Image is larger than 15 MB. Resize it before uploading.');e.target.value='';return;}
 const reader=new FileReader();reader.onload=()=>{announcementImageData=String(reader.result||'');status('announcementStatus',file.name+' loaded locally. Preview the overlay before publishing it.');};
 reader.onerror=()=>status('announcementStatus','Could not read the announcement image.');reader.readAsDataURL(file);
});
$('previewAnnouncement')?.addEventListener('click',()=>{
 const payload=buildAnnouncementPayload();if(!payload)return;
 const ok=previewSend('announcement',payload);status('announcementStatus',ok?'Announcement is visible in Preview only. Live output is unchanged.':'Preview is not connected; reopen the Preview monitor.');
});
$('publishAnnouncement')?.addEventListener('click',()=>{
 const payload=buildAnnouncementPayload();if(!payload)return;
 const ok=send('announcement',payload);status('announcementStatus',ok?'Announcement is LIVE over the current scene. It is included in projector-window recording.':'Open the Live Screen first, then publish the announcement.');
});
$('clearAnnouncementPreview')?.addEventListener('click',()=>{previewSend('clear-announcement');status('announcementStatus','Preview announcement cleared. Live overlay remains unchanged.');});
$('clearAnnouncementLive')?.addEventListener('click',()=>{const ok=send('clear-announcement');status('announcementStatus',ok?'Live announcement cleared. Preview remains unchanged.':'Open Live Screen to clear the live overlay.');});
updateAnnouncementLabels();

// Commentary extraction/projection API, also available to pasted teaching notes.
window.CFMIProjector=window.CFMIProjector||{};
window.CFMIProjector.setBackground=function(payload){send('verse-background',payload||{});};
window.CFMIProjector.publishBackground=function(payload){return send('verse-background',payload||{});};
window.CFMIProjector.previewMedia=function(type,data){if(uploadedUrl)retainedObjectUrls.push(uploadedUrl);if(data?.url)retainedObjectUrls.push(data.url);return previewSend(type,data||{});};
window.CFMIProjector.publishMedia=function(type,data){if(data?.url)retainedObjectUrls.push(data.url);if(type==='media'){livePresentationMode='video';liveSlides=[];liveVerseSequence=[];setPresentationButtons();}return send(type,data||{});};
window.CFMIProjector.previewBackground=function(payload){return previewSend('verse-background',payload||{});};
window.CFMIProjector.openSecondary=function(){return openSecondaryProjector();};
window.CFMIProjector.sendSecondary=function(type,data){return sendSecondaryProjector(type,data||{});};
window.CFMIProjector.setTransition=function(mode){const value=['cut','fade','slide'].includes(mode)?mode:'cut';try{localStorage.setItem('cfmi.sceneTransition.v1',value)}catch{}send('transition-config',{mode:value});previewSend('transition-config',{mode:value});};
window.CFMIProjector.previewText=function(text,title){const value=String(text||'').trim();if(!value){status('commentaryProjectStatus','There is no text to preview.');return false;}slides=value.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean).map(text=>({text:(title?title+'\n\n':'')+text}));if(!slides.length)slides=[{text:value}];slideIndex=0;presentationMode='pptx';setPresentationButtons();return previewSend('slide',{text:slides[0].text});};
window.CFMIProjector.publishText=function(text,title){const value=String(text||'').trim();if(!value){status('commentaryProjectStatus','There is no text to publish.');return false;}const pages=value.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);livePresentationMode='pptx';liveSlides=pages.map(text=>({text:(title?title+'\n\n':'')+text}));liveSlideIndex=0;livePdfUrl=null;liveVerseSequence=[];const ok=send('slide',{text:liveSlides[0]?.text||value});setPresentationButtons();status('commentaryProjectStatus',ok?'Text is LIVE.':'Open the Live Screen first.');return ok;};

// Transparent drawing board. Drawing is rendered locally and sent as a PNG overlay.
(function setupDrawingStudio(){
 const canvas=$('drawingCanvas');if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true});ctx.lineCap='round';ctx.lineJoin='round';
 let drawing=false,startX=0,startY=0,lastX=0,lastY=0,before=null;
 const history=[];const tool=()=>$('drawingTool').value;
 const point=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
 const style=()=>{ctx.strokeStyle=$('drawingColor').value;ctx.fillStyle=$('drawingColor').value;ctx.lineWidth=Number($('drawingSize').value)*canvas.width/canvas.clientWidth;};
 function pushHistory(){try{history.push(ctx.getImageData(0,0,canvas.width,canvas.height));if(history.length>25)history.shift();$('undoDrawing').disabled=history.length===0;}catch{}}
 function restoreBefore(){if(before)ctx.putImageData(before,0,0);}
 function drawArrow(x1,y1,x2,y2){const head=Math.max(18,ctx.lineWidth*3),angle=Math.atan2(y2-y1,x2-x1);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-head*Math.cos(angle-Math.PI/6),y2-head*Math.sin(angle-Math.PI/6));ctx.moveTo(x2,y2);ctx.lineTo(x2-head*Math.cos(angle+Math.PI/6),y2-head*Math.sin(angle+Math.PI/6));ctx.stroke();}
 function drawShape(x,y){restoreBefore();style();const t=tool();if(t==='line'){ctx.beginPath();ctx.moveTo(startX,startY);ctx.lineTo(x,y);ctx.stroke();}else if(t==='arrow'){drawArrow(startX,startY,x,y);}else if(t==='rect'){const w=x-startX,h=y-startY;if($('drawingFill').checked)ctx.fillRect(startX,startY,w,h);else ctx.strokeRect(startX,startY,w,h);}else if(t==='ellipse'){ctx.beginPath();ctx.ellipse((startX+x)/2,(startY+y)/2,Math.max(1,Math.abs(x-startX)/2),Math.max(1,Math.abs(y-startY)/2),0,0,Math.PI*2);$('drawingFill').checked?ctx.fill():ctx.stroke();}}
 canvas.addEventListener('pointerdown',e=>{
  const p=point(e);startX=lastX=p.x;startY=lastY=p.y;drawing=true;canvas.setPointerCapture(e.pointerId);pushHistory();before=ctx.getImageData(0,0,canvas.width,canvas.height);style();
  if(tool()==='text'){const text=$('drawingTextValue').value.trim();if(text){ctx.font=`bold ${Math.max(28,Number($('drawingSize').value)*8)}px Arial`;ctx.fillText(text,p.x,p.y);}drawing=false;before=null;return;}
  if(tool()==='pen'||tool()==='eraser'){ctx.beginPath();ctx.moveTo(p.x,p.y);}
 });
 canvas.addEventListener('pointermove',e=>{if(!drawing)return;const p=point(e);if(tool()==='pen'){style();ctx.lineTo(p.x,p.y);ctx.stroke();}else if(tool()==='eraser'){ctx.save();ctx.globalCompositeOperation='destination-out';ctx.lineWidth=Number($('drawingSize').value)*canvas.width/canvas.clientWidth;ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore();}else drawShape(p.x,p.y);lastX=p.x;lastY=p.y;});
 function finish(e){if(!drawing)return;const p=point(e);if(['line','arrow','rect','ellipse'].includes(tool()))drawShape(p.x,p.y);drawing=false;before=null;}
 canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);canvas.addEventListener('pointerleave',e=>{if(drawing&&e.buttons===0)finish(e)});
 $('drawingSize').addEventListener('input',()=>$('drawingSizeValue').textContent=$('drawingSize').value+' px');
 $('undoDrawing').addEventListener('click',()=>{const data=history.pop();if(data)ctx.putImageData(data,0,0);$('undoDrawing').disabled=history.length===0;});
 $('clearDrawingCanvas').addEventListener('click',()=>{pushHistory();ctx.clearRect(0,0,canvas.width,canvas.height);status('drawingStatus','Drawing board cleared. Previously published drawings remain until you clear their output separately.');});
 $('addDrawingStamp').addEventListener('click',()=>{const symbol=$('drawingStamp').value;if(!symbol){status('drawingStatus','Choose a symbol first.');return;}pushHistory();style();ctx.font=`${Math.max(80,Number($('drawingSize').value)*18)}px Arial`;ctx.fillText(symbol,canvas.width/2-40,canvas.height/2);status('drawingStatus','Symbol added to the drawing board.');});
 $('previewDrawing').addEventListener('click',()=>{const dataUrl=canvas.toDataURL('image/png');const ok=previewSend('drawing-overlay',{dataUrl});status('drawingStatus',ok?'Drawing sent to Preview only.':'Preview is not connected.');});
 $('publishDrawing').addEventListener('click',()=>{const dataUrl=canvas.toDataURL('image/png');const ok=send('drawing-overlay',{dataUrl});status('drawingStatus',ok?'Drawing is LIVE over the current projection and appears in projector-window recording.':'Open Live Screen first.');});
 $('clearDrawingPreview').addEventListener('click',()=>{previewSend('clear-drawing');status('drawingStatus','Preview drawing cleared. Live drawing is unchanged.');});
 $('clearDrawingLive').addEventListener('click',()=>{const ok=send('clear-drawing');status('drawingStatus',ok?'Live drawing cleared. Preview is unchanged.':'Open Live Screen first.');});
 $('drawingSizeValue').textContent=$('drawingSize').value+' px';
})();


$('extractCommentaryText')?.addEventListener('click',()=>{
 const output=$('commentaryOutput'),target=$('commentaryExtractText');
 const extracted=output?output.innerText.trim():'';
 if(!extracted){status('commentaryProjectStatus','Load an installed commentary for the selected chapter first.');return;}
 target.value=extracted;status('commentaryProjectStatus','Commentary text extracted. You can edit or add notes before previewing or publishing.');
});
$('copyCommentaryText')?.addEventListener('click',async()=>{
 const value=$('commentaryExtractText')?.value||'';if(!value){status('commentaryProjectStatus','There is no extracted text to copy.');return;}
 try{await navigator.clipboard.writeText(value);status('commentaryProjectStatus','Commentary text copied.');}
 catch{const box=$('commentaryExtractText');box.focus();box.select();try{document.execCommand('copy');status('commentaryProjectStatus','Commentary text copied.');}catch{status('commentaryProjectStatus','Select the text and copy it manually.');}}
});
$('previewCommentaryText')?.addEventListener('click',()=>window.CFMIProjector?.previewText($('commentaryExtractText')?.value||''));
$('publishCommentaryText')?.addEventListener('click',()=>window.CFMIProjector?.publishText($('commentaryExtractText')?.value||''));

$('previousVerse')?.addEventListener('click',()=>stepVerse(-1));$('nextVerse')?.addEventListener('click',()=>stepVerse(1));$('projectChapter').addEventListener('click',projectChapter);$('projectChapterLive').addEventListener('click',publishChapter);$('previewPresentation').addEventListener('click',previewPresentation);$('publishPresentation').addEventListener('click',publishPresentation);$('clearPresentationSelection').addEventListener('click',()=>{
 if(uploadedUrl){retainedObjectUrls.push(uploadedUrl);uploadedUrl=null;}
 pendingPresentation=null;slides=[];slideIndex=0;pdfPage=1;presentationMode='none';videoMuted=false;
 $('presentationUpload').value='';$('projectChapterLive').disabled=true;pendingChapterPayload=null;
 previewSend('blank');setPresentationButtons();
 status('presentationStatus','Selection cleared from Preview. The current Live projection is unchanged.');
});$('presentationUpload').addEventListener('change',e=>{const f=e.target.files?.[0];if(f)upload(f)});$('previewPreviousSlide').addEventListener('click',()=>stepPresentation(-1));
$('previewNextSlide').addEventListener('click',()=>stepPresentation(1));
$('previousSlide').addEventListener('click',()=>stepLivePresentation(-1));
$('nextSlide').addEventListener('click',()=>stepLivePresentation(1));
$('previousLiveVerse').addEventListener('click',()=>stepLivePresentation(-1));
$('nextLiveVerse').addEventListener('click',()=>stepLivePresentation(1));
$('playPresentationMedia').addEventListener('click',()=>send('media-play'));
$('pausePresentationMedia').addEventListener('click',()=>send('media-pause'));
$('stopPresentationMedia').addEventListener('click',()=>send('media-stop'));
$('mutePresentationMedia').addEventListener('click',()=>{
 videoMuted=!videoMuted;
 $('mutePresentationMedia').textContent=videoMuted?'Unmute':'Mute';
 send('media-mute',{muted:videoMuted});
});
$('presentationVolume').addEventListener('input',e=>send('media-volume',{volume:Number(e.target.value)/100}));
$('seekVideoBack')?.addEventListener('click',()=>send('media-seek',{seconds:-10}));
$('seekVideoForward')?.addEventListener('click',()=>send('media-seek',{seconds:10}));
$('presentationPlaybackRate')?.addEventListener('change',e=>send('media-rate',{rate:Number(e.target.value)}));

$('projectCamera').addEventListener('click',camera);$('startCamera').addEventListener('click',camera);$('stopCamera').addEventListener('click',()=>{send('stop-camera');liveProjectorSongId='';livePresentationMode='blank';liveSlides=[];liveSlideIndex=0;livePdfUrl=null;liveVerseSequence=[];setPresentationButtons();updateProjectorSongSelection();status('presentationStatus','Live camera stopped. Preview is unchanged.');});$('projectBlank').addEventListener('click',()=>{liveProjectorSongId='';livePresentationMode='blank';liveSlides=[];liveSlideIndex=0;livePdfUrl=null;liveVerseSequence=[];setPresentationButtons();updateProjectorSongSelection();const ok=send('blank');status('presentationStatus',ok?'Live output blanked. Preview is unchanged.':'Blank command queued. Open the Live Screen to apply it.');});$('startRecording').addEventListener('click',startRecording);$('stopRecording').addEventListener('click',stopRecording);$('pauseRecording').addEventListener('click',pauseRecording);$('resumeRecording').addEventListener('click',resumeRecording);$('previewOverlay')?.addEventListener('click',previewGraphics);$('applyOverlay').addEventListener('click',applyGraphics);$('clearGraphicsPreview')?.addEventListener('click',clearGraphicsPreview);$('clearGraphicsLive')?.addEventListener('click',clearGraphicsLive);$('broadcastLogo').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{logoUrl=String(reader.result||'');applyGraphics()};reader.onerror=()=>status('presentationStatus','Could not read the selected logo image.');reader.readAsDataURL(f)});$('minimizePreview').addEventListener('click',()=>{document.querySelector('.production-preview').classList.add('preview-minimized');$('minimizePreview').hidden=true;$('restorePreview').hidden=false});$('restorePreview').addEventListener('click',()=>{document.querySelector('.production-preview').classList.remove('preview-minimized');$('minimizePreview').hidden=false;$('restorePreview').hidden=true});$('fullscreenProjector').addEventListener('click',()=>{if(win&&!win.closed){win.focus();status('presentationStatus','Live screen focused. Click its own Full screen button to enter browser fullscreen; browsers require that direct click for security.')}else status('presentationStatus','Open the Live Screen first.')});$('resetProjectorLogo')?.addEventListener('click',()=>{logoUrl=null;applyGraphics();status('presentationStatus','Bundled CFMI logo restored on projector only. The application logo is unchanged.')});$('micVolume').addEventListener('input',()=>{if(audioContext)status('recordingStatus','Microphone gain: '+$('micVolume').value+'%.')});

// Offline songs and hymns are loaded from the same local store used by the Worship Library.
const CFMI_PROJECTOR_SONGS_KEY='cfmi.worship.songs.v1';
let projectorSongRows=[],selectedProjectorSongId='',previewedProjectorSongId='',liveProjectorSongId='';
function readProjectorSongs(){
 try{const rows=JSON.parse(localStorage.getItem(CFMI_PROJECTOR_SONGS_KEY)||'[]');return Array.isArray(rows)?rows:[]}
 catch{return []}
}
function renderProjectorSongs(){
 const host=$('projectorSongList');if(!host)return;
 projectorSongRows=readProjectorSongs();
 const query=String($('projectorSongSearch')?.value||'').trim().toLowerCase();
 const language=$('projectorSongLanguage')?.value||'all';
 const visible=projectorSongRows.filter(song=>(language==='all'||song.language===language)&&(!query||[song.title,song.language,song.credit,song.lyrics].join(' ').toLowerCase().includes(query)));
 host.replaceChildren();
 if(!visible.length){const empty=document.createElement('p');empty.className='muted';empty.textContent=projectorSongRows.length?'No saved songs match this search.':'No songs are saved on this device yet. Create or import songs in Worship Library, then refresh.';host.append(empty);}
 visible.forEach(song=>{
  const button=document.createElement('button');button.type='button';button.className='projector-song-option'+(song.id===selectedProjectorSongId?' selected':'');button.dataset.songId=song.id;button.setAttribute('role','option');button.setAttribute('aria-selected',song.id===selectedProjectorSongId?'true':'false');
  const title=document.createElement('strong');title.textContent=song.title||'Untitled song';
  const meta=document.createElement('small');meta.textContent=[song.language||'English',song.credit||'Credit not supplied'].join(' · ');
  button.append(title,meta);host.append(button);
 });
 updateProjectorSongSelection();
}
function selectedProjectorSong(){return projectorSongRows.find(song=>song.id===selectedProjectorSongId)||null;}
function updateProjectorSongSelection(){
 const song=selectedProjectorSong(),label=$('projectorSongSelection');
 if(label)label.textContent=song?`${song.title} · ${song.language||'English'}${song.credit?' · '+song.credit:''}`:'No song selected.';
 ['previewProjectorSong','publishProjectorSong'].forEach(id=>{const el=$(id);if(el)el.disabled=!song||!String(song.lyrics||'').trim()});
 const multi=!!(song&&String(song.lyrics||'').trim().split(/\n\s*\n/).filter(Boolean).length>1);
 const previewActive=!!(song&&previewedProjectorSongId===song.id);
 const liveActive=!!(song&&liveProjectorSongId===song.id);
 ['previousProjectorSongPreview','nextProjectorSongSlide'].forEach(id=>{const el=$(id);if(el)el.disabled=!multi||!previewActive||slides.length<2});
 ['previousProjectorSongLive','nextProjectorSongLive'].forEach(id=>{const el=$(id);if(el)el.disabled=!multi||!liveActive||liveSlides.length<2});
}
function projectSelectedSavedSong(live){
 const song=selectedProjectorSong();
 if(!song){status('projectorSongStatus','Select a saved song first.');return false;}
 const lyrics=String(song.lyrics||'').trim();
 if(!lyrics){status('projectorSongStatus','This song has no lyrics. Open it in Worship Library and add lyrics before projection.');return false;}
 if(!window.CFMIProjector){status('projectorSongStatus','Projector text controls are not ready. Refresh the app and try again.');return false;}
 const api=window.CFMIProjector;
 const ok=live?api.publishText(lyrics,song.title,song.id):api.previewText(lyrics,song.title,song.id);
 if(ok){
  if(live)liveProjectorSongId=song.id;else previewedProjectorSongId=song.id;
  status('projectorSongStatus',live?song.title+' is LIVE. Use Live Previous/Next to move through verses and choruses.':'Previewing '+song.title+'. Preview navigation is independent from Live.');
  updateProjectorSongSelection();
 }else status('projectorSongStatus','The song could not be sent. Check the preview/live projector window and try again.');
 return !!ok;
}
$('projectorSongSearch')?.addEventListener('input',renderProjectorSongs);
$('projectorSongLanguage')?.addEventListener('change',renderProjectorSongs);
$('refreshProjectorSongs')?.addEventListener('click',()=>{renderProjectorSongs();status('projectorSongStatus',projectorSongRows.length+' song(s) refreshed from this device.');});
$('projectorSongList')?.addEventListener('click',event=>{
 const button=event.target.closest('[data-song-id]');if(!button)return;
 selectedProjectorSongId=button.dataset.songId;renderProjectorSongs();
});
$('previewProjectorSong')?.addEventListener('click',()=>projectSelectedSavedSong(false));
$('publishProjectorSong')?.addEventListener('click',()=>projectSelectedSavedSong(true));
$('previousProjectorSongPreview')?.addEventListener('click',()=>stepPresentation(-1));
$('nextProjectorSongSlide')?.addEventListener('click',()=>stepPresentation(1));
$('previousProjectorSongLive')?.addEventListener('click',()=>stepLivePresentation(-1));
$('nextProjectorSongLive')?.addEventListener('click',()=>stepLivePresentation(1));
window.addEventListener('storage',event=>{if(event.key===CFMI_PROJECTOR_SONGS_KEY)renderProjectorSongs()});
window.addEventListener('cfmi:songs-updated',renderProjectorSongs);
renderProjectorSongs();

document.querySelectorAll('[data-projector-jump]').forEach(button=>button.addEventListener('click',()=>{
 const target=$(button.dataset.projectorJump);if(!target)return;
 target.scrollIntoView({behavior:'smooth',block:'start'});
 target.classList.remove('projector-jump-highlight');void target.offsetWidth;target.classList.add('projector-jump-highlight');
 window.setTimeout(()=>target.classList.remove('projector-jump-highlight'),850);
}));
setPresentationButtons();
document.querySelectorAll('.side-link[data-target="projectorPanel"]').forEach(b=>b.addEventListener('click',()=>{panel.classList.remove('hidden');document.querySelectorAll('.side-link').forEach(x=>x.classList.toggle('active',x===b));}));})();
