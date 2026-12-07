let supabaseClient, session, user, transactions = [], goals = [], currentBudget = null, authMode = "login";
const $ = id => document.getElementById(id);
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN",{maximumFractionDigits:2});
const today = () => new Date().toISOString().slice(0,10);
const monthStart = () => today().slice(0,7) + "-01";
const palette = ["#3975e8","#25a77a","#efa64c","#9076dc","#e47c8c","#55b7c6","#8292a8","#c0a15b"];
const escapeHtml = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2400)}
function showMessage(msg,success=false){$("authMessage").textContent=msg;$("authMessage").className="message"+(success?" success":"")}
function setAuthMode(mode){
  authMode=mode;
  document.querySelectorAll(".auth-tab").forEach(b=>b.classList.toggle("active",b.dataset.auth===mode));
  $("nameWrap").classList.toggle("hidden",mode!=="signup");
  $("authTitle").textContent=mode==="signup"?"Create your personal account.":"Manage your money with clarity.";
  $("authSubtitle").textContent=mode==="signup"?"Create an account to keep your financial records private and synced.":"Sign in to access your personal financial workspace.";
  $("authSubmit").textContent=mode==="signup"?"Create account":"Log in";
  $("forgotPassword").classList.toggle("hidden",mode!=="login");
  $("authPassword").autocomplete=mode==="signup"?"new-password":"current-password";
  showMessage("");
}
document.querySelectorAll(".auth-tab").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.auth)));

async function boot(){
  try{
    const cfgRes=await fetch("/api/config",{cache:"no-store"});
    if(!cfgRes.ok)throw new Error("Server configuration unavailable.");
    const cfg=await cfgRes.json();
    if(!cfg.supabaseUrl||!cfg.supabaseAnonKey)throw new Error("Supabase configuration is incomplete.");
    supabaseClient=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    const {data,error}=await supabaseClient.auth.getSession();
    if(error)throw error;
    session=data.session;
    if(session){user=session.user;await enterApp()}else showAuth();
    supabaseClient.auth.onAuthStateChange(async(_event,newSession)=>{
      session=newSession;user=newSession?.user||null;
      if(user)await enterApp();else showAuth();
    });
  }catch(err){$("loadingScreen").innerHTML=`<strong>SmartPaisa AI</strong><span>${escapeHtml(err.message)} Check your hosting environment settings.</span>`}
}
function showAuth(){$("loadingScreen").classList.add("hidden");$("appShell").classList.add("hidden");$("authScreen").classList.remove("hidden");}
async function enterApp(){
  $("loadingScreen").classList.add("hidden");$("authScreen").classList.add("hidden");$("appShell").classList.remove("hidden");
  const email=user.email||"";
  const name=user.user_metadata?.full_name||email.split("@")[0]||"Account";
  $("profileName").textContent=name;$("profileEmail").textContent=email;
  const initials=name.split(/[ ._-]/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join("")||"SP";
  $("profileInitials").textContent=initials;$("topInitials").textContent=initials;
  await loadAll();
}
async function authSubmit(e){
  e.preventDefault();showMessage("");const email=$("authEmail").value.trim(),password=$("authPassword").value;
  $("authSubmit").disabled=true;
  try{
    if(authMode==="signup"){
      const fullName=$("fullName").value.trim();
      if(!fullName)throw new Error("Please enter your name.");
      const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{full_name:fullName}}});
      if(error)throw error;
      if(data.session){user=data.user;session=data.session;await enterApp()}
      else showMessage("Account created. Check your email to confirm your address, then log in.",true);
    }else{
      const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
      if(error)throw error;user=data.user;session=data.session;await enterApp();
    }
  }catch(err){showMessage(err.message||"Unable to continue. Please try again.")}
  finally{$("authSubmit").disabled=false}
}
$("authForm").addEventListener("submit",authSubmit);
$("forgotPassword").addEventListener("click",async()=>{
  const email=$("authEmail").value.trim();if(!email)return showMessage("Enter your email address first.");
  const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:location.origin});
  showMessage(error?error.message:"If an account exists for this address, a password-reset email has been sent.",!error);
});
$("logoutBtn").addEventListener("click",async()=>{await supabaseClient.auth.signOut();showAuth()});

