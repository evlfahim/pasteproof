fetch('/api/health').then(r=>r.json()).then(d=>{document.getElementById('status').textContent=`Core healthy: ${d.app}`;}).catch(()=>{document.getElementById('status').textContent='Core unreachable';});
async function refreshTasks(){const r=await fetch('/api/tasks');const list=await r.json();const dl=document.getElementById('task-list');dl.innerHTML=list.map(t=>`<option value="${t.name}">`).join('');}
refreshTasks();
document.getElementById('add-task').addEventListener('click',async()=>{const inp=document.getElementById('new-task');const res=await fetch('/api/tasks',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:inp.value})});const d=await res.json();if(res.ok){inp.value='';document.getElementById('task').value=d.name;refreshTasks();}else{alert(d.error);}});
const form=document.getElementById('tag-form');
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const out=document.getElementById('result');
  const res=await fetch('/api/tag',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content:document.getElementById('content').value,reason:document.getElementById('reason').value,taskId:document.getElementById('task').value||undefined})});
  const data=await res.json();
  out.textContent=res.ok?JSON.stringify(data,null,2):`Error: ${data.error}`;
});
