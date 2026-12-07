let sb, session, user, profile=null, authMode='login';
const $=id=>document.getElementById(id);
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const expenseKeys=['Grocery','Bills','Entertainment','Fuel','Kids','Family','Education','Healthcare','Other'];
const safeNumber=v=>{const n=Number(v||0);return Number.isFinite(n)&&n>=0?n:0};
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)}
function authMessage(message,success=false){$('authMessage').textContent=message;$('authMessage').classList.toggle('success',success)}
function setMode(mode){authMode=mode;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));$('nameField').classList.toggle('hidden',mode!=='signup');$('authHeading').textContent=mode==='signup'?'Create your personal account.':'Your money, clearly organised.';$('authSub').textContent=mode==='signup'?'Register to securely save your monthly finance details.':'Log in to view your personal monthly finances.';$('authButton').textContent=mode==='signup'?'Create account':'Log in';$('forgot').classList.toggle('hidden',mode!=='login');$('password').autocomplete=mode==='signup'?'new-password':'current-password';authMessage('')}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
function showAuth(){$('loading').classList.add('hidden');$('app').classList.add('hidden');$('authScreen').classList.remove('hidden')}
function showApp(){$('loading').classList.add('hidden');$('authScreen').classList.add('hidden');$('app').classList.remove('hidden')}
async function boot(){try{const r=await fetch('/api/config',{cache:'no-store'});const cfg=await r.json();if(!r.ok)throw new Error(cfg.error||'Server settings unavailable.');sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});const {data,error}=await sb.auth.getSession();if(error)throw error;session=data.session;user=session?.user||null;if(user)await enterApp();else showAuth();sb.auth.onAuthStateChange((_event,newSession)=>{session=newSession;user=newSession?.user||null;if(user)setTimeout(()=>enterApp(),0);else showAuth()})}catch(e){$('loading').innerHTML='<b>SmartPaisa</b><span>'+escapeHtml(e.message)+'</span>'}}
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function enterApp(){showApp();$('logout').disabled=true;try{const {data,error}=await sb.from('finance_profiles').select('*').eq('user_id',user.id).maybeSingle();if(error)throw error;profile=data;if(profile)showDashboard();else openSetup(null)}catch(e){toast('Could not load your finance profile: '+e.message);openSetup(null)}finally{$('logout').disabled=false}}
$('authForm').addEventListener('submit',async e=>{e.preventDefault();$('authButton').disabled=true;authMessage('');try{const email=$('email').value.trim(),password=$('password').value;if(authMode==='signup'){const fullName=$('fullName').value.trim();if(!fullName)throw new Error('Please enter your name.');const {data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:fullName}}});if(error)throw error;if(data.session){session=data.session;user=data.user;await enterApp()}else authMessage('Registration successful. Please verify your email, then log in to complete your finance profile.',true)}else{const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;session=data.session;user=data.user;await enterApp()}}catch(e){authMessage(e.message||'Unable to continue.')}finally{$('authButton').disabled=false}});
$('forgot').addEventListener('click',async()=>{const email=$('email').value.trim();if(!email)return authMessage('Enter your email address first.');const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin});authMessage(error?error.message:'If this account exists, a password-reset email has been sent.',!error)});
$('logout').addEventListener('click',async()=>{await sb.auth.signOut();profile=null;showAuth()});
function openSetup(existing){showApp();$('dashboard').classList.add('hidden');$('setupScreen').classList.remove('hidden');$('profileName').value=existing?.full_name||user.user_metadata?.full_name||user.email?.split('@')[0]||'';$('salary').value=existing?.monthly_salary??'';document.querySelectorAll('[data-expense]').forEach(input=>input.value=existing?.monthly_expenses?.[input.dataset.expense]??0);$('saveFinance').textContent=existing?'Save changes and return to dashboard':'Save and open my dashboard';updateFormTotal();window.scrollTo({top:0,behavior:'smooth'})}
function collectExpenses(){const obj={};document.querySelectorAll('[data-expense]').forEach(input=>obj[input.dataset.expense]=safeNumber(input.value));return obj}
function updateFormTotal(){const total=Object.values(collectExpenses()).reduce((a,b)=>a+b,0);$('formExpenseTotal').textContent=money(total)}
document.querySelectorAll('[data-expense]').forEach(input=>input.addEventListener('input',updateFormTotal));
$('financeForm').addEventListener('submit',async e=>{e.preventDefault();const salary=safeNumber($('salary').value);if(!$('profileName').value.trim())return toast('Please enter your name.');if(salary<=0)return toast('Enter a monthly salary greater than zero.');const payload={user_id:user.id,full_name:$('profileName').value.trim(),monthly_salary:salary,monthly_expenses:collectExpenses(),updated_at:new Date().toISOString()};$('saveFinance').disabled=true;try{const {data,error}=await sb.from('finance_profiles').upsert(payload,{onConflict:'user_id'}).select().single();if(error)throw error;profile=data;showDashboard();toast('Your monthly finance details have been saved.')}catch(err){toast('Could not save: '+err.message)}finally{$('saveFinance').disabled=false}});
$('editFinance').addEventListener('click',()=>openSetup(profile));
function getSuggestions(savings){if(savings<5000)return [
['Start a small reserve','Keep building a basic buffer for essential unexpected costs before planning optional purchases.'],
['Review recurring bills','Check subscriptions, mobile plans and household bills for services you no longer need.'],
['Plan next month first','Set aside money for groceries, school or work needs and upcoming bills.'],
['Create a specific goal','Choose one useful goal, such as books, repairs or a family requirement.'],
['Avoid rushing decisions','Let the amount accumulate; do not borrow or take risks just to grow it quickly.']];
if(savings<10000)return [
['Build an emergency reserve','Keep this amount available for essential, unexpected family expenses.'],
['Prepare for upcoming bills','Set aside money for school fees, utilities, annual renewals or repairs.'],
['Invest in learning','Consider books, a useful course or skills that support education and work.'],
['Save toward a planned purchase','Create a separate target for an appliance, device or household need.'],
['Keep a little flexible','Leave some amount uncommitted so a surprise expense does not disturb the budget.']];
if(savings<25000)return [
['Strengthen your emergency fund','Build a reserve gradually for essential costs and unexpected events.'],
['Plan education and skill costs','Allocate part toward books, training or a recognised learning programme.'],
['Handle pending essential needs','Consider household repairs, health check-ups or important replacements.'],
['Set a family goal','Save toward a planned family expense instead of spending the full surplus.'],
['Explore safe savings options','With a parent/guardian or qualified adviser, compare regulated bank savings options and their terms.']];
if(savings<50000)return [
['Build a stronger safety buffer','Keep enough accessible savings for essential expenses and unexpected events.'],
['Plan a larger family expense','Set a target for education, home maintenance or another known responsibility.'],
['Upgrade useful skills','Consider a carefully researched course or certification with clear value.'],
['Review regulated savings choices','Ask a qualified professional or trusted adult about bank savings options, access and charges.'],
['Divide the surplus by goals','Keep separate amounts for emergencies, near-term needs and longer-term goals.']];
if(savings<100000)return [
['Secure your emergency reserve','Work toward a reserve that reflects several months of essential household expenses.'],
['Plan major upcoming costs','Set aside funds for education, repairs, healthcare or other known responsibilities.'],
['Compare regulated savings options','Discuss deposits and other regulated options with a qualified adviser; check risk, access and terms.'],
['Invest in education or skills','Consider learning that supports future study, work or family goals.'],
['Create a written savings plan','Divide the amount across short-term needs, emergency savings and longer-term goals.']];
return [
['Protect your emergency reserve','Keep an appropriate accessible buffer for essential expenses before making other plans.'],
['Map long-term family goals','Plan education, housing, healthcare and other major needs with realistic timelines.'],
['Get qualified financial guidance','A qualified adviser can explain regulated options, risks, tax implications and suitability.'],
['Compare regulated savings choices','Review fees, access, terms and risks with a trusted adult or qualified professional.'],
['Avoid putting everything in one place','Think about different time horizons and keep near-term money accessible.']];}
function renderSuggestions(savings){$('suggestions').innerHTML=getSuggestions(savings).map((x,i)=>`<div class="suggestion"><span class="num">${i+1}</span><div><b>${escapeHtml(x[0])}</b><p>${escapeHtml(x[1])}</p></div></div>`).join('')}
function showDashboard(){if(!profile)return openSetup(null);$('setupScreen').classList.add('hidden');$('dashboard').classList.remove('hidden');const salary=Number(profile.monthly_salary||0),expenses=profile.monthly_expenses||{},total=expenseKeys.reduce((sum,k)=>sum+safeNumber(expenses[k]),0),remaining=salary-total;const name=profile.full_name||'there';$('welcomeName').textContent=name;$('dashSalary').textContent=money(salary);$('dashExpenses').textContent=money(total);$('dashSavings').textContent=money(remaining);$('savingsBig').textContent=money(remaining);$('savingsCaption').textContent=remaining>=0?`${Math.round(salary?remaining/salary*100:0)}% of your entered monthly salary remains after these expenses.`:'Your entered expenses are higher than your monthly salary. Review the amounts and prioritise essential costs.';$('savingsBar').style.width=Math.max(0,Math.min(100,salary?remaining/salary*100:0))+'%';$('expenseList').innerHTML=expenseKeys.filter(k=>safeNumber(expenses[k])>0).map(k=>{const value=safeNumber(expenses[k]),pct=total?value/total*100:0;return `<div class="expense-row"><span class="cat">${escapeHtml(k)}</span><div class="bar"><span style="width:${pct}%"></span></div><b>${money(value)}</b></div>`}).join('')||'<p class="no-expenses">No monthly expenses entered yet.</p>';renderSuggestions(remaining)}
boot();