async function dbQuery(promise){const {data,error}=await promise;if(error)throw error;return data}
async function loadAll(){
  try{
    const [tx,gs,bs]=await Promise.all([
      dbQuery(supabaseClient.from("transactions").select("*").order("transaction_date",{ascending:false}).limit(1000)),
      dbQuery(supabaseClient.from("saving_goals").select("*").order("created_at",{ascending:false})),
      dbQuery(supabaseClient.from("budgets").select("*").eq("month",monthStart()).maybeSingle())
    ]);
    transactions=tx||[];goals=gs||[];currentBudget=bs||null;renderAll();
  }catch(err){toast("Could not load account data: "+err.message)}
}
function totals(){
  const income=transactions.filter(t=>t.type==="income").reduce((a,t)=>a+Number(t.amount),0);
  const expense=transactions.filter(t=>t.type==="expense").reduce((a,t)=>a+Number(t.amount),0);
  return {income,expense,balance:income-expense,rate:income?Math.round((income-expense)/income*100):0};
}
function currentMonthExpenses(){
  return transactions.filter(t=>t.type==="expense"&&String(t.transaction_date).slice(0,7)===today().slice(0,7)).reduce((a,t)=>a+Number(t.amount),0);
}
function categories(){
  const map={};transactions.filter(t=>t.type==="expense").forEach(t=>map[t.category]=(map[t.category]||0)+Number(t.amount));
  return Object.entries(map).sort((a,b)=>b[1]-a[1]);
}
function renderAll(){renderDashboard();renderTransactions("recentTransactions",true);renderTransactions("allTransactions");renderBudget();renderGoals();renderSnapshot()}
function renderDashboard(){
  const t=totals();$("balanceValue").textContent=money(t.balance);$("incomeValue").textContent=money(t.income);$("expenseValue").textContent=money(t.expense);$("savingRate").textContent=t.rate+"%";$("donutTotal").textContent=money(t.expense);
  const cats=categories(),sum=cats.reduce((a,x)=>a+x[1],0);let angle=0;
  const stops=cats.map((x,i)=>{const s=angle;angle+=sum?x[1]/sum*100:0;return `${palette[i%palette.length]} ${s}% ${angle}%`});
  $("donut").style.background=cats.length?`conic-gradient(${stops.join(",")})`:"conic-gradient(#e9eef7 0 100%)";
  $("categoryLegend").innerHTML=cats.length?cats.slice(0,7).map((x,i)=>`<div class="legend-item"><span class="legend-dot" style="background:${palette[i%palette.length]}"></span>${escapeHtml(x[0])}<b>${money(x[1])}</b></div>`).join(""):'<p class="empty">No expenses recorded yet.</p>';
  const insights=[];
  if(!transactions.length)insights.push(["＋","Start with your first entry","Add income or expenses to see your financial overview."]);
  else{
    const top=cats[0];if(top)insights.push(["◉","Largest expense category",`${top[0]} is your highest recorded category at ${money(top[1])}.`]);
    insights.push(["↗","Your current balance",`Your recorded income minus expenses is ${money(t.balance)}.`]);
    insights.push(["◎","Build a clear habit","Review your entries regularly and set a realistic budget."]);
  }
  $("insights").innerHTML=insights.map(x=>`<div class="insight-row"><span class="insight-icon">${x[0]}</span><div><b>${x[1]}</b><p>${x[2]}</p></div></div>`).join("");
}
function txMarkup(t,withActions=false){
  const icon=t.type==="income"?"↙":({"Food":"♧","Transport":"↗","Education":"▤","Shopping":"◇","Bills":"▣","Health":"＋","Entertainment":"♫"}[t.category]||"•");
  return `<div class="transaction-row"><div class="tx-icon">${icon}</div><div class="tx-info"><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.category)} · ${escapeHtml(t.transaction_date)}</small></div><div class="tx-value ${t.type}">${t.type==="income"?"+":"−"}${money(t.amount)}</div>${withActions?`<div class="tx-actions"><button data-edit-tx="${t.id}">Edit</button><button data-delete-tx="${t.id}">Delete</button></div>`:""}</div>`;
}
function renderTransactions(target,recent=false){
  const el=$(target);if(!el)return;let list=[...transactions];
  if(target==="allTransactions"){
    const q=($("searchTransactions").value||"").toLowerCase(),f=$("filterType").value;
    list=list.filter(t=>(f==="all"||t.type===f)&&(`${t.title} ${t.category} ${t.notes||""}`.toLowerCase().includes(q)));
  }
  if(recent)list=list.slice(0,5);
  el.innerHTML=list.length?list.map(t=>txMarkup(t,!recent)).join(""):'<p class="empty">No transactions yet. Add your first entry to get started.</p>';
  el.querySelectorAll("[data-edit-tx]").forEach(b=>b.addEventListener("click",()=>editTransaction(b.dataset.editTx)));
  el.querySelectorAll("[data-delete-tx]").forEach(b=>b.addEventListener("click",()=>deleteTransaction(b.dataset.deleteTx)));
}
function renderBudget(){
  const spent=currentMonthExpenses(),limit=Number(currentBudget?.amount||0),pct=limit?Math.round(spent/limit*100):0,remaining=limit-spent;
  $("budgetMonthLabel").textContent=new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"});
  $("budgetSpent").textContent=money(spent);$("budgetLimit").textContent=limit?`of ${money(limit)}`:"No budget set";
  $("budgetBar").style.width=Math.min(100,pct)+"%";$("budgetBar").style.background=pct>100?"#d96767":"var(--blue)";
  $("budgetPercent").textContent=pct+"% used";$("budgetLeft").textContent=limit?(remaining>=0?money(remaining)+" left":money(-remaining)+" over"):"Set a budget";
  $("budgetAdvice").textContent=!limit?"Set a monthly budget to begin tracking your spending.":pct>100?"Recorded expenses are above your budget. Review your entries and adjust your plan.":pct>80?"You are approaching your budget limit. Check your remaining planned expenses.":"Your recorded expenses are within your current budget.";
  $("budgetInput").value=limit||"";
  $("budgetPageSpent").textContent=money(spent);$("budgetPageLimit").textContent=limit?`of ${money(limit)}`:"No monthly budget set";
  $("budgetPageBar").style.width=Math.min(100,pct)+"%";$("budgetPageAdvice").textContent=$("budgetAdvice").textContent;
}
function renderGoals(){
  $("goalsGrid").innerHTML=goals.length?goals.map(g=>{
    const pct=Math.min(100,Math.round(Number(g.current_amount)/Number(g.target_amount)*100));
    return `<article class="goal-card"><h3>${escapeHtml(g.name)}</h3><div class="goal-figures"><b>${money(g.current_amount)}</b><span>of ${money(g.target_amount)}</span></div><div class="progress"><span style="width:${pct}%"></span></div><div class="goal-meta"><span>${pct}% complete</span><span>${money(Math.max(0,g.target_amount-g.current_amount))} remaining</span></div><div class="goal-actions"><button data-edit-goal="${g.id}">Edit progress</button><button data-delete-goal="${g.id}">Delete</button></div></article>`;
  }).join(""):'<p class="empty">No saving goals yet. Create your first goal.</p>';
  $("goalsGrid").querySelectorAll("[data-edit-goal]").forEach(b=>b.addEventListener("click",()=>editGoal(b.dataset.editGoal)));
  $("goalsGrid").querySelectorAll("[data-delete-goal]").forEach(b=>b.addEventListener("click",()=>deleteGoal(b.dataset.deleteGoal)));
}
function renderSnapshot(){const t=totals();$("aiIncome").textContent=money(t.income);$("aiExpense").textContent=money(t.expense);$("aiBalance").textContent=money(t.balance)}
function showView(view){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+view));
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  const names={dashboard:"Dashboard",transactions:"Transactions",budgets:"Budgets",goals:"Saving goals",assistant:"AI assistant",learn:"Money basics"};
  $("currentPage").textContent=names[view]||"Dashboard";$("sidebar").classList.remove("open");
}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("searchTransactions").addEventListener("input",()=>renderTransactions("allTransactions"));
$("filterType").addEventListener("change",()=>renderTransactions("allTransactions"));

