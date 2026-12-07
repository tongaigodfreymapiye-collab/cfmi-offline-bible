/* Lightweight offline reader for imported EPUB, PDF, TXT and HTML resources. */
(() => {
  'use strict';
  const decoder = new TextDecoder();
  function pathJoin(base, path) {
    const parts = (base + '/' + path).split('/'); const out=[];
    for (const p of parts) { if (!p || p==='.') continue; if (p==='..') out.pop(); else out.push(p); }
    return out.join('/');
  }
  async function unzipEntries(buffer) {
    const view=new DataView(buffer); let eocd=-1;
    for(let i=buffer.byteLength-22;i>=Math.max(0,buffer.byteLength-65558);i--){if(view.getUint32(i,true)===0x06054b50){eocd=i;break;}}
    if(eocd<0) throw new Error('The EPUB archive directory is invalid.');
    const count=view.getUint16(eocd+10,true), centralOffset=view.getUint32(eocd+16,true); let offset=centralOffset; const entries=new Map();
    for(let n=0;n<count;n++){
      if(view.getUint32(offset,true)!==0x02014b50) throw new Error('Invalid EPUB ZIP entry.');
      const method=view.getUint16(offset+10,true),compressed=view.getUint32(offset+20,true),nameLen=view.getUint16(offset+28,true),extraLen=view.getUint16(offset+30,true),commentLen=view.getUint16(offset+32,true),localOffset=view.getUint32(offset+42,true);
      const name=decoder.decode(new Uint8Array(buffer,offset+46,nameLen)); const localName=view.getUint16(localOffset+26,true),localExtra=view.getUint16(localOffset+28,true),dataStart=localOffset+30+localName+localExtra;
      entries.set(name,{method,bytes:new Uint8Array(buffer,dataStart,compressed)}); offset+=46+nameLen+extraLen+commentLen;
    }
    return entries;
  }
  async function entryText(entry) {
    if(!entry) throw new Error('An EPUB content file is missing.');
    if(entry.method===0)return decoder.decode(entry.bytes);
    if(entry.method!==8)throw new Error('This EPUB uses an unsupported compression method.');
    if(typeof DecompressionStream==='undefined')throw new Error('This browser cannot unpack EPUB files. Try importing TXT or PDF instead.');
    const stream=new Blob([entry.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return decoder.decode(await new Response(stream).arrayBuffer());
  }
  function safeHtml(source) {
    const doc=new DOMParser().parseFromString(source,'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,form,svg,math,nav,header,footer,aside').forEach(n=>n.remove());
    const allowed=new Set(['H1','H2','H3','H4','P','DIV','BLOCKQUOTE','OL','UL','LI','EM','STRONG','B','I','U','SUP','SUB','BR','HR','TABLE','THEAD','TBODY','TR','TH','TD']);
    function clean(node){for(const child of [...node.children]){if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','SVG','MATH','NAV','HEADER','FOOTER','ASIDE','IMG','VIDEO','AUDIO'].includes(child.tagName)){child.remove();continue;}clean(child);if(!allowed.has(child.tagName)){child.replaceWith(...child.childNodes);continue;}[...child.attributes].forEach(a=>child.removeAttribute(a.name));}}
    clean(doc.body); return doc.body.innerHTML;
  }
  function textSections(text) {
    const cleaned=text.replace(/^\s*\*\*\* START OF (THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*\s*/i,'').replace(/\*\*\* END OF (THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*$/i,'').trim();
    const paragraphs=cleaned.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean); const sections=[]; let current=[],size=0;
    for(const para of paragraphs){current.push(para);size+=para.length;if(size>14000){sections.push({type:'text',text:current.join('\n\n')});current=[];size=0;}}
    if(current.length)sections.push({type:'text',text:current.join('\n\n')});return sections.length?sections:[{type:'text',text:cleaned}];
  }
  async function open(book) {
    if(book.format==='txt')return textSections(book.text||'');
    const blob=book.blob instanceof Blob?book.blob:null;
    if(!blob)throw new Error('The stored book file is unavailable.');
    if(book.format==='pdf')return [{type:'pdf',url:URL.createObjectURL(blob),name:book.title||'PDF book',bytes:blob.size}];
    if(book.format==='html'||book.format==='htm'){const html=await blob.text();return [{type:'html',html:safeHtml(html)}];}
    if(book.format==='epub'){
      const entries=await unzipEntries(await blob.arrayBuffer()); const container=await entryText(entries.get('META-INF/container.xml'));
      const cdoc=new DOMParser().parseFromString(container,'application/xml');const root=cdoc.getElementsByTagNameNS('*','rootfile')[0];if(!root)throw new Error('EPUB package metadata was not found.');
      const opfPath=root.getAttribute('full-path'),opf=await entryText(entries.get(opfPath)),odoc=new DOMParser().parseFromString(opf,'application/xml');
      const base=opfPath.split('/').slice(0,-1).join('/');const manifest=new Map();[...odoc.getElementsByTagNameNS('*','item')].forEach(x=>manifest.set(x.getAttribute('id'),x.getAttribute('href')));
      const sections=[];for(const ref of odoc.getElementsByTagNameNS('*','itemref')){const href=manifest.get(ref.getAttribute('idref'));if(!href)continue;const file=pathJoin(base,decodeURIComponent(href.split('#')[0]));const html=await entryText(entries.get(file));const doc=new DOMParser().parseFromString(html,'text/html');const title=doc.querySelector('h1,h2,title')?.textContent?.trim()||`Section ${sections.length+1}`;sections.push({type:'html',title,html:safeHtml(doc.body?.innerHTML||html)});}
      if(!sections.length)throw new Error('No readable chapters were found in this EPUB.');return sections;
    }
    throw new Error('Unsupported book format.');
  }
  window.CFMIEbookReader={open};
})();
