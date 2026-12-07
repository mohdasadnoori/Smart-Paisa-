const KEY = "smartpaisa_v1";
const COLORS = ["#3975e8","#25a77a","#efa64c","#9076dc","#e47c8c","#55b7c6","#8292a8","#c0a15b"];
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN",{maximumFractionDigits:2});
const today = () => new Date().toISOString().slice(0,10);
const monthKey = d => String(d || "").slice(0,7);
const seed = {
  budget: 10000,
  transactions: [
    {id:1,title:"Monthly allowance",amount:8000,type:"income",category:"Other",date:today()},
    {id:2,title:"Groceries",amount:1250,type:"expense",category:"Food",date:today()},
    {id:3,title:"Bus pass",amount:450,type:"expense",category:"Transport",date:today()},
    {id:4,title:"Study materials",amount:700,type:"expense",category:"Education",date:today()},
    {id:5,title:"Freelance design",amount:1500,type:"income",category:"Other",date:today()},
    {id:6,title:"Mobile recharge",amount:299,type:"expense",category:"Bills",date:today()}
  ],
  goals:[{id:101,name:"New bicycle",target:6000,saved:1800},{id:102,name:"Learning course",target:3000,saved:900}]
};
let state = loadState();
function loadState(){try{const v=JSON.parse(localStorage.getItem(KEY));return v&&Array.isArray(v.transactions)?v:structuredClone(seed)}catch{return structuredClone(seed)}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function totals(){
  const income=state.transactions.filter(t=>t.type==="income").reduce((a,t)=>a+Number(t.amount),0);
  const expense=state.transactions.filter(t=>t.type==="expense").reduce((a,t)=>a+Number(t.amount),0);
  return {income,expense,balance:income-expense,rate:income?Math.round((income-expense)/income*100):0};
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
function showView(view){
  document.querySelectorAll(".page-view").forEach(x=>x.classList.toggle("active",x.id==="view-"+view));
  document.querySelectorAll(".nav-link[data-view]").forEach(x=>x.classList.toggle("active",x.dataset.view===view));
  const names={dashboard:"Dashboard",transactions:"Transactions",budgets:"Budgets",goals:"Saving goals",assistant:"AI assistant",learn:"Money basics"};
  document.getElementById("crumbCurrent").textContent=names[view]||"Dashboard";
  document.getElementById("sidebar").classList.remove("open");
  if(view==="assistant")renderSnapshot();
}
function categoryTotals(){
  const out={};state.transactions.filter(t=>t.type==="expense").forEach(t=>out[t.category]=(out[t.category]||0)+Number(t.amount));
  return Object.entries(out).sort((a,b)=>b[1]-a[1]);
}
function renderDashboard(){
  const t=totals();
  document.getElementById("balanceValue").textContent=money(t.balance);
  document.getElementById("incomeValue").textContent=money(t.income);
  document.getElementById("expenseValue").textContent=money(t.expense);
  document.getElementById("savingRate").textContent=t.rate+"%";
  document.getElementById("donutTotal").textContent=money(t.expense);
  const cats=categoryTotals(), sum=cats.reduce((a,x)=>a+x[1],0);
  let angle=0;const stops=cats.map((x,i)=>{const start=angle;angle+=sum?x[1]/sum*100:0;return `${COLORS[i%COLORS.length]} ${start}% ${angle}%`});
  document.getElementById("donut").style.background=cats.length?`conic-gradient(${stops.join(",")})`:"conic-gradient(#e9eef7 0 100%)";
  document.getElementById("categoryLegend").innerHTML=cats.length?cats.slice(0,5).map((x,i)=>`<div class="legend-item"><span class="legend-dot" style="background:${COLORS[i%COLORS.length]}"></span>${esc(x[0])}<b>${money(x[1])}</b></div>`).join(""):'<div class="empty-note">Add expenses to see your breakdown.</div>';
  renderBudget();
  renderTransactions("recentTransactions",true);
  renderInsights();
  renderSnapshot();
}
function renderBudget(){
  const spent=state.transactions.filter(t=>t.type==="expense"&&monthKey(t.date)===monthKey(today())).reduce((a,t)=>a+Number(t.amount),0);
  const limit=Number(state.budget||0), pct=limit?Math.round(spent/limit*100):0, remaining=limit-spent;
  document.getElementById("budgetSpent").textContent=money(spent);
  document.getElementById("budgetLimitText").textContent="of "+money(limit);
  document.getElementById("budgetProgress").style.width=Math.min(100,pct)+"%";
  document.getElementById("budgetProgress").style.background=pct>100?"#e36c6c":"#3975e8";
  document.getElementById("budgetUsed").textContent=pct+"% used";
  document.getElementById("budgetRemaining").textContent=remaining>=0?money(remaining)+" left":money(Math.abs(remaining))+" over";
  document.getElementById("budgetInsight").textContent=pct>100?"Your recorded spending is above this month's budget. Review categories and adjust your plan.":pct>80?"You're getting close to your budget limit. Check your remaining plans.":"Your recorded spending is within your current budget.";
  document.getElementById("budgetInput").value=limit;
  document.getElementById("budgetPageSpent").textContent=money(spent);
  document.getElementById("budgetPageLimit").textContent="of "+money(limit);
  document.getElementById("budgetPageProgress").style.width=Math.min(100,pct)+"%";
  document.getElementById("budgetPageMessage").textContent=pct>100?"You are above your planned limit. Consider reviewing your spending.":`${pct}% of your monthly budget has been used.`;
}
function txRow(t){
  const icon=t.type==="income"?"↙":({"Food":"♧","Transport":"↗","Education":"▤","Shopping":"◇","Bills":"▣","Health":"＋","Entertainment":"♫"}[t.category]||"•");
  return `<div class="transaction-row"><div class="tx-icon">${icon}</div><div class="tx-main"><strong>${esc(t.title)}</strong><small>${esc(t.category)} · ${esc(t.date)}</small></div><div class="tx-amount ${t.type}">${t.type==="income"?"+":"−"}${money(t.amount)}</div></div>`;
}
function renderTransactions(target,recent=false){
  const el=document.getElementById(target);if(!el)return;
  let list=[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
  if(target==="allTransactions"){
    const q=(document.getElementById("transactionSearch")?.value||"").toLowerCase();
    const f=document.getElementById("typeFilter")?.value||"all";
    list=list.filter(t=>(f==="all"||t.type===f)&&(`${t.title} ${t.category}`.toLowerCase().includes(q)));
  }
  if(recent)list=list.slice(0,5);
  el.innerHTML=list.length?list.map(txRow).join():'<div class="empty-state">No transactions yet. Add your first entry to get started.</div>';
}
function renderInsights(){
  const t=totals(),cats=categoryTotals(),top=cats[0];
  const items=[];
  if(t.income===0)items.push(["＋","Add your income","Record money received to get a more useful overview."]);
  else items.push(["↗","Your savings snapshot",`Your recorded balance is ${money(t.balance)}. This is income minus expenses entered here.`]);
  if(top)items.push(["◉","Largest expense category",`${top[0]} is your highest recorded expense category at ${money(top[1])}.`]);
  if(t.rate<0)items.push(["!","Expenses exceed income","Your recorded expenses are higher than income. Review the entries and your budget."]);
  else if(t.rate>=20)items.push(["✦","Positive balance","Your current recorded savings rate is ${t.rate}%. Keep reviewing your plan regularly."]);
  else items.push(["◎","Try a small goal","Choose a realistic amount to set aside regularly, when essentials are covered."]);
  document.getElementById("insightsList").innerHTML=items.slice(0,3).map(x=>`<div class="insight-item"><span class="insight-icon">${x[0]}</span><div><strong>${x[1]}</strong><p>${x[2]}</p></div></div>`).join("");
}
function renderSnapshot(){const t=totals();["aiIncome","aiExpense","aiBalance"].forEach((id,i)=>document.getElementById(id).textContent=money([t.income,t.expense,t.balance][i]));}
function renderAll(){
  renderDashboard();renderTransactions("allTransactions");renderGoals();
}
function openModal(id){document.getElementById(id).classList.add("open")}
function closeModal(id){document.getElementById(id).classList.remove("open")}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("quickAdd").addEventListener("click",()=>openModal("transactionModal"));
document.getElementById("addTransactionPage").addEventListener("click",()=>openModal("transactionModal"));
document.getElementById("addGoal").addEventListener("click",()=>openModal("goalModal"));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("open")}));
document.getElementById("entryDate").value=today();
document.getElementById("transactionForm").addEventListener("submit",e=>{
  e.preventDefault();
  const amount=Number(document.getElementById("entryAmount").value);
  if(!Number.isFinite(amount)||amount<=0)return toast("Enter a valid amount.");
  state.transactions.push({id:Date.now(),title:document.getElementById("entryTitle").value.trim(),amount,type:document.querySelector('input[name="entryType"]:checked').value,category:document.getElementById("entryCategory").value,date:document.getElementById("entryDate").value});
  save();e.target.reset();document.getElementById("entryDate").value=today();closeModal("transactionModal");renderAll();toast("Transaction added.");
});
document.getElementById("budgetForm").addEventListener("submit",e=>{
  e.preventDefault();const n=Number(document.getElementById("budgetInput").value);if(n<=0)return toast("Enter a valid budget.");
  state.budget=n;save();renderAll();toast("Monthly budget updated.");
});
document.getElementById("transactionSearch").addEventListener("input",()=>renderTransactions("allTransactions"));
document.getElementById("typeFilter").addEventListener("change",()=>renderTransactions("allTransactions"));
function renderGoals(){
  const el=document.getElementById("goalsGrid");
  el.innerHTML=state.goals.length?state.goals.map(g=>{
    const pct=Math.min(100,Math.round(g.saved/g.target*100));
    return `<article class="goal-card"><h3>${esc(g.name)}</h3><div class="goal-figures"><strong>${money(g.saved)}</strong><span>of ${money(g.target)}</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div class="goal-foot"><span>${pct}% complete</span><span>${money(Math.max(0,g.target-g.saved))} to go</span></div><div class="goal-actions"><button class="small-btn" data-add-saving="${g.id}">＋ Add saving</button><button class="small-btn" data-delete-goal="${g.id}">Delete</button></div></article>`;
  }).join(""):'<div class="panel empty-state">No goals yet. Create a saving goal to get started.</div>';
  el.querySelectorAll("[data-add-saving]").forEach(b=>b.addEventListener("click",()=>addGoalSaving(Number(b.dataset.addSaving))));
  el.querySelectorAll("[data-delete-goal]").forEach(b=>b.addEventListener("click",()=>{state.goals=state.goals.filter(g=>g.id!==Number(b.dataset.deleteGoal));save();renderGoals();toast("Goal removed.")}));
}
function addGoalSaving(id){
  const g=state.goals.find(x=>x.id===id);if(!g)return;
  const raw=prompt(`How much would you like to add to "${g.name}"? (₹)`);
  if(raw===null)return;const n=Number(raw);if(!Number.isFinite(n)||n<=0)return toast("Enter a valid amount.");
  g.saved=Math.min(g.target,g.saved+n);save();renderGoals();toast("Goal progress updated.");
}
document.getElementById("goalForm").addEventListener("submit",e=>{
  e.preventDefault();const target=Number(document.getElementById("goalTarget").value),saved=Number(document.getElementById("goalSaved").value);
  if(target<=0||saved<0)return toast("Check the amounts.");
  state.goals.push({id:Date.now(),name:document.getElementById("goalName").value.trim(),target,saved:Math.min(saved,target)});
  save();e.target.reset();closeModal("goalModal");renderGoals();toast("Saving goal created.");
});
function addMessage(text,who){const box=document.getElementById("chatMessages"),div=document.createElement("div");div.className="chat-bubble "+(who==="user"?"user-bubble":"bot-bubble");div.textContent=text;box.appendChild(div);box.scrollTop=box.scrollHeight;}
async function askAssistant(message){
  if(!message.trim())return;
  addMessage(message,"user");
  const input=document.getElementById("chatInput");input.value="";
  const wait=document.createElement("div");wait.className="chat-bubble bot-bubble";wait.textContent="Thinking…";document.getElementById("chatMessages").appendChild(wait);
  const t=totals(),summary={income:t.income,expense:t.expense,balance:t.balance,savingsRate:t.rate,categories:Object.fromEntries(categoryTotals())};
  try{
    const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,summary})});
    const data=await response.json();wait.remove();addMessage(data.reply||"I couldn't prepare a response just now. Please try again.", "bot");
    if(data.mode==="offline")toast("Offline assistant mode");
  }catch{
    wait.remove();addMessage("I can still help with a simple budgeting tip: record your income and expenses regularly, then review the categories before making a spending plan.","bot");
  }
}
document.getElementById("chatForm").addEventListener("submit",e=>{e.preventDefault();askAssistant(document.getElementById("chatInput").value)});
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>askAssistant(b.dataset.prompt)));
renderAll();
