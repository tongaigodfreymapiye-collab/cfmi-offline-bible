/* CFMI PWA installation guidance — prompt returns after uninstall. */
(() => {
 "use strict";
 const dialog=document.getElementById("cfmiInstallAppDialog");
 if(!dialog)return;
 const installBtn=document.getElementById("cfmiInstallAppNow");
 const laterBtn=document.getElementById("cfmiInstallAppLater");
 const closeBtn=document.getElementById("cfmiInstallAppClose");
 const instructions=document.getElementById("cfmiInstallInstructions");
 let deferredPrompt=null,shown=false;
 const DISMISS="cfmi.install.dismissed.session.v3";
 const standalone=()=>Boolean(
  window.matchMedia?.("(display-mode: standalone)").matches||
  window.matchMedia?.("(display-mode: fullscreen)").matches||
  navigator.standalone===true
 );
 function close(){try{dialog.close?.();}catch{}dialog.removeAttribute("open");}
 function help(){
  const ua=navigator.userAgent||"";
  const ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const android=/android/i.test(ua);
  let msg;
  if(ios)msg="On iPhone/iPad: open this website in Safari, tap Share, choose Add to Home Screen, then tap Add. Open CFMI from the new home-screen icon.";
  else if(android)msg="On Android: use Chrome. Tap Install in the address-bar prompt, or open ⋮ → Install app / Add to Home screen, then confirm.";
  else if(/windows/i.test(ua))msg="On Windows: use Edge or Chrome. Select the Install icon in the address bar or browser menu → Apps / Install this site as an app. Confirm, then pin to Start/taskbar or create a desktop shortcut.";
  else if(/macintosh|mac os x/i.test(ua))msg="On Mac: use Chrome or Edge and select Install in the address bar/menu, then confirm. You can add the app to the Dock.";
  else msg="Open CFMI in Safari on iPhone/iPad, Chrome on Android, or Chrome/Edge on a computer. Use Install app or Add to Home Screen and confirm.";
  if(instructions){instructions.textContent=msg;instructions.hidden=false;}
  if(installBtn)installBtn.textContent=deferredPrompt?"INSTALL CFMI BIBLE":"SHOW INSTALL STEPS";
 }
 function open(){
  if(shown||standalone())return;
  try{if(sessionStorage.getItem(DISMISS)==="1")return;}catch{}
  shown=true;help();
  try{dialog.showModal?.();}catch{}
  if(!dialog.open)dialog.setAttribute("open","");
 }
 function dismiss(){try{sessionStorage.setItem(DISMISS,"1");}catch{}close();}
 window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();deferredPrompt=e;
  if(!standalone()&&installBtn)installBtn.textContent="INSTALL CFMI BIBLE";
 });
 installBtn?.addEventListener("click",async()=>{
  if(standalone()){close();return;}
  if(!deferredPrompt){help();return;}
  const prompt=deferredPrompt;deferredPrompt=null;
  try{
   await prompt.prompt();
   const choice=await prompt.userChoice;
   if(choice?.outcome==="accepted"){close();return;}
   help();
  }catch(err){console.warn("Native install prompt unavailable",err);help();}
 });
 laterBtn?.addEventListener("click",dismiss);
 closeBtn?.addEventListener("click",dismiss);
 window.addEventListener("appinstalled",()=>{deferredPrompt=null;close();});
 const mode=window.matchMedia?.("(display-mode: standalone)");
 mode?.addEventListener?.("change",e=>{if(e.matches)close();});
 function check(){if(!standalone())open();}
 window.addEventListener("load",()=>window.setTimeout(check,2200),{once:true});
 window.addEventListener("pageshow",()=>{if(!shown)window.setTimeout(check,900);});
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&!shown)window.setTimeout(check,900);});
})();