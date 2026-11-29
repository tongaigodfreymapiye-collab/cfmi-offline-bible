(() => {
"use strict";
const booksData=window.CFMI_KJV;
if(!booksData){document.getElementById("verseList").textContent="Bible data could not be loaded. Please reload.";return;}
const $=id=>document.getElementById(id);
const bookNames=Object.keys(booksData);
const KEYS={bookmarks:"cfmi.bookmarks.v2",verseHighlights:"cfmi.verseHighlights.v2",textHighlights:"cfmi.textHighlights.v2",alarm:"cfmi.dailyAlarm.v2",font:"cfmi.fontSize.v2",theme:"cfmi.theme.v2"};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
let currentBook="Genesis",currentChapter="1",searchMode=false,alarmTimer=null,audioContext=null,ringTimer=null;
const chaptersFor=book=>Object.keys(booksData[book].chapters).sort((a,b)=>Number(a)-Number(b));
const refKey=(b,c,v)=>`${b}|${c}|${v}`;
const escapeHtml=s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function setupBooks(){
  const sel=$("bookSelect");sel.replaceChildren();
  bookNames.forEach(name=>{const o=document.createElement("option");o.value=name;o.textContent=name;sel.append(o);});
  const grid=$("bookGrid");grid.replaceChildren();
  bookNames.forEach(name=>{const b=document.createElement("button");b.textContent=name;b.addEventListener("click",()=>{changeBook(name);$("contentsPanel").classList.add("hidden");});grid.append(b);});
}
function setupChapters(){
  const sel=$("chapterSelect");sel.replaceChildren();
  chaptersFor(currentBook).forEach(ch=>{const o=document.createElement("option");o.value=ch;o.textContent=`Chapter ${ch}`;sel.append(o);});
  sel.value=currentChapter;
}
function renderVerses(verses,book=currentBook,chapter=currentChapter){
  const host=$("verseList");host.replaceChildren();
  const verseMarks=read(KEYS.verseHighlights,{}),textMarks=read(KEYS.textHighlights,{});
  Object.entries(verses).forEach(([num,words])=>{
    const ref=refKey(book,chapter,num),card=document.createElement("article");
    card.className="verse"+(verseMarks[ref]?" highlighted":"");card.dataset.ref=ref;
    const meta=document.createElement("div");meta.className="verse-meta";
    const label=document.createElement("span");label.className="verse-num";label.textContent=`${book} ${chapter}:${num}`;
    const actions=document.createElement("div");actions.className="verse-actions";
    const copy=document.createElement("button");copy.textContent="Copy";copy.title="Copy verse";copy.addEventListener("click",()=>copyText(`${book} ${chapter}:${num} — ${words}`));
    const mark=document.createElement("button");mark.textContent=verseMarks[ref]?"★ Highlighted":"☆ Highlight";mark.title="Highlight or unhighlight this verse";
    mark.addEventListener("click",()=>{const all=read(KEYS.verseHighlights,{});if(all[ref])delete all[ref];else all[ref]=true;write(KEYS.verseHighlights,all);renderCurrent();});
    actions.append(copy,mark);meta.append(label,actions);
    const text=document.createElement("div");text.className="verse-text";
    const offsets=textMarks[ref]||[];
    let cursor=0,html="";
    offsets.filter(x=>x.start>=0&&x.end>x.start&&x.end<=words.length).sort((a,b)=>a.start-b.start).forEach(x=>{
      if(x.start<cursor)return;
      html+=escapeHtml(words.slice(cursor,x.start))+`<mark>${escapeHtml(words.slice(x.start,x.end))}</mark>`;cursor=x.end;
    });
    html+=escapeHtml(words.slice(cursor));text.innerHTML=html;
    card.append(meta,text);host.append(card);
  });
  $("chapterLabel").textContent=`${book} ${chapter}`;
  $("prevChapter").disabled=bookNames.indexOf(currentBook)===0&&chaptersFor(currentBook).indexOf(currentChapter)===0;
  $("nextChapter").disabled=bookNames.indexOf(currentBook)===bookNames.length-1&&chaptersFor(currentBook).indexOf(currentChapter)===chaptersFor(currentBook).length-1;
  updateStudyLists();
}
function renderCurrent(){
  searchMode=false;$("searchInput").value="";$("searchStatus").textContent="";
  renderVerses(booksData[currentBook].chapters[currentChapter]);
}
function changeBook(book,chapter="1"){currentBook=book;currentChapter=chapter;searchMode=false;$("bookSelect").value=book;setupChapters();renderCurrent();window.scrollTo({top:0,behavior:"smooth"});}
$("bookSelect").addEventListener("change",()=>changeBook($("bookSelect").value));
$("chapterSelect").addEventListener("change",()=>{currentChapter=$("chapterSelect").value;renderCurrent();});
function stepChapter(direction){
  let bi=bookNames.indexOf(currentBook),cs=chaptersFor(currentBook),ci=cs.indexOf(currentChapter);
  if(direction<0){if(ci>0)currentChapter=cs[ci-1];else if(bi>0){currentBook=bookNames[bi-1];currentChapter=chaptersFor(currentBook).slice(-1)[0];}}
  else{if(ci<cs.length-1)currentChapter=cs[ci+1];else if(bi<bookNames.length-1){currentBook=bookNames[bi+1];currentChapter="1";}}
  $("bookSelect").value=currentBook;setupChapters();renderCurrent();window.scrollTo({top:0,behavior:"smooth"});
}
$("prevChapter").addEventListener("click",()=>stepChapter(-1));$("nextChapter").addEventListener("click",()=>stepChapter(1));
function copyText(text){
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(()=>toast("Copied to clipboard."),()=>fallbackCopy(text));}
  else fallbackCopy(text);
}
function fallbackCopy(text){const t=document.createElement("textarea");t.value=text;t.style.position="fixed";t.style.opacity="0";document.body.append(t);t.select();try{document.execCommand("copy");toast("Copied to clipboard.");}catch{toast("Copy was blocked by the browser. Select and copy the verse manually.");}t.remove();}
let toastTimer;
function toast(message){$("searchStatus").textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{if(!searchMode)$("searchStatus").textContent="";},2600);}
$("searchBtn").addEventListener("click",searchBible);
$("searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")searchBible();});
function searchBible(){
  const q=$("searchInput").value.trim().toLowerCase();if(!q){$("searchStatus").textContent="Enter a word or phrase to search.";return;}
  const results=[];let count=0;
  outer:for(const book of bookNames)for(const ch of chaptersFor(book))for(const [v,words] of Object.entries(booksData[book].chapters[ch])){
    if(words.toLowerCase().includes(q)){results.push({book,ch,v,words});count++;if(count>=300)break outer;}
  }
  searchMode=true;$("verseList").replaceChildren();
  results.forEach(({book,ch,v,words})=>{
    const card=document.createElement("article");card.className="verse";
    const meta=document.createElement("div");meta.className="verse-meta";
    const label=document.createElement("button");label.className="quiet-btn";label.textContent=`${book} ${ch}:${v}`;label.addEventListener("click",()=>changeBook(book,ch));
    const cp=document.createElement("button");cp.className="small-btn";cp.textContent="Copy";cp.addEventListener("click",()=>copyText(`${book} ${ch}:${v} — ${words}`));
    meta.append(label,cp);const body=document.createElement("div");body.className="verse-text";body.textContent=words;card.append(meta,body);$("verseList").append(card);
  });
  $("searchStatus").textContent=count?`${count}${count===300?"+":""} matching verse(s). Select a reference to open its chapter.`:"No matching verses found.";
}
$("contentsBtn").addEventListener("click",()=>$("contentsPanel").classList.toggle("hidden"));
$("closeContents").addEventListener("click",()=>$("contentsPanel").classList.add("hidden"));
$("openBible").addEventListener("click",()=>{$("welcome").classList.add("hidden");$("reader").classList.remove("hidden");window.scrollTo(0,0);});
$("homeBtn").addEventListener("click",()=>{$("reader").classList.add("hidden");$("welcome").classList.remove("hidden");window.scrollTo(0,0);});
function updateStudyLists(){
  const bookmarks=read(KEYS.bookmarks,[]),vh=read(KEYS.verseHighlights,{});
  $("bookmarkCount").textContent=bookmarks.length;$("highlightCount").textContent=Object.keys(vh).length;
  const bl=$("bookmarkList");bl.replaceChildren();
  bookmarks.forEach(item=>{const b=document.createElement("button");b.className="chip";b.textContent=item.label;b.addEventListener("click",()=>changeBook(item.book,item.chapter));bl.append(b);});
  const hl=$("highlightList");hl.replaceChildren();
  Object.keys(vh).forEach(ref=>{const [book,ch,v]=ref.split("|");const b=document.createElement("button");b.className="chip";b.textContent=`${book} ${ch}:${v}`;b.addEventListener("click",()=>changeBook(book,ch));hl.append(b);});
}
$("saveChapter").addEventListener("click",()=>{
  const items=read(KEYS.bookmarks,[]),label=`${currentBook} ${currentChapter}`,i=items.findIndex(x=>x.label===label);
  if(i>=0){items.splice(i,1);$("saveChapter").textContent="☆ Bookmark this chapter";}else{items.push({book:currentBook,chapter:currentChapter,label});$("saveChapter").textContent="★ Bookmarked";}
  write(KEYS.bookmarks,items);updateStudyLists();
});
function selectionInfo(){
  const sel=window.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return null;
  const range=sel.getRangeAt(0),node=range.commonAncestorContainer,el=node.nodeType===1?node:node.parentElement,verse=el?.closest(".verse");
  if(!verse)return null;
  const textEl=verse.querySelector(".verse-text");if(!textEl||!textEl.contains(range.startContainer)||!textEl.contains(range.endContainer))return null;
  const pre=range.cloneRange();pre.selectNodeContents(textEl);pre.setEnd(range.startContainer,range.startOffset);
  const start=pre.toString().length,end=start+range.toString().length;
  return {ref:verse.dataset.ref,start,end,text:range.toString()};
}
document.addEventListener("selectionchange",()=>{const info=selectionInfo();$("selectionTools").classList.toggle("hidden",!info);});
$("copySelection").addEventListener("click",()=>{const info=selectionInfo();if(info)copyText(info.text);});
$("highlightSelection").addEventListener("click",()=>{
  const info=selectionInfo();if(!info)return;
  const all=read(KEYS.textHighlights,{}),items=all[info.ref]||[];
  if(!items.some(x=>x.start===info.start&&x.end===info.end)){items.push({start:info.start,end:info.end});all[info.ref]=items;write(KEYS.textHighlights,all);}
  const [book,ch]=info.ref.split("|");if(book===currentBook&&ch===currentChapter)renderCurrent();
  window.getSelection()?.removeAllRanges();$("selectionTools").classList.add("hidden");toast("Selected text highlighted and saved.");
});
let fontSize=Number(read(KEYS.font,1.05));function applyFont(){fontSize=Math.min(1.6,Math.max(.85,fontSize));document.documentElement.style.setProperty("--verse-size",fontSize+"rem");write(KEYS.font,fontSize);}
$("fontUp").addEventListener("click",()=>{fontSize+=.1;applyFont();});$("fontDown").addEventListener("click",()=>{fontSize-=.1;applyFont();});
function applyTheme(){document.body.classList.toggle("light",read(KEYS.theme,"dark")==="light");}
$("themeBtn").addEventListener("click",()=>{write(KEYS.theme,read(KEYS.theme,"dark")==="dark"?"light":"dark");applyTheme();});
applyFont();applyTheme();

