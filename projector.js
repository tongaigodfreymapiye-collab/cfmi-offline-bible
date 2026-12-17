(()=>{'use strict';const viewParams=new URLSearchParams(location.search);const preview=viewParams.has('preview');const monitor=viewParams.has('monitor');const outputId=viewParams.get('output')||'1';const channelName=outputId==='2'?'cfmi-live-projector-output-2':'cfmi-live-projector';const channel=('BroadcastChannel'in window&&!preview)?new BroadcastChannel(channelName):null;const previewChannel=('BroadcastChannel'in window&&preview)?new BroadcastChannel('cfmi-live-projector-preview'):null;const $=id=>document.getElementById(id);const scenes=['verseScene','slideScene','cameraScene','mediaScene'];if(preview)document.body.classList.add('preview');if(monitor)document.body.classList.add('monitor');let camera=null,active='verseScene',lastBackground=null,pdfSourceUrl='',bannerTimer=null,bannerEndAt=0,transitionMode='fade';
// Always show the bundled CFMI identity by default. The asset is relative to projector.html.
const defaultLogo=new URL('./assets/cfmi-logo.png',document.baseURI).href;
$('announcementOverlay').style.display='none';$('drawingOverlayLayer').style.display='none';$('brandLogo').src=defaultLogo;$('brandLogo').style.display='block';$('brandLogo').onerror=()=>{$('brandLogo').style.display='none'};function send(type,data={}){const message={type,...data};if(channel){channel.postMessage(message);return}try{if(window.opener&&!window.opener.closed)window.opener.postMessage(message,location.origin)}catch{}}function show(id){active=id;if(id!=='verseScene'||$('verseRef').textContent||$('verseText').textContent)$('blackoutLayer').style.display='none';scenes.forEach(s=>$(s).classList.toggle('active',s===id));const target=$(id);if(target){target.classList.remove('transition-fade','transition-slide');if(transitionMode!=='cut'){void target.offsetWidth;target.classList.add('transition-'+transitionMode);}}}function fitVerseText(){const el=$('verseText');if(!el)return;let size=Math.min(window.innerWidth*.046,82);const min=preview?16:22;el.style.fontSize=size+'px';for(let i=0;i<36&&(el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2);i++){size=Math.max(min,size-2);el.style.fontSize=size+'px';}}
function fitSlideText(){const el=$('slideText');if(!el)return;let size=Math.min(window.innerWidth*.04,76);const min=preview?13:18;el.style.fontSize=size+'px';for(let i=0;i<32&&(el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2);i++){size=Math.max(min,size-2);el.style.fontSize=size+'px';}}
const verseFitObserver=new ResizeObserver(fitVerseText);verseFitObserver.observe($('verseScene'));const slideFitObserver=new ResizeObserver(fitSlideText);slideFitObserver.observe($('slideScene'));window.addEventListener('resize',fitVerseText);window.addEventListener('resize',fitSlideText);function applyBackground(m){lastBackground=m;const img=$('backgroundImage'),vid=$('backgroundVideo'),shade=$('backgroundShade');if(m.clear){img.removeAttribute('src');vid.pause();vid.removeAttribute('src');img.style.display='none';vid.style.display='none';shade.style.background='rgba(0,0,0,0)';$('backgroundLayer').style.background='#050505';return}const opacity=Math.max(0,Math.min(85,Number(m.shade??42)))/100;shade.style.background=`rgba(0,0,0,${opacity})`;if(m.kind==='color'){vid.pause();vid.removeAttribute('src');vid.style.display='none';img.removeAttribute('src');img.style.display='none';$('backgroundLayer').style.background=m.color||'#101827';return}else{$('backgroundLayer').style.background='#050505'}if(m.kind==='video'){img.style.display='none';img.removeAttribute('src');vid.pause();vid.src=m.url;vid.style.display='block';vid.muted=true;vid.loop=true;vid.autoplay=true;vid.play().catch(()=>{ $('cameraError').textContent='Background video is ready; click the live screen once if playback is blocked.';});}else{vid.pause();vid.removeAttribute('src');vid.style.display='none';img.src=m.url;img.style.display='block';img.onload=()=>{img.style.opacity='1'};img.onerror=()=>{$('cameraError').textContent='Could not load the selected background image.';}}}async function startCamera(deviceId=''){if(camera)stopCamera();if(preview){$('cameraError').textContent='Camera is shown on the live screen.';show('cameraScene');return}try{camera=await navigator.mediaDevices.getUserMedia({video:{...(deviceId?{deviceId:{exact:deviceId}}:{}),width:{ideal:1920},height:{ideal:1080}},audio:false});$('cameraVideo').srcObject=camera;$('cameraError').textContent='';show('cameraScene');send('camera-ready')}catch(e){$('cameraError').textContent='Camera permission was not granted: '+e.message;if(!monitor)send('error',{message:'Camera permission failed: '+e.message})}}function stopCamera(){if(camera){camera.getTracks().forEach(t=>t.stop());camera=null}$('cameraVideo').srcObject=null;show('verseScene')}function applyGraphics(m){
 const logo=$('brandLogo'),text=$('broadcastOverlay');
 if(m.clearAll){logo.src=defaultLogo;logo.style.display='block';logo.style.width='18%';text.textContent='';return;}
 if(m.logo){logo.src=m.logo;logo.style.display='block';logo.style.width=(Number(m.logoSize)||18)+'%';}
 else if(m.clearLogo){logo.src=defaultLogo;logo.style.display='block';logo.style.width='18%';}
 if(m.clearText){text.textContent='';}
 else if(Object.prototype.hasOwnProperty.call(m,'text')){text.textContent=m.text||'';text.style.fontFamily=m.font||'Arial';text.style.fontSize=(Number(m.fontSize)||36)+'px';text.style.color=m.color||'#fff';}
}function applyVerseStyle(m){$('verseText').style.color=m.textColor||'#ffffff';$('verseRef').style.color=m.referenceColor||'#e5c16c';const shadow=m.shadow===false?'none':'0 2px 8px #000,0 0 3px #000';$('verseText').style.textShadow=shadow;$('verseRef').style.textShadow=m.shadow===false?'none':'0 2px 8px #000';}

function clearBannerTimer(){
 if(bannerTimer){clearInterval(bannerTimer);bannerTimer=null;}
 const box=$('bannerCountdown');if(box)box.hidden=true;
}
function setBannerScene(m,live=false){
 stopMediaPlayback();stopCamera();clearBannerTimer();
 document.body.classList.add('banner-mode');
 $('slideImage').src=m.url||'';
 $('slideImage').style.display='block';
 $('slideText').textContent='';
 $('brandLogo').style.display=m.logo===false?'none':'block';
 show('slideScene');
 if(live){
  const seconds=Math.max(1,Math.min(600,Number(m.countdownSeconds)||120));
  bannerEndAt=Date.now()+seconds*1000;
  const box=$('bannerCountdown');if(box)box.hidden=false;
  const label=$('bannerCountdownLabel'),value=$('bannerCountdownValue');
  if(label)label.textContent='SERVICE BEGINS IN';
  const tick=()=>{
   const remaining=Math.max(0,Math.ceil((bannerEndAt-Date.now())/1000));
   if(value)value.textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
   if(remaining===0){
    if(label)label.textContent='SERVICE STARTING';
    if(bannerTimer){clearInterval(bannerTimer);bannerTimer=null;}
    setTimeout(()=>{if(box)box.hidden=true;},8000);
   }
  };
  tick();bannerTimer=setInterval(tick,250);
 }
}
function leaveBannerScene(){
 document.body.classList.remove('banner-mode');
 clearBannerTimer();
 $('brandLogo').style.display='block';
}
function stopMediaPlayback(reset=true){
 const video=$('mediaVideo');
 if(!video)return;
 video.pause();
 const audioPrompt=$('enableLiveVideoAudio');if(audioPrompt)audioPrompt.hidden=true;
 if(reset){try{video.currentTime=0}catch{}}
}

function applyAnnouncement(m){
 const box=$('announcementOverlay'),image=$('announcementImage'),text=$('announcementTextOutput');
 if(!box)return;
 box.className='announcement-overlay';
 const position=m.position||'bottom-center';box.classList.add('announcement-'+position);
 box.style.width=Math.max(35,Math.min(100,Number(m.width)||82))+'%';
 box.style.backgroundColor=`${hexToRgbaProjector(m.bgColor||'#101010',Number(m.opacity??0.82))}`;
 box.style.color=m.textColor||'#fff';box.style.fontSize=Math.max(16,Math.min(84,Number(m.fontSize)||32))+'px';
 box.style.textAlign=m.alignment||'center';
 text.textContent=m.text||'';text.style.display=m.text?'block':'none';
 if(m.image){image.src=m.image;image.style.display='block';image.style.width=Math.max(8,Math.min(70,Number(m.imageWidth)||24))+'%';}
 else{image.removeAttribute('src');image.style.display='none';}
 box.style.display=(m.text||m.image)?'flex':'none';
}
function hexToRgbaProjector(hex,opacity){
 const value=String(hex||'#101010').replace('#','');const safe=value.length===3?value.split('').map(c=>c+c).join(''):value;const n=parseInt(safe,16);
 if(!Number.isFinite(n))return `rgba(16,16,16,${opacity})`;
 return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${Math.max(0,Math.min(1,opacity))})`;
}
function applyImageOverlay(m){
 const image=$('imageOverlayLayer');if(!image)return;
 if(m.clear||!m.dataUrl){image.removeAttribute('src');image.style.display='none';return;}
 image.src=m.dataUrl;
 image.style.width=Math.max(5,Math.min(95,Number(m.width)||32))+'%';
 image.style.left=Math.max(5,Math.min(95,Number(m.x)||50))+'%';
 image.style.top=Math.max(5,Math.min(95,Number(m.y)||50))+'%';
 image.style.opacity=Math.max(.1,Math.min(1,Number(m.opacity??1)));
 image.style.display='block';
}
function applyDrawingOverlay(dataUrl){const image=$('drawingOverlayLayer');if(!image)return;if(dataUrl){image.src=dataUrl;image.style.display='block';}else{image.removeAttribute('src');image.style.display='none';}}

function handle(m){switch(m.type){case'verse':stopMediaPlayback();stopCamera();leaveBannerScene();$('verseRef').textContent=m.reference||'';$('verseText').textContent=m.text||'';show('verseScene');requestAnimationFrame(fitVerseText);break;case'verse-background':applyBackground(m);break;case'verse-style':applyVerseStyle(m);break;case'slide':stopMediaPlayback();stopCamera();leaveBannerScene();$('slideText').textContent=m.text||'';$('slideImage').style.display='none';show('slideScene');requestAnimationFrame(fitSlideText);break;case'image':stopMediaPlayback();stopCamera();leaveBannerScene();$('slideImage').src=m.url;$('slideImage').style.display='block';$('slideText').textContent='';show('slideScene');break;case'banner-preview':setBannerScene(m,false);break;case'banner-live':setBannerScene(m,true);break;case'camera':leaveBannerScene();startCamera(m.deviceId||'');break;case'stop-camera':stopCamera();break;case'media':stopCamera();leaveBannerScene();$('pdfFrame').style.display='none';$('mediaVideo').style.display='block';$('mediaVideo').controls=false;$('mediaVideo').muted=true;$('mediaVideo').volume=Number.isFinite(Number(m.volume))?Math.max(0,Math.min(1,Number(m.volume))):0.85;$('mediaVideo').playbackRate=Math.max(0.25,Math.min(2,Number(m.rate)||1));$('mediaVideo').src=m.url;show('mediaScene');if(!preview&&!monitor)$('enableLiveVideoAudio').hidden=false;$('mediaVideo').play().then(()=>{if(!preview&&!monitor)send('media-status',{message:'Video is playing. Click ENABLE VIDEO SOUND on the Live projector window to hear audio.'});}).catch(()=>send('media-status',{message:'Video is ready. Press Play in the presenter controls; enable sound on the Live projector window.'}));break;case'media-play':$('mediaVideo').play().then(()=>send('media-status',{message:'Live video is playing. Click ENABLE VIDEO SOUND on the Live projector window if audio is muted.'})).catch(()=>send('media-status',{message:'The browser blocked playback. Click Play on the Live projector window or check the video format.'}));break;case'media-pause':$('mediaVideo').pause();send('media-status',{message:'Live video paused.'});break;case'media-stop':stopMediaPlayback(true);send('media-status',{message:'Live video stopped and returned to the beginning.'});break;case'media-mute':$('mediaVideo').muted=preview||monitor||!!m.muted;if(!preview&&!monitor)$('enableLiveVideoAudio').hidden=!$('mediaVideo').muted;send('media-status',{message:$('mediaVideo').muted?'Live video muted.':'Live video sound enabled.'});break;case'media-volume':$('mediaVideo').volume=Math.max(0,Math.min(1,Number(m.volume)||0));send('media-status',{message:'Live video volume updated. If silent, enable sound on the Live projector window.'});break;case'media-seek':{const v=$('mediaVideo');if(Number.isFinite(v.duration)&&v.duration>0){v.currentTime=Math.max(0,Math.min(v.duration,v.currentTime+Number(m.seconds||0)));send('media-status',{message:'Live video position '+Math.floor(v.currentTime)+' seconds.'});}break;}case'media-rate':{const rate=Math.max(0.25,Math.min(2,Number(m.rate)||1));$('mediaVideo').playbackRate=rate;send('media-status',{message:'Live video speed set to '+rate+'×.'});break;}case'pdf':stopMediaPlayback();stopCamera();leaveBannerScene();pdfSourceUrl=m.url;$('mediaVideo').pause();$('mediaVideo').style.display='none';$('pdfFrame').style.display='block';$('pdfFrame').src=pdfSourceUrl+'#page='+(Number(m.page)||1);show('mediaScene');break;case'pdf-page':if(pdfSourceUrl){$('pdfFrame').src=pdfSourceUrl+'#page='+Math.max(1,Number(m.page)||1)}break;case'transition-config':transitionMode=['cut','fade','slide'].includes(m.mode)?m.mode:'cut';break;case'graphics':applyGraphics(m);break;case'clear-graphics':applyGraphics({clearAll:true});break;case'image-overlay':applyImageOverlay(m);break;case'clear-image-overlay':applyImageOverlay({clear:true});break;case'announcement':applyAnnouncement(m);break;case'clear-announcement':applyAnnouncement({});break;case'drawing-overlay':applyDrawingOverlay(m.dataUrl);break;case'clear-drawing':applyDrawingOverlay('');break;case'blank':stopMediaPlayback();stopCamera();leaveBannerScene();$('verseRef').textContent='';$('verseText').textContent='';show('verseScene');$('blackoutLayer').style.display='block';break;case'fullscreen':$('liveFullscreen').focus();$('liveFullscreen').title='For security, click Full screen inside this projector window.';break;}}async function requestLiveFullscreen(){try{const target=document.documentElement;if(document.fullscreenElement){await document.exitFullscreen();return}if(!target.requestFullscreen)throw new Error('Fullscreen is not supported by this browser. Use the projector window maximize button instead.');await target.requestFullscreen({navigationUI:'hide'});$('liveFullscreen').textContent='⛶ Exit full screen';}catch(e){const b=$('liveFullscreen');b.textContent='Fullscreen unavailable';b.title=e.message;setTimeout(()=>{b.textContent='⛶ Full screen';b.title='Full screen live output'},3500);}}
document.addEventListener('fullscreenchange',()=>{$('liveFullscreen').textContent=document.fullscreenElement?'⛶ Exit full screen':'⛶ Full screen'});
channel?.addEventListener('message',e=>handle(e.data||{}));previewChannel?.addEventListener('message',e=>handle(e.data||{}));window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&typeof e.data==='object')handle(e.data)});window.addEventListener('storage',e=>{if(e.key==='cfmi-projector-background'&&e.newValue){try{applyBackground(JSON.parse(e.newValue))}catch{}}if(e.key==='cfmi-projector-graphics'&&e.newValue){try{applyGraphics(JSON.parse(e.newValue))}catch{}}if(e.key==='cfmi-projector-style'&&e.newValue){try{applyVerseStyle(JSON.parse(e.newValue))}catch{}}});$('enableLiveVideoAudio').addEventListener('click',()=>{
 const video=$('mediaVideo');video.muted=false;video.volume=Math.max(0.01,video.volume||0.85);
 video.play().then(()=>{$('enableLiveVideoAudio').hidden=true;send('media-status',{message:'Video sound enabled on the Live projector.'});}).catch(()=>{video.muted=true;send('media-status',{message:'Sound could not start. Check the browser audio output and click ENABLE VIDEO SOUND again.'});});
});
$('liveFullscreen').addEventListener('click',requestLiveFullscreen);window.addEventListener('keydown',e=>{
 if(preview||monitor||e.altKey||e.ctrlKey||e.metaKey)return;
 const tag=document.activeElement&&document.activeElement.tagName;
 if(['INPUT','TEXTAREA','SELECT','BUTTON'].includes(tag))return;
 const video=$('mediaVideo'),videoActive=active==='mediaScene'&&video&&video.style.display!=='none'&&!!video.src;
 if(videoActive){
  if(e.key==='ArrowRight'){e.preventDefault();if(Number.isFinite(video.duration))video.currentTime=Math.min(video.duration,video.currentTime+10);return;}
  if(e.key==='ArrowLeft'){e.preventDefault();video.currentTime=Math.max(0,video.currentTime-10);return;}
  if(e.key===' '){e.preventDefault();if(video.paused)video.play().catch(()=>{});else video.pause();return;}
  if(e.key==='ArrowUp'){e.preventDefault();video.volume=Math.min(1,video.volume+.05);return;}
  if(e.key==='ArrowDown'){e.preventDefault();video.volume=Math.max(0,video.volume-.05);return;}
  if(e.key==='['||e.key===']'){
   e.preventDefault();const rates=[.25,.5,.75,1,1.25,1.5,2],current=rates.indexOf(video.playbackRate),next=Math.max(0,Math.min(rates.length-1,current+(e.key===']'?1:-1)));video.playbackRate=rates[next];send('media-status',{message:'Live video speed '+rates[next]+'×.'});return;
  }
 }
 // Ignore OS/browser key auto-repeat: one deliberate key press must move
 // exactly one verse/slide. Holding an arrow key must not skip content.
 if(e.repeat)return;
 if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();send('next-live');}
 else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();send('previous-live');}
});document.addEventListener('fullscreenchange',()=>{$('liveFullscreen').textContent=document.fullscreenElement?'⛶ Exit full screen':'⛶ Full screen'});window.addEventListener('beforeunload',()=>{stopCamera();stopMediaPlayback()});if(!monitor&&!preview)send('projector-ready',{outputId:outputId});try{const bg=localStorage.getItem('cfmi-projector-background');if(bg)applyBackground(JSON.parse(bg));const gfx=localStorage.getItem('cfmi-projector-graphics');if(gfx)applyGraphics(JSON.parse(gfx));const sty=localStorage.getItem('cfmi-projector-style');if(sty)applyVerseStyle(JSON.parse(sty));}catch{};})();
