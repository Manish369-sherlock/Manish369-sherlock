import fs from 'node:fs'
const u='Manish369-sherlock',api='https://api.github.com/',login='users/'+u
async function get(p){
const res=await fetch(p.startsWith('https')?p:api+p,{headers:process.env.GITHUB_TOKEN&&!p.startsWith('https')?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{}})
if(!res.ok)throw Error(p+' '+res.status)
return p.startsWith('https')?res.text():res.json()
}
const {created_at,public_repos,followers}=await get(login)
const repos=await get(login+'/repos?per_page=100')
if(repos.length!==public_repos)throw Error('Repository list incomplete')
const stars=repos.reduce((n,r)=>n+r.stargazers_count,0)
const languages={}
for(const r of repos){
const bytes=await get('repos/'+r.full_name+'/languages')
for(const [k,v] of Object.entries(bytes))languages[k]=(languages[k]||0)+v
}
const counts=[]
for(const p of ['commits?q=author:','issues?q=type:pr+author:','issues?q=type:issue+author:']){
const data=await get('search/'+p+u+'+is:public&per_page=1')
if(data.incomplete_results)throw Error('Incomplete search')
counts.push(data.total_count)
}
let days={}
const now=new Date().toISOString().slice(0,10)
for(let y=+created_at.slice(0,4);y<=+now.slice(0,4);y++){
const page=await get('https://github.com/'+login+'/contributions?from='+y+'-01-01&to='+y+'-12-31')
const tips=new Map([...page.matchAll(/for="(contribution-day-component-[^"]+)"[^>]*>(No|[\d,]+) contributions? on /g)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]))
let n=0
for(const [,date,id] of page.matchAll(/data-date="([\d-]+)" id="(contribution-day-component-[^"]+)"/g)){
if(!date.startsWith(String(y))||date>now)continue
if(!tips.has(id))throw Error('Missing tooltip '+date)
days[date]=tips.get(id)
n++
}
console.log(y,n,tips.size)
}
const save=(name,w,h,s,bg=true)=>fs.writeFileSync(new URL('../assets/'+name+'.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, sans-serif" fill="#f3efff">${bg?`<rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="13" fill="#171626" stroke="#393451"/>`:''}${s}</svg>`)
const pink='#ffaccb',violet='#c5a5ff',muted='#c7c3da'
const t=(x,y,s,size=15,c=muted,align='start',weight=400)=>`<text x="${x}" y="${y}" text-anchor="${align}" font-size="${size}" font-weight="${weight}" fill="${c}">${s}</text>`
const list=Object.entries(days).sort(([a],[b])=>a.localeCompare(b))
if(!days.hasOwnProperty(now)||list.some(([date],i)=>Date.parse(date)!==Date.parse(list[0][0])+86400000*i))throw Error('Incomplete calendar')
let total=0,longest=0,current=0
for(const [,n] of list){total+=n;current=n?current+1:0;longest=Math.max(longest,current)}
console.log({total,longest,current})
for(const [key,title,num,w,col] of [['repos','Public repos',public_repos,125,violet],['followers','Followers',followers,110,pink]]){
save(key,w,25,`<rect width="${w}" height="25" rx="5" fill="#262339"/><path fill="${col}" d="M${w-34} 0h29q5 0 5 5v15q0 5-5 5h-29z"/>`+t((w-34)/2,17,title,13,'white','middle')+t(w-17,17,num,13,'#171626','middle',700),false)
}
save('stats',390,210,t(22,34,'GitHub stats',20,violet,'start',700)+['Stars received','Public commits','Pull requests','Issues opened','Total contributions'].map((label,i)=>t(23,69+i*29,label,16)+t(365,69+i*29,[stars,...counts,total][i],17,i===4?pink:'#ffffff','end',700)).join(''))
const sum=Object.values(languages).reduce((a,b)=>a+b,0)
const top=Object.entries(languages).sort((a,b)=>b[1]-a[1]).slice(0,5)
top.push(['Other',sum-top.reduce((n,e)=>n+e[1],0)])
let x=22
save('languages',390,210,t(22,34,'Languages by code size',20,violet,'start',700)+top.map(([name,n],i)=>{
if(!/^[\w .+#-]+$/.test(name))throw Error('Invalid name')
const w=n/sum*346,c=['#b698fc','#ff9aba','#87c9fa','#ffc184','#82ddc2','#746d98'][i],left=23+177*(i%2),y=108+33*Math.floor(i/2)
const s=`<rect x="${x}" y="56" width="${w}" height="12" fill="${c}"/><circle cx="${left+4}" cy="${y-5}" r="5" fill="${c}"/>`+t(left+16,y,name,14)+t(left+162,y,(100*n/sum).toFixed(1)+'%',14,'white','end')
x+=w
return s
}).join(''))
save('streak',522,108,[['Contributions',total],['Current streak',current],['Longest streak',longest]].map(([label,n],i)=>t(i*174+87,47,n+(i?(n===1?' day':' days'):''),27,i===1?pink:violet,'middle',700)+t(i*174+87,78,label,16,muted,'middle')).join('')+'<path stroke="#413c58" d="M174 24v60M348 24v60"/>')
let last=list.slice(-364),cells='',month=-1
last.forEach(([date,n],i)=>{
const x=25+Math.floor(i/7)*15,y=71+i%7*15,c=['#302c45','#705299','#a477df','#ed95c3','#ffd2ad'][n===0?0:n===1?1:n<=3?2:n<=6?3:4]
cells+=`<rect x="${x}" y="${y}" width="12" height="12" rx="3" fill="${c}"><title>${date} · ${n}</title></rect>`
let m=+date.slice(5,7)
if(i%7===0&&m!==month){if(i>=7&&i<351)cells+=t(x,59,'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m-1],14);month=m}
})
save('calendar',828,197,t(25,30,last.reduce((a,b)=>a+b[1],0)+' contributions in 52 weeks',18,violet,'start',700)+t(801,30,'Through '+now,15,muted,'end')+cells)

