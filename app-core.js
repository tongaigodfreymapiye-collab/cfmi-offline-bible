(() => {
"use strict";
// Presentation protection: suppress automatic information dialogs while a
// live projector output or service recording is active. Reasons are tracked
// independently so stopping a recording cannot unmute a still-live projector.
const cfmiPresentationReasons = new Set();
window.CFMI_PRESENTATION_ACTIVE = false;
window.CFMI_isPresentationActive = () => cfmiPresentationReasons.size > 0;
window.CFMI_setPresentationActive = (active, reason) => {
  const key = String(reason || "presentation");
  if (active) cfmiPresentationReasons.add(key);
  else cfmiPresentationReasons.delete(key);
  const next = cfmiPresentationReasons.size > 0;
  if (window.CFMI_PRESENTATION_ACTIVE === next) return;
  window.CFMI_PRESENTATION_ACTIVE = next;
  if (next) {
    ["donationPromptDialog","welcomeReadingDialog","cfmiUpdateDialog"].forEach(id => {
      const dialog = document.getElementById(id);
      if (!dialog) return;
      if (dialog.open && typeof dialog.close === "function") { try { dialog.close(); } catch (_) { dialog.removeAttribute("open"); } }
      else dialog.removeAttribute("open");
    });
  }
  window.dispatchEvent(new CustomEvent("cfmi-presentation-mode-change", {detail:{active:next,reasons:Array.from(cfmiPresentationReasons)}}));
};
let booksData=window.CFMI_KJV;
if(!booksData){document.getElementById("verseList").textContent="Bible data could not be loaded. Please reload.";return;}
const $=id=>document.getElementById(id);
let bookNames=Object.keys(booksData);
let currentTranslation="KJV";
const KEYS={bookmarks:"cfmi.bookmarks.v2",verseHighlights:"cfmi.verseHighlights.v2",textHighlights:"cfmi.textHighlights.v2",alarm:"cfmi.dailyAlarm.v2",font:"cfmi.fontSize.v2",theme:"cfmi.theme.v2"};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
let currentBook="Genesis",currentChapter="1",searchMode=false,alarmTimer=null,audioContext=null,ringTimer=null,selectedVerseNumber="1";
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
  const verseSelect=$("verseSelect");
  if(verseSelect){
    verseSelect.replaceChildren();
    const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Jump to verse…";verseSelect.append(placeholder);
    Object.keys(verses).forEach(num=>{const option=document.createElement("option");option.value=num;option.textContent=`Verse ${num}`;verseSelect.append(option);});
    verseSelect.value="";
  }
  const verseMarks=read(KEYS.verseHighlights,{}),textMarks=read(KEYS.textHighlights,{});
  Object.entries(verses).forEach(([num,words])=>{
    const ref=refKey(book,chapter,num),card=document.createElement("article");
    card.className="verse"+(verseMarks[ref]?" highlighted":"");card.dataset.ref=ref;card.dataset.verse=num;card.tabIndex=0;card.setAttribute("role","button");card.setAttribute("aria-label",`Select ${book} ${chapter}:${num} for projection`);
    const selectForProjection=()=>{selectedVerseNumber=String(num);document.querySelectorAll("#verseList .verse").forEach(v=>v.classList.toggle("projection-selected",v===card));const input=$("projectorVerseNumber");if(input)input.value=num;const select=$("projectorVerseSelect");if(select)select.value=num;const label=$("selectedProjectionVerse");if(label)label.textContent=`Selected: ${book} ${chapter}:${num}`;};
    card.addEventListener("click",e=>{if(e.target.closest("button"))return;selectForProjection();});card.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&!e.target.closest("button")){e.preventDefault();selectForProjection();}});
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
  selectedVerseNumber=Object.keys(verses)[0]||"1";
  const projectionSelect=$("projectorVerseSelect");if(projectionSelect){projectionSelect.replaceChildren();Object.keys(verses).forEach(n=>{const o=document.createElement("option");o.value=n;o.textContent=`${book} ${chapter}:${n}`;projectionSelect.append(o);});projectionSelect.value=selectedVerseNumber;}
  const projectionInput=$("projectorVerseNumber");if(projectionInput)projectionInput.value=selectedVerseNumber;
  const projectionLabel=$("selectedProjectionVerse");if(projectionLabel)projectionLabel.textContent=`Selected: ${book} ${chapter}:${selectedVerseNumber}`;
  document.querySelectorAll("#verseList .verse").forEach(v=>v.classList.toggle("projection-selected",v.dataset.verse===selectedVerseNumber));
  $("prevChapter").disabled=bookNames.indexOf(currentBook)===0&&chaptersFor(currentBook).indexOf(currentChapter)===0;
  $("nextChapter").disabled=bookNames.indexOf(currentBook)===bookNames.length-1&&chaptersFor(currentBook).indexOf(currentChapter)===chaptersFor(currentBook).length-1;
  updateStudyLists();
  renderCommentaryForCurrent().catch(err=>{const status=$("commentaryStatus");if(status)status.textContent=err.message;});
}
function renderCurrent(){
  searchMode=false;$("searchInput").value="";$("searchStatus").textContent="";
  renderVerses(booksData[currentBook].chapters[currentChapter]);
  window.dispatchEvent(new CustomEvent("cfmi:chapter-rendered",{detail:{book:currentBook,chapter:currentChapter,translation:currentTranslation}}));
}
window.CFMI_BIBLE_API={
  getBooks:()=>bookNames.slice(),
  getChapters:book=>booksData?.[book]?.chapters?Object.keys(booksData[book].chapters).sort((a,b)=>Number(a)-Number(b)):[],
  getCurrent:()=>({book:currentBook,chapter:currentChapter,translation:currentTranslation}),
  getChapter:(book,chapter)=>booksData?.[book]?.chapters?.[String(chapter)]||{},
  getVerse:(book,chapter,verse)=>booksData?.[book]?.chapters?.[String(chapter)]?.[String(verse)]||"",
  getSelectedVerse:()=>selectedVerseNumber,
  changeBook:(book,chapter="1")=>{if(booksData[book])changeBook(book,String(chapter));},
  getTranslation:()=>currentTranslation
};

