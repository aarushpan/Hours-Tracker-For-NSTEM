const LS_KEY = 'stems_hours_entries_v1'

const $ = id => document.getElementById(id)

let entries = []
let editId = null

function load(){
  try{ entries = JSON.parse(localStorage.getItem(LS_KEY) || '[]') }catch(e){ entries = [] }
}

function save(){ localStorage.setItem(LS_KEY, JSON.stringify(entries)) }

function formatDateIso(d){ if(!d) return '' ; const dt=new Date(d); return dt.toLocaleDateString() }

function render(){
  const tbody = document.querySelector('#entries-table tbody')
  tbody.innerHTML = ''
  let total = 0
  entries.sort((a,b)=> (b.date||'').localeCompare(a.date||''))
  for(const e of entries){
    const tr = document.createElement('tr')
    tr.innerHTML = `
      <td>${formatDateIso(e.date)}</td>
      <td>${escapeHtml(e.activity)}</td>
      <td>${Number(e.hours).toFixed(2)}</td>
      <td>${escapeHtml(e.notes||'')}</td>
      <td>
        <button class="btn-inline" data-action="edit" data-id="${e.id}">Edit</button>
        <button class="btn-inline btn-danger" data-action="delete" data-id="${e.id}">Delete</button>
      </td>`
    tbody.appendChild(tr)
    total += Number(e.hours||0)
  }
  $('total-hours').textContent = total.toFixed(2)
}

function escapeHtml(s){ return String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') }

function addEntry(obj){
  obj.id = Date.now().toString()
  entries.push(obj)
  save(); render();
}

function updateEntry(id, data){
  const i = entries.findIndex(x=>x.id===id)
  if(i>-1){ entries[i] = {...entries[i], ...data}; save(); render() }
}

function deleteEntry(id){ entries = entries.filter(x=>x.id!==id); save(); render() }

function clearAll(){ entries = []; save(); render() }

function toCSV(){
  const rows = [['Date','Activity','Hours','Notes']]
  for(const e of entries){ rows.push([e.date||'', e.activity||'', e.hours||'', (e.notes||'')]) }
  return rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')
}

function download(filename, text){
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text],{type:'text/csv'}))
  a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
}

document.addEventListener('DOMContentLoaded', ()=>{
  load(); render();

  const form = $('entry-form')
  form.addEventListener('submit', e=>{
    e.preventDefault()
    const date = $('date').value
    const activity = $('activity').value.trim()
    const hours = parseFloat($('hours').value) || 0
    const notes = $('notes').value.trim()
    if(!activity || hours<=0){ alert('Please provide activity and hours (>0)'); return }
    if(editId){ updateEntry(editId, {date, activity, hours, notes}); finishEdit(); }
    else addEntry({date, activity, hours, notes})
    form.reset()
  })

  document.querySelector('#entries-table').addEventListener('click', e=>{
    const btn = e.target.closest('button')
    if(!btn) return
    const action = btn.dataset.action
    const id = btn.dataset.id
    if(action==='delete'){ if(confirm('Delete this entry?')) deleteEntry(id) }
    if(action==='edit'){ startEdit(id) }
  })

  $('export-csv').addEventListener('click', ()=>{
    const csv = toCSV(); download('stem-hours.csv', csv)
  })

  $('clear-all').addEventListener('click', ()=>{ if(confirm('Clear all entries?')){ clearAll() } })

  $('cancel-edit').addEventListener('click', ()=> finishEdit())
})

function startEdit(id){
  const e = entries.find(x=>x.id===id); if(!e) return
  editId = id
  $('date').value = e.date||''
  $('activity').value = e.activity||''
  $('hours').value = e.hours||''
  $('notes').value = e.notes||''
  $('save-btn').textContent = 'Save'
  $('cancel-edit').classList.remove('hidden')
}

function finishEdit(){ editId = null; $('entry-form').reset(); $('save-btn').textContent = 'Add'; $('cancel-edit').classList.add('hidden') }