function openModal(id){$(id).classList.add("open")}
function closeModal(id){$(id).classList.remove("open")}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal-wrap").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("open")}));
function openTransactionForm(t=null){
  $("transactionForm").reset();$("transactionId").value=t?.id||"";
  $("transactionModalTitle").textContent=t?"Edit transaction":"Add transaction";
  $("transactionTitle").value=t?.title||"";$("transactionAmount").value=t?.amount||"";
  $("transactionCategory").value=t?.category||"Other";$("transactionDate").value=t?.transaction_date||today();
  $("transactionNotes").value=t?.notes||"";
  document.querySelector(`input[name="transactionType"][value="${t?.type||"expense"}"]`).checked=true;
  openModal("transactionModal");
}
$("quickAdd").addEventListener("click",()=>openTransactionForm());
$("addTransactionBtn").addEventListener("click",()=>openTransactionForm());
async function editTransaction(id){const t=transactions.find(x=>x.id===id);if(t)openTransactionForm(t)}
async function deleteTransaction(id){
  if(!confirm("Delete this transaction?"))return;
  const {error}=await supabaseClient.from("transactions").delete().eq("id",id);
  if(error)return toast(error.message);transactions=transactions.filter(t=>t.id!==id);renderAll();toast("Transaction deleted.");
}
$("transactionForm").addEventListener("submit",async e=>{
  e.preventDefault();const id=$("transactionId").value;
  const payload={user_id:user.id,title:$("transactionTitle").value.trim(),amount:Number($("transactionAmount").value),type:document.querySelector('input[name="transactionType"]:checked').value,category:$("transactionCategory").value,transaction_date:$("transactionDate").value,notes:$("transactionNotes").value.trim()||null};
  if(!payload.title||!Number.isFinite(payload.amount)||payload.amount<=0)return toast("Enter a valid title and amount.");
  const query=id?supabaseClient.from("transactions").update(payload).eq("id",id).select().single():supabaseClient.from("transactions").insert(payload).select().single();
  const {data,error}=await query;if(error)return toast(error.message);
  if(id)transactions=transactions.map(t=>t.id===id?data:t);else transactions.unshift(data);
  closeModal("transactionModal");renderAll();toast(id?"Transaction updated.":"Transaction saved.");
});