// CFMI schedule engine: anchored to Numbers 14 on Monday 30 November 2026.
// It advances one chapter per Monday-Saturday, skips Sundays, and follows
// the user-supplied CFMI book order (not the conventional Bible book order).
const CFMI_PLAN = window.CFMI_READING_PLAN || [];
const CFMI_ANCHOR = window.CFMI_READING_PLAN_ANCHOR || {date:"2026-11-30",book:"Numbers",chapter:14};
const CFMI_ANCHOR_DATE = new Date(CFMI_ANCHOR.date+"T12:00:00");
const planBookIndex = CFMI_PLAN.indexOf(CFMI_ANCHOR.book);
function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function getPlanReadingForDate(inputDate){
  const target=new Date(inputDate.getFullYear(),inputDate.getMonth(),inputDate.getDate(),12);
  if(planBookIndex<0||!booksData[CFMI_ANCHOR.book])return {rest:false,book:CFMI_ANCHOR.book,chapter:Number(CFMI_ANCHOR.chapter),bookNumber:planBookIndex+1,date:target};
  if(target<CFMI_ANCHOR_DATE)return {before:true,rest:false,book:CFMI_ANCHOR.book,chapter:Number(CFMI_ANCHOR.chapter),bookNumber:planBookIndex+1,date:CFMI_ANCHOR_DATE};
  let bookIndex=planBookIndex,chapter=Number(CFMI_ANCHOR.chapter);
  const cursor=new Date(CFMI_ANCHOR_DATE);
  while(cursor<target){
    cursor.setDate(cursor.getDate()+1);
    if(cursor.getDay()===0)continue;
    const book=CFMI_PLAN[bookIndex],total=booksData[book]?Object.keys(booksData[book].chapters).length:0;
    if(chapter<total)chapter++;
    else{bookIndex=(bookIndex+1)%CFMI_PLAN.length;chapter=1;}
  }
  return {rest:target.getDay()===0,book:CFMI_PLAN[bookIndex],chapter,bookNumber:bookIndex+1,date:target};
}
function getNextPlanReading(inputDate){
  const d=new Date(inputDate.getFullYear(),inputDate.getMonth(),inputDate.getDate(),12);
  for(let i=0;i<8;i++){const item=getPlanReadingForDate(d);if(!item.rest&&!item.before)return item;d.setDate(d.getDate()+1);}
  return getPlanReadingForDate(d);
}
function formatPlanDate(d){return d.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});}
function renderPlan(){
  const today=new Date(),scheduled=getPlanReadingForDate(today),item=scheduled.rest?getNextPlanReading(new Date(today.getFullYear(),today.getMonth(),today.getDate()+1,12)):scheduled;
  const dateLabel=$("planDateLabel"),readingLabel=$("planReadingLabel"),bookLabel=$("planBookLabel"),nextLabel=$("planNextLabel");
  if(!dateLabel)return;
  if(scheduled.rest){
    dateLabel.textContent="Sunday · Rest day";readingLabel.textContent="Rest and reflect";
    bookLabel.textContent=`Next reading: ${item.book} ${item.chapter}`;
    nextLabel.textContent=`Next reading: ${item.book} ${item.chapter} · ${formatPlanDate(item.date)}`;
  }else if(scheduled.before){
    dateLabel.textContent="Plan begins Monday, 30 November 2026";readingLabel.textContent=`${item.book} ${item.chapter}`;
    bookLabel.textContent=`Book ${item.bookNumber} of 66`;nextLabel.textContent="The scheduled CFMI sequence begins on the anchor date above.";
  }else{
    dateLabel.textContent=`Today's reading · ${formatPlanDate(item.date)}`;readingLabel.textContent=`${item.book} ${item.chapter}`;
    bookLabel.textContent=`Book ${item.bookNumber} of 66`;nextLabel.textContent="One chapter each day, Monday to Saturday. Sundays are rest days.";
  }
  const list=$("planBookList");
  if(list&&!list.childElementCount)CFMI_PLAN.forEach(name=>{const li=document.createElement("li");li.textContent=name;list.append(li);});
}
function renderWelcomeReadingNotice(){
 const title=$("welcomeReadingTitle"),date=$("welcomeReadingDate"),button=$("openWelcomePlan");
 const dialog=$("welcomeReadingDialog"),viewFull=$("viewWelcomeFullPlan");
 if(!title||!date||!button||!dialog)return;
 const now=new Date(),scheduled=getPlanReadingForDate(now);
 const item=scheduled.rest?getNextPlanReading(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12)):scheduled;

 if(scheduled.rest){
  title.textContent="Rest and reflect";
  date.textContent=`Sunday rest day · Next reading ${item.book} ${item.chapter} · ${formatPlanDate(item.date)}`;
  button.textContent="OPEN NEXT READING";
 }else if(scheduled.before){
  title.textContent=`${item.book} ${item.chapter}`;
  date.textContent="The CFMI reading sequence begins Monday, 30 November 2026.";
  button.textContent="OPEN SCHEDULED READING";
 }else{
  title.textContent=`${item.book} ${item.chapter}`;
  date.textContent=`${formatPlanDate(item.date)} · Book ${item.bookNumber} of 66`;
  button.textContent="OPEN TODAY’S READING";
 }
 const ready=!!booksData[item.book]&&!$("openBible")?.disabled;
 button.disabled=!ready;
 if(viewFull)viewFull.disabled=!ready;
 button.onclick=()=>enterFromWelcomePlan(item,false);
 if(viewFull)viewFull.onclick=()=>enterFromWelcomePlan(null,true);
 $("closeWelcomePlanDialog").onclick=closeWelcomeReadingDialog;
 $("remindWelcomePlan").onclick=closeWelcomeReadingDialog;
 updateWelcomeSoundButtons();

 if(!dialog.open && !window.CFMI_isPresentationActive?.()){
  try{if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");}
  catch(error){dialog.setAttribute("open","");}
 }
}

function openPlanReading(item){
  if(!item||item.rest||!booksData[item.book])return;
  changeBook(item.book,String(item.chapter));$("reader").classList.remove("hidden");$("welcome").classList.add("hidden");
}

function changeBook(book,chapter="1"){currentBook=book;currentChapter=chapter;searchMode=false;$("bookSelect").value=book;setupChapters();renderCurrent();window.scrollTo({top:0,behavior:"smooth"});}
$("bookSelect").addEventListener("change",()=>changeBook($("bookSelect").value));
$("chapterSelect").addEventListener("change",()=>{currentChapter=$("chapterSelect").value;renderCurrent();});
$("verseSelect")?.addEventListener("change",()=>{
 const number=$("verseSelect").value;
 if(!number)return;
 const target=document.querySelector(`#verseList .verse[data-verse="${number}"]`);
 if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("projection-selected");}
});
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
const welcomeAudio=$("welcomeAudio");
const WELCOME_SOUND_PREF_KEY="cfmi.welcomeSoundMuted.v1";
let welcomeAudioStarted=false;
let welcomeAudioPending=false;
let welcomeAudioUnavailable=false;
let welcomeTransitionStarted=false,pendingWelcomePlan=null,pendingOpenReadingPlan=false;
function isWelcomeSoundMuted(){
 try{return localStorage.getItem(WELCOME_SOUND_PREF_KEY)==="1";}catch{return false;}
}
function updateWelcomeSoundButtons(){
 const muted=isWelcomeSoundMuted();
 const label=muted?"🔇 Welcome sound: OFF · Unmute":"🔊 Welcome sound: ON · Mute";
 ["welcomeSoundToggle","welcomeDialogSoundToggle"].forEach(id=>{
  const button=$(id);if(!button)return;
  button.textContent=label;
  button.setAttribute("aria-pressed",muted?"true":"false");
  button.title=muted?"Enable the welcome introduction audio":"Silence the welcome introduction audio";
 });
}
function startWelcomeAudio(){
 if(isWelcomeSoundMuted()||!welcomeAudio||welcomeAudioStarted||welcomeAudioPending||!welcomeAudio.paused)return;
 welcomeAudioPending=true;
 try{
  const playback=welcomeAudio.play();
  if(playback&&typeof playback.then==="function"){
   playback.then(()=>{welcomeAudioPending=false;welcomeAudioStarted=true;}).catch(()=>{welcomeAudioPending=false;});
  }else{welcomeAudioPending=false;welcomeAudioStarted=true;}
 }catch(error){welcomeAudioPending=false;console.warn("Welcome audio could not start:",error);}
}
function stopWelcomeAudio(){
 if(!welcomeAudio)return;
 welcomeAudio.pause();
 try{welcomeAudio.currentTime=0;}catch{}
 welcomeAudioStarted=false;
 welcomeAudioPending=false;
}
function setWelcomeSoundMuted(muted){
 try{localStorage.setItem(WELCOME_SOUND_PREF_KEY,muted?"1":"0");}
 catch(error){console.warn("Could not save welcome sound preference:",error);}
 if(muted){stopWelcomeAudio();welcomeAudioUnavailable=false;}
 else{welcomeAudioUnavailable=false;startWelcomeAudio();}
 updateWelcomeSoundButtons();
}
function toggleWelcomeSound(){setWelcomeSoundMuted(!isWelcomeSoundMuted());}
["welcomeSoundToggle","welcomeDialogSoundToggle"].forEach(id=>{
 $(id)?.addEventListener("click",toggleWelcomeSound);
});
updateWelcomeSoundButtons();
function initialiseWelcomeAudio(){
 if(!welcomeAudio||isWelcomeSoundMuted())return;
 startWelcomeAudio();
 const unlock=(event)=>{
  if(event.target?.closest?.("#welcomeSoundToggle,#welcomeDialogSoundToggle"))return;
  startWelcomeAudio();
  if(welcomeAudioStarted){
   document.removeEventListener("pointerdown",unlock,true);
   document.removeEventListener("keydown",unlock,true);
  }
 };
 document.addEventListener("pointerdown",unlock,true);
 document.addEventListener("keydown",unlock,true);
}
initialiseWelcomeAudio();
function closeWelcomeReadingDialog(){
 const dialog=$("welcomeReadingDialog");if(!dialog)return;
 if(typeof dialog.close==="function"&&dialog.open)dialog.close();
 else dialog.removeAttribute("open");
}
function enterFromWelcomePlan(item,showFullPlan=false){
 if(item&&(!booksData[item.book]||$("openBible")?.disabled)){
  const status=$("startupStatus");if(status)status.textContent="The Bible is still loading. Please wait until OPEN THE BIBLE becomes available.";
  return;
 }
 pendingWelcomePlan=item?{book:item.book,chapter:item.chapter}:null;
 pendingOpenReadingPlan=!!showFullPlan;
 closeWelcomeReadingDialog();
 if(isWelcomeSoundMuted()||!welcomeAudio||welcomeAudio.ended||welcomeAudioUnavailable)transitionIntoBible();
 else $("openBible").click();
}
function transitionIntoBible(){
 if(welcomeTransitionStarted)return;
 welcomeTransitionStarted=true;
 const welcome=$("welcome");
 const openButton=$("openBible");
 openButton.disabled=true;
 welcome.classList.add("welcome-leaving");
 window.setTimeout(()=>{
  stopWelcomeAudio();
  welcome.classList.add("hidden");
  welcome.classList.remove("welcome-leaving");
  $("reader").classList.remove("hidden");
  if(pendingWelcomePlan){
   const item=pendingWelcomePlan;pendingWelcomePlan=null;
   if(booksData[item.book]){changeBook(item.book,String(item.chapter));const planPanel=$("readingPlanPanel");if(planPanel)planPanel.open=true;}
  }
  if(pendingOpenReadingPlan){
   pendingOpenReadingPlan=false;
   const planPanel=$("readingPlanPanel");
   if(planPanel){planPanel.open=true;window.setTimeout(()=>planPanel.scrollIntoView({behavior:"smooth",block:"center"}),180);}
  }
  updateAnalyticsConsentUI();
  startActiveUseDonationPrompt();
  window.scrollTo(0,0);
  welcomeTransitionStarted=false;
 },1250);
}
$("openBible").addEventListener("click",()=>{
 if(welcomeTransitionStarted)return;
 if(isWelcomeSoundMuted()||welcomeAudioUnavailable||!welcomeAudio||welcomeAudio.ended){transitionIntoBible();return;}
 const openButton=$("openBible");
 openButton.disabled=true;
 openButton.textContent="WELCOME INTRO PLAYING…";
 const finishIntro=()=>{
  welcomeAudio?.removeEventListener("ended",finishIntro);
  transitionIntoBible();
 };
 // Keep the welcome page visible for the complete 18-second clip, then animate into the Bible.
 welcomeAudio.addEventListener("ended",finishIntro,{once:true});
 if(welcomeAudio.paused){
  try{
   welcomeAudio.currentTime=0;
   const playback=welcomeAudio.play();
   if(playback&&typeof playback.catch==="function")playback.catch(()=>{
    welcomeAudio.removeEventListener("ended",finishIntro);
    welcomeAudioUnavailable=true;
    openButton.disabled=false;
    openButton.textContent="ENTER WITHOUT AUDIO";
    const status=$("startupStatus");if(status)status.textContent="Your browser blocked welcome audio. Press ENTER WITHOUT AUDIO to continue.";
   });
  }catch(error){
   welcomeAudio.removeEventListener("ended",finishIntro);
   welcomeAudioUnavailable=true;
   openButton.disabled=false;
   openButton.textContent="ENTER WITHOUT AUDIO";
   const status=$("startupStatus");if(status)status.textContent="Your browser blocked welcome audio. Press ENTER WITHOUT AUDIO to continue.";
  }
 }
});
$("homeBtn").addEventListener("click",()=>{$("reader").classList.add("hidden");$("welcome").classList.remove("hidden");renderWelcomeReadingNotice();updateWelcomeSoundButtons();window.scrollTo(0,0);});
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
  const alarm=getAlarm();$("alarmStatus").textContent=alarm?.enabled?`CFMI plan reminder set for ${alarm.time}. It will use the chapter scheduled for each day.`:"No alarm scheduled.";
  $("alarmTime").value=alarm?.time||"07:00";renderPlan();
}
async function requestNotifications(){if(!("Notification"in window))return false;if(Notification.permission==="granted")return true;if(Notification.permission==="denied")return false;try{return await Notification.requestPermission()==="granted";}catch{return false;}}
function unlockAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioContext??=new AC();audioContext.resume();}}catch{}}
function beep(){
  if(!audioContext)return;const now=audioContext.currentTime;
  [0,0.28,0.56].forEach((offset,i)=>{const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type="sine";osc.frequency.value=i===1?880:660;gain.gain.setValueAtTime(.0001,now+offset);gain.gain.exponentialRampToValueAtTime(.22,now+offset+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+offset+.22);osc.connect(gain);gain.connect(audioContext.destination);osc.start(now+offset);osc.stop(now+offset+.24);});
}
let alarmReadingForToday=null;
function ringAlarm(item){
  if(!$("ringingPanel").classList.contains("hidden"))return;
  alarmReadingForToday=item;const reference=`${item.book} ${item.chapter}`;
  $("ringingReading").textContent=`Today's CFMI reading: ${reference}. Read and meditate on God's Word.`;
  $("ringingPanel").classList.remove("hidden");if(navigator.vibrate)navigator.vibrate([500,250,500,250,900]);
  const fire=()=>beep();fire();ringTimer=setInterval(fire,1800);
  if("Notification"in window&&Notification.permission==="granted"){
    try{const n=new Notification("CFMI Bible reading: "+reference,{body:"It is time to read and meditate on God's Word.",icon:"./assets/cfmi-logo.png"});n.onclick=()=>{window.focus();openPlanReading(item);};}catch{}
  }
}
$("openAlarmReading").addEventListener("click",()=>openPlanReading(alarmReadingForToday));
$("openPlanReading").addEventListener("click",()=>{
  const now=new Date(),today=getPlanReadingForDate(now),item=today.rest?getNextPlanReading(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12)):today;
  openPlanReading(item);
});
$("stopAlarm").addEventListener("click",()=>{clearInterval(ringTimer);ringTimer=null;$("ringingPanel").classList.add("hidden");if(navigator.vibrate)navigator.vibrate(0);});
function checkAlarm(){
  const alarm=getAlarm();if(!alarm?.enabled)return;
  const now=new Date(),hh=String(now.getHours()).padStart(2,"0"),mm=String(now.getMinutes()).padStart(2,"0"),today=dateKey(now),scheduled=getPlanReadingForDate(now);
  if(!scheduled.rest&&!scheduled.before&&`${hh}:${mm}`===alarm.time&&alarm.lastFired!==today){alarm.lastFired=today;write(KEYS.alarm,alarm);ringAlarm(scheduled);}
}
$("enableAlarm").addEventListener("click",async()=>{
  unlockAudio();const time=$("alarmTime").value;if(!time){$("alarmStatus").textContent="Choose a reading time first.";return;}
  const permitted=await requestNotifications();write(KEYS.alarm,{enabled:true,time,lastFired:null});updateAlarmStatus();
  const now=new Date(),today=getPlanReadingForDate(now),item=today.rest?getNextPlanReading(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12)):today;
  $("alarmStatus").textContent=`CFMI plan reminder saved for ${time}. ${permitted?"Notifications enabled.":"Notifications not enabled; the in-app alarm can still ring while open."} Next scheduled reading: ${item.book} ${item.chapter}.`;
  checkAlarm();
});
$("disableAlarm").addEventListener("click",()=>{write(KEYS.alarm,{enabled:false,time:$("alarmTime").value});updateAlarmStatus();});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkAlarm();});
window.addEventListener("focus",checkAlarm);
updateAlarmStatus();renderPlan();renderWelcomeReadingNotice();if(alarmTimer)clearInterval(alarmTimer);alarmTimer=setInterval(()=>{checkAlarm();renderPlan();},10000);