function getAlarm(){return read(KEYS.alarm,null);}
function updateAlarmStatus(){
  const alarm=getAlarm();$("alarmStatus").textContent=alarm?.enabled?`Daily Bible reading reminder set for ${alarm.time}.`:"No alarm scheduled.";
  $("alarmTime").value=alarm?.time||"07:00";
}
async function requestNotifications(){if(!("Notification"in window))return false;if(Notification.permission==="granted")return true;if(Notification.permission==="denied")return false;try{return await Notification.requestPermission()==="granted";}catch{return false;}}
function unlockAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioContext??=new AC();audioContext.resume();}}catch{}}
function beep(){
  if(!audioContext)return;
  const now=audioContext.currentTime;
  [0,0.28,0.56].forEach((offset,i)=>{
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type="sine";osc.frequency.value=i===1?880:660;gain.gain.setValueAtTime(.0001,now+offset);gain.gain.exponentialRampToValueAtTime(.22,now+offset+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+offset+.22);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start(now+offset);osc.stop(now+offset+.24);
  });
}
function ringAlarm(){
  if(!$("ringingPanel").classList.contains("hidden"))return;
  $("ringingPanel").classList.remove("hidden");
  if(navigator.vibrate)navigator.vibrate([500,250,500,250,900]);
  const fire=()=>beep();fire();ringTimer=setInterval(fire,1800);
  if("Notification"in window&&Notification.permission==="granted"){
    try{const n=new Notification("CFMI Bible reading time",{body:"It is time to read and meditate on God's Word.",icon:"./assets/cfmi-logo.png"});n.onclick=()=>window.focus();}catch{}
  }
}
$("stopAlarm").addEventListener("click",()=>{clearInterval(ringTimer);ringTimer=null;$("ringingPanel").classList.add("hidden");if(navigator.vibrate)navigator.vibrate(0);});
function checkAlarm(){
  const alarm=getAlarm();if(!alarm?.enabled)return;
  const now=new Date(),hh=String(now.getHours()).padStart(2,"0"),mm=String(now.getMinutes()).padStart(2,"0"),today=`${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()}`;
  if(`${hh}:${mm}`===alarm.time&&alarm.lastFired!==today){alarm.lastFired=today;write(KEYS.alarm,alarm);ringAlarm();}
}
$("enableAlarm").addEventListener("click",async()=>{
  unlockAudio();const time=$("alarmTime").value;if(!time){$("alarmStatus").textContent="Choose a reading time first.";return;}
  const permitted=await requestNotifications();
  write(KEYS.alarm,{enabled:true,time,lastFired:null});updateAlarmStatus();
  $("alarmStatus").textContent=`Daily reminder saved for ${time}. ${permitted?"Notifications enabled.":"Notifications not enabled; the in-app alarm can still ring while open."}`;
  checkAlarm();
});
$("disableAlarm").addEventListener("click",()=>{write(KEYS.alarm,{enabled:false,time:$("alarmTime").value});updateAlarmStatus();});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkAlarm();});
window.addEventListener("focus",checkAlarm);
updateAlarmStatus();if(alarmTimer)clearInterval(alarmTimer);alarmTimer=setInterval(checkAlarm,10000);

setupBooks();setupChapters();renderCurrent();
})();