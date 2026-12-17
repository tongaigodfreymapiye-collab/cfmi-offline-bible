/* CFMI optional audio Bible: chapter streaming and offline downloads. */
(() => {
  "use strict";
  const BASE = "https://ebible.org/engwebu/mp3/";
  const CACHE_NAME = "cfmi-audio-bible-v1";
  const books = [
    ["Genesis","GEN",50],["Exodus","EXO",40],["Leviticus","LEV",27],["Numbers","NUM",36],["Deuteronomy","DEU",34],
    ["Joshua","JOS",24],["Judges","JDG",21],["Ruth","RUT",4],["1 Samuel","1SA",31],["2 Samuel","2SA",24],
    ["1 Kings","1KI",22],["2 Kings","2KI",25],["1 Chronicles","1CH",29],["2 Chronicles","2CH",36],["Ezra","EZR",10],
    ["Nehemiah","NEH",13],["Esther","EST",10],["Job","JOB",42],["Psalms","PSA",150],["Proverbs","PRO",31],
    ["Ecclesiastes","ECC",12],["Song of Solomon","SNG",8],["Isaiah","ISA",66],["Jeremiah","JER",52],["Lamentations","LAM",5],
    ["Ezekiel","EZK",48],["Daniel","DAN",12],["Hosea","HOS",14],["Joel","JOL",3],["Amos","AMO",9],
    ["Obadiah","OBA",1],["Jonah","JON",4],["Micah","MIC",7],["Nahum","NAM",3],["Habakkuk","HAB",3],
    ["Zephaniah","ZEP",3],["Haggai","HAG",2],["Zechariah","ZEC",14],["Malachi","MAL",4],
    ["Matthew","MAT",28],["Mark","MRK",16],["Luke","LUK",24],["John","JHN",21],["Acts","ACT",28],
    ["Romans","ROM",16],["1 Corinthians","1CO",16],["2 Corinthians","2CO",13],["Galatians","GAL",6],["Ephesians","EPH",6],
    ["Philippians","PHP",4],["Colossians","COL",4],["1 Thessalonians","1TH",5],["2 Thessalonians","2TH",3],
    ["1 Timothy","1TI",6],["2 Timothy","2TI",4],["Titus","TIT",3],["Philemon","PHM",1],["Hebrews","HEB",13],
    ["James","JAS",5],["1 Peter","1PE",5],["2 Peter","2PE",3],["1 John","1JN",5],["2 John","2JN",1],
    ["3 John","3JN",1],["Jude","JUD",1],["Revelation","REV",22]
  ];
  const $ = id => document.getElementById(id);
  const bookSelect = $("cfmiAudioBook"), chapterSelect = $("cfmiAudioChapter");
  const player = $("cfmiAudioPlayer"), status = $("cfmiAudioStatus");
  if (!bookSelect || !chapterSelect || !player || !status) return;
  let currentUrl = "";
  const chapterKey = () => {
    const book = books.find(b => b[0] === bookSelect.value);
    return book ? `02_${book[1]}_${String(Number(chapterSelect.value)).padStart(2,"0")}.mp3` : "";
  };
  const urlFor = () => BASE + chapterKey();
  function fillChapters() {
    const book = books.find(b => b[0] === bookSelect.value);
    chapterSelect.replaceChildren();
    for (let n=1; book && n<=book[2]; n++) {
      const option=document.createElement("option"); option.value=String(n); option.textContent=`Chapter ${n}`; chapterSelect.append(option);
    }
    currentUrl = "";
    player.pause(); player.removeAttribute("src"); player.load();
  }
  books.forEach(b => { const o=document.createElement("option"); o.value=b[0]; o.textContent=b[0]; bookSelect.append(o); });
  bookSelect.addEventListener("change", fillChapters);
  fillChapters();

  async function cachedResponse(url) {
    const cache = await caches.open(CACHE_NAME);
    return cache.match(url);
  }
  async function loadChapter() {
    const url=urlFor(); if(!url) return;
    try {
      const cached=await cachedResponse(url);
      if(cached) {
        const blob=await cached.blob();
        if(currentUrl.startsWith("blob:")) URL.revokeObjectURL(currentUrl);
        currentUrl=URL.createObjectURL(blob); player.src=currentUrl;
        status.textContent=`Playing saved offline audio: ${bookSelect.value} ${chapterSelect.value}.`;
      } else {
        if(currentUrl.startsWith("blob:")) URL.revokeObjectURL(currentUrl);
        currentUrl=url; player.src=url;
        status.textContent=`Streaming ${bookSelect.value} ${chapterSelect.value}. An internet connection is required.`;
      }
      player.load();
    } catch(e) { status.textContent=`Could not load audio: ${e.message}`; }
  }
  async function downloadChapter() {
    const url=urlFor();
    const button=$("cfmiAudioDownload"); button.disabled=true; button.textContent="Downloading…";
    try {
      const response=await fetch(url,{mode:"cors",cache:"no-store"});
      if(!response.ok) throw new Error(`Audio source returned HTTP ${response.status}`);
      const type=response.headers.get("content-type")||"";
      if(type && !type.includes("audio") && !type.includes("octet-stream")) throw new Error("The source did not return an audio file.");
      const cache=await caches.open(CACHE_NAME);
      await cache.put(url,response.clone());
      const size=Number(response.headers.get("content-length")||0);
      status.textContent=`${bookSelect.value} ${chapterSelect.value} downloaded for offline listening${size?` (${(size/1048576).toFixed(1)} MB)`:""}.`;
      await loadChapter();
    } catch(e) {
      status.textContent=`Download failed: ${e.message}. You can still try streaming the chapter.`;
    } finally { button.disabled=false; button.textContent="Download chapter for offline use"; }
  }
  async function removeChapter() {
    const url=urlFor(),cache=await caches.open(CACHE_NAME),deleted=await cache.delete(url);
    status.textContent=deleted?`${bookSelect.value} ${chapterSelect.value} removed from offline audio storage.`:"This chapter is not downloaded on this device.";
    if(deleted) await loadChapter();
  }
  $("cfmiAudioLoad").addEventListener("click",loadChapter);
  $("cfmiAudioDownload").addEventListener("click",downloadChapter);
  $("cfmiAudioRemove").addEventListener("click",removeChapter);
  window.CFMIAudioBible={books,loadChapter};
})();