// Downloadable, user-selected resources are stored in IndexedDB for offline use.
const libraryPanel=$("libraryPanel"),resourceList=$("resourceList"),libraryStatus=$("libraryStatus");
let libraryFilter="all";
function resourceInstalled(id,installed){return installed.some(x=>x.id===id);}
async function renderLibrary(){
  if(!window.CFMIResources || typeof window.CFMIResources.installCommentary!=='function'){libraryStatus.textContent='The resource manager is outdated or failed to load. Please refresh the page (Ctrl+F5).';return;}
  // Discover complete English and Shona translations whose metadata explicitly permits redistribution and any required adaptations.
  try{
    const translations=await window.CFMIResources.getAvailableTranslations();
    translations.forEach(x=>{if(!window.CFMIResources.catalog.some(y=>y.id===x.id))window.CFMIResources.catalog.push(x);});
  }catch(error){libraryStatus.textContent='Bible catalogue could not be refreshed. Previously installed Bibles remain available offline.';}
  // Refresh the commentary catalogue from the API; keep the curated list available offline if disconnected.
  try{
    const remote=await window.CFMIResources.getAvailableCommentaries();
    remote.forEach(x=>{
      const existing=window.CFMIResources.catalog.find(y=>y.id===x.id);
      if(existing){existing.name=x.name||x.englishName||existing.name;existing.description=`${x.numberOfBooks||0} books · ${x.totalNumberOfChapters||0} chapters · ${x.totalNumberOfVerses||0} verses`;existing.licenseUrl=x.licenseUrl||null;existing.coverage=x;}
      else window.CFMIResources.catalog.push({id:x.id,name:x.name||x.englishName||x.id,kind:'commentary',language:x.languageEnglishName||'English',description:`${x.numberOfBooks||0} books · ${x.totalNumberOfChapters||0} chapters · ${x.totalNumberOfVerses||0} verses`,source:'Free Use Bible API',sourceUrl:'https://bible.helloao.org/docs/reference/commentaries/',licenseUrl:x.licenseUrl||null,coverage:x});
    });
  }catch(error){libraryStatus.textContent='Showing the built-in resource catalogue. Connect to the internet to refresh available commentary titles.';}
  const installed=await window.CFMIResources.all();
  const supportedBibleLanguage=x=>{if(x.id==='KJV'||x.id==='BSB')return 'English';const code=String(x.translation?.language||'').trim().toLowerCase();const name=String(x.translation?.languageEnglishName||x.translation?.languageName||x.language||'').trim().toLowerCase();if(code==='eng'||code==='en'||name==='english')return 'English';if(code==='sna'||name==='shona')return 'Shona';return null;};
  installed.filter(x=>x.kind==='bible'&&supportedBibleLanguage(x)&&window.CFMIResources.isVerifiedOpenBibleRecord(x)&&!window.CFMIResources.catalog.some(y=>y.id===x.id)).forEach(x=>window.CFMIResources.catalog.push({id:x.id,name:x.name,kind:'bible',language:supportedBibleLanguage(x),description:`Verified public-domain / open-licence ${supportedBibleLanguage(x)} translation · Available offline`,source:'Previously installed open resource',licenseUrl:x.licenseUrl||null}));
  const allEbooks=await window.CFMIResources.getEbooks();const ebooks=allEbooks.filter(book=>String(book.id).startsWith('import-')||book.source==='User imported');const ebookIds=new Set(ebooks.map(x=>x.id));$('ebookCount').textContent=`${ebooks.length} personal books on this device`;ebooks.forEach(book=>{if(!window.CFMIResources.catalog.some(x=>x.id===book.id))window.CFMIResources.catalog.push({id:book.id,name:book.title,kind:'ebook',language:'Personal',description:`${book.author||'Imported book'} · ${book.format.toUpperCase()} · Stored on this device`,source:'User imported',sourceUrl:null,licenseUrl:null});});resourceList.replaceChildren();
  window.CFMIResources.catalog.filter(item=>(libraryFilter==='all'||item.kind===libraryFilter)&&(item.kind!=='ebook'||ebookIds.has(item.id))&&(item.kind!=='bible'||['english','shona'].includes(String(item.language||'').toLowerCase()))).forEach(item=>{
    const savedRecord=installed.find(x=>x.id===item.id),saved=(!!savedRecord&&!savedRecord.installing)||item.id==='KJV'||(item.kind==='ebook'&&ebookIds.has(item.id)),card=document.createElement('article');card.className='resource-card';
    const info=document.createElement('div'),name=document.createElement('strong'),desc=document.createElement('p'),meta=document.createElement('small');
    name.textContent=item.name;desc.textContent=item.description;meta.textContent=`${item.kind.toUpperCase()} · ${item.language} · ${item.source}`;info.append(name,desc,meta);if(item.kind==='bible'&&item.licenseNotice){const notice=document.createElement('small');notice.className='resource-license';notice.textContent=item.licenseNotice;info.append(notice);}
    if(item.licenseUrl){const lic=document.createElement('a');lic.href=item.licenseUrl;lic.target='_blank';lic.rel='noopener';lic.textContent='View licence';lic.className='resource-license';info.append(lic);}
    const actions=document.createElement('div');actions.className='resource-actions';
    if(saved){const status=document.createElement('span');status.className='installed-label';status.textContent='✓ Installed offline';actions.append(status);
      if(item.kind==='ebook'){const open=document.createElement('button');open.className='small-btn';open.textContent='Read';open.addEventListener('click',()=>openEbookFromLibrary(item.id));actions.append(open);const del=document.createElement('button');del.className='small-btn';del.textContent='Remove';del.addEventListener('click',async()=>{if(confirm(`Remove ${item.name} from this device?`)){await window.CFMIResources.deleteEbook(item.id);if(item.id.startsWith('import-')){const ci=window.CFMIResources.catalog.findIndex(x=>x.id===item.id);if(ci>=0)window.CFMIResources.catalog.splice(ci,1);}await renderLibrary();}});actions.append(del);}
      if(item.kind==='bible'){const use=document.createElement('button');use.className='small-btn';use.textContent='Open Bible';use.addEventListener('click',()=>activateTranslation(item.id));actions.append(use);}
      if(item.kind==='commentary'){const study=document.createElement('button');study.className='small-btn';study.textContent='Study';study.addEventListener('click',()=>{libraryPanel.classList.add('hidden');$('commentarySelect').value=item.id;$('commentaryStudyPanel').open=true;renderCommentaryForCurrent();$('commentaryStudyPanel').scrollIntoView({behavior:'smooth',block:'center'});});actions.append(study);}
      if(item.kind==='dictionary'){const search=document.createElement('button');search.className='small-btn';search.textContent='Search';search.addEventListener('click',()=>{const q=prompt(`Search ${item.name}:`);if(q)window.CFMIResources.searchDictionary(item.id,q).then(rows=>alert(rows.slice(0,8).map(x=>`${x.term}: ${x.definition}`).join('\n\n')||'No matching entries found.'));});actions.append(search);}
      if(item.id!=='KJV'&&item.kind!=='bible'){
const remove=document.createElement('button');remove.className='small-btn';remove.textContent='Remove';remove.addEventListener('click',async()=>{if(!confirm(`Remove ${item.name} and its downloaded chapters from this device?`))return;await window.CFMIResources.remove(item.id);libraryStatus.textContent=`${item.name} removed from this device.`;await renderLibrary();await refreshCommentaryOptions();});actions.append(remove);}
    }else if(item.kind==='bible'||item.kind==='commentary'||item.kind==='cross-reference'||item.kind==='ebook'||(item.id==='stepbible-lexicon')){
      const install=document.createElement('button');install.className='secondary-btn';install.textContent='Download & Install';install.addEventListener('click',async()=>{if(install.disabled)return;install.disabled=true;install.textContent='Starting…';let completed=false;try{
        const progress=msg=>{libraryStatus.textContent=msg;install.textContent=msg.length>30?'Working…':msg;};
        if(!window.CFMIResources||typeof window.CFMIResources.installCommentary!=='function')throw new Error('Resource manager is not ready. Refresh the page and retry.');
        const work=(async()=>{let result;if(item.kind==='bible')result=await window.CFMIResources.installBible(item.id,progress);else if(item.kind==='ebook')result=await window.CFMIResources.installEbook(item.id,progress);else if(item.kind==='commentary')result=await window.CFMIResources.installCommentary(item.id,progress);else if(item.kind==='cross-reference')result=await window.CFMIResources.installCrossReferences(item.id,progress);else result=await window.CFMIResources.installStepLexicon(progress);return result;})();
        const result=await Promise.race([work,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Installation exceeded the time limit. The download has been stopped; please retry on a stable connection.')),110000))]);
        completed=true;libraryStatus.textContent=item.kind==='ebook'?`${result.title} downloaded and saved for offline reading.`:item.kind==='bible'?`${result.name} installed: ${result.books} books available offline.`:item.kind==='commentary'?`${result.name} installed: ${result.bookCount} books and ${result.totalChapters} chapters available offline.`:`${result.name} installed and stored on this device.`;
        await refreshCommentaryOptions();await renderLibrary();
      }catch(err){libraryStatus.textContent=`Could not install ${item.name}: ${err.message} Check your internet connection and device storage, then retry.`;}finally{if(!completed){install.disabled=false;install.textContent='Retry Download';}else{install.disabled=true;install.textContent='Installed';}}});actions.append(install);
    }else if(item.kind==='dictionary'){if(item.id==='eastons'||item.id==='smiths'){const installDict=document.createElement('button');installDict.className='secondary-btn';installDict.textContent='Download & Install';installDict.addEventListener('click',async()=>{installDict.disabled=true;try{const result=await window.CFMIResources.installDictionary(item.id,msg=>{libraryStatus.textContent=msg;installDict.textContent='Downloading…';});libraryStatus.textContent=`${result.name} installed: ${result.entryCount.toLocaleString()} entries available offline.`;await renderLibrary();}catch(err){libraryStatus.textContent=`Could not install ${item.name}: ${err.message}`;installDict.disabled=false;installDict.textContent='Retry Download';}});actions.append(installDict);}else{const importBtn=document.createElement('button');importBtn.className='secondary-btn';importBtn.textContent='Import dictionary JSON';const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;file.addEventListener('change',async()=>{if(!file.files?.[0])return;try{const result=await window.CFMIResources.importDictionary(item.id,file.files[0]);libraryStatus.textContent=`${result.name} installed: ${result.entryCount.toLocaleString()} dictionary entries available offline.`;await renderLibrary();}catch(err){libraryStatus.textContent=`Could not import ${item.name}: ${err.message}`;}});importBtn.addEventListener('click',()=>file.click());actions.append(importBtn,file);const source=document.createElement('a');source.href=item.sourceUrl;source.target='_blank';source.rel='noopener';source.textContent='Open source';source.className='resource-license';info.append(source);}}else{const planned=document.createElement('span');planned.className='planned-label';planned.textContent='Not available from the current data source';actions.append(planned);}
    card.append(info,actions);resourceList.append(card);
  });
}
async function refreshCommentaryOptions(){
  const select=$('commentarySelect');if(!select)return;const previous=select.value,installed=(await window.CFMIResources.all()).filter(x=>x.kind==='commentary'&&window.CFMIResources.isVerifiedOpenCommentary(x));select.replaceChildren();
  if(!installed.length){const option=document.createElement('option');option.value='';option.textContent='No commentary installed';select.append(option);$('commentaryStatus').textContent='Install a commentary from Library to study the current chapter.';return;}
  installed.forEach(item=>{const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option);});
  select.value=installed.some(x=>x.id===previous)?previous:installed[0].id;
}
async function renderCommentaryForCurrent(){
  const host=$('commentaryOutput'),status=$('commentaryStatus'),select=$('commentarySelect');if(!host||!status||!select)return;
  if(!select.options.length||!select.value)await refreshCommentaryOptions();
  const id=select.value;if(!id){host.replaceChildren();return;}
  const installed=await window.CFMIResources.get(id);if(!installed||!window.CFMIResources.isVerifiedOpenCommentary(installed)){status.textContent='This commentary is not installed or does not have a verified open licence.';host.replaceChildren();return;}
  const match=(installed.books||[]).find(b=>(b.commonName||b.name||'').toLowerCase()===currentBook.toLowerCase()||(b.name||'').toLowerCase()===currentBook.toLowerCase());
  if(!match){status.textContent=`${installed.name} does not contain ${currentBook}. Its available coverage is shown in the Library.`;host.replaceChildren();return;}
  const record=await window.CFMIResources.getCommentaryChapter(id,match.id,Number(currentChapter));host.replaceChildren();
  if(!record){status.textContent=`No commentary chapter is installed for ${currentBook} ${currentChapter}.`;return;}
  status.textContent=`${installed.name} · ${currentBook} ${currentChapter} · Available offline`;
  if(record.introduction){const intro=document.createElement('div');intro.className='commentary-introduction';intro.textContent=record.introduction;host.append(intro);}
  const entries=Object.entries(record.verses||{});if(!entries.length){const empty=document.createElement('p');empty.textContent='This chapter contains no verse commentary.';host.append(empty);return;}
  entries.sort((a,b)=>Number(a[0])-Number(b[0])).forEach(([verse,text])=>{if(!text.trim())return;const block=document.createElement('article');block.className='commentary-entry';const ref=document.createElement('strong');ref.textContent=`${currentBook} ${currentChapter}:${verse}`;const body=document.createElement('p');body.textContent=text;block.append(ref,body);host.append(block);});
}
$('loadCommentary').addEventListener('click',()=>renderCommentaryForCurrent().catch(err=>$('commentaryStatus').textContent=`Could not load commentary: ${err.message}`));
$('commentarySelect').addEventListener('change',()=>renderCommentaryForCurrent().catch(err=>$('commentaryStatus').textContent=err.message));
async function activateTranslation(id){
  const saved=id==="KJV"?{name:"King James Version",data:window.CFMI_KJV}:await window.CFMIResources.get(id);if(!saved?.data)return;
  booksData=saved.data;bookNames=Object.keys(booksData);currentTranslation=id;document.documentElement.dir=saved.translation?.textDirection||"ltr";$("verseList").dir=saved.translation?.textDirection||"ltr";currentBook=bookNames.includes(currentBook)?currentBook:bookNames[0];
  currentChapter=chaptersFor(currentBook).includes(currentChapter)?currentChapter:"1";
  $("translationTitle").textContent=saved.name;$("translationSubtitle").textContent=id==="KJV"?"66 Books · 31,102 verses · Available offline":`${bookNames.length} Books · Installed on this device · Offline ready`;
  setupBooks();setupChapters();refreshTranslationSelect().catch(()=>{});renderCurrent();libraryPanel.classList.add("hidden");toast(`${saved.name} is now selected.`);
}
  
// -----------------------------------------------------------------------------
// CFMI giving experience: optional prompt after five active minutes in the reader.
const CFMI_USSD_CODE="*151*2*7*005293#";
function openDonationInfo(){
 if(window.CFMI_DONATION_UI&&typeof window.CFMI_DONATION_UI.open==="function"){
  return window.CFMI_DONATION_UI.open();
 }
 window.alert("EcoCash short code: "+CFMI_USSD_CODE+" · Merchant code: 005293");
}
function closeDialog(id){
 if(window.CFMI_DONATION_UI&&typeof window.CFMI_DONATION_UI.close==="function"){
  window.CFMI_DONATION_UI.close(id);
  return;
 }
 const dialog=$(id);
 if(dialog){dialog.removeAttribute("open");dialog.classList.remove("cfmi-dialog-fallback-open");}
}
let donationPromptTimer=null,donationActiveMilliseconds=0,donationLastTick=0,donationPromptShownThisSession=false;
function startActiveUseDonationPrompt(){
 if(donationPromptTimer)return;
 donationLastTick=Date.now();
 donationPromptTimer=setInterval(()=>{
  const now=Date.now(),elapsed=Math.min(2500,Math.max(0,now-donationLastTick));donationLastTick=now;
  const readerVisible=!$("reader").classList.contains("hidden");
  if(document.visibilityState==="visible"&&readerVisible&&!window.CFMI_isPresentationActive?.()&&!donationPromptShownThisSession){
   donationActiveMilliseconds+=elapsed;
   if(donationActiveMilliseconds>=5*60*1000){
    donationPromptShownThisSession=true;
    const prompt=$("donationPromptDialog");
    const title=$("donationPromptTitle");
    const reminder=localStorage.getItem("cfmi.donation.remindNext")==="1";
    if(title)title.textContent=reminder?"A reminder you asked us to show":"Has CFMI Bible been a blessing to you?";
    localStorage.removeItem("cfmi.donation.remindNext");
    if(prompt?.showModal&&!prompt.open)prompt.showModal();
   }
  }
 },1000);
}
$("donationPromptDialog")?.addEventListener("click",e=>{
 if(e.target===$("donationPromptDialog"))closeDialog("donationPromptDialog");
});
$("donationInfoDialog")?.addEventListener("click",e=>{
 if(e.target===$("donationInfoDialog"))closeDialog("donationInfoDialog");
});

// -----------------------------------------------------------------------------
// Optional, consent-based anonymous analytics. Nothing is sent before opt-in.
// Events are queued locally while offline and synchronised when a backend URL exists.
const CFMI_ANALYTICS_CONSENT_KEY="cfmi.analytics.consent.v1";
const CFMI_ANALYTICS_ID_KEY="cfmi.analytics.installation.v1";
const CFMI_ANALYTICS_QUEUE_KEY="cfmi.analytics.queue.v1";
const CFMI_ANALYTICS_VERSION="13.6.0";
let analyticsSessionReady=false,analyticsActiveTimer=null,analyticsLastTick=0;
function analyticsConsent(){try{return localStorage.getItem(CFMI_ANALYTICS_CONSENT_KEY)||""}catch{return""}}
function analyticsInstallId(){
 let id=localStorage.getItem(CFMI_ANALYTICS_ID_KEY);
 if(!id){
  id=(window.crypto&&window.crypto.randomUUID?window.crypto.randomUUID():"cfmi-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
  localStorage.setItem(CFMI_ANALYTICS_ID_KEY,id);
 }
 return id;
}
function analyticsQueue(){
 try{return JSON.parse(localStorage.getItem(CFMI_ANALYTICS_QUEUE_KEY)||"[]")}catch{return[]}
}
function saveAnalyticsQueue(queue){
 try{localStorage.setItem(CFMI_ANALYTICS_QUEUE_KEY,JSON.stringify(queue.slice(-1200)))}catch{}
}
function enqueueAnalyticsEvent(type,stableId=""){
 if(analyticsConsent()!=="yes")return;
 const installId=analyticsInstallId();
 const eventId=stableId||`${installId}:${type}:${Date.now()}:${Math.random().toString(36).slice(2,8)}`;
 const queue=analyticsQueue();
 if(queue.some(e=>e.eventId===eventId))return;
 queue.push({eventId,installationId:installId,event:type,timestamp:new Date().toISOString(),appVersion:CFMI_ANALYTICS_VERSION});
 saveAnalyticsQueue(queue);
 flushAnalyticsQueue();
}
let analyticsFlushPromise=null;
function setAnalyticsLiveStatus(message){
 const live=$("analyticsLiveStatus");
 const panel=$("analyticsSyncStatus");
 const text=String(message||"");
 if(live){
  const consent=analyticsConsent();
  if(/^Usage statistics:/i.test(text))live.textContent=text;
  else if(consent==="yes")live.textContent="Usage statistics: enabled · "+text;
  else if(consent==="withdrawn_pending")live.textContent="Usage statistics: deletion pending · "+text;
  else if(consent==="no")live.textContent="Usage statistics: off · "+text;
  else live.textContent="Usage statistics: not enabled · "+text;
 }
 if(panel)panel.textContent=text;
}
function analyticsJsonpRequest(endpoint,params){
 return new Promise((resolve,reject)=>{
  const callbackName="CFMIAnalyticsCallback_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8);
  const script=document.createElement("script");
  let finished=false;
  const cleanup=()=>{
   if(finished)return;
   finished=true;
   clearTimeout(timeout);
   script.onerror=null;
   if(script.parentNode)script.parentNode.removeChild(script);
   try{delete window[callbackName]}catch{window[callbackName]=undefined;}
  };
  const timeout=setTimeout(()=>{
   cleanup();
   reject(new Error("CFMI analytics response timed out."));
  },25000);
  window[callbackName]=function(response){
   cleanup();
   resolve(response);
  };
  const query=Object.assign({},params,{callback:callbackName,_:Date.now()});
  const queryString=Object.keys(query).map(key=>encodeURIComponent(key)+"="+encodeURIComponent(String(query[key]))).join("&");
  const separator=endpoint.indexOf("?")===-1?"?":"&";
  script.async=true;
  script.src=endpoint+separator+queryString;
  script.onerror=()=>{
   cleanup();
   reject(new Error("Could not load CFMI analytics response."));
  };
  document.head.appendChild(script);
 });
}
function flushAnalyticsQueue(){
 const config=window.CFMI_ANALYTICS_CONFIG||{};
 const endpoint=String(config.endpoint||"").trim();
 const consent=analyticsConsent();
 if(!endpoint||!navigator.onLine||!["yes","withdrawn_pending"].includes(consent)){
  return Promise.resolve(false);
 }
 if(analyticsFlushPromise)return analyticsFlushPromise;

 const queue=analyticsQueue();
 if(!queue.length)return Promise.resolve(true);
 const batch=(consent==="withdrawn_pending"
  ?queue.filter(e=>e.event==="erase_installation")
  :queue.filter(e=>e.event!=="erase_installation")).slice(0,1);
 if(!batch.length)return Promise.resolve(true);

 setAnalyticsLiveStatus("Sending usage events to CFMI…");
 analyticsFlushPromise=(async()=>{
  try{
   // Apps Script POST responses are opaque under no-cors. Some mobile browsers
   // then fail the separate JSONP verification request after Google's redirect.
   // Send one small event through the Apps Script JSONP ingestion route instead:
   // the returned callback is the server acknowledgement, so no event is dropped
   // until the server confirms it accepted or deduplicated the event.
   const verification=await analyticsJsonpRequest(endpoint,{
    action:"ingest",
    payload:JSON.stringify({events:batch})
   });
   const confirmed=verification&&verification.ok===true&&
     Number(verification.received)>=1&&
     (Number(verification.accepted)+Number(verification.duplicates))>=1;
   if(!confirmed)throw new Error("CFMI did not confirm receipt of this event.");

   const sentIds=new Set(batch.map(item=>item.eventId));
   const remaining=analyticsQueue().filter(item=>!sentIds.has(item.eventId));
   saveAnalyticsQueue(remaining);
   if(consent!=="withdrawn_pending"){
    try{localStorage.setItem("cfmi.analytics.lastVerifiedAt.v1",new Date().toISOString());}catch{}
   }

   if(batch.some(item=>item.event==="new_installation")){
    try{localStorage.setItem("cfmi.analytics.installationReported.v2","1")}catch{}
   }
   if(batch.some(item=>item.event==="pwa_installed")){
    try{localStorage.setItem("cfmi.analytics.pwaInstall.v1","1")}catch{}
   }

   if(consent==="withdrawn_pending"&&!remaining.some(item=>item.event==="erase_installation")){
    localStorage.removeItem(CFMI_ANALYTICS_ID_KEY);
    localStorage.setItem(CFMI_ANALYTICS_CONSENT_KEY,"no");
    updateAnalyticsConsentUI();
    setAnalyticsLiveStatus("Analytics stopped and this browser profile's stored statistics were erased.");
   }else{
    setAnalyticsLiveStatus("Connected — "+batch.length+" event(s) verified in the CFMI statistics sheet.");
   }

   if(remaining.length)window.setTimeout(flushAnalyticsQueue,150);
   return true;
  }catch(error){
   // Crucially, a failed write or failed verification never removes queued events.
   setAnalyticsLiveStatus("Not yet confirmed — events remain queued on this device. "+error.message);
   return false;
  }
 })().finally(()=>{
  analyticsFlushPromise=null;
 });
 return analyticsFlushPromise;
}
function startAnalyticsCollection(){
 if(analyticsSessionReady||analyticsConsent()!=="yes")return;
 analyticsSessionReady=true;
 const id=analyticsInstallId();
 if(!localStorage.getItem("cfmi.analytics.installationReported.v2")){
  // The marker is written only after the Apps Script confirms receipt.
  // This also retries profiles whose earlier no-cors send was never acknowledged.
  enqueueAnalyticsEvent("new_installation",`${id}:new_installation:v2`);
 }
 const sessionKey="cfmi.analytics.visit.v1";
 if(!sessionStorage.getItem(sessionKey)){
  sessionStorage.setItem(sessionKey,"1");
  enqueueAnalyticsEvent("visit");
 }
 const standalone=(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
 if(standalone&&!localStorage.getItem("cfmi.analytics.pwaInstall.v1")){
  // Mark the installed-app signal only after the backend acknowledges it.
  enqueueAnalyticsEvent("pwa_installed",`${id}:pwa_installed`);
 }
 updateAnalyticsConsentUI();
 if(!analyticsActiveTimer){
  analyticsLastTick=Date.now();
  let activeMilliseconds=0;
  analyticsActiveTimer=setInterval(()=>{
   const now=Date.now(),delta=Math.min(2500,Math.max(0,now-analyticsLastTick));analyticsLastTick=now;
   const readerVisible=!$("reader").classList.contains("hidden");
   if(document.visibilityState==="visible"&&readerVisible){
    activeMilliseconds+=delta;
    if(activeMilliseconds>=60000){
     activeMilliseconds-=60000;
     enqueueAnalyticsEvent("active_minute");
    }
   }
  },1000);
 }
 flushAnalyticsQueue();
}
function testAnalyticsConnection(){
 const config=window.CFMI_ANALYTICS_CONFIG||{};
 const endpoint=String(config.endpoint||"").trim();
 if(!endpoint){
  setAnalyticsLiveStatus("No CFMI analytics endpoint is configured.");
  return;
 }
 setAnalyticsLiveStatus("Testing the CFMI statistics connection…");
 analyticsJsonpRequest(endpoint,{action:"health"}).then(response=>{
  if(response&&response.ok===true&&response.deployment==="reachable"){
   setAnalyticsLiveStatus("CFMI statistics server is reachable. Choose Allow usage statistics to start sending events.");
  }else{
   setAnalyticsLiveStatus("The CFMI server responded, but did not pass its health check. Update the Apps Script deployment.");
  }
 }).catch(error=>{
  setAnalyticsLiveStatus("Connection test failed. Check Apps Script deployment access and deploy the latest version. "+error.message);
 });
}
function updateAnalyticsConsentUI(force=false){
 const panel=$("analyticsConsentNotice");
 if(!panel)return;
 const consent=analyticsConsent();
 const syncStatus=$("analyticsSyncStatus");
 const hasEndpoint=!!String(window.CFMI_ANALYTICS_CONFIG?.endpoint||"").trim();
 const queued=analyticsQueue().filter(item=>item.event!=="erase_installation").length;
 let footerStatus="";
 let panelMessage="";
 if(consent==="yes"){
  if(!hasEndpoint){
   footerStatus="Usage statistics: enabled on this device · endpoint not configured";
   panelMessage="Statistics are enabled locally. The CFMI statistics endpoint is not configured, so events remain on this device until it is configured.";
  }else if(!navigator.onLine){
   footerStatus="Usage statistics: enabled · offline · "+queued+" event(s) queued";
   panelMessage="Statistics are enabled. This device is offline; queued events will sync automatically when it reconnects.";
  }else if(queued>0){
   footerStatus="Usage statistics: enabled · "+queued+" event(s) waiting for verified sync";
   panelMessage="Statistics are enabled. "+queued+" event(s) are queued and will be removed only after the CFMI server confirms receipt.";
  }else{
   let verifiedAt="";
   try{verifiedAt=localStorage.getItem("cfmi.analytics.lastVerifiedAt.v1")||"";}catch{}
   footerStatus=verifiedAt
    ?"Usage statistics: enabled · last server confirmation "+new Date(verifiedAt).toLocaleString()
    :"Usage statistics: enabled · waiting for the first server confirmation";
   panelMessage="Statistics are enabled for this browser profile. New events sync when online and are verified against CFMI's private statistics sheet.";
  }
 }else if(consent==="withdrawn_pending"){
  footerStatus="Usage statistics: deletion pending";
  panelMessage="Analytics is turned off. A request to erase this installation's previously synced statistics is waiting to send when this device reconnects.";
 }else if(consent==="no"){
  footerStatus="Usage statistics: off · you have not opted in";
  panelMessage="Usage statistics are off. No events are collected or sent. You can enable them at any time from this settings panel.";
 }else{
  footerStatus="Usage statistics: not enabled";
  panelMessage=hasEndpoint
   ?"Usage statistics are optional. Choose Enable to share a random, pseudonymous installation ID, visit counts and active-use minutes with CFMI. Offline events sync after you reconnect."
   :"No central statistics endpoint is configured. If you opt in, events remain on this device until the endpoint is configured.";
 }
 if(syncStatus)syncStatus.textContent=panelMessage;
 const liveStatus=$("analyticsLiveStatus");
 if(liveStatus)liveStatus.textContent=footerStatus;

 if(force||consent===""){
  panel.classList.remove("hidden");
 }else{
  panel.classList.add("hidden");
 }
 const allow=$("allowAnalytics"),decline=$("declineAnalytics");
 if(allow){
  allow.textContent=consent==="withdrawn_pending"?"Deletion pending":
   consent==="yes"?"Usage statistics enabled":"Enable anonymous usage statistics";
  allow.disabled=consent==="withdrawn_pending"||consent==="yes";
 }
 if(decline){
  decline.textContent=consent==="withdrawn_pending"?"Close":
   consent==="yes"?"Disable & erase my statistics":
   consent==="no"?"Keep statistics off":"No thanks";
 }
 if(liveStatus)liveStatus.dataset.state=consent==="yes"?"enabled":consent==="withdrawn_pending"?"pending":consent==="no"?"off":"not-enabled";
}
$("testAnalyticsConnection")?.addEventListener("click",()=>{
 const config=window.CFMI_ANALYTICS_CONFIG||{};
 const endpoint=String(config.endpoint||"").trim();
 if(!endpoint){
  setAnalyticsLiveStatus("No CFMI analytics endpoint is configured.");
  return;
 }
 setAnalyticsLiveStatus("Testing the CFMI statistics connection…");
 analyticsJsonpRequest(endpoint,{action:"health"}).then(response=>{
  if(response&&response.ok===true&&response.deployment==="reachable"){
   if(analyticsConsent()==="yes"){
    setAnalyticsLiveStatus("CFMI server is reachable. Checking queued events…");
    startAnalyticsCollection();
    flushAnalyticsQueue();
   }else{
    setAnalyticsLiveStatus("CFMI statistics server is reachable. Enable usage statistics to start sending events.");
   }
  }else{
   setAnalyticsLiveStatus("The endpoint responded but failed its health check. Redeploy the bundled backend/GoogleAppsScript.gs as a new Apps Script version.");
  }
 }).catch(error=>{
  setAnalyticsLiveStatus("Connection test failed. Check the Apps Script deployment URL, access setting and latest deployed version. "+error.message);
 });
});
$("allowAnalytics")?.addEventListener("click",()=>{
 if(analyticsConsent()==="withdrawn_pending"||analyticsConsent()==="yes")return;
 try{localStorage.setItem(CFMI_ANALYTICS_CONSENT_KEY,"yes");}
 catch(error){setAnalyticsLiveStatus("Could not save your consent. Browser storage may be disabled.");return;}
 updateAnalyticsConsentUI();
 setAnalyticsLiveStatus("Enabled on this device. Registering this browser profile with CFMI…");
 startAnalyticsCollection();
});
$("declineAnalytics")?.addEventListener("click",()=>{
 const prior=analyticsConsent(),id=localStorage.getItem(CFMI_ANALYTICS_ID_KEY);
 if(prior==="withdrawn_pending"){$("analyticsConsentNotice")?.classList.add("hidden");return;}
 if(prior==="yes"&&id){
  const q=analyticsQueue().filter(e=>e.event==="erase_installation");
  q.push({eventId:`${id}:erase:${Date.now()}`,installationId:id,event:"erase_installation",timestamp:new Date().toISOString(),appVersion:CFMI_ANALYTICS_VERSION});
  saveAnalyticsQueue(q);
  localStorage.setItem(CFMI_ANALYTICS_CONSENT_KEY,"withdrawn_pending");
  analyticsSessionReady=false;
  if(analyticsActiveTimer){clearInterval(analyticsActiveTimer);analyticsActiveTimer=null;}
  updateAnalyticsConsentUI();
  setAnalyticsLiveStatus(navigator.onLine?"Sending deletion request to CFMI…":"Deletion request queued until this device reconnects.");
  flushAnalyticsQueue();
 }else{
  localStorage.setItem(CFMI_ANALYTICS_CONSENT_KEY,"no");
  saveAnalyticsQueue([]);
  analyticsSessionReady=false;
  if(analyticsActiveTimer){clearInterval(analyticsActiveTimer);analyticsActiveTimer=null;}
  updateAnalyticsConsentUI();
 }
});
$("analyticsPrivacySettings")?.addEventListener("click",()=>{
 updateAnalyticsConsentUI(true);
 $("analyticsConsentNotice")?.scrollIntoView({behavior:"smooth",block:"center"});
});
window.addEventListener("appinstalled",()=>{
 if(analyticsConsent()==="yes")enqueueAnalyticsEvent("pwa_installed",`${analyticsInstallId()}:pwa_installed`);
});
window.addEventListener("online",()=>{
 updateAnalyticsConsentUI();
 flushAnalyticsQueue();
});
window.addEventListener("offline",()=>updateAnalyticsConsentUI());
document.addEventListener("visibilitychange",()=>{
 if(document.visibilityState==="visible"){
  updateAnalyticsConsentUI();
  flushAnalyticsQueue();
 }
});
// Show the optional registration prompt once after the app has had time to initialise.
setTimeout(()=>updateAnalyticsConsentUI(),1400);
if(analyticsConsent()==="yes")startAnalyticsCollection();
else if(analyticsConsent()==="withdrawn_pending")flushAnalyticsQueue();

function openResourceLibrary(kind="all"){
  libraryFilter=kind;
  libraryPanel.classList.remove("hidden");
  document.querySelectorAll(".library-tab").forEach(tab=>tab.classList.toggle("active",tab.dataset.kind===kind));
  renderLibrary().catch(err=>libraryStatus.textContent=err.message);
  libraryPanel.scrollIntoView({behavior:"smooth",block:"start"});
  document.querySelectorAll(".side-link").forEach(item=>item.classList.toggle("active",item.dataset.action==="library"&&(item.dataset.kind||"all")===kind));
}
$("libraryBtn").addEventListener("click",()=>openResourceLibrary("all"));
const openProjectorPanel=()=>{
  const panel=$("projectorPanel");
  if(!panel)return;
  panel.classList.remove("hidden");
  const lib=$("libraryPanel");if(lib)lib.classList.add("hidden");
  document.querySelectorAll(".side-link").forEach(item=>item.classList.toggle("active",item.dataset.target==="projectorPanel"));
  panel.scrollIntoView({behavior:"smooth",block:"start"});
};
const projectorQuickBtn=$("projectorQuickBtn");
if(projectorQuickBtn)projectorQuickBtn.addEventListener("click",openProjectorPanel);

// Sidebar navigation uses the existing sections and resource-library filters.
document.querySelectorAll('.side-link').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.side-link').forEach(item=>item.classList.toggle('active',item===button));
  const target=button.dataset.target;
  if(target){if(target==='projectorPanel'){openProjectorPanel();return;}const section=$(target);if(section){if(section.tagName==='DETAILS')section.open=true;section.scrollIntoView({behavior:'smooth',block:'start'});}return;}
  if(button.dataset.action==='library'){
    openResourceLibrary(button.dataset.kind||'all');
  }
}));

