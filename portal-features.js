(function(){
'use strict';
if(!window.firebase||!window.firebaseConfig)return;
const db=firebase.firestore();
const auth=firebase.auth();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const defaultRules='Money Mart Digital के नियम एवं शर्तें\n\n1. Admin प्लेटफॉर्म, फीस, कमीशन और सुरक्षा नियमों का प्रबंधन करेगा।\n2. Agent का काम वास्तविक बाजार विकास, दुकानदार/Worker onboarding, दुकान प्रचार और वास्तविक बिक्री/सेवा को बढ़ावा देना है। केवल नए Agent जोड़ने या Joining Fee से कमीशन नहीं मिलेगा।\n3. Shopkeeper अपनी दुकान, Product Catalogue, फोटो, कीमत और उपलब्धता की सही जानकारी रखेगा। ग्राहक का भुगतान सीधे Shopkeeper को होगा।\n4. Worker को वास्तविक और पूरा किए गए काम के आधार पर भुगतान/कमाई मिलेगी।\n5. Agent और Worker की Joining Fee Admin द्वारा तय होगी और भुगतान की जाँच के बाद अकाउंट Active होगा। Shopkeeper के लिए फिलहाल कोई Joining Fee या UTR शर्त नहीं है; रजिस्ट्रेशन के बाद Shopkeeper अकाउंट सक्रिय होगा।\n6. कमीशन दर Admin तय करेगा। सिस्टम पात्र बिक्री/काम पर कमीशन की गणना करेगा और भुगतान Admin की मंजूरी से होगा।\n7. WhatsApp पर Order Confirmation/Receipt भेजने के लिए Shopkeeper ग्राहक से संपर्क करेगा। SMS और Customer Order Tracking फिलहाल उपलब्ध नहीं हैं।\n8. गलत जानकारी, धोखाधड़ी, ग्राहक डेटा का दुरुपयोग या नियमों का उल्लंघन होने पर जाँच के बाद अकाउंट निलंबित किया जा सकता है।\n9. ग्राहक/सदस्य की निजी जानकारी सुरक्षित रखी जाएगी और केवल अधिकृत कार्य के लिए उपयोग होगी।\n10. Refund और Order Cancellation Shopkeeper संभालेगा। शिकायत के लिए Admin से संपर्क किया जा सकता है।\n11. सभी पक्ष लागू कानून, टैक्स और व्यावसायिक अनुपालन की जिम्मेदारी स्वयं समझें और पूरा करें।';
function injectHome(){
 const contact=document.getElementById('contact');if(!contact)return;
 if(!document.getElementById('mmd-login-shortcuts')){
  const sec=document.createElement('section');sec.id='mmd-login-shortcuts';sec.className='section';
  sec.innerHTML='<div class="wrap"><h2>Login / Dashboard</h2><p class="hint">अपने काम के अनुसार पोर्टल चुनें।</p><div class="mmd-links"><a href="admin.html">Admin Login</a><a href="agent.html">Agent Login</a><a href="shopkeeper.html">Shopkeeper Login</a><a href="member.html">Member Login</a><a href="worker.html">Worker Login</a><a href="market.html">Customer / Shop Market</a></div></div>';
  contact.parentNode.insertBefore(sec,contact);
  const style=document.createElement('style');style.textContent='#mmd-login-shortcuts .mmd-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px}#mmd-login-shortcuts a{display:block;text-align:center;padding:16px 10px;border-radius:12px;color:#fff;font-weight:700;background:#254b87}#mmd-login-shortcuts a:nth-child(2){background:#16805d}#mmd-login-shortcuts a:nth-child(3){background:#d97706;color:#1c2434}#mmd-login-shortcuts a:nth-child(4){background:#7048a8}#mmd-login-shortcuts a:nth-child(5){background:#c2415d}#mmd-login-shortcuts a:nth-child(6){background:#176b78}';document.head.appendChild(style);
 }
 if(!document.getElementById('mmd-rules')){
  const sec=document.createElement('section');sec.id='mmd-rules';sec.className='section soft';
  sec.innerHTML='<div class="wrap"><h2>नियम एवं शर्तें (Rules &amp; Regulations)</h2><div id="mmd-rules-text" style="white-space:pre-line;background:#fff;border:1px solid #e5e9f0;border-radius:14px;padding:18px">नियम लोड हो रहे हैं…</div></div>';
  contact.parentNode.insertBefore(sec,contact);
 }
 db.collection('publicContent').doc('rules').get().then(s=>{const el=document.getElementById('mmd-rules-text');if(el)el.textContent=s.exists&&s.data().text?s.data().text:defaultRules}).catch(()=>{const el=document.getElementById('mmd-rules-text');if(el)el.textContent=defaultRules});
}
function injectAdmin(){
 const dash=document.getElementById('dash');if(!dash||document.getElementById('mmd-admin-tools'))return;
 const box=document.createElement('section');box.id='mmd-admin-tools';box.className='panel';
 box.innerHTML='<h2>Money Mart Digital – Business Controls</h2><p class="muted">Joining Fee, Commission, Sales और Rules का Admin नियंत्रण।</p><form id="mmd-rates"><h3>Joining Fee (₹)</h3><div class="grid"><div><label>Agent Fee</label><input id="mmd-agent-fee" type="number" min="0"></div><div><label>Worker Fee</label><input id="mmd-worker-fee" type="number" min="0"></div></div><h3>Commission Rate (%)</h3><div class="grid"><div><label>Agent – Shop Onboarding</label><input id="mmd-agent-onboard" type="number" min="0" max="100" step=".01"></div><div><label>Agent – Promotion / Sales</label><input id="mmd-agent-sales" type="number" min="0" max="100" step=".01"></div><div><label>Shopkeeper – Sales</label><input id="mmd-shop-sales" type="number" min="0" max="100" step=".01"></div><div><label>Shopkeeper – Customer Inquiry</label><input id="mmd-shop-inquiry" type="number" min="0" max="100" step=".01"></div><div><label>Member – Verified Purchase</label><input id="mmd-member-purchase" type="number" min="0" max="100" step=".01"></div><div><label>Worker – Completed Work</label><input id="mmd-worker-work" type="number" min="0" max="100" step=".01"></div></div><button type="submit">Fee और Commission सेव करें</button><p id="mmd-rates-msg" class="msg hidden"></p></form><hr><h3>Shopkeeper Website Monthly Charge और Payment Details</h3><p class="muted">यह मासिक शुल्क और भुगतान पाने की UPI / बैंक जानकारी सार्वजनिक भुगतान पेज पर दिखेगी। बैंक/UPI भुगतान को Admin बैंक स्टेटमेंट से जाँचकर ही Verified करे।</p><form id="mmd-payment-settings"><div class="grid"><div><label>Shopkeeper Website Monthly Charge (₹)</label><input id="mmd-monthly-fee" type="number" min="0" max="100000" step="1" required></div><div><label>Google Pay / UPI ID</label><input id="mmd-pay-upi" type="text" placeholder="name@bank" required></div><div><label>UPI पर नाम</label><input id="mmd-pay-name" type="text" placeholder="Money Mart Digital"></div><div><label>Bank Account Holder</label><input id="mmd-bank-holder" type="text"></div><div><label>Bank Name</label><input id="mmd-bank-name" type="text"></div><div><label>Account Number</label><input id="mmd-bank-account" type="text" inputmode="numeric"></div><div><label>IFSC Code</label><input id="mmd-bank-ifsc" type="text"></div><div><label>Branch</label><input id="mmd-bank-branch" type="text"></div></div><button type="submit">Monthly Charge और Payment Details सेव करें</button><p id="mmd-payment-msg" class="msg hidden"></p></form><hr><h3>Rules &amp; Regulations अपडेट करें</h3><textarea id="mmd-rules-edit" rows="12" style="width:100%;padding:12px;border:1px solid #ccd3df;border-radius:9px;font:inherit"></textarea><button id="mmd-rules-save" type="button">Rules सेव करें</button><p id="mmd-rules-msg" class="msg hidden"></p><hr><h3>Agent Directory &amp; Referral Members</h3><div id="mmd-agents">लोड हो रहा है…</div><hr><h3>Joining Fee Verification</h3><div id="mmd-joining-approvals">लोड हो रहा है…</div><hr><h3>Agent के वास्तविक काम का Commission</h3><form id="mmd-agent-commission"><label>Agent UID</label><input id="mmd-agent-uid" required><label>काम का प्रकार</label><select id="mmd-agent-reason"><option>Shopkeeper Onboarding</option><option>Shop Promotion</option><option>Verified Product / Service Sale</option><option>अन्य वास्तविक काम</option></select><label>Commission Amount (₹)</label><input id="mmd-agent-amount" type="number" min="0.01" step="0.01" required><button type="submit">Pending Commission जोड़ें</button></form><p id="mmd-agent-commission-msg" class="msg hidden"></p><div id="mmd-agent-work-commissions">लोड हो रहा है…</div><hr><h3>Worker Completed Work &amp; Commission</h3><div id="mmd-worker-earnings">लोड हो रहा है…</div><hr><h3>Sales और Commission Report</h3><div id="mmd-sales-report">लोड हो रहा है…</div>';

 const controlsBody=document.createElement('div');controlsBody.id='mmd-controls-body';
 const controlsToggle=document.createElement('button');controlsToggle.type='button';controlsToggle.id='mmd-controls-toggle';controlsToggle.className='form-toggle';controlsToggle.textContent='⚙️ सभी Business Controls खोलें';controlsToggle.setAttribute('aria-expanded','false');
 while(box.children.length>2)controlsBody.appendChild(box.children[2]);
 controlsBody.hidden=true;box.appendChild(controlsToggle);box.appendChild(controlsBody);
 controlsToggle.addEventListener('click',()=>{const opening=controlsBody.hidden;controlsBody.hidden=!opening;controlsToggle.setAttribute('aria-expanded',String(opening));controlsToggle.textContent=opening?'⚙️ Business Controls बंद करें':'⚙️ सभी Business Controls खोलें';if(opening)box.scrollIntoView({behavior:'smooth',block:'start'});});
 dash.appendChild(box);
 const ids=['mmd-agent-fee','mmd-worker-fee','mmd-agent-onboard','mmd-agent-sales','mmd-shop-sales','mmd-shop-inquiry','mmd-member-purchase','mmd-worker-work'];
 const fields=['agentFee','workerFee','agentOnboardingRate','agentSalesRate','shopkeeperSalesRate','shopkeeperInquiryRate','memberPurchaseRate','workerWorkRate'];
 const say=(id,t)=>{const e=document.getElementById(id);e.textContent=t;e.classList.remove('hidden')};
 async function loadSettings(){
  try{const s=await db.collection('platformSettings').doc('main').get(),v=s.exists?s.data():{};
   ids.forEach((id,i)=>document.getElementById(id).value=Number(v[fields[i]]??0));
   const pay=await db.collection('publicContent').doc('paymentSettings').get(),pv=pay.exists?pay.data():{};
   document.getElementById('mmd-monthly-fee').value=Number(pv.shopkeeperMonthlyFee??999);
   document.getElementById('mmd-pay-upi').value=pv.upiId||'mohammedsuhel669-1@oksbi';
   document.getElementById('mmd-pay-name').value=pv.payeeName||'Money Mart Digital';
   document.getElementById('mmd-bank-holder').value=pv.accountHolder||'';
   document.getElementById('mmd-bank-name').value=pv.bankName||'';
   document.getElementById('mmd-bank-account').value=pv.accountNumber||'';
   document.getElementById('mmd-bank-ifsc').value=pv.ifsc||'';
   document.getElementById('mmd-bank-branch').value=pv.branch||'';
   const r=await db.collection('publicContent').doc('rules').get();document.getElementById('mmd-rules-edit').value=r.exists&&r.data().text?r.data().text:defaultRules;
  }catch(e){say('mmd-rates-msg','Settings लोड नहीं हुए: '+e.message)}
 }
 document.getElementById('mmd-rates').onsubmit=async e=>{e.preventDefault();const data={updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:auth.currentUser.uid};ids.forEach((id,i)=>{const n=Number(document.getElementById(id).value);if(!Number.isFinite(n)||n<0||n>100000)throw new Error('Fee/Rate की वैल्यू जाँचें।');data[fields[i]]=n});try{await db.collection('platformSettings').doc('main').set(data,{merge:true});say('mmd-rates-msg','Fee और Commission दरें सेव हो गईं।')}catch(err){say('mmd-rates-msg','सेव नहीं हुआ: '+err.message)}};
 document.getElementById('mmd-payment-settings').onsubmit=async e=>{e.preventDefault();try{const data={shopkeeperMonthlyFee:Number(document.getElementById('mmd-monthly-fee').value),upiId:document.getElementById('mmd-pay-upi').value.trim(),payeeName:document.getElementById('mmd-pay-name').value.trim()||'Money Mart Digital',accountHolder:document.getElementById('mmd-bank-holder').value.trim(),bankName:document.getElementById('mmd-bank-name').value.trim(),accountNumber:document.getElementById('mmd-bank-account').value.trim(),ifsc:document.getElementById('mmd-bank-ifsc').value.trim().toUpperCase(),branch:document.getElementById('mmd-bank-branch').value.trim(),updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:auth.currentUser.uid};if(!Number.isFinite(data.shopkeeperMonthlyFee)||data.shopkeeperMonthlyFee<0||data.shopkeeperMonthlyFee>100000)throw new Error('मासिक शुल्क 0 से 100000 के बीच रखें।');if(!/^[\w.\-]{2,256}@[\w.\-]{2,64}$/.test(data.upiId))throw new Error('सही UPI ID लिखें।');if(data.accountNumber&&!/^\d{6,20}$/.test(data.accountNumber))throw new Error('Bank Account Number 6 से 20 अंकों में लिखें।');if(data.ifsc&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(data.ifsc))throw new Error('सही IFSC Code लिखें।');await db.collection('publicContent').doc('paymentSettings').set(data,{merge:true});say('mmd-payment-msg','Monthly Charge और Payment Details सेव हो गईं। अब सार्वजनिक वेबसाइट पर नई जानकारी दिखेगी।');}catch(err){say('mmd-payment-msg','सेव नहीं हुआ: '+err.message)}};
 document.getElementById('mmd-rules-save').onclick=async()=>{try{const text=document.getElementById('mmd-rules-edit').value.trim();if(!text)throw new Error('Rules खाली नहीं रख सकते।');await db.collection('publicContent').doc('rules').set({text,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:auth.currentUser.uid},{merge:true});say('mmd-rules-msg','Rules अपडेट हो गए।')}catch(e){say('mmd-rules-msg','अपडेट नहीं हुआ: '+e.message)}};
 async function loadSales(){
  const out=document.getElementById('mmd-sales-report');try{const snap=await db.collection('orders').orderBy('createdAt','desc').limit(200).get();if(snap.empty){out.textContent='अभी कोई बिक्री / Order नहीं है।';return}let total=0;out.innerHTML='';snap.forEach(doc=>{const o=doc.data();total+=Number(o.total||0);const el=document.createElement('div');el.className='item';el.innerHTML='<b>'+esc(o.customerName||'ग्राहक')+'</b> · '+esc(o.phone||'')+'<br>दुकान: '+esc(o.shopName||o.shopId||'')+' · बिक्री: '+money(o.total)+'<br><span class="muted">Shopkeeper Commission: '+money(o.shopkeeperCommission||0)+' · Agent Commission: '+money(o.agentCommission||0)+' · भुगतान: '+esc(o.paymentMethod||'Direct to Shopkeeper')+'</span><br><span class="muted">Shopkeeper Commission: '+money(o.shopkeeperCommission||0)+' · स्थिति: '+esc(o.commissionPayoutStatus||'pending')+'</span><br><label>Commission Payout Status</label><select><option value="pending">Pending</option><option value="approved">Approved</option><option value="paid">Paid</option></select><button type="button">Status सेव करें</button>';const sel=el.querySelector('select');sel.value=o.commissionPayoutStatus||'pending';el.querySelector('button').onclick=async()=>{try{const batch=db.batch();batch.update(doc.ref,{commissionPayoutStatus:sel.value,commissionReviewedBy:auth.currentUser.uid,commissionReviewedAt:firebase.firestore.FieldValue.serverTimestamp()});if(o.agentUid){const cr=db.collection('commissions').doc(doc.id+'_agent');batch.set(cr,{referrerUid:o.agentUid,orderId:doc.id,type:'agent_sale',amount:Number(o.agentCommission||0),rate:Number(o.agentCommissionRate||0),purchaseAmount:Number(o.total||0),status:sel.value,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true})}await batch.commit();say('mmd-rates-msg','Commission status अपडेट हो गया।')}catch(e){say('mmd-rates-msg','Status अपडेट नहीं हुआ: '+e.message)}};out.appendChild(el)});const sum=document.createElement('p');sum.innerHTML='<b>कुल दर्ज बिक्री: '+money(total)+'</b>';out.prepend(sum)}catch(e){out.textContent='Sales Report लोड नहीं हुई: '+e.message}}


 async function loadAgents(){
  const out=document.getElementById('mmd-agents');
  try{
   const snap=await db.collection('users').where('role','==','agent').limit(300).get();
   if(snap.empty){out.textContent='अभी कोई Agent नहीं है।';return}
   out.innerHTML='';
   snap.forEach(doc=>{
    const x=doc.data(),el=document.createElement('div');el.className='item';
    el.innerHTML='<b>'+esc(x.name||'Agent')+'</b> · '+esc(x.phone||'')+' · '+esc(x.email||'')+'<br>Referral ID: '+esc(x.referralId||'')+' · स्थिति: '+(x.active?'Active':'Pending')+'<br><button type="button">इस Agent के Referral Members देखें</button><div class="muted"></div>';
    el.querySelector('button').onclick=async()=>{const area=el.querySelector('.muted');area.textContent='लोड हो रहे हैं…';try{const ms=await db.collection('users').where('referredByAgentUid','==',doc.id).limit(300).get();area.textContent=ms.empty?'कोई Member नहीं।':ms.docs.map(m=>{const v=m.data();return (v.name||'Member')+' · '+(v.phone||'')+' · '+(v.email||'')}).join(' | ')}catch(e){area.textContent='सूची नहीं खुली: '+e.message}};
    out.appendChild(el);
   });
  }catch(e){out.textContent='Agent सूची लोड नहीं हुई: '+e.message}
 }


 document.getElementById('mmd-agent-commission').onsubmit=async e=>{
  e.preventDefault();
  try{
   const uid=document.getElementById('mmd-agent-uid').value.trim(),amount=Number(document.getElementById('mmd-agent-amount').value),reason=document.getElementById('mmd-agent-reason').value;
   const agent=await db.collection('users').doc(uid).get();if(!agent.exists||agent.data().role!=='agent')throw new Error('Agent UID नहीं मिला।');
   if(!Number.isFinite(amount)||amount<=0)throw new Error('सही Commission Amount भरें।');
   await db.collection('commissions').add({type:'agent_work',referrerUid:uid,agentUid:uid,reason,amount,status:'pending',createdAt:firebase.firestore.FieldValue.serverTimestamp(),createdBy:auth.currentUser.uid});
   const m=document.getElementById('mmd-agent-commission-msg');m.textContent='Agent का वास्तविक काम वाला Commission Pending में सेव हो गया।';m.classList.remove('hidden');e.target.reset();loadAgentWorkCommissions();
  }catch(err){const m=document.getElementById('mmd-agent-commission-msg');m.textContent='सेव नहीं हुआ: '+err.message;m.classList.remove('hidden')}
 };
 async function loadAgentWorkCommissions(){
  const out=document.getElementById('mmd-agent-work-commissions');try{const snap=await db.collection('commissions').where('type','==','agent_work').limit(300).get();if(snap.empty){out.textContent='अभी कोई Agent work commission नहीं है।';return}out.innerHTML='';snap.forEach(doc=>{const x=doc.data(),el=document.createElement('div');el.className='item';el.innerHTML='<b>'+esc(x.reason||'Agent Work')+'</b> · '+money(x.amount)+'<br>Agent UID: '+esc(x.agentUid||x.referrerUid||'')+' · '+esc(x.status||'pending')+' <select><option value="pending">Pending</option><option value="approved">Approved</option><option value="paid">Paid</option></select> <button type="button">सेव</button>';const sel=el.querySelector('select');sel.value=x.status||'pending';el.querySelector('button').onclick=async()=>{try{await doc.ref.update({status:sel.value,reviewedBy:auth.currentUser.uid,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});loadAgentWorkCommissions()}catch(e){alert('Status अपडेट नहीं हुआ: '+e.message)}};out.appendChild(el)})}catch(e){out.textContent='Agent commission सूची लोड नहीं हुई: '+e.message}
 }
 async function loadWorkerEarnings(){
  const out=document.getElementById('mmd-worker-earnings');
  try{
   const [snap,settings]=await Promise.all([db.collection('workerTasks').where('status','==','completed').limit(300).get(),db.collection('platformSettings').doc('main').get()]);
   const rate=settings.exists?Number(settings.data().workerWorkRate||0):0;
   if(snap.empty){out.textContent='अभी कोई पूरा हुआ काम नहीं है।';return}
   out.innerHTML='';
   snap.forEach(doc=>{const x=doc.data(),amount=Number(x.workAmount||0),commission=Math.round(amount*rate)/100,el=document.createElement('div');el.className='item';el.innerHTML='<b>'+esc(x.workerName||'Worker')+'</b> · '+esc(x.title||'काम')+'<br>काम की रकम: '+money(amount)+' · दर: '+rate+'% · कमाई: '+money(commission)+'<br><span class="muted">भुगतान: '+esc(x.workerPayoutStatus||'pending')+'</span> <button type="button">Paid मार्क करें</button>';el.querySelector('button').onclick=async()=>{try{await doc.ref.update({workerPayoutStatus:'paid',workerCommissionRate:rate,workerCommissionAmount:commission,workerPaidAt:firebase.firestore.FieldValue.serverTimestamp()});loadWorkerEarnings()}catch(e){alert('अपडेट नहीं हुआ: '+e.message)}};out.appendChild(el)});
  }catch(e){out.textContent='Worker कमाई रिपोर्ट लोड नहीं हुई: '+e.message}
 }
 async function loadJoiningPayments(){
  const out=document.getElementById('mmd-joining-approvals');
  try{
   const snap=await db.collection('joiningPayments').orderBy('createdAt','desc').limit(200).get();
   if(snap.empty){out.textContent='कोई Joining Fee claim नहीं है।';return}
   out.innerHTML='';
   snap.forEach(doc=>{
    const p=doc.data(),el=document.createElement('div');el.className='item';
    el.innerHTML='<b>'+esc(p.role||'')+'</b> · '+money(p.amount)+'<br>UID: '+esc(p.uid||'')+' · UTR: '+esc(p.utr||'')+'<br><span class="muted">स्थिति: '+esc(p.status||'pending')+'</span> <button type="button">भुगतान सत्यापित करके Active करें</button> <button type="button" class="dark">Reject</button>';
    const buttons=el.querySelectorAll('button');
    buttons[0].onclick=async()=>{try{await db.collection('users').doc(p.uid).update({active:true,joiningFeeStatus:'verified',joiningFeeVerifiedAt:firebase.firestore.FieldValue.serverTimestamp()});await doc.ref.update({status:'verified',verifiedBy:auth.currentUser.uid,verifiedAt:firebase.firestore.FieldValue.serverTimestamp()});loadJoiningPayments()}catch(e){alert('Approve नहीं हुआ: '+e.message)}};
    buttons[1].onclick=async()=>{try{await doc.ref.update({status:'rejected',verifiedBy:auth.currentUser.uid,verifiedAt:firebase.firestore.FieldValue.serverTimestamp()});loadJoiningPayments()}catch(e){alert('Reject नहीं हुआ: '+e.message)}};
    out.appendChild(el);
   });
  }catch(e){out.textContent='Joining Fee सूची लोड नहीं हुई: '+e.message}
 }
 loadSettings();loadSales();loadJoiningPayments();loadAgents();loadWorkerEarnings();loadAgentWorkCommissions();
}

function injectShopkeeperOrders(){
 const box=document.getElementById('orders');if(!box)return;
 auth.onAuthStateChanged(async u=>{if(!u)return;try{const user=await db.collection('users').doc(u.uid).get();if(!user.exists||user.data().role!=='shopkeeper')return;const shopId=user.data().shopId;if(!shopId)return;
 const snap=await db.collection('orders').where('shopId','==',shopId).get();if(snap.empty){box.textContent='अभी कोई Order नहीं है।';return}
 box.innerHTML='';snap.docs.sort((a,b)=>(b.data().createdAt?.seconds||0)-(a.data().createdAt?.seconds||0)).forEach(doc=>{const o=doc.data(),el=document.createElement('article');el.className='product';const items=(o.items||[]).map(i=>(i.name||'सामान')+' × '+(i.qty||1)).join(', ');el.innerHTML='<b>Order '+esc(doc.id.slice(-7))+' · '+esc(o.customerName||'ग्राहक')+'</b><div>मोबाइल: '+esc(o.phone||'')+'</div><div>'+esc(items)+'</div><div><b>कुल: '+money(o.total)+'</b></div><div class="muted">भुगतान: ग्राहक सीधे दुकान को करेगा · '+esc(o.paymentStatus||'दुकान पर भुगतान')+'</div><button type="button" class="secondary">WhatsApp Confirmation / Receipt भेजें</button>';el.querySelector('button').onclick=()=>{const rawPhone=String(o.phone||'').replace(/\D/g,'');const waPhone=rawPhone.length===10?'91'+rawPhone:rawPhone;const text='Money Mart Digital – Order Confirmation / Receipt\\nOrder ID: '+doc.id+'\\nदुकान: '+(o.shopName||'')+'\\nग्राहक: '+(o.customerName||'')+'\\nसामान: '+items+'\\nकुल रकम: '+money(o.total)+'\\nभुगतान: सीधे दुकान पर / Shopkeeper को';window.open('https://wa.me/'+waPhone+'?text='+encodeURIComponent(text),'_blank','noopener')};box.appendChild(el)})}catch(e){box.textContent='Orders लोड नहीं हुए: '+e.message}});
}
if(location.pathname.endsWith('shopkeeper.html'))injectShopkeeperOrders();

if(location.pathname.endsWith('/admin.html')||location.pathname.endsWith('admin.html'))auth.onAuthStateChanged(async u=>{if(!u)return;try{const d=await db.collection('users').doc(u.uid).get();if(d.exists&&d.data().role==='admin')injectAdmin()}catch(e){console.warn(e)}});
if(location.pathname.endsWith('/index.html')||location.pathname.endsWith('/'))injectHome();
})();