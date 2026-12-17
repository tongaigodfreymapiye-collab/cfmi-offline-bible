/* CFMI Audio Bible — verified eBible.org chapter filenames.
   This source currently publishes Genesis and the New Testament only.
   Streaming is in-player. Download opens the original MP3 for device-level saving;
   it is not misrepresented as an app-managed offline cache. */
(() => {
  "use strict";
  const BASE = "https://ebible.org/engwebu/mp3/";
  const books = [
    ["Genesis","02_GEN",50],
    ["Matthew","WEB-070-Matt",28],["Mark","WEB-071-Mark",16],["Luke","WEB-072-Luke",24],
    ["John","WEB-073-John",21],["Acts","WEB-074-Acts",28],["Romans","WEB-075-Romans",16],
    ["1 Corinthians","WEB-076-1_Cor",16],["2 Corinthians","WEB-077-2_Cor",13],
    ["Galatians","WEB-078-Gal",6],["Ephesians","WEB-079-Eph",6],["Philippians","WEB-080-PHN",4],
    ["Colossians","WEB-081-COL",4],["1 Thessalonians","WEB-082-1TH",5],["2 Thessalonians","WEB-083-2TH",3],
    ["1 Timothy","WEB-084-1TI",6],["2 Timothy","WEB-085-2TI",4],["Titus","WEB-086-TIT",3],
    ["Philemon","WEB-087-PHM",1],["Hebrews","WEB-088-HEB",13],["James","WEB-089-JAS",5],
    ["1 Peter","WEB-090-1PE",5],["2 Peter","WEB-091-2PE",3],["1 John","WEB-092-1JN",5],
    ["2 John","WEB-093-2JN",1],["3 John","WEB-094-3JN",1],["Jude","WEB-095-JUD",1],
    ["Revelation","WEB-096-REV",22]
  ];
  const $ = id => document.getElementById(id);
  const bookSelect=$("cfmiAudioBook"), chapterSelect=$("cfmiAudioChapter");
  const player=$("cfmiAudioPlayer"), status=$("cfmiAudioStatus");
  if(!bookSelect||!chapterSelect||!player||!status)return;
  let currentUrl="";
  const selectedBook=()=>books.find(b=>b[0]===bookSelect.value);
  const urlFor=()=>{
    const b=selectedBook(); if(!b)return "";
    const ch=String(Number(chapterSelect.value)).padStart(2,"0");
    return BASE+(b[0]==="Genesis"?`${b[1]}_${ch}.mp3`:`${b[1]}_${ch}.mp3`);
  };
  function fillChapters(){
    const b=selectedBook();chapterSelect.replaceChildren();
    for(let n=1;b&&n<=b[2];n++){const o=document.createElement("option");o.value=String(n);o.textContent=`Chapter ${n}`;chapterSelect.append(o);}
    player.pause();player.removeAttribute("src");player.load();currentUrl="";
    status.textContent="Choose a chapter and select Play chapter.";
  }
  books.forEach(b=>{const o=document.createElement("option");o.value=b[0];o.textContent=b[0];bookSelect.append(o);});
  bookSelect.addEventListener("change",fillChapters);fillChapters();

  function loadChapter(){
    const url=urlFor();if(!url)return;
    currentUrl=url;player.src=url;player.load();
    status.textContent=`Streaming ${bookSelect.value} ${chapterSelect.value}. Internet access is required.`;
    player.play().then(()=>{}).catch(()=>{status.textContent=`${bookSelect.value} ${chapterSelect.value} is ready. Press Play on the audio controls. If it does not start, check your connection.`;});
  }
  function downloadChapter(){
    const url=urlFor();if(!url)return;
    // Cross-origin fetch/CORS is not reliable on mobile Safari/Chrome. Navigate
    // directly to the MP3 so the browser's own download/save flow handles it.
    const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener";a.download=url.split("/").pop();
    document.body.append(a);a.click();a.remove();
    status.textContent="The original MP3 has been opened. Use your browser's Download/Save option. It will be stored in your device's Downloads/files, not inside CFMI's offline cache.";
  }
  $("cfmiAudioLoad").addEventListener("click",loadChapter);
  $("cfmiAudioDownload").addEventListener("click",downloadChapter);
  const remove=$("cfmiAudioRemove");if(remove){remove.disabled=true;remove.hidden=true;}
  window.CFMIAudioBible={books,loadChapter};
})();