$("closeLibrary").addEventListener("click",()=>libraryPanel.classList.add("hidden"));
document.querySelectorAll(".library-tab").forEach(tab=>tab.addEventListener("click",()=>{openResourceLibrary(tab.dataset.kind||"all");}));
window.CFMIResources.all().then(items=>{const bsb=items.find(x=>x.id==="BSB");if(bsb){const opt=document.createElement("option");opt.value="BSB";opt.textContent="Berean Standard Bible";}}).catch(()=>{});
// Offline theological eBook bookshelf and reader.
let currentEbookId=null,currentEbookSections=[],currentEbookIndex=0;
async function openEbook(id){
  const book=await window.CFMIResources.getEbook(id);if(!book)throw new Error('This book is not installed on this device.');
  currentEbookId=id;currentEbookSections=await window.CFMIEbookReader.open(book);currentEbookIndex=Math.min(Number(localStorage.getItem('cfmi.ebook.position.'+id)||0),Math.max(0,currentEbookSections.length-1));
  $('ebookReaderTitle').textContent=book.title;$('ebookReaderMeta').textContent=`${book.author||'Author unknown'} · ${book.format.toUpperCase()} · Offline`;
  $('ebookReader').classList.remove('hidden');$('verseList').classList.add('hidden');$('commentaryStudyPanel').classList.add('hidden');renderEbookSection();$('ebookReader').scrollIntoView({behavior:'smooth',block:'start'});
}
function renderEbookSection(){const section=currentEbookSections[currentEbookIndex];const host=$('ebookReaderContent');host.replaceChildren();if(section?.type==='pdf'){const toolbar=document.createElement('div');toolbar.className='pdf-reader-toolbar';const open=document.createElement('a');open.href=section.url;open.target='_blank';open.rel='noopener';open.textContent='Open PDF in a new tab';open.className='small-btn';const download=document.createElement('a');download.href=section.url;download.download=(section.name||'CFMI-book')+'.pdf';download.textContent='Download PDF';download.className='small-btn';toolbar.append(open,download);const frame=document.createElement('object');frame.className='ebook-pdf-frame';frame.data=section.url;frame.type='application/pdf';frame.setAttribute('aria-label','PDF document reader');const fallback=document.createElement('div');fallback.className='pdf-reader-fallback';const message=document.createElement('p');message.textContent='If the PDF preview does not appear in this browser, use Open PDF in a new tab or Download PDF above.';fallback.append(message);const link=document.createElement('a');link.href=section.url;link.target='_blank';link.rel='noopener';link.textContent='Open the PDF';fallback.append(link);frame.append(fallback);host.append(toolbar,frame);}else if(section?.type==='html'){const safe=document.createElement('article');safe.className='ebook-text';safe.innerHTML=section.html;host.append(safe);}else{const article=document.createElement('article');article.className='ebook-text';article.textContent=section?.text||'No readable text was found in this section.';host.append(article);}$('ebookChapterLabel').textContent=currentEbookSections.length>1?`Section ${currentEbookIndex+1} of ${currentEbookSections.length}`:'Full text';$('ebookPrev').disabled=currentEbookIndex===0;$('ebookNext').disabled=currentEbookIndex>=currentEbookSections.length-1;localStorage.setItem('cfmi.ebook.position.'+currentEbookId,String(currentEbookIndex));}
$('ebookFind').addEventListener('click',()=>{const q=$('ebookSearch').value.trim().toLowerCase();if(!q)return;const start=currentEbookIndex;for(let n=0;n<currentEbookSections.length;n++){const i=(start+n)%currentEbookSections.length;const section=currentEbookSections[i];const text=(section.text||section.html||'').replace(/<[^>]+>/g,' ').toLowerCase();if(text.includes(q)){currentEbookIndex=i;renderEbookSection();$('ebookReaderStatus').textContent=`Found “${q}” in section ${i+1}.`;return;}}$('ebookReaderStatus').textContent=`No match for “${q}” in this book.`;});
$('ebookPrev').addEventListener('click',()=>{if(currentEbookIndex>0){currentEbookIndex--;renderEbookSection();}});$('ebookNext').addEventListener('click',()=>{if(currentEbookIndex<currentEbookSections.length-1){currentEbookIndex++;renderEbookSection();}});
$('closeEbookReader').addEventListener('click',()=>{$('ebookReader').classList.add('hidden');$('verseList').classList.remove('hidden');$('commentaryStudyPanel').classList.remove('hidden');});
$('ebookImport').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{const book=await window.CFMIResources.importEbook(file);libraryStatus.textContent=`${book.title} imported and stored offline.`;libraryFilter='ebook';document.querySelectorAll('.library-tab').forEach(t=>t.classList.toggle('active',t.dataset.kind==='ebook'));await renderLibrary();}catch(err){libraryStatus.textContent=`Could not import PDF/eBook: ${err.message}`;}e.target.value='';});
async function removeUnverifiedInstalledBibles(){
  const records=await window.CFMIResources.all();
  const blocked=records.filter(item=>item.kind==='bible'&&!window.CFMIResources.isVerifiedOpenBibleRecord(item));
  for(const item of blocked){
    await window.CFMIResources.remove(item.id);
    console.info('Removed unverified Bible from this device:',item.name||item.id);
  }
  return blocked.length;
}
async function refreshTranslationSelect(){const select=$('translationSelect'),previous=currentTranslation;const saved=(await window.CFMIResources.all()).filter(x=>x.kind==='bible'&&window.CFMIResources.isVerifiedOpenBibleRecord(x));select.replaceChildren();[{id:'KJV',name:'King James Version'},...saved.filter(x=>x.id!=='KJV')].forEach(x=>{const option=document.createElement('option');option.value=x.id;option.textContent=x.name;select.append(option);});select.value=[...select.options].some(x=>x.value===previous)?previous:'KJV';}
$('translationSelect').addEventListener('change',e=>activateTranslation(e.target.value));
function openEbookFromLibrary(id){return openEbook(id).catch(err=>{libraryStatus.textContent=err.message;});}
setupBooks();setupChapters();removeUnverifiedInstalledBibles().then(()=>refreshTranslationSelect()).catch(()=>refreshTranslationSelect().catch(()=>{}));$("translationSubtitle").textContent=`${bookNames.length} Books · Available offline`;refreshCommentaryOptions().catch(()=>{});renderCurrent();

})();