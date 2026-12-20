import {readFile,writeFile,rename} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url));
const conf=JSON.parse(await readFile(join(dir,'config.json'),'utf8'));
const token=process.env.GITHUB_TOKEN;
if(!token)throw new Error('Set GITHUB_TOKEN locally or run the GitHub workflow. No token is stored.');
const query=`query Profile($user:String!,$after:String,$from:DateTime!,$to:DateTime!){user(login:$user){repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100,after:$after,isFork:false){totalCount pageInfo{hasNextPage endCursor}nodes{name url stargazerCount forkCount primaryLanguage{name} languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}} contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{contributionDays{weekday date contributionCount}}}}}}`;
const end=new Date(),start=new Date(end.valueOf()-364*86400000);
const from=start.toISOString(),to=end.toISOString();
let cursor=null, all=[],contributions=null;
do {
 const res=await fetch('https://api.github.com/graphql',{method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json','User-Agent':'ystreem-profile-cards'},body:JSON.stringify({query,variables:{user:conf.username,after:cursor,from,to}})});
 if(!res.ok)throw new Error('GitHub API returned '+res.status);
 const j=await res.json();
 if(j.errors||!j.data?.user) throw new Error(JSON.stringify(j.errors||'User not available'));
 const {repositories,contributionsCollection}=j.data.user;
 all.push(...repositories.nodes);
 contributions=contributionsCollection.contributionCalendar;
 cursor=repositories.pageInfo.hasNextPage?repositories.pageInfo.endCursor:null;
}while(cursor);
const langs={};
for(const repo of all)for(const edge of repo.languages.edges)langs[edge.node.name]=(langs[edge.node.name]||0)+edge.size;
const data={
 generated:end.toISOString().slice(0,10),source:'GitHub GraphQL public repository and contribution data',
 repoCount:all.length,stars:all.reduce((s,r)=>s+r.stargazerCount,0),forks:all.reduce((s,r)=>s+r.forkCount,0),
 repositories:all.map(r=>({name:r.name,url:r.url,stars:r.stargazerCount,forks:r.forkCount,language:r.primaryLanguage?.name||null})),
 languageMode:'Repository language bytes',languages:Object.entries(langs).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count),
 contributions
};
const tmp=join(dir,'data.json.tmp');
await writeFile(tmp,JSON.stringify(data,null,2));await rename(tmp,join(dir,'data.json'));
console.log('Fetched '+all.length+' public, non-fork repositories.');
