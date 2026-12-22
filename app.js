let products=[],cart=[],category='',size='',entry='',paying=false,history=[],typing=false,picked=-1,transactions=JSON.parse(localStorage.getItem('dic_sales')||'[]');
const $=q=>document.querySelector(q);
const peso=n=>'₱'+Number(n||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
const save=()=>localStorage.setItem('dic_sales',JSON.stringify(transactions));
const day=d=>new Date(d).toLocaleDateString('en-CA');
const total=()=>cart.reduce((a,x)=>a+x.price*x.qty,0);
let timer;function toast(m){$('#toast').textContent=m;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3500)}
function render(){
const cats=[...new Set(products.map(p=>p.category))];
$('#cats').innerHTML=cats.map(c=>`<button data-cat="${c}" class="${c===category?'on':''}">${c}</button>`).join('')+'<button data-menu style="flex:.4" aria-label="Reports and backup">☰</button>';
const sizes=[...new Set(products.filter(p=>p.category===category).flatMap(p=>Object.keys(p.sizes)))];
if(sizes.length===1)size=sizes[0];
$('#sizes').innerHTML=paying?['Exact',1000,500,100,50,20].map(v=>`<button data-cash="${v}">${v}</button>`).join(''):sizes.map(k=>`<button data-size="${k}" class="${k===size?'on':''}">${k}</button>`).join('');
$('#products').innerHTML=products.map((p,i)=>p.category===category?`<button data-p="${i}" ${size&&p.sizes[size]==null?'disabled':''}>${p.name}${size&&p.sizes[size]!=null?'<br><small>₱'+p.sizes[size]+'</small>':''}</button>`:'').join('');
$('#cart').innerHTML=cart.map((x,i)=>`<button data-line="${i}" class="${i===picked?'on':''}"><span>${x.qty} × ${x.name} (${x.size})</span><span>${peso(x.price*x.qty)}</span></button>`).join('')||'<p>No items yet. Tap a size, then a product.</p>';
$('#pos').dataset.c=cats.indexOf(category);
const t=total();
$('#total').textContent=peso(t);
$('#info').innerHTML=paying?`<b>Cash: ${entry?peso(entry):'type amount'}</b><b>Change: ${peso(Math.max(0,entry-t))}</b>`:`<span>${entry?'Quantity: '+entry:picked>=0?'✕ removes selected item':''}</span><span>Total</span>`;
}
$('#pad').innerHTML=['1','2','3','4','5','6','7','8','9','x','0','ok'].map(k=>`<button data-k="${k}" aria-label="${k==='x'?'Cancel':k==='ok'?'Confirm':k}">${k==='x'?'✕':k==='ok'?'✓':k}</button>`).join('');
function press(k){
if(k==='x'){if(paying){typing=false;if(history.length)entry=history.pop();else paying=false;return}if(entry)entry='';else if(cart.length){cart.splice(picked>=0?picked:cart.length-1,1);picked=-1}return}
if(k!=='ok'){if(paying&&!typing){if(k==='0')return;history.push(entry);entry='';typing=true}if(entry.length<(paying?7:3)&&(entry||k!=='0'))entry+=k;return}
if(!cart.length)return toast('Add an item first.');
if(!paying){paying=true;entry='';history=[];typing=false;picked=-1;return}
const t=total(),cash=+entry;
if(cash<t)return toast('Cash is less than the total.');
transactions.push({id:Date.now(),date:new Date().toISOString(),items:cart.map(x=>({...x})),total:t,cash,change:cash-t});save();
cart=[];entry='';paying=false;history=[];toast('Sale saved. Change: '+peso(cash-t))}
$('#pos').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if('menu' in d){renderReport();return $('#menu').showModal()}
if(d.k)press(d.k);
else if(d.cat){category=d.cat;size=''}
else if(d.cash){history.push(entry);typing=false;if(d.cash==='Exact'){entry=String(total());toast('Exact amount received.')}else entry=String((+entry||0)+ +d.cash)}
else if(paying)return toast('Press ✕ to go back to the order.');
else if(d.size){size=d.size}
else if(d.line){picked=picked===+d.line?-1:+d.line}
else if(d.p){if(!size)return toast('Pick a size first.');
const p=products[+d.p];cart.push({name:p.name,category:p.category,size,price:p.sizes[size],qty:+entry||1});entry='';picked=-1}
render()};
fetch('./products.json').then(r=>r.json()).then(data=>{products=data;category=data[0]?.category||'';render()}).catch(()=>toast('Product list could not load. Open the app once while online.'));
$('#reportDate').value=day(Date.now());
function daily(){let d=document.querySelector('#reportDate').value;return transactions.filter(t=>day(t.date)===d)}
function renderReport(){let ts=daily(),sum=ts.reduce((a,t)=>a+t.total,0),qty=ts.reduce((a,t)=>a+t.items.reduce((n,x)=>n+x.qty,0),0);document.querySelector('#report').innerHTML=`<p>Sales: <b>${peso(sum)}</b></p><p>Transactions: <b>${ts.length}</b></p><p>Items sold: <b>${qty}</b></p>`+ts.map(t=>`<div class="line"><span>${new Date(t.date).toLocaleTimeString()} · ${t.items.map(x=>x.name+' '+x.size+' ×'+x.qty).join(', ')}</span><b>${peso(t.total)}</b></div>`).join('')}
document.querySelector('#reportDate').onchange=renderReport;
function download(name,content,type){let a=document.createElement('a'),u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
document.querySelector('#exportBackup').onclick=()=>download('dic-pos-backup.json',JSON.stringify(transactions,null,2),'application/json');
document.querySelector('#restore').onchange=async e=>{try{let data=JSON.parse(await e.target.files[0].text());if(!Array.isArray(data))throw 0;transactions=data;save();alert('Backup restored.')}catch{alert('Invalid backup file.')}};
document.querySelector('#csv').onclick=()=>{let rows=[['Date','Transaction ID','Category','Product','Size','Quantity','Unit Price','Line Total','Transaction Total']];daily().forEach(t=>t.items.forEach(x=>rows.push([t.date,t.id,x.category,x.name,x.size,x.qty,x.price,x.price*x.qty,t.total])));download('dic-pos-sales.csv',rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n'),'text/csv')};
document.querySelector('#clear').onclick=()=>{if(confirm('Permanently clear all locally saved sales?')){transactions=[];save();renderReport()}};
render();if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));
