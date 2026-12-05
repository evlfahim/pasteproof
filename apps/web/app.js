fetch('/api/health').then(r=>r.json()).then(d=>{document.getElementById('status').textContent=`Core healthy: ${d.app}`;}).catch(()=>{document.getElementById('status').textContent='Core unreachable';});
const form=document.getElementById('tag-form');
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const out=document.getElementById('result');
  const res=await fetch('/api/tag',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content:document.getElementById('content').value,reason:document.getElementById('reason').value})});
  const data=await res.json();
  out.textContent=res.ok?JSON.stringify(data,null,2):`Error: ${data.error}`;
});
