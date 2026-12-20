import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dir = join(root,'profile');
const conf=JSON.parse(await readFile(join(dir,'config.json'),'utf8'));
const data=JSON.parse(await readFile(join(dir,'data.json'),'utf8'));
const avatar=JSON.parse(await readFile(join(dir,'avatar.json'),'utf8'));
const fnt=(await readFile(join(dir,'mono.woff'))).toString('base64');
const esc=(v)=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pix={
Y:['10001','10001','01010','00100','00100','00100','00100'],
S:['01111','10000','10000','01110','00001','00001','11110'],
T:['11111','00100','00100','00100','00100','00100','00100'],
R:['11110','10001','10001','11110','10100','10010','10001'],
E:['11111','10000','10000','11110','10000','10000','11111'],
M:['10001','11011','10101','10101','10001','10001','10001']
};
const cardsDir=join(root,'cards'); await mkdir(cardsDir,{recursive:true});
function draw(theme,w,h,label,make) {
 const p=conf.theme[theme]; let i=0; let content='';
 const add=(s)=>{ content+=s; };
 const rect=(x,y,w,h,fill,extra='')=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`);
 const t=(x,y,string,size=25,fill=p.ink,anchor='start')=>add(`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${esc(string)}</text>`);
 const tile=(x,y,s,color,delay)=>{const d=delay??((i++%42)*.028); rect(x,y,s,s,color,`class="tile" style="--delay:${d.toFixed(3)}s"`);};
 const line=(x,y,w,color=p.surface)=>rect(x,y,w,2,color);
 const section=(title,subtitle)=>{t(32,51,title,30); if(subtitle)t(w-32,48,subtitle,19,p.muted,'end');line(32,68,w-64);};
 rect(1,1,w-2,h-2,p.background,`rx="9" stroke="${p.surface}" stroke-width="2"`);
 make({p,rect,t,tile,line,section});
 const css=`@font-face{font-family:ProfileMono;src:url(data:font/woff;base64,${fnt}) format("woff");font-style:normal;font-weight:400}text{font-family:ProfileMono,DM Mono,DejaVu Sans Mono,monospace}.tile{animation:build 12s ease-in-out infinite;animation-delay:var(--delay);animation-fill-mode:backwards;opacity:1}@keyframes build{0%{opacity:.12}16%,77%{opacity:1}94%,100%{opacity:.12}}@media(prefers-reduced-motion:reduce){.tile{animation:none;opacity:1}}`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(label)}</title><style>${css}</style>${content}</svg>`;
}
const specs=[];
const register=(name,w,h,label,make)=>specs.push({name,w,h,label,make});
register('header',1280,420,'Ystreem — animated pixel portrait and name',({p,t,tile,line,rect})=>{
 const step=8.4, s=7.65, ax=32, ay=33;
 for(let r=0;r<40;r++) for(let c=0;c<40;c++) tile(ax+c*step,ay+r*step,s,avatar[r*40+c],(r+c)*.025);
 line(405,33,2); rect(405,33,2,350,p.surface);
 t(445,63,'@'+conf.username,23,p.muted);
 const word=conf.name.toUpperCase();
 const z=17,sz=15.2;
 [...word].forEach((ch,n)=>(pix[ch]||pix.E).forEach((row,r)=>[...row].forEach((v,c)=>{
 if(v==='1')tile(445+(n*6+c)*z,99+r*z,sz,p.scale[4],n*.12+r*.025+c*.018);
 })));
 const roleParts=conf.role.split(' / ');
 t(445,270,roleParts.slice(0,2).join(' / ').toUpperCase(),21);
 t(445,309,(roleParts[2]||'').toUpperCase()+'  ·  '+conf.location.toUpperCase(),23,p.muted);
 t(445,364,'Software, systems and digital design.',23);
});
register('about',1280,310,'About — commit log',({p,t,tile,rect,section})=>{
 section('About','git log --oneline');
 conf.about.forEach(([date,msg],r)=>{
   const y=107+r*49;
   tile(35,y-15,17,p.scale[3],r*.32);
   if(r<conf.about.length-1)rect(42,y+2,3,30,p.surface);
   t(74,y,date,20,p.muted);
   t(304,y,msg,25);
 });
});
register('stack',1280,235,'Tools and technologies',({p,t,tile,section})=>{
 section('Stack','development / creative');
 const icons=[
  ['01110','10001','11111','10001','10001'],
  ['11111','10000','11110','10000','11111'],
  ['01110','01000','01011','01001','00110'],
  ['00100','00100','00101','10101','01110'],
  ['01110','10001','10101','10001','01110'],
  ['00100','01010','11111','01010','00100'],
  ['01110','10001','10001','10010','01101'],
  ['00100','01100','11111','01101','00111']
 ];
 conf.stack.forEach((name,n)=>{
  const x=36+n*151;
  const pattern=icons[n%icons.length];
  pattern.forEach((row,r)=>[...row].forEach((c,i)=>tile(x+40+i*13,96+r*13,11,c==='1'?p.scale[4]:p.surface,n*.1+r*.025)));
  t(x+66,199,name,20,p.ink,'middle');
 });
});
register('stats',630,345,'Verified public repository statistics',({p,t,tile,section})=>{
 section('Stats','public repos');
 const values=[['Repositories',data.repoCount],['Stars',data.stars],['Forks',data.forks]];
 const max=Math.max(8,...values.map(v=>v[1]||0));
 values.forEach(([name,value],n)=>{
  const x=112+203*n;
  const height=Math.round((value||0)/max*8);
  for(let r=0;r<8;r++)for(let c=0;c<3;c++)tile(x-30+c*21,113+(7-r)*19,17,r<height?p.scale[Math.min(4,1+Math.floor(r/2))]:p.surface,n*.15+r*.045);
  t(x,101,value??'—',32,p.ink,'middle'); t(x,294,name,20,p.muted,'middle');
 });
 t(32,327,'Snapshot: '+data.generated,16,p.muted);
});
register('languages',630,345,'Repository languages',({p,t,tile,section})=>{
 section('Languages','100 squares');
 let langs=data.languages.slice(0,4),other=data.languages.slice(4).reduce((s,e)=>s+e.count,0);
 if(other)langs.push({name:'Other',count:other});
 const sum=langs.reduce((s,e)=>s+e.count,0);
 const counts=langs.map(e=>Math.floor(e.count*100/(sum||1)));
 if(sum){let rem=100-counts.reduce((a,b)=>a+b,0);while(rem>0){for(let i=0;i<counts.length&&rem>0;i++,rem--)counts[i]++;}}
 const palette=[p.scale[4],p.scale[3],p.scale[2],p.scale[1],p.muted];
 const cells=counts.flatMap((n,i)=>Array(n).fill(palette[i]));
 for(let i=0;i<100;i++)tile(32+(i%10)*24,86+Math.floor(i/10)*24,21,cells[i]||p.surface,i*.012);
 langs.forEach((e,i)=>{
  tile(308,92+i*45,21,palette[i],i*.1);
  t(344,111+i*45,e.name,20);
  t(598,111+i*45,counts[i]+'%',20,p.muted,'end');
 });
 t(308,315,data.languageMode==='Repository language bytes'?'Language bytes':'Primary repo language',16,p.muted);
});
register('streak',1280,270,'Yearly contribution calendar',({p,t,tile,section})=>{
 const weeks=data.contributions?.weeks||[];
 let current=0,best=0,run=0;
 const days=weeks.flatMap(w=>w.contributionDays).sort((a,b)=>a.date.localeCompare(b.date));
 for(const day of days){run=day.contributionCount>0?run+1:0;best=Math.max(best,run);}
 for(let i=days.length-1;i>=0&&days[i].contributionCount>0;i--)current++;
 section('Activity',data.contributions ? `current ${current}d / best ${best}d` : 'live data pending');
 const max=Math.max(1,...weeks.flatMap(w=>w.contributionDays.map(d=>d.contributionCount)));
 for(let c=0;c<53;c++)for(let r=0;r<7;r++){
  const val=weeks[c]?.contributionDays?.find(d=>d.weekday===r)?.contributionCount||0;
  const l=val?Math.min(4,Math.max(1,Math.ceil(4*val/max))):0;
  tile(38+c*22.7,91+r*19.5,17.1,p.scale[l],c*.025+r*.016);
 }
 t(38,249,data.contributions?data.contributions.totalContributions+' contributions in the last year':'Awaiting the first GitHub Actions data refresh',20,p.muted);
 for(let i=0;i<5;i++)tile(1102+i*28,232,21,p.scale[i],i*.1);
});
for (const [idx,proj] of conf.projects.entries()) {
 register('project-'+idx,630,196,proj.name+' project',({p,t,tile,rect})=>{
  const m=data.repositories.find(r=>r.name.toLowerCase()===proj.name.toLowerCase());
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    const active=(r===0||c===0||((r+c+idx)%3===0));
    tile(30+c*13,35+r*13,11,active?p.scale[4]:p.surface,(r+c)*.06);
  }
  t(112,61,proj.name,31);
  t(112,96,m?.language||'Project',21,p.muted);
  t(30,142,proj.desc,21);
  t(30,176,`stars ${m?.stars??'—'}    forks ${m?.forks??'—'}`,18,p.muted);
  t(598,176,'>',26,p.scale[4],'end');
 });
}
for (const [idx,link] of conf.links.entries()) {
 register('link-'+idx,300,100,link.name,({p,t,tile})=>{
  [[0,0],[1,0],[1,1]].forEach(([c,r])=>tile(24+c*13,34+r*13,11,p.scale[4],r*.2+c*.1));
  t(62,60,link.name,23);
  t(275,61,'>',24,p.muted,'end');
 });
}
register('footer',1280,80,'Ystreem — portfolio',({p,t,tile})=>{
 for(let i=0;i<5;i++)tile(32+i*24,29,19,p.scale[i],i*.12);
 t(175,48,conf.name+' / '+conf.location,22,p.muted);
 t(1248,48,'ystreem.online',22,p.ink,'end');
});
for(const theme of ['dark','light']){
 for(const spec of specs){
  await writeFile(join(cardsDir,`${spec.name}-${theme}.svg`),draw(theme,spec.w,spec.h,spec.label,spec.make));
 }
}
function pic(name,width,label){
 return `<picture><source media="(prefers-color-scheme: dark)" srcset="cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="cards/${name}-light.svg"><img src="cards/${name}-dark.svg" width="${width}" alt="${esc(label)}"></picture>`;
}
function img(name,width){const a=specs.find(s=>s.name===name);return pic(name,width,a.label);}
function row(body){return '<p align="center">'+body+'</p>\n\n';}
let readme=row(img('header','100%'))+row(img('about','100%'))+row(img('stack','100%'))+
 row(img('stats','49%')+' '+img('languages','49%'))+row(img('streak','100%'));
for(let i=0;i<conf.projects.length;i+=2)readme+=row(conf.projects.slice(i,i+2).map((p,j)=>`<a href="${esc(p.url)}">${img('project-'+(i+j),'49%')}</a>`).join(' '));
readme+=row(conf.links.map((p,i)=>`<a href="${esc(p.url)}">${img('link-'+i,'23%')}</a>`).join(' '));
readme+=row(`<a href="https://ystreem.online">${img('footer','100%')}</a>`);
await writeFile(join(root,'README.md'),readme);
await writeFile(join(dir,'layout.json'),JSON.stringify(specs.map(({name,w,h,label})=>({name,w,h,label})),null,2));
console.log('Rendered '+specs.length*2+' SVG cards and README.');