$("budgetForm").addEventListener("submit",async e=>{
  e.preventDefault();const amount=Number($("budgetInput").value);if(!Number.isFinite(amount)||amount<=0)return toast("Enter a valid budget amount.");
  const payload={user_id:user.id,month:monthStart(),amount};
  const query=currentBudget?supabaseClient.from("budgets").update({amount}).eq("id",currentBudget.id).select().single():supabaseClient.from("budgets").insert(payload).select().single();
  const {data,error}=await query;if(error)return toast(error.message);currentBudget=data;renderBudget();toast("Monthly budget saved.");
});

$("newGoalBtn").addEventListener("click",()=>openGoalForm());
function openGoalForm(g=null){
  $("goalForm").reset();$("goalId").value=g?.id||"";$("goalModalTitle").textContent=g?"Edit saving goal":"Create saving goal";
  $("goalName").value=g?.name||"";$("goalTarget").value=g?.target_amount||"";$("goalCurrent").value=g?.current_amount||0;$("goalDate").value=g?.target_date||"";openModal("goalModal");
}
function editGoal(id){const g=goals.find(x=>x.id===id);if(g)openGoalForm(g)}
async function deleteGoal(id){
  if(!confirm("Delete this saving goal?"))return;
  const {error}=await supabaseClient.from("saving_goals").delete().eq("id",id);if(error)return toast(error.message);
  goals=goals.filter(g=>g.id!==id);renderGoals();toast("Saving goal deleted.");
}
$("goalForm").addEventListener("submit",async e=>{
  e.preventDefault();const id=$("goalId").value,target=Number($("goalTarget").value),current=Number($("goalCurrent").value);
  if(target<=0||current<0||current>target)return toast("Saved amount must be between zero and the target.");
  const payload={user_id:user.id,name:$("goalName").value.trim(),target_amount:target,current_amount:current,target_date:$("goalDate").value||null};
  const query=id?supabaseClient.from("saving_goals").update(payload).eq("id",id).select().single():supabaseClient.from("saving_goals").insert(payload).select().single();
  const {data,error}=await query;if(error)return toast(error.message);
  if(id)goals=goals.map(g=>g.id===id?data:g);else goals.unshift(data);
  closeModal("goalModal");renderGoals();toast("Saving goal saved.");
});

function addChat(text,who){const div=document.createElement("div");div.className="bubble "+who;div.textContent=text;$("chatMessages").appendChild(div);$("chatMessages").scrollTop=$("chatMessages").scrollHeight}
async function askAI(message){
  if(!message.trim())return;addChat(message,"user");$("chatInput").value="";
  const wait=document.createElement("div");wait.className="bubble bot";wait.textContent="Preparing your answer…";$("chatMessages").appendChild(wait);
  try{
    const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${session.access_token}`},body:JSON.stringify({message})});
    const data=await response.json();wait.remove();if(!response.ok)throw new Error(data.error||"AI service unavailable.");addChat(data.reply,"bot");
  }catch(err){wait.remove();addChat(err.message,"bot")}
}
$("chatForm").addEventListener("submit",e=>{e.preventDefault();askAI($("chatInput").value)});
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>askAI(b.dataset.prompt)));
$("transactionDate").value=today();
boot();
