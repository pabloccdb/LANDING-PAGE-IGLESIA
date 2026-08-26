import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
const CHROME=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const b=await puppeteer.launch({executablePath:CHROME,headless:true,args:['--disable-gpu','--lang=es-MX']});
const p=await b.newPage();
await p.setViewport({width:1600,height:1400});
for(const ruta of ['/photos_albums','/photos','/posts','/','/videos']){
  try{
    await p.goto('https://www.facebook.com/IBBA.Nogales'+ruta,{waitUntil:'networkidle2',timeout:60000});
    await new Promise(r=>setTimeout(r,3500));
    for(let i=0;i<10;i++){await p.evaluate(()=>window.scrollBy(0,window.innerHeight*2));await new Promise(r=>setTimeout(r,2000));}
    const r=await p.evaluate(()=>{
      const hrefs=[...document.querySelectorAll('a')].map(a=>a.href);
      const sets=new Set(), fbids=new Set();
      hrefs.forEach(h=>{const m=h.match(/set=a\.(\d+)/); if(m)sets.add(m[1]); const f=h.match(/fbid=(\d+)/); if(f)fbids.add(f[1]);});
      const grandes=[...document.querySelectorAll('img')].filter(i=>/fbcdn/.test(i.currentSrc||i.src)&&i.naturalWidth>=400).length;
      return {albums:[...sets], fotos:fbids.size, imgsGrandes:grandes, altura:document.body.scrollHeight};
    });
    console.log(ruta, JSON.stringify(r));
  }catch(e){console.log(ruta,'FALLO',e.message.slice(0,60));}
}
await b.close();
