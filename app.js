(() => {
"use strict";
const DB_KEY = "class-assistant-v1";
const initial = {students:[], transactions:[], notes:[], tasks:[]};
let state = loadState();
let currentView = "dashboard";
const $ = id => document.getElementById(id);
const faNum = n => new Intl.NumberFormat("fa-IR").format(Number(n)||0);
const today = () => new Intl.DateTimeFormat("fa-IR").format(new Date());
function loadState(){
  try{
    const raw = localStorage.getItem(DB_KEY);
    if(!raw) return structuredClone(initial);
    const parsed = JSON.parse(raw);
    return {
      students:Array.isArray(parsed.students)?parsed.students:[],
      transactions:Array.isArray(parsed.transactions)?parsed.transactions:[],
      notes:Array.isArray(parsed.notes)?parsed.notes:[],
      tasks:Array.isArray(parsed.tasks)?parsed.tasks:[]
    };
  }catch(e){ console.error("Load failed",e); return structuredClone(initial); }
}
function persist(){
  try{localStorage.setItem(DB_KEY,JSON.stringify(state)); updateSummary(); return true;}
  catch(e){toast("ذخیره‌سازی انجام نشد؛ فضای مرورگر را بررسی کن.");console.error(e);return false;}
}
function escapeHTML(value){
  return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function toast(message){
  const el=$("toast");el.textContent=message;el.classList.add("show");
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600);
}
function updateSummary(){
  const income=state.transactions.filter(x=>x.type==="income").reduce((s,x)=>s+Number(x.amount||0),0);
  const expense=state.transactions.filter(x=>x.type==="expense").reduce((s,x)=>s+Number(x.amount||0),0);
  $("studentCount").textContent=faNum(state.students.length);
  $("incomeTotal").textContent=faNum(income);
  $("expenseTotal").textContent=faNum(expense);
  $("balanceTotal").textContent=faNum(income-expense);
}
function setView(view){
  currentView=view;
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  render();
}
function render(){
  const v=$("view");
  if(currentView==="dashboard") v.innerHTML=dashboardHTML();
  if(currentView==="students") v.innerHTML=studentsHTML();
  if(currentView==="finance") v.innerHTML=financeHTML();
  if(currentView==="notes") v.innerHTML=notesHTML();
  if(currentView==="tasks") v.innerHTML=tasksHTML();
  bindViewEvents();
  updateSummary();
}
function dashboardHTML(){
 const recent=state.transactions.slice(-4).reverse();
 return `<div class="panel-head"><div><h2>نمای کلی</h2><p class="muted">امروز ${today()}</p></div><span class="badge">نسخه ۱٫۰</span></div>
 <p class="muted">به دستیار مدیریت کلاس خوش آمدید. از میان بخش‌های زیر شروع کنید.</p>
 <div class="quick-grid">
 <button class="quick" data-go="students"><h3>👥 دانش‌آموزان</h3><span class="muted">ثبت و نگهداری اطلاعات</span></button>
 <button class="quick" data-go="finance"><h3>💳 صندوق کلاس</h3><span class="muted">ثبت دریافت و پرداخت</span></button>
 <button class="quick" data-go="tasks"><h3>✓ وظایف</h3><span class="muted">پیگیری کارهای کلاس</span></button>
 </div>
 <h3 style="margin-top:22px">آخرین تراکنش‌ها</h3>
 <div class="list">${recent.length?recent.map(transactionItem).join(""):'<div class="empty">هنوز تراکنشی ثبت نشده است.</div>'}</div>`;
}
function studentsHTML(){
 return `<div class="panel-head"><h2>دانش‌آموزان</h2><button class="btn" id="toggleStudentForm">＋ افزودن</button></div>
 <form class="form" id="studentForm" hidden>
 <div class="grid-2">
 <div class="field"><label for="studentName">نام و نام خانوادگی *</label><input id="studentName" required maxlength="100"></div>
 <div class="field"><label for="studentPhone">شماره تماس والدین</label><input id="studentPhone" inputmode="tel" maxlength="30"></div>
 </div>
 <div class="field"><label for="studentDesc">توضیحات</label><textarea id="studentDesc" maxlength="1000"></textarea></div>
 <button class="btn" type="submit">ذخیره دانش‌آموز</button>
 </form>
 <div class="list">${state.students.length?state.students.map(s=>`<div class="item"><div class="item-main"><div class="item-title">${escapeHTML(s.name)}</div><div class="item-meta">${escapeHTML(s.phone||"شماره تماس ثبت نشده")}${s.desc?"\n"+escapeHTML(s.desc):""}</div></div><div class="item-actions"><button class="mini" data-delete="students" data-id="${s.id}">حذف</button></div></div>`).join(""):'<div class="empty">هنوز دانش‌آموزی ثبت نشده است.</div>'}</div>`;
}
function financeHTML(){
 return `<div class="panel-head"><h2>صندوق کلاس</h2><span class="badge">واحد: تومان</span></div>
 <form class="form" id="transactionForm">
 <div class="grid-2">
 <div class="field"><label for="txType">نوع تراکنش</label><select id="txType"><option value="income">دریافت</option><option value="expense">پرداخت</option></select></div>
 <div class="field"><label for="txAmount">مبلغ (تومان) *</label><input id="txAmount" type="number" min="1" step="1" required inputmode="numeric"></div>
 </div>
 <div class="field"><label for="txTitle">عنوان *</label><input id="txTitle" required maxlength="120" placeholder="مثلاً هزینه جشن یا کمک‌هزینه"></div>
 <div class="field"><label for="txDesc">توضیحات</label><textarea id="txDesc" maxlength="1000"></textarea></div>
 <button class="btn" type="submit">ثبت تراکنش</button>
 </form>
 <h3>سوابق تراکنش‌ها</h3>
 <div class="list">${state.transactions.length?state.transactions.slice().reverse().map(transactionItem).join(""):'<div class="empty">هنوز تراکنشی ثبت نشده است.</div>'}</div>`;
}
function transactionItem(t){
 const incoming=t.type==="income";
 return `<div class="item"><div class="item-main"><div class="item-title">${escapeHTML(t.title)}</div><div class="item-meta">${escapeHTML(t.date)}${t.desc?"\n"+escapeHTML(t.desc):""}</div></div><div class="item-actions"><strong class="${incoming?"money-in":"money-out"}">${incoming?"+":"−"}${faNum(t.amount)}</strong><button class="mini" data-delete="transactions" data-id="${t.id}">حذف</button></div></div>`;
}
function notesHTML(){
 return `<div class="panel-head"><h2>یادداشت‌ها</h2></div>
 <form class="form" id="noteForm"><div class="field"><label for="noteTitle">عنوان *</label><input id="noteTitle" required maxlength="120"></div><div class="field"><label for="noteBody">متن یادداشت</label><textarea id="noteBody" maxlength="3000"></textarea></div><button class="btn" type="submit">ثبت یادداشت</button></form>
 <div class="list">${state.notes.length?state.notes.slice().reverse().map(n=>`<div class="item"><div class="item-main"><div class="item-title">${escapeHTML(n.title)}</div><div class="item-meta">${escapeHTML(n.date)}\n${escapeHTML(n.body)}</div></div><div class="item-actions"><button class="mini" data-delete="notes" data-id="${n.id}">حذف</button></div></div>`).join(""):'<div class="empty">یادداشتی ثبت نشده است.</div>'}</div>`;
}
function tasksHTML(){
 return `<div class="panel-head"><h2>وظایف</h2></div>
 <form class="form" id="taskForm"><div class="field"><label for="taskTitle">عنوان وظیفه *</label><input id="taskTitle" required maxlength="160"></div><div class="field"><label for="taskDue">مهلت انجام</label><input id="taskDue" type="date"></div><button class="btn" type="submit">افزودن وظیفه</button></form>
 <div class="list">${state.tasks.length?state.tasks.slice().reverse().map(t=>`<div class="item"><div class="item-main"><div class="item-title">${t.done?"✓ ":""}${escapeHTML(t.title)}</div><div class="item-meta">${t.due?"مهلت: "+escapeHTML(t.due):"بدون مهلت"}</div></div><div class="item-actions"><button class="mini" data-toggle-task="${t.id}">${t.done?"بازگردانی":"انجام شد"}</button><button class="mini" data-delete="tasks" data-id="${t.id}">حذف</button></div></div>`).join(""):'<div class="empty">وظیفه‌ای ثبت نشده است.</div>'}</div>`;
}
function bindViewEvents(){
 $("view").querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.go)));
 const toggle=$("toggleStudentForm");
 if(toggle) toggle.addEventListener("click",()=>{$("studentForm").hidden=!$("studentForm").hidden;});
 const sf=$("studentForm");
 if(sf) sf.addEventListener("submit",e=>{
  e.preventDefault();const name=$("studentName").value.trim();if(!name)return;
  state.students.push({id:makeId(),name,phone:$("studentPhone").value.trim(),desc:$("studentDesc").value.trim()});
  if(persist()){render();toast("دانش‌آموز ثبت شد.");}
 });
 const tf=$("transactionForm");
 if(tf) tf.addEventListener("submit",e=>{
  e.preventDefault();const amount=Number($("txAmount").value);const title=$("txTitle").value.trim();
  if(!title||!Number.isSafeInteger(amount)||amount<=0){toast("عنوان و مبلغ معتبر وارد کن.");return;}
  state.transactions.push({id:makeId(),type:$("txType").value,amount,title,desc:$("txDesc").value.trim(),date:today()});
  if(persist()){render();toast("تراکنش ثبت شد.");}
 });
 const nf=$("noteForm");
 if(nf) nf.addEventListener("submit",e=>{
  e.preventDefault();const title=$("noteTitle").value.trim();if(!title)return;
  state.notes.push({id:makeId(),title,body:$("noteBody").value.trim(),date:today()});
  if(persist()){render();toast("یادداشت ثبت شد.");}
 });
 const taskf=$("taskForm");
 if(taskf) taskf.addEventListener("submit",e=>{
  e.preventDefault();const title=$("taskTitle").value.trim();if(!title)return;
  state.tasks.push({id:makeId(),title,due:$("taskDue").value,done:false});
  if(persist()){render();toast("وظیفه اضافه شد.");}
 });
 $("view").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>{
  const key=b.dataset.delete,id=b.dataset.id;
  if(!confirm("این مورد حذف شود؟"))return;
  state[key]=state[key].filter(x=>String(x.id)!==String(id));
  if(persist()){render();toast("مورد حذف شد.");}
 }));
 $("view").querySelectorAll("[data-toggle-task]").forEach(b=>b.addEventListener("click",()=>{
  const t=state.tasks.find(x=>String(x.id)===b.dataset.toggleTask);if(!t)return;
  t.done=!t.done;if(persist())render();
 }));
}
function makeId(){return Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);}
function exportBackup(){
 const payload={app:"Class Assistant",version:1,exportedAt:new Date().toISOString(),data:state};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob);const a=document.createElement("a");
 a.href=url;a.download="class-assistant-backup-"+new Date().toISOString().slice(0,10)+".json";
 document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
 toast("فایل پشتیبان آماده شد.");
}
function restoreBackup(file){
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const obj=JSON.parse(reader.result);const d=obj.data||obj;
   if(!d||!Array.isArray(d.students)||!Array.isArray(d.transactions)||!Array.isArray(d.notes)||!Array.isArray(d.tasks))throw new Error("invalid");
   if(!confirm("بازیابی، اطلاعات فعلی این مرورگر را با اطلاعات فایل جایگزین می‌کند. ادامه می‌دهی؟"))return;
   state={students:d.students,transactions:d.transactions,notes:d.notes,tasks:d.tasks};
   if(persist()){render();toast("پشتیبان بازیابی شد.");}
  }catch(e){toast("فایل پشتیبان معتبر نیست.");}
 };
 reader.readAsText(file);
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
$("backupBtn").addEventListener("click",()=>{
 const choice=confirm("برای ساخت پشتیبان OK را بزن؛ برای بازیابی فایل Cancel را بزن.");
 if(choice) exportBackup(); else $("restoreInput").click();
});
$("restoreInput").addEventListener("change",e=>{const f=e.target.files[0];if(f)restoreBackup(f);e.target.value="";});
updateSummary();render();
if("serviceWorker" in navigator && location.protocol.startsWith("http")){
 window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("SW registration failed",err)));
}
})();