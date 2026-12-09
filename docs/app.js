"use strict";
/* ======================= LƯU TRỮ & CẦU NỐI ỨNG DỤNG GỐC ======================= */
const KEY = "vd_state_v1";
const NATIVE_IOS = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.native);
const NATIVE_ANDROID = !!window.AndroidBridge;
const NATIVE = NATIVE_IOS || NATIVE_ANDROID;
function loadState(){
  let s = null;
  try{ s = JSON.parse(localStorage.getItem(KEY)); }catch(e){}
  if(!s && window.__NATIVE_STATE){ try{ s = JSON.parse(window.__NATIVE_STATE); }catch(e){} }
  return s;
}
let S = loadState();
function save(){
  const j = JSON.stringify(S);
  try{ localStorage.setItem(KEY, j); }catch(e){}
  if(NATIVE_IOS) window.webkit.messageHandlers.native.postMessage({cmd:"save", data:j});
}
const Native = {
  setReminders(list){
    if(NATIVE_ANDROID && AndroidBridge.setReminders) AndroidBridge.setReminders(JSON.stringify(list));
    else if(NATIVE_IOS) window.webkit.messageHandlers.native.postMessage({cmd:"reminders", list});
  },
  requestSteps(){
    if(NATIVE_ANDROID && AndroidBridge.requestSteps) AndroidBridge.requestSteps();
    else if(NATIVE_IOS) window.webkit.messageHandlers.native.postMessage({cmd:"steps"});
  },
  copy(text){
    if(NATIVE_ANDROID && AndroidBridge.copy){ AndroidBridge.copy(text); return true; }
    if(NATIVE_IOS){ window.webkit.messageHandlers.native.postMessage({cmd:"copy", text}); return true; }
    return false;
  }
};
// Ứng dụng gốc gọi hàm này khi đọc được số bước hôm nay
window.__onSteps = function(n){
  n = Math.round(+n||0); if(n<0 || !S || !S.profile) return;
  const d = day(todayStr()); d.st = Math.max(d.st||0, n); d.stAuto = 1; save();
  if(tab==="home" && cur===todayStr()) render();
};

/* ======================= TIỆN ÍCH ======================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s==null?"":s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const r1 = x => Math.round(x*10)/10;
const fmt1 = x => String(r1(x)).replace(".", ",");
const clamp = (x,a,b) => Math.max(a, Math.min(b, x));
const num = s => parseFloat(String(s).replace(",", "."));
const nf = n => Math.round(n).toLocaleString("vi-VN");
function ymd(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function todayStr(){ return ymd(new Date()); }
function parseD(s){ const [y,m,d]=s.split("-").map(Number); return new Date(y,m-1,d); }
function addDays(s,n){ const d=parseD(s); d.setDate(d.getDate()+n); return ymd(d); }
function diffDays(a,b){ return Math.round((parseD(b)-parseD(a))/86400000); }
function dm(s){ const d=parseD(s); return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0"); }
const WD = ["CN","T2","T3","T4","T5","T6","T7"];
function dayLabel(s){ const t=todayStr(); if(s===t) return "Hôm nay"; if(s===addDays(t,-1)) return "Hôm qua"; if(s===addDays(t,1)) return "Ngày mai"; return WD[parseD(s).getDay()]+", "+dm(s); }
function norm(s){ return String(s).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"d").toLowerCase(); }
function rng(seed){ let a=seed>>>0; return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function shuffle(arr,R){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function pick(arr,R){ return arr[Math.floor(R()*arr.length)]; }
function toast(msg){ let t=$("#toast"); if(!t){ t=document.createElement("div"); t.id="toast"; t.style.cssText="position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#17201b;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;z-index:40;max-width:86%;text-align:center;transition:opacity .3s"; document.body.appendChild(t); } t.textContent=msg; t.style.opacity="1"; clearTimeout(t._h); t._h=setTimeout(()=>t.style.opacity="0",2200); }

/* ======================= THỰC PHẨM ======================= */
const DB = {};
FOOD_ROWS.forEach(r=>{ const id="d_"+norm(r[0]).replace(/[^a-z0-9]+/g,"_"); DB[id]={id,n:r[0],cat:r[1],un:r[2],ug:r[3],k:r[4],p:r[5],c:r[6],f:r[7]}; });
Object.keys(INGR).forEach(k=>{ const F=INGR[k], ug=100;
  DB["i_"+k]={id:"i_"+k,n:F.n+(F.s?" ("+F.s+")":""),cat:"nl",un:"100 g",ug,k:F.k,p:F.p,c:F.c,f:F.f}; });
const SEARCH_INDEX = () => Object.values(DB).concat(S.custom||[]);
function getFood(id){ return DB[id] || (S.custom||[]).find(f=>f.id===id); }
function makeEntry(F, q, mode){
  const fac = mode==="g" ? q/F.ug : q;
  return {id:F.id, n:F.n, q, m:mode, un:F.un, k:Math.round(F.k*fac), p:r1(F.p*fac), c:r1(F.c*fac), f:r1(F.f*fac)};
}
function qtyText(e){ return e.m==="g" ? nf(e.q)+" g" : fmt1(e.q)+" "+e.un; }
const HAND = {com:"1 bát cơm ≈ 1 nắm tay.", man:"Thịt cá cỡ lòng bàn tay, dày bằng ngón út ≈ 100 g.", rau:"Rau: ăn tối thiểu 2 nắm tay mỗi bữa.", qua:"1 phần quả ≈ 1 nắm tay.", vat:"Hạt: 1 nắm lòng bàn tay khum ≈ 30 g.", nl:"Thịt cá cỡ lòng bàn tay ≈ 100 g; 1 nắm tay cơm ≈ 150 g."};

/* ======================= NĂNG LƯỢNG & MỤC TIÊU ======================= */
const ACT = [[1.2,"Ít vận động","Ngồi nhiều, làm văn phòng"],[1.375,"Vận động nhẹ","Đi lại nhiều trong ngày"],[1.55,"Vận động vừa","Đứng, đi lại liên tục"],[1.725,"Vận động nhiều","Lao động chân tay"]];
const MEALS = [["b","Bữa sáng","🍳",.25],["l","Bữa trưa","🍱",.35],["d","Bữa tối","🍲",.30],["s","Bữa phụ","🍎",.10]];
const KCAL_PER_KG = 7700;
function bmr(p,w){ return 10*w + 6.25*p.height - 5*p.age + (p.sex==="m"?5:-161); }
function bmi(h,w){ return w/((h/100)**2); }
function minKcal(p){ return p.sex==="m"?1500:1200; }
function latestWeight(){ const ks=Object.keys(S.weights||{}).sort(); return ks.length? S.weights[ks[ks.length-1]] : S.profile.weight; }
function calcGoal(p, w){
  const B = bmr(p,w), tdee = B*(+p.activity);
  let dir = p.goal==="lose"?1:(p.goal==="gain"?-1:0);
  if(dir===1 && w<=p.target) dir=0;
  if(dir===-1 && w>=p.target) dir=0;
  const rate = dir===0?0:Math.min(+p.rate||0.5, w*0.01);
  let delta = rate*KCAL_PER_KG/7;
  if(dir===1) delta = Math.min(delta, tdee*0.25);
  if(dir===-1) delta = Math.min(delta, 500);
  let kcal = tdee - dir*delta + (dir===1?(p.adj||0):0);
  const floor = minKcal(p);
  kcal = Math.max(floor, Math.round(kcal/10)*10);
  if(p.kcalCustom>0) kcal = p.kcalCustom;
  const expRate = (tdee-kcal)*7/KCAL_PER_KG; // dương = giảm
  const refW = dir===1 ? Math.max(p.target, Math.min(w, 25*(p.height/100)**2)) : w;
  const protein = Math.round(Math.min((dir===0?1.6:1.8)*refW, kcal*0.35/4));
  const fat = Math.round(kcal*0.27/9);
  const carb = Math.max(0, Math.round((kcal - protein*4 - fat*9)/4));
  const water = p.waterGoal || clamp(Math.round(w*35/250)*250, 1500, 3500);
  const steps = p.stepGoal || 8000;
  return {bmr:Math.round(B), tdee:Math.round(tdee), kcal, protein, fat, carb, water, steps, expRate, dir, reqRate:rate};
}
function G(){ return calcGoal(S.profile, latestWeight()); }

/* ======================= NHẬT KÝ ======================= */
function day(date){
  S.days = S.days || {};
  if(!S.days[date]) S.days[date] = {m:{b:[],l:[],d:[],s:[]}, w:0, st:0, ex:[], note:""};
  return S.days[date];
}
function peekDay(date){ return (S.days||{})[date]; }
function totals(date){
  const d = peekDay(date); const t={k:0,p:0,c:0,f:0,burn:0,n:0};
  if(!d) return t;
  MEALS.forEach(([m])=> (d.m[m]||[]).forEach(e=>{ t.k+=e.k; t.p+=e.p; t.c+=e.c; t.f+=e.f; t.n++; }));
  (d.ex||[]).forEach(x=>t.burn+=x.kcal);
  return t;
}
function stepKcal(steps, w){ return Math.round(steps*0.04*w/70); }

/* ======================= THỰC ĐƠN TỰ LẬP (THEO TUẦN) ======================= */
const MEALSETS = {
  3:[["Bữa sáng",.30,"bf","b"],["Bữa trưa",.40,"main","l"],["Bữa tối",.30,"main","d"]],
  4:[["Bữa sáng",.25,"bf","b"],["Bữa trưa",.35,"main","l"],["Bữa phụ chiều",.10,"snack","s"],["Bữa tối",.30,"main","d"]],
  5:[["Bữa sáng",.25,"bf","b"],["Bữa phụ sáng",.10,"snack","s"],["Bữa trưa",.30,"main","l"],["Bữa phụ chiều",.10,"snack","s"],["Bữa tối",.25,"main","d"]]
};
function sel(group, prefer){
  const s = (S.profile.foods||DEFAULT_INGR).filter(id => INGR[id] && INGR[id].g===group);
  if(prefer){ const x = s.filter(id=>prefer.includes(id)); if(x.length) return x; }
  return s;
}
function has(id){ return (S.profile.foods||DEFAULT_INGR).includes(id); }
const mk = (id,g) => ({id,g});
function sumItems(items){ let k=0,p=0,c=0,f=0; for(const it of items){ const F=INGR[it.id]; k+=F.k*it.g/100; p+=F.p*it.g/100; c+=F.c*it.g/100; f+=F.f*it.g/100; } return {k,p,c,f}; }
function roundG(id,g){ const F=INGR[id]; if(F.egg) return clamp(Math.round(g/50),1,4)*50; return g>=100?Math.round(g/10)*10:Math.round(g/5)*5; }
function fitMeal(K,P,fixed,protId,carbId){
  const items = fixed.slice(); const base = sumItems(items);
  let pg=0, cg=0;
  if(protId){ const F=INGR[protId]; pg = roundG(protId, clamp((P-base.p)*0.85/F.p*100, F.min, F.max)); }
  if(carbId){
    const C = INGR[carbId];
    const left = K - base.k - (protId?INGR[protId].k*pg/100:0);
    cg = roundG(carbId, clamp(left/C.k*100, C.min, C.max));
    if(protId){ const over = base.k + INGR[protId].k*pg/100 + C.k*cg/100 - K;
      if(over > K*0.08){ const F=INGR[protId]; pg = roundG(protId, clamp(pg - over/F.k*100, F.min, F.max)); } }
  }
  if(protId) items.unshift(mk(protId,pg));
  if(carbId) items.unshift(mk(carbId,cg));
  return items;
}
function dishName(id,R){ const F=INGR[id]; return F.m ? F.n+" "+pick(F.m,R) : F.n; }
function vegName(id,R){ const F=INGR[id]; return F.n+" "+(F.raw?pick(["ăn sống","trộn chanh"],R):pick(["luộc","xào tỏi ít dầu","nấu canh"],R)); }
function buildBreakfast(K,P,R,dayN,ctx){
  const T=[], prots=sel("prot");
  const fr = () => pick(sel("fruit").length?sel("fruit"):["chuoi"],R);
  const rawVeg = sel("veg",["dua_chuot","ca_chua","xa_lach"]);
  if(has("yen_mach")) T.push(()=>{ const fx=[]; if(has("sua_tuoi")) fx.push(mk("sua_tuoi",180)); const f=fr(); fx.push(mk(f,100)); const pr=has("trung")?"trung":null;
    return {dish:"Yến mạch nấu"+(has("sua_tuoi")?" sữa":"")+" + "+INGR[f].n.toLowerCase()+(pr?" + trứng luộc":""), items:fitMeal(K,P,fx,pr,"yen_mach")}; });
  if(has("banh_mi") && prots.length) T.push(()=>{ const cand=prots.filter(x=>["trung","uc_ga","lon_nac","bo","dau_phu"].includes(x)); const pr=cand.length?pick(cand,R):prots[0];
    const v=rawVeg.length?pick(rawVeg,R):null; const fx=v?[mk(v,80)]:[];
    return {dish:"Bánh mì kẹp "+(pr==="trung"?"trứng ốp ít dầu":INGR[pr].n.toLowerCase())+(v?" + "+INGR[v].n.toLowerCase():""), items:fitMeal(K,P,fx,pr,"banh_mi")}; });
  if(has("banh_pho")){ const pp=["bo","uc_ga","dui_ga"].filter(has); if(pp.length) T.push(()=>{ const pr=pick(pp,R); const v=sel("veg",["gia_do","xa_lach"]); const fx=v.length?[mk(pick(v,R),50)]:[];
    return {dish:"Phở "+(pr==="bo"?"bò":"gà")+" (ít bánh, nhiều rau)", items:fitMeal(K,P,fx,pr,"banh_pho")}; }); }
  if(has("bun")){ const pp=["uc_ga","dui_ga","lon_nac","bo","ca_ro_phi","tom"].filter(has); if(pp.length) T.push(()=>{ const pr=pick(pp,R); const v=sel("veg"); const fx=v.length?[mk(pick(v,R),80)]:[];
    return {dish:"Bún "+INGR[pr].n.toLowerCase()+" + rau", items:fitMeal(K,P,fx,pr,"bun")}; }); }
  if(has("khoai_lang") && has("trung")) T.push(()=>{ const fx=has("sua_chua")?[mk("sua_chua",100)]:[];
    return {dish:"Khoai lang luộc + trứng luộc"+(fx.length?" + sữa chua":""), items:fitMeal(K,P,fx,"trung","khoai_lang")}; });
  if(has("ngo") && has("trung")) T.push(()=>{ const fx=has("sua_tuoi")?[mk("sua_tuoi",180)]:[];
    return {dish:"Ngô luộc + trứng luộc"+(fx.length?" + sữa tươi":""), items:fitMeal(K,P,fx,"trung","ngo")}; });
  if(!T.length) T.push(()=>{ const cs=sel("carb"); const c=cs.length?pick(cs,R):"com"; const pr=prots.length?pick(prots,R):null; return {dish:INGR[c].n+(pr?" + "+dishName(pr,R).toLowerCase():""), items:fitMeal(K,P,[],pr,c)}; });
  if(!ctx.bfOrder) ctx.bfOrder = shuffle(T.map((_,i)=>i),R);
  return T[ctx.bfOrder[dayN % T.length]]();
}
function buildMain(K,P,R,dayN,which,ctx){
  if(!ctx.protQ || !ctx.protQ.length) ctx.protQ = shuffle(sel("prot").length?sel("prot"):["trung"],R);
  let pr = ctx.protQ.shift();
  if(pr===ctx.lastProt && ctx.protQ.length){ ctx.protQ.push(pr); pr=ctx.protQ.shift(); }
  ctx.lastProt = pr;
  const carbs = which===0 ? sel("carb",["com","gao_lut"]) : sel("carb",["com","gao_lut","khoai_lang","khoai_tay","ngo","bun"]);
  const main = carbs.filter(c=>!["banh_mi","yen_mach"].includes(c));
  const pool = main.length?main:(carbs.length?carbs:["com"]);
  const c = pool[(dayN*2+which) % pool.length];
  const vegs = sel("veg").length?sel("veg"):["cai_ngot"];
  if(!ctx.vegQ || ctx.vegQ.length<2) ctx.vegQ = (ctx.vegQ||[]).concat(shuffle(vegs,R));
  const v1 = ctx.vegQ.shift(); let v2 = ctx.vegQ.shift(); if(v2===v1) v2=null;
  const fx = v2 ? [mk(v1,which===0?150:170), mk(v2,80)] : [mk(v1,220)];
  fx.push(mk("dau_an",5));
  return {dish:INGR[c].n+" + "+dishName(pr,R).toLowerCase()+" + "+vegName(v1,R).toLowerCase()+(v2?", "+INGR[v2].n.toLowerCase():""), items:fitMeal(K,P,fx,pr,c)};
}
function buildSnack(K,R){
  const fruits = sel("fruit").length?sel("fruit"):["chuoi"]; const f = pick(fruits,R); const opts=[];
  if(has("sua_chua")) opts.push(()=>({dish:"Sữa chua không đường + "+INGR[f].n.toLowerCase(), fx:[mk("sua_chua",100)]}));
  if(has("lac")) opts.push(()=>({dish:"Một nắm nhỏ lạc + "+INGR[f].n.toLowerCase(), fx:[mk("lac",15)]}));
  if(has("sua_tuoi")) opts.push(()=>({dish:"Sữa tươi không đường + "+INGR[f].n.toLowerCase(), fx:[mk("sua_tuoi",180)]}));
  opts.push(()=>({dish:INGR[f].n, fx:[]}));
  const o = pick(opts,R)(); const F=INGR[f];
  const g = roundG(f, clamp((K-sumItems(o.fx).k)/F.k*100, 80, 350));
  return {dish:o.dish, items:o.fx.concat([mk(f,g)])};
}
function buildWeek(g, seed){
  const R = rng(seed), set = MEALSETS[S.profile.meals||3], ctx = {}, days=[];
  for(let d=0; d<7; d++){
    let mi=0;
    days.push({meals:set.map(([name,share,type,slot])=>{
      const K=g.kcal*share, P=g.protein*share*(type==="snack"?0.6:1.08);
      const m = type==="bf"?buildBreakfast(K,P,R,d,ctx):type==="main"?buildMain(K,P,R,d,mi++,ctx):buildSnack(K,R);
      const t = sumItems(m.items);
      return {name, slot, dish:m.dish, items:m.items, k:Math.round(t.k), p:Math.round(t.p), c:Math.round(t.c), f:Math.round(t.f)};
    })});
  }
  return days;
}
function exercisePlan(p, w, weekNo){
  const n = clamp(+p.exDays||0,0,7);
  const types = (p.exTypes||[]).filter(t=>ACTIVITIES[t]);
  const cardio = types.filter(t=>ACTIVITIES[t].t==="cardio"), str = types.filter(t=>ACTIVITIES[t].t==="str");
  const slotsBy = {0:[],1:[3],2:[1,4],3:[0,2,4],4:[0,1,3,5],5:[0,1,2,4,5],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};
  const slots = slotsBy[n];
  let nStr = str.length && cardio.length ? (n>=3?2:(n>=1?1:0)) : (str.length?n:0);
  const strSlots = new Set(); for(let i=0;i<nStr;i++) strSlots.add(slots[Math.floor(i*slots.length/nStr)]);
  const base = +p.exMin||30;
  const mins = weekNo===1 ? Math.max(15, Math.round(base*0.75/5)*5) : (weekNo===2 ? Math.round(base*0.9/5)*5 : base);
  const sets = weekNo===1?2:(weekNo<=3?3:4);
  const out=[]; let ci=0, si=0;
  for(let d=0; d<7; d++){
    if(!slots.includes(d)){ out.push({rest:1}); continue; }
    if(strSlots.has(d)){
      const t=str[si%str.length], v=si%2===0?"A":"B"; si++;
      const list = STR_PROGRAMS[t][v].map(x=>/giây/.test(x) ? x+": "+sets+" lượt × "+(20+Math.min(weekNo,6)*5) : x+": "+sets+" hiệp × "+(weekNo<=2?"10–12":"12–15")+" lần");
      out.push({type:t, name:ACTIVITIES[t].n+" – bài "+v, min:mins, kcal:Math.round(ACTIVITIES[t].met*w*mins/60), list,
        how:"Khởi động 5 phút. Nghỉ 45–60 giây giữa các hiệp. Kết thúc giãn cơ 5 phút."+(cardio.length?"":" Thêm 10 phút đi bộ nhanh sau buổi tập.")});
    } else {
      const pool = cardio.length?cardio:["di_bo"]; const t = pool[ci%pool.length]; ci++;
      const it = {type:t, name:ACTIVITIES[t].n, min:mins, kcal:Math.round(ACTIVITIES[t].met*w*mins/60), how:ACTIVITIES[t].how};
      if(!str.length && ci%2===0) it.extra="Thêm 10 phút bài cơ cuối buổi: squat, chống đẩy tựa bàn, plank (2 hiệp mỗi bài).";
      out.push(it);
    }
  }
  return out;
}
function newPlanWeek(){
  const p = S.profile, prev = S.plan, w = latestWeight();
  let msg = "";
  if(prev){
    const lost = prev.startWeight - w, exp = prev.expRate;
    let logged=0, sum=0;
    for(let i=0;i<7;i++){ const t=totals(addDays(prev.start,i)); if(t.n>0){ logged++; sum+=t.k; } }
    const avg = logged?sum/logged:0;
    const adherent = logged>=4 && avg <= prev.kcal*1.1;
    if(p.goal==="lose" && exp>0){
      msg = "Tuần "+prev.week+": "+(lost>=0?"giảm ":"tăng ")+fmt1(Math.abs(lost))+" kg (dự kiến giảm "+fmt1(exp)+" kg). ";
      if(!adherent) msg += logged<4 ? "Bạn ghi nhật ký ít ngày nên app giữ nguyên mức calo." : "Trung bình bạn ăn "+nf(avg)+" kcal/ngày, cao hơn mục tiêu. Hãy bám thực đơn sát hơn.";
      else if(lost < exp*0.5){ p.adj = Math.max(-300,(p.adj||0)-100); msg += "Bạn đã bám kế hoạch mà giảm chậm, app bớt thêm 100 kcal/ngày."; }
      else if(prev.week>1 && lost > exp*1.6 && lost > prev.startWeight*0.012){ p.adj = Math.min(200,(p.adj||0)+100); msg += "Giảm nhanh hơn mức an toàn, app thêm 100 kcal/ngày để giữ cơ."; }
      else msg += "Đúng tiến độ, cứ tiếp tục như vậy!";
    }
    S.planHist = S.planHist || [];
    S.planHist.push({week:prev.week, start:prev.start, startWeight:prev.startWeight, endWeight:w, kcal:prev.kcal, logged, avg:Math.round(avg), msg});
  }
  const g = calcGoal(p, w), seed = Math.floor(Math.random()*1e9), week = prev?prev.week+1:1;
  S.plan = {week, start:todayStr(), startWeight:w, kcal:g.kcal, protein:g.protein, expRate:g.expRate, seed, days:buildWeek(g,seed), ex:exercisePlan(p,w,week), done:{}};
  save();
  return msg;
}
function regenPlan(){ const P=S.plan, g=calcGoal(S.profile, P.startWeight); P.seed=Math.floor(Math.random()*1e9); P.kcal=g.kcal; P.protein=g.protein; P.expRate=g.expRate; P.days=buildWeek(g,P.seed); P.ex=exercisePlan(S.profile,P.startWeight,P.week); save(); }

/* ======================= NHẮC NHỞ ======================= */
function reminderList(){
  const r = S.rem || {}, L = [];
  if(r.water) [9,11,14,16,20].forEach((h,i)=>L.push({id:100+i,hour:h,minute:0,weekday:0,title:"Uống nước 💧",body:"Uống một cốc nước và ghi vào Vừa Đủ."}));
  if(r.meals){ L.push({id:200,hour:7,minute:30,weekday:0,title:"Bữa sáng",body:"Đừng quên ghi bữa sáng vào nhật ký."});
    L.push({id:201,hour:12,minute:0,weekday:0,title:"Bữa trưa",body:"Ghi bữa trưa để theo dõi calo."});
    L.push({id:202,hour:19,minute:0,weekday:0,title:"Bữa tối",body:"Ghi bữa tối và xem còn lại bao nhiêu calo."}); }
  if(r.weigh) L.push({id:300,hour:7,minute:0,weekday:1,title:"Cân cuối tuần ⚖️",body:"Cân lúc ngủ dậy, trước khi ăn, rồi nhập vào app để lập thực đơn tuần mới."});
  return L;
}
function syncReminders(){ if(NATIVE) Native.setReminders(reminderList()); }

/* ======================= KHUNG GIAO DIỆN ======================= */
const ICONS = {
  home:'<path d="M4 5h16v15H4z M8 3v4 M16 3v4 M4 10h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  stats:'<path d="M5 20V11 M12 20V5 M19 20v-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  plan:'<path d="M7 3v8a3 3 0 0 0 6 0V3 M10 3v18 M17 3c-2 2-2 6 0 8v10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  train:'<path d="M3 9v6 M6 7v10 M18 7v10 M21 9v6 M6 12h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  me:'<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 21c1-4.5 4.5-6 8-6s7 1.5 8 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
};
const TABS = [["home","Nhật ký"],["stats","Thống kê"],["plan","Thực đơn"],["train","Tập luyện"],["me","Cá nhân"]];
let tab = "home", cur = todayStr(), statRange = 7, planDay = null, fastTimer = null;
function renderNav(){
  $("#nav").innerHTML = TABS.map(([t,l])=>`<button data-t="${t}" class="${t===tab?"on":""}"><svg viewBox="0 0 24 24">${ICONS[t]}</svg>${l}</button>`).join("");
  $$("#nav button").forEach(b=>b.onclick=()=>{ tab=b.dataset.t; if(tab==="home") cur=todayStr(); render(); window.scrollTo(0,0); });
}
function render(){
  clearInterval(fastTimer);
  if(!S || !S.profile){ $("#nav").style.display="none"; $("#top").innerHTML=""; renderOnboarding(); return; }
  $("#nav").style.display="";
  renderNav();
  const V = {home:viewHome, stats:viewStats, plan:viewPlan, train:viewTrain, me:viewMe}[tab];
  V();
}

/* ======================= SHEET (BẢNG TRƯỢT) ======================= */
function openSheet(title, html, onBind){
  const sh = $("#sheet"), ov = $("#ov");
  sh.innerHTML = `<div class="grab"></div><h2><span>${title}</span><button id="shX" aria-label="Đóng">✕</button></h2>${html}`;
  ov.style.display="block"; requestAnimationFrame(()=>sh.classList.add("open"));
  $("#shX").onclick = closeSheet; ov.onclick = closeSheet;
  if(onBind) onBind(sh);
}
function closeSheet(){ $("#sheet").classList.remove("open"); $("#ov").style.display="none"; setTimeout(()=>{ if(!$("#sheet").classList.contains("open")) $("#sheet").innerHTML=""; },250); }

/* ======================= BIỂU ĐỒ (SVG) ======================= */
function cssv(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function ringSVG(frac, size, stroke, color){
  const r=(size-stroke)/2, C=2*Math.PI*r, f=clamp(frac,0,1);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${cssv("--soft")}" stroke-width="${stroke}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C*f} ${C}"/></svg>`;
}
function barChart(vals, labels, tips, goal, color){
  const W=340, H=170, m={l:34,r:6,t:10,b:22};
  const max = Math.max(goal||0, ...vals, 1)*1.12;
  const n = vals.length, bw = (W-m.l-m.r)/n, Y = v => m.t + (1-v/max)*(H-m.t-m.b);
  const step = max>3000?1000:max>1200?500:max>400?200:100;
  let g = "";
  for(let v=0; v<=max; v+=step) g += `<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${cssv("--line")}"/><text x="${m.l-5}" y="${Y(v)+4}" font-size="10" text-anchor="end" fill="${cssv("--muted")}">${v>=1000?(v/1000)+"k":v}</text>`;
  vals.forEach((v,i)=>{
    const x = m.l+i*bw, w = Math.max(2, Math.min(26, bw-3)), cx = x+bw/2;
    if(v>0){ const y=Y(v), h=H-m.b-y; g += `<path d="M${cx-w/2},${H-m.b} V${y+Math.min(4,h)} q0,-4 4,-4 h${w-8} q4,0 4,4 V${H-m.b} Z" fill="${color}"/>`; }
    if(labels[i]) g += `<text x="${cx}" y="${H-6}" font-size="10" text-anchor="middle" fill="${cssv("--muted")}">${labels[i]}</text>`;
    g += `<rect x="${x}" y="${m.t}" width="${bw}" height="${H-m.t-m.b}" fill="transparent" data-tip="${esc(tips[i])}"/>`;
  });
  if(goal) g += `<line x1="${m.l}" x2="${W-m.r}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="${cssv("--plan")}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg><div class="tip"></div></div>`;
}
function lineChart(pts, target, color){ // pts: [{date, v}]
  const W=340, H=190, m={l:34,r:10,t:12,b:22};
  if(!pts.length) return `<p class="muted">Chưa có dữ liệu cân nặng.</p>`;
  const d0 = pts[0].date, span = Math.max(7, diffDays(d0, pts[pts.length-1].date));
  const vs = pts.map(p=>p.v).concat(target?[target]:[]);
  const y0 = Math.floor(Math.min(...vs)-1), y1 = Math.ceil(Math.max(...vs)+1);
  const X = d => m.l + diffDays(d0,d)/span*(W-m.l-m.r), Y = v => m.t + (y1-v)/(y1-y0)*(H-m.t-m.b);
  let g = ""; const st = Math.max(1, Math.ceil((y1-y0)/5));
  for(let v=y0; v<=y1; v+=st) g += `<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${cssv("--line")}"/><text x="${m.l-5}" y="${Y(v)+4}" font-size="10" text-anchor="end" fill="${cssv("--muted")}">${v}</text>`;
  g += `<text x="${m.l}" y="${H-6}" font-size="10" fill="${cssv("--muted")}">${dm(d0)}</text><text x="${W-m.r}" y="${H-6}" font-size="10" text-anchor="end" fill="${cssv("--muted")}">${dm(addDays(d0,span))}</text>`;
  if(target) g += `<line x1="${m.l}" x2="${W-m.r}" y1="${Y(target)}" y2="${Y(target)}" stroke="${cssv("--plan")}" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W-m.r}" y="${Y(target)-5}" font-size="10" text-anchor="end" fill="${cssv("--muted")}">Mục tiêu ${fmt1(target)} kg</text>`;
  g += `<polyline fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" points="${pts.map(p=>X(p.date)+","+Y(p.v)).join(" ")}"/>`;
  pts.forEach(p=>{ g += `<circle cx="${X(p.date)}" cy="${Y(p.v)}" r="4" fill="${color}" stroke="${cssv("--card")}" stroke-width="2"/><circle cx="${X(p.date)}" cy="${Y(p.v)}" r="14" fill="transparent" data-tip="${dm(p.date)}: ${fmt1(p.v)} kg"/>`; });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${g}</svg><div class="tip"></div></div>`;
}
function donut(parts, size){ // parts: [{v,color}]
  const r=size/2-10, C=2*Math.PI*r, tot=parts.reduce((a,p)=>a+p.v,0)||1; let off=0, g="";
  g += `<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${cssv("--soft")}" stroke-width="16"/>`;
  parts.forEach(p=>{ const L=C*p.v/tot; if(L>0){ g += `<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${p.color}" stroke-width="16" stroke-dasharray="${Math.max(0,L-2)} ${C}" stroke-dashoffset="${-off}"/>`; } off+=L; });
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">${g}</svg>`;
}
function bindTips(root){
  (root||document).querySelectorAll(".chart").forEach(ch=>{
    const tip = ch.querySelector(".tip"), svg = ch.querySelector("svg");
    const show = ev => { const el = ev.target.closest("[data-tip]"); if(!el){ tip.style.display="none"; return; }
      const r = ch.getBoundingClientRect(); tip.textContent = el.getAttribute("data-tip"); tip.style.display="block";
      const x = ev.clientX - r.left; tip.style.left = clamp(x-tip.offsetWidth/2, 0, r.width-tip.offsetWidth)+"px"; tip.style.top = "-6px"; };
    svg.addEventListener("pointerdown", show); svg.addEventListener("pointermove", show);
    svg.addEventListener("pointerleave", ()=>tip.style.display="none");
  });
}

/* ======================= TAB: NHẬT KÝ ======================= */
function viewHome(){
  const g = G(), t = totals(cur), d = peekDay(cur) || {m:{b:[],l:[],d:[],s:[]},w:0,st:0,ex:[],note:""};
  const goal = g.kcal + (S.profile.eatBack!==false ? Math.round(t.burn) : 0);
  const remain = goal - t.k, over = remain < 0;
  // dải tuần
  const dd = parseD(cur), mon = addDays(cur, -((dd.getDay()+6)%7));
  let week = ""; for(let i=0;i<7;i++){ const s=addDays(mon,i), pd=parseD(s), logged=totals(s).n>0;
    week += `<div data-d="${s}" class="${s===cur?"on":""}">${WD[pd.getDay()]}<b>${pd.getDate()}</b><i class="${logged?"y":""}"></i></div>`; }
  $("#top").innerHTML = `<div class="datenav"><button id="dPrev" aria-label="Ngày trước">‹</button>
    <div style="text-align:center;flex:1"><h1 id="dLbl">${dayLabel(cur)}</h1><div class="sub">${dm(cur)}/${parseD(cur).getFullYear()}</div></div>
    <button id="dNext" aria-label="Ngày sau">›</button></div><div class="week">${week}</div>`;
  let h = "";
  if(S.plan && diffDays(S.plan.start, todayStr())>=7 && cur===todayStr())
    h += `<div class="note ok">Đã hết tuần ${S.plan.week} của thực đơn. <b id="goNew" style="text-decoration:underline">Cân và tạo thực đơn tuần mới</b></div>`;
  const ringColor = over ? cssv("--bad") : cssv("--pri");
  h += `<div class="card"><div class="sum">
      <div class="side"><b>${nf(t.k)}</b><span>Đã ăn</span></div>
      <div class="ring">${ringSVG(t.k/goal, 150, 13, ringColor)}<div class="mid"><b style="color:${over?"var(--bad)":"inherit"}">${nf(Math.abs(remain))}</b><span>${over?"Vượt mức (kcal)":"Còn lại (kcal)"}</span></div></div>
      <div class="side"><b>${nf(t.burn)}</b><span>Đã đốt</span></div></div>
    <div class="macros">${[["Đạm",t.p,g.protein,"--p"],["Tinh bột",t.c,g.carb,"--c"],["Chất béo",t.f,g.fat,"--f"]].map(([n,v,G2,c])=>
      `<div><span>${n}</span><b>${Math.round(v)}</b><span style="display:inline"> / ${G2} g</span><div class="mbar"><div style="width:${clamp(v/G2*100,0,100)}%;background:var(${c})"></div></div></div>`).join("")}</div>
    <p class="muted" style="margin:10px 0 0;text-align:center">Mục tiêu ${nf(g.kcal)} kcal${t.burn&&S.profile.eatBack!==false?" + "+nf(t.burn)+" kcal vận động":""}</p></div>`;
  MEALS.forEach(([m,name,ic,share])=>{
    const es = d.m[m]||[], k = es.reduce((a,e)=>a+e.k,0);
    h += `<div class="card"><div class="meal-h"><div class="ic">${ic}</div><div class="t"><b>${name}</b><span>${es.length?nf(k)+" kcal":"Gợi ý "+nf(g.kcal*share*0.85)+"–"+nf(g.kcal*share*1.15)+" kcal"}</span></div>
      <button class="plus" data-add="${m}" aria-label="Thêm vào ${name}">+</button></div>
      ${es.map((e,i)=>`<div class="ent" data-e="${m}:${i}"><div class="t"><b>${esc(e.n)}</b><span>${qtyText(e)} · Đ ${Math.round(e.p)} · TB ${Math.round(e.c)} · B ${Math.round(e.f)}</span></div><div class="k">${nf(e.k)}</div></div>`).join("")}
      ${!es.length && m!=="s" ? `<div class="row" style="margin-top:8px;gap:8px">${planMealFor(cur,m)?`<button class="btn sm sec" data-fromplan="${m}">Lấy từ thực đơn</button>`:""}<button class="btn sm ghost" data-copy="${m}">Chép từ hôm qua</button></div>`:""}</div>`;
  });
  // nước
  const cups = Math.round(g.water/250), wc = Math.round((d.w||0)/250);
  h += `<div class="card"><h2>💧 Nước uống <span class="muted">${nf(d.w||0)} / ${nf(g.water)} ml</span></h2>
    <div class="cups">${Array.from({length:Math.max(cups,wc+1)},(_,i)=>`<button class="cup ${i<wc?"full":""}" data-cup="${i}" aria-label="Cốc ${i+1}"></button>`).join("")}</div>
    <p class="muted" style="margin:4px 0 0">Chạm vào cốc để ghi (mỗi cốc 250 ml).</p></div>`;
  // bước chân
  const st = d.st||0, w = latestWeight();
  h += `<div class="card"><h2>👟 Bước chân <button class="act" id="stEdit">${NATIVE?"Cập nhật":"Nhập"}</button></h2>
    <div class="row"><div><b style="font-size:22px">${nf(st)}</b> <span class="muted">/ ${nf(g.steps)} bước</span></div><div class="muted" style="text-align:right">≈ ${nf(stepKcal(st,w))} kcal</div></div>
    <div class="bar"><div style="width:${clamp(st/g.steps*100,0,100)}%"></div></div>
    <p class="muted" style="margin:8px 0 0">${NATIVE?"App đọc từ cảm biến bước chân của điện thoại.":"Xem số bước trong ứng dụng Sức khỏe rồi nhập vào."} Bước đi hằng ngày đã được tính trong mức vận động, không cộng vào calo còn lại.</p></div>`;
  // vận động
  h += `<div class="card"><h2>🏃 Vận động <button class="act" id="exAdd">+ Thêm</button></h2>
    ${(d.ex||[]).length? d.ex.map((x,i)=>`<div class="ent" data-x="${i}"><div class="t"><b>${esc(x.n)}</b><span>${x.min} phút</span></div><div class="k">${nf(x.kcal)} kcal</div></div>`).join("") : `<p class="muted" style="margin:0">Chưa ghi hoạt động nào.</p>`}</div>`;
  // nhịn ăn gián đoạn
  h += fastCard();
  // cân nặng
  const wk = (S.weights||{})[cur];
  h += `<div class="card"><h2>⚖️ Cân nặng <button class="act" id="wAdd">${wk?"Sửa":"+ Ghi cân"}</button></h2>
    <div class="row"><div><b style="font-size:22px">${fmt1(wk||latestWeight())}</b> kg <span class="muted">${wk?"":"(lần ghi gần nhất)"}</span></div><div class="muted" style="text-align:right">Mục tiêu ${fmt1(S.profile.target)} kg</div></div></div>`;
  // ghi chú
  h += `<div class="card"><h2>📝 Ghi chú</h2><textarea id="note" rows="2" placeholder="Cảm nhận, món ăn ngoài, đường link công thức…">${esc(d.note||"")}</textarea></div>`;
  $("#app").innerHTML = h;
  bindHome();
}
function planMealFor(date, slot){
  const P = S.plan; if(!P) return null; const i = diffDays(P.start, date); if(i<0||i>6) return null;
  return P.days[i].meals.filter(m=>m.slot===slot);
}
function bindHome(){
  $("#dPrev").onclick=()=>{ cur=addDays(cur,-1); render(); };
  $("#dNext").onclick=()=>{ cur=addDays(cur,1); render(); };
  $$(".week div").forEach(x=>x.onclick=()=>{ cur=x.dataset.d; render(); });
  const gn=$("#goNew"); if(gn) gn.onclick=()=>weightSheet(()=>{ const msg=newPlanWeek(); tab="plan"; planDay=0; render(); if(msg) setTimeout(()=>alert(msg),50); });
  $$("[data-add]").forEach(b=>b.onclick=()=>foodSearch(b.dataset.add));
  $$("[data-e]").forEach(r=>r.onclick=()=>{ const [m,i]=r.dataset.e.split(":"); entrySheet(m,+i); });
  $$("[data-copy]").forEach(b=>b.onclick=()=>{ const m=b.dataset.copy, y=peekDay(addDays(cur,-1)); const src=y?(y.m[m]||[]):[];
    if(!src.length) return toast("Hôm qua chưa ghi bữa này.");
    day(cur).m[m] = src.map(e=>Object.assign({},e)); save(); render(); toast("Đã chép "+src.length+" món."); });
  $$("[data-fromplan]").forEach(b=>b.onclick=()=>{ const m=b.dataset.fromplan; addPlanMeals(cur, planMealFor(cur,m)); render(); });
  $$("[data-cup]").forEach(c=>c.onclick=()=>{ const i=+c.dataset.cup, d=day(cur), wc=Math.round((d.w||0)/250);
    d.w = (i < wc ? i : i+1)*250; save(); render(); });
  $("#stEdit").onclick=()=>{ if(NATIVE && cur===todayStr()){ Native.requestSteps(); toast("Đang đọc số bước…"); } else stepsSheet(); };
  $("#exAdd").onclick=()=>exerciseSheet(cur);
  $$("[data-x]").forEach(r=>r.onclick=()=>{ const i=+r.dataset.x; const x=day(cur).ex[i];
    openSheet(esc(x.n), `<p>${x.min} phút · ${nf(x.kcal)} kcal</p><button class="btn danger" id="xDel">Xóa hoạt động</button>`, ()=>{ $("#xDel").onclick=()=>{ day(cur).ex.splice(i,1); save(); closeSheet(); render(); }; }); });
  $("#wAdd").onclick=()=>weightSheet(()=>render(), cur);
  const nt=$("#note"); nt.onchange=()=>{ day(cur).note=nt.value; save(); };
  bindFast();
}
function addPlanMeals(date, meals){
  if(!meals || !meals.length) return;
  const d = day(date);
  meals.forEach(pm=>{ pm.items.forEach(it=>{ const F=getFood("i_"+it.id); if(F) d.m[pm.slot].push(makeEntry(F, it.g, "g")); }); });
  save(); toast("Đã ghi vào nhật ký.");
}

/* ----- Tìm món ----- */
let searchCat = "recent";
function foodSearch(meal){
  const cats = [["recent","Gần đây"],["my","Món của tôi"]].concat(FOOD_CATS);
  openSheet("Thêm vào "+MEALS.find(x=>x[0]===meal)[1].toLowerCase(), `
    <input id="q" type="search" placeholder="Tìm món: phở, cơm tấm, trứng…" autocomplete="off">
    <div class="chips scroll" style="margin:10px 0 4px">${cats.map(([c,l])=>`<span class="chip ${c===searchCat?"on":""}" data-c="${c}">${l}</span>`).join("")}</div>
    <div id="res"></div>
    <button class="btn sec" id="newFood">+ Tạo món mới</button>`, sh=>{
      const q=$("#q");
      const run=()=>{
        const s = norm(q.value.trim()); let list;
        if(s){ const words=s.split(/\s+/); list = SEARCH_INDEX().filter(f=>{ const n=norm(f.n); return words.every(w=>n.includes(w)); })
          .sort((a,b)=>norm(a.n).indexOf(words[0])-norm(b.n).indexOf(words[0]) || a.n.length-b.n.length).slice(0,60); }
        else if(searchCat==="recent") list = (S.recent||[]).map(getFood).filter(Boolean);
        else if(searchCat==="my") list = S.custom||[];
        else list = Object.values(DB).filter(f=>f.cat===searchCat);
        $("#res").innerHTML = list.length ? list.map(f=>`<div class="li" data-f="${f.id}"><div class="t"><b>${esc(f.n)}</b><span>1 ${esc(f.un)} · ${nf(f.k)} kcal</span></div><button class="add" data-qa="${f.id}" aria-label="Thêm nhanh">+</button></div>`).join("")
          : `<p class="muted" style="padding:10px 0">${s?"Không tìm thấy. Hãy tạo món mới.":searchCat==="recent"?"Chưa có món gần đây.":"Chưa có món nào."}</p>`;
        $$("#res [data-f]").forEach(r=>r.onclick=ev=>{ if(ev.target.closest("[data-qa]")) return; foodDetail(getFood(r.dataset.f), meal); });
        $$("#res [data-qa]").forEach(b=>b.onclick=()=>{ addEntry(meal, makeEntry(getFood(b.dataset.qa),1,"u")); b.textContent="✓"; });
      };
      q.oninput=run;
      $$("#sheet [data-c]").forEach(c=>c.onclick=()=>{ searchCat=c.dataset.c; q.value=""; $$("#sheet [data-c]").forEach(x=>x.classList.toggle("on",x===c)); run(); });
      $("#newFood").onclick=()=>customFoodSheet(meal);
      run();
    });
}
function addEntry(meal, e, date){
  const d = day(date||cur); d.m[meal].push(e);
  S.recent = [e.id].concat((S.recent||[]).filter(x=>x!==e.id)).slice(0,30);
  save(); if(tab==="home") render(); toast("Đã thêm "+e.n);
}
function foodDetail(F, meal, editIdx){
  const editing = editIdx!=null; const old = editing ? day(cur).m[meal][editIdx] : null;
  let mode = old?old.m:(F.cat==="nl"?"g":"u"), q = old?old.q:(mode==="g"?100:1), tMeal = meal;
  const html = `
    <div class="seg" id="mode"><button data-m="u">${esc(F.un)} (${F.ug} g)</button><button data-m="g">Gam</button></div>
    <label class="l">Số lượng</label>
    <div class="stepper"><button id="qm">−</button><input id="qv" inputmode="decimal"><button id="qp">+</button></div>
    <div class="big" id="kc"></div><p class="muted" style="text-align:center;margin:0">kcal</p>
    <div class="macros" id="mc"></div>
    <label class="l">Bữa</label><div class="seg" id="ml">${MEALS.map(([m,n])=>`<button data-ml="${m}">${n.replace("Bữa ","")}</button>`).join("")}</div>
    ${HAND[F.cat]?`<p class="muted">✋ ${HAND[F.cat]}</p>`:""}
    <button class="btn" id="ok">${editing?"Lưu thay đổi":"Thêm vào nhật ký"}</button>
    ${editing?`<button class="btn danger" id="del">Xóa khỏi nhật ký</button>`:""}`;
  openSheet(esc(F.n), html, ()=>{
    const qv=$("#qv");
    const upd=()=>{ $$("#mode button").forEach(b=>b.classList.toggle("on",b.dataset.m===mode)); $$("#ml button").forEach(b=>b.classList.toggle("on",b.dataset.ml===tMeal));
      const e = makeEntry(F, num(qv.value)||0, mode);
      $("#kc").textContent = nf(e.k);
      $("#mc").innerHTML = [["Đạm",e.p,"--p"],["Tinh bột",e.c,"--c"],["Chất béo",e.f,"--f"]].map(([n,v,c])=>`<div style="text-align:center"><span>${n}</span><b style="color:var(${c})">${fmt1(v)} g</b></div>`).join(""); };
    qv.value = String(q).replace(".",",");
    $$("#mode button").forEach(b=>b.onclick=()=>{ if(b.dataset.m===mode) return; const v=num(qv.value)||0; mode=b.dataset.m; qv.value = mode==="g" ? Math.round(v*F.ug) : String(r1(v/F.ug)).replace(".",","); upd(); });
    $$("#ml button").forEach(b=>b.onclick=()=>{ tMeal=b.dataset.ml; upd(); });
    const stp = mode=> mode==="g"?10:0.5;
    $("#qm").onclick=()=>{ qv.value=String(Math.max(0,r1((num(qv.value)||0)-stp(mode)))).replace(".",","); upd(); };
    $("#qp").onclick=()=>{ qv.value=String(r1((num(qv.value)||0)+stp(mode))).replace(".",","); upd(); };
    qv.oninput=upd; upd();
    $("#ok").onclick=()=>{ const v=num(qv.value); if(!(v>0)) return toast("Nhập số lượng lớn hơn 0.");
      const e = makeEntry(F, v, mode);
      if(editing){ day(cur).m[meal].splice(editIdx,1); day(cur).m[tMeal].push(e); save(); closeSheet(); render(); }
      else { closeSheet(); addEntry(tMeal, e); } };
    if(editing) $("#del").onclick=()=>{ day(cur).m[meal].splice(editIdx,1); save(); closeSheet(); render(); };
  });
}
function entrySheet(meal, i){
  const e = day(cur).m[meal][i]; const F = getFood(e.id);
  if(F) return foodDetail(F, meal, i);
  openSheet(esc(e.n), `<p>${qtyText(e)} · ${nf(e.k)} kcal</p><button class="btn danger" id="del">Xóa khỏi nhật ký</button>`, ()=>{ $("#del").onclick=()=>{ day(cur).m[meal].splice(i,1); save(); closeSheet(); render(); }; });
}
function customFoodSheet(meal, editId){
  const F = editId ? S.custom.find(f=>f.id===editId) : {n:"",un:"phần",ug:100,k:"",p:"",c:"",f:""};
  openSheet(editId?"Sửa món":"Tạo món mới", `
    <label class="l">Tên món</label><input id="cn" value="${esc(F.n)}" placeholder="VD: Bún chả nhà làm">
    <div class="row"><div><label class="l">Đơn vị</label><input id="cu" value="${esc(F.un)}"></div><div><label class="l">Khối lượng 1 đơn vị (g)</label><input id="cg" inputmode="decimal" value="${F.ug}"></div></div>
    <p class="muted">Giá trị dinh dưỡng cho 1 đơn vị (xem trên nhãn sản phẩm hoặc ước lượng):</p>
    <div class="row"><div><label class="l">Năng lượng (kcal)</label><input id="ck" inputmode="decimal" value="${F.k}"></div><div><label class="l">Đạm (g)</label><input id="cp" inputmode="decimal" value="${F.p}"></div></div>
    <div class="row"><div><label class="l">Tinh bột (g)</label><input id="cc" inputmode="decimal" value="${F.c}"></div><div><label class="l">Chất béo (g)</label><input id="cf" inputmode="decimal" value="${F.f}"></div></div>
    <p class="muted" id="chk"></p>
    <button class="btn" id="cs">Lưu món</button>`, ()=>{
      const chk=()=>{ const k=num($("#ck").value)||0, est=(num($("#cp").value)||0)*4+(num($("#cc").value)||0)*4+(num($("#cf").value)||0)*9;
        $("#chk").textContent = est>0 && k>0 && Math.abs(est-k)/k>0.2 ? "Lưu ý: đạm×4 + tinh bột×4 + béo×9 = "+nf(est)+" kcal, khác số kcal bạn nhập." : ""; };
      ["#ck","#cp","#cc","#cf"].forEach(s=>$(s).oninput=chk);
      $("#cs").onclick=()=>{
        const n=$("#cn").value.trim(), k=num($("#ck").value);
        if(!n || !(k>=0)) return toast("Nhập tên món và số kcal.");
        const obj = {id:editId||("c_"+Date.now()), n, cat:"my", un:$("#cu").value.trim()||"phần", ug:num($("#cg").value)||100, k, p:num($("#cp").value)||0, c:num($("#cc").value)||0, f:num($("#cf").value)||0};
        S.custom = S.custom||[];
        if(editId) S.custom[S.custom.findIndex(f=>f.id===editId)] = obj; else S.custom.unshift(obj);
        save();
        if(meal) foodDetail(obj, meal); else { closeSheet(); render(); }
      };
    });
}
function exerciseSheet(date, preset){
  let type = preset?preset.type:"di_bo";
  const w = latestWeight();
  openSheet("Thêm vận động", `
    <div class="chips">${Object.keys(ACTIVITIES).map(id=>`<span class="chip ${id===type?"on":""}" data-a="${id}">${ACTIVITIES[id].n}</span>`).join("")}</div>
    <label class="l">Thời gian (phút)</label><div class="stepper"><button id="mm">−</button><input id="mv" inputmode="numeric" value="${preset?preset.min:30}"><button id="mp">+</button></div>
    <div class="big" id="ek"></div><p class="muted" style="text-align:center;margin:0">kcal (ước tính theo cân nặng ${fmt1(w)} kg)</p>
    <button class="btn" id="eo">Ghi vào nhật ký</button>`, ()=>{
      const upd=()=>{ $$("#sheet [data-a]").forEach(c=>c.classList.toggle("on",c.dataset.a===type)); $("#ek").textContent = nf(ACTIVITIES[type].met*w*(num($("#mv").value)||0)/60); };
      $$("#sheet [data-a]").forEach(c=>c.onclick=()=>{ type=c.dataset.a; upd(); });
      $("#mm").onclick=()=>{ $("#mv").value=Math.max(5,(num($("#mv").value)||0)-5); upd(); };
      $("#mp").onclick=()=>{ $("#mv").value=(num($("#mv").value)||0)+5; upd(); };
      $("#mv").oninput=upd; upd();
      $("#eo").onclick=()=>{ const min=num($("#mv").value); if(!(min>0)) return toast("Nhập số phút.");
        day(date).ex.push({type, n:ACTIVITIES[type].n, min, kcal:Math.round(ACTIVITIES[type].met*w*min/60)}); save(); closeSheet(); render(); toast("Đã ghi vận động."); };
    });
}
function stepsSheet(){
  openSheet("Số bước hôm "+(cur===todayStr()?"nay":dm(cur)), `<input id="sv" inputmode="numeric" value="${(peekDay(cur)||{}).st||""}" placeholder="VD: 7500"><button class="btn" id="so">Lưu</button>`,
    ()=>{ $("#so").onclick=()=>{ const v=Math.round(num($("#sv").value)); if(!(v>=0)) return; day(cur).st=v; save(); closeSheet(); render(); }; });
}
function weightSheet(after, date){
  date = date || todayStr();
  openSheet("Cân nặng "+(date===todayStr()?"hôm nay":dm(date)), `
    <div class="stepper"><button id="wm">−</button><input id="wv" inputmode="decimal" value="${fmt1((S.weights||{})[date]||latestWeight())}"><button id="wp">+</button></div>
    <p class="muted">Cân buổi sáng, sau khi đi vệ sinh, trước khi ăn. Cân nặng dao động 0,5–1,5 kg mỗi ngày do nước và muối, hãy nhìn xu hướng cả tuần.</p>
    <button class="btn" id="wo">Lưu</button>`, ()=>{
      $("#wm").onclick=()=>{ $("#wv").value=fmt1((num($("#wv").value)||0)-0.1); };
      $("#wp").onclick=()=>{ $("#wv").value=fmt1((num($("#wv").value)||0)+0.1); };
      $("#wo").onclick=()=>{ const v=num($("#wv").value); if(!(v>25&&v<350)) return toast("Nhập số cân hợp lệ.");
        S.weights=S.weights||{}; S.weights[date]=r1(v); save(); closeSheet(); after&&after(); };
    });
}

/* ----- Nhịn ăn gián đoạn ----- */
function fastCard(){
  const F = S.fast || {h:16,start:null,hist:[]};
  if(!F.start) return `<div class="card"><h2>⏱ Nhịn ăn gián đoạn <button class="act" id="fCfg">${F.h}:${24-F.h}</button></h2>
    <p class="muted" style="margin:0 0 6px">Không bắt buộc. Chỉ phù hợp với người khỏe mạnh; người tiểu đường, đau dạ dày hay đang mang thai không nên áp dụng.</p>
    <button class="btn sec" id="fStart" style="margin-top:6px">Bắt đầu nhịn ${F.h} giờ</button></div>`;
  return `<div class="card"><h2>⏱ Đang nhịn ăn <button class="act" id="fCfg">${F.h}:${24-F.h}</button></h2>
    <div class="row"><div class="ring" style="width:110px;height:110px;flex:0 0 110px" id="fRing"></div><div id="fTxt"></div></div>
    <button class="btn sec" id="fStop">Kết thúc nhịn ăn</button></div>`;
}
function bindFast(){
  const F = S.fast = S.fast || {h:16,start:null,hist:[]};
  const cfg=$("#fCfg"); if(cfg) cfg.onclick=()=>{
    openSheet("Kiểu nhịn ăn", `<div class="chips">${[12,14,16,18,20].map(h=>`<span class="chip ${h===F.h?"on":""}" data-h="${h}">${h}:${24-h}</span>`).join("")}</div>
      <p class="muted">Ví dụ 16:8: nhịn 16 giờ (tính cả giấc ngủ), ăn trong 8 giờ còn lại. Trong giờ nhịn chỉ uống nước, trà, cà phê không đường.</p>
      <h3>Lịch sử</h3>${(F.hist||[]).slice(-7).reverse().map(x=>`<div class="li"><div class="t"><b>${dm(ymd(new Date(x.s)))}</b><span>${fmt1((x.e-x.s)/3600000)} giờ / mục tiêu ${x.h} giờ</span></div><span>${(x.e-x.s)/3600000>=x.h?"✓ Đạt":"Chưa đạt"}</span></div>`).join("")||`<p class="muted">Chưa có.</p>`}`,
      ()=>{ $$("#sheet [data-h]").forEach(c=>c.onclick=()=>{ F.h=+c.dataset.h; save(); closeSheet(); render(); }); });
  };
  const st=$("#fStart"); if(st) st.onclick=()=>{ F.start=Date.now(); save(); render(); };
  const sp=$("#fStop"); if(sp) sp.onclick=()=>{ F.hist=F.hist||[]; F.hist.push({s:F.start,e:Date.now(),h:F.h}); F.start=null; save(); render(); toast("Đã lưu lần nhịn ăn."); };
  if(F.start){
    const tick=()=>{ const el=(Date.now()-F.start)/1000, goal=F.h*3600, left=goal-el;
      const r=$("#fRing"); if(!r){ clearInterval(fastTimer); return; }
      r.innerHTML = ringSVG(el/goal,110,10,cssv(left<=0?"--good":"--pri"))+`<div class="mid"><b style="font-size:16px">${Math.min(100,Math.round(el/goal*100))}%</b></div>`;
      const hh=x=>{ x=Math.max(0,Math.floor(x)); return String(Math.floor(x/3600)).padStart(2,"0")+":"+String(Math.floor(x%3600/60)).padStart(2,"0")+":"+String(x%60).padStart(2,"0"); };
      const end=new Date(F.start+goal*1000);
      $("#fTxt").innerHTML = `<div class="muted">Đã nhịn</div><b style="font-size:22px">${hh(el)}</b><div class="muted">${left>0?"Còn "+hh(left)+" · tới "+String(end.getHours()).padStart(2,"0")+":"+String(end.getMinutes()).padStart(2,"0"):"Đã đạt mục tiêu 🎉"}</div>`; };
    tick(); fastTimer=setInterval(tick,1000);
  }
}

/* ======================= TAB: THỐNG KÊ ======================= */
function viewStats(){
  $("#top").innerHTML = `<h1>Thống kê</h1>`;
  const g = G(), t = todayStr(), n = statRange;
  const dates = Array.from({length:n},(_,i)=>addDays(t,i-n+1));
  const T = dates.map(totals);
  const logged = T.filter(x=>x.n>0);
  const avg = k => logged.length ? logged.reduce((a,x)=>a+x[k],0)/logged.length : 0;
  const okDays = logged.filter(x=>x.k <= (g.kcal+x.burn)*1.1).length;
  let h = `<div class="seg" style="margin-bottom:12px"><button data-r="7" class="${n===7?"on":""}">7 ngày</button><button data-r="30" class="${n===30?"on":""}">30 ngày</button></div>`;
  h += `<div class="card"><h2>Năng lượng nạp vào</h2>
    <div class="stats three" style="margin-bottom:10px"><div class="stat"><span>Trung bình</span><b>${nf(avg("k"))}</b></div><div class="stat"><span>Mục tiêu</span><b>${nf(g.kcal)}</b></div><div class="stat"><span>Ngày đạt</span><b>${okDays}/${logged.length}</b></div></div>
    <div class="legend"><span><i style="background:var(--p)"></i>kcal đã ăn</span><span><i class="ln"></i>Mục tiêu</span></div>
    ${barChart(T.map(x=>Math.round(x.k)), dates.map((d,i)=>n===7?WD[parseD(d).getDay()]:(i%5===4?dm(d):"")), dates.map((d,i)=>dm(d)+": "+nf(T[i].k)+" kcal"+(T[i].burn?" · đốt "+nf(T[i].burn):"")), g.kcal, cssv("--p"))}
    <p class="muted">Chỉ tính những ngày có ghi nhật ký. Ngày đạt: không vượt quá 10% mục tiêu (đã cộng calo vận động).</p></div>`;
  const P=avg("p"), C=avg("c"), F=avg("f"), tot=P*4+C*4+F*9||1;
  h += `<div class="card"><h2>Tỷ lệ dinh dưỡng trung bình</h2><div class="row" style="align-items:center">
    <div style="flex:0 0 130px">${donut([{v:P*4,color:cssv("--p")},{v:C*4,color:cssv("--c")},{v:F*9,color:cssv("--f")}],130)}</div>
    <div>${[["Đạm",P,4,"--p",g.protein],["Tinh bột",C,4,"--c",g.carb],["Chất béo",F,9,"--f",g.fat]].map(([nm,v,m,c,gg])=>
      `<div style="margin-bottom:8px"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(${c});margin-right:6px"></i><b>${nm}</b> ${Math.round(v*m/tot*100)}%<div class="muted">${Math.round(v)} g / mục tiêu ${gg} g</div></div>`).join("")}</div></div>
    ${logged.length && P < g.protein*0.8 ? `<p class="note" style="margin:8px 0 0">Bạn đang ăn thiếu đạm. Thêm trứng, ức gà, cá, đậu phụ hoặc sữa chua để no lâu và giữ cơ.</p>`:""}</div>`;
  const pts = Object.keys(S.weights||{}).sort().map(d=>({date:d, v:S.weights[d]}));
  if(!pts.length || pts[0].date > (S.profile.start||t)) pts.unshift({date:S.profile.start||t, v:S.profile.weight});
  const first = pts[0].v, last = pts[pts.length-1].v, dir = S.profile.goal==="gain"?-1:1;
  const left = dir*(last - S.profile.target);
  const ge = calcGoal(S.profile, last);
  const eta = left>0 && ge.expRate*dir>0.05 ? addDays(t, Math.ceil(left/(ge.expRate*dir)*7)) : null;
  h += `<div class="card"><h2>Cân nặng <button class="act" id="wAdd2">+ Ghi cân</button></h2>
    <div class="stats three" style="margin-bottom:10px"><div class="stat"><span>Ban đầu</span><b>${fmt1(first)}</b></div><div class="stat"><span>Hiện tại</span><b>${fmt1(last)}</b></div><div class="stat"><span>Thay đổi</span><b>${last-first>0?"+":""}${fmt1(last-first)}</b></div></div>
    <div class="legend"><span><i style="background:var(--p)"></i>Cân nặng (kg)</span><span><i class="ln"></i>Mục tiêu</span></div>
    ${lineChart(pts, S.profile.goal==="keep"?null:S.profile.target, cssv("--p"))}
    <p class="muted">BMI hiện tại ${fmt1(bmi(S.profile.height,last))}.${eta?" Với tốc độ hiện tại, dự kiến đạt mục tiêu khoảng "+dm(eta)+"/"+parseD(eta).getFullYear()+".":left<=0&&S.profile.goal!=="keep"?" Bạn đã đạt mục tiêu! 🎉":""}</p></div>`;
  const W = dates.map(d=>(peekDay(d)||{}).w||0);
  h += `<div class="card"><h2>Nước uống</h2><div class="legend"><span><i style="background:var(--p)"></i>ml mỗi ngày</span><span><i class="ln"></i>Mục tiêu</span></div>
    ${barChart(W, dates.map((d,i)=>n===7?WD[parseD(d).getDay()]:(i%5===4?dm(d):"")), dates.map((d,i)=>dm(d)+": "+nf(W[i])+" ml"), g.water, cssv("--p"))}</div>`;
  h += `<div class="card"><h2>Lịch tháng ${parseD(t).getMonth()+1}</h2>${calendar(g)}
    <div class="legend" style="margin-top:8px"><span><i style="background:var(--pri-soft);border:1px solid var(--pri)"></i>✓ Đạt mục tiêu</span><span><i style="background:var(--warn-bg);border:1px solid var(--warn)"></i>↑ Vượt mục tiêu</span></div>
    <p class="muted">Chuỗi ghi nhật ký liên tục: <b>${streak()}</b> ngày.</p></div>`;
  if((S.planHist||[]).length) h += `<div class="card"><h2>Các tuần đã qua</h2><table><tr><th>Tuần</th><th class="n">Cân đầu</th><th class="n">Cân cuối</th><th class="n">kcal</th><th class="n">Ăn TB</th></tr>`+
    S.planHist.map(x=>`<tr><td>${x.week}<br><span class="muted">${dm(x.start)}</span></td><td class="n">${fmt1(x.startWeight)}</td><td class="n">${fmt1(x.endWeight)}</td><td class="n">${nf(x.kcal)}</td><td class="n">${x.avg?nf(x.avg):"–"}</td></tr>${x.msg?`<tr><td colspan="5" class="muted">${esc(x.msg)}</td></tr>`:""}`).join("")+`</table></div>`;
  $("#app").innerHTML = h;
  $$("[data-r]").forEach(b=>b.onclick=()=>{ statRange=+b.dataset.r; render(); });
  $("#wAdd2").onclick=()=>weightSheet(()=>render());
  bindTips($("#app"));
}
function calendar(g){
  const t=todayStr(), d=parseD(t), first=new Date(d.getFullYear(), d.getMonth(), 1), days=new Date(d.getFullYear(), d.getMonth()+1, 0).getDate();
  let h = `<div class="cal">`+["T2","T3","T4","T5","T6","T7","CN"].map(x=>`<div class="h">${x}</div>`).join("");
  for(let i=0;i<(first.getDay()+6)%7;i++) h += `<div></div>`;
  for(let i=1;i<=days;i++){
    const s = ymd(new Date(d.getFullYear(), d.getMonth(), i)), T = totals(s);
    let cls="", mark="";
    if(T.n>0){ if(T.k <= (g.kcal+T.burn)*1.1){ cls="ok"; mark="✓"; } else { cls="over"; mark="↑"; } }
    h += `<div class="d ${cls} ${s===t?"today":""}"><b>${i}</b>${mark}</div>`;
  }
  return h+`</div>`;
}
function streak(){ let n=0, d=todayStr(); if(totals(d).n===0) d=addDays(d,-1); while(totals(d).n>0){ n++; d=addDays(d,-1); } return n; }

/* ======================= TAB: THỰC ĐƠN ======================= */
function viewPlan(){
  $("#top").innerHTML = `<h1>Thực đơn tuần</h1><div class="sub">Tự lập theo mục tiêu và thực phẩm bạn chọn</div>`;
  if(!S.plan) newPlanWeek();
  const P = S.plan, t = todayStr(), age = diffDays(P.start, t);
  if(planDay===null) planDay = clamp(age,0,6);
  let h = "";
  if(age>=7) h += `<div class="note ok">Tuần ${P.week} đã kết thúc. <b id="newW" style="text-decoration:underline">Cân và tạo thực đơn tuần ${P.week+1}</b></div>`;
  const g = calcGoal(S.profile, P.startWeight);
  if(g.dir===1 && g.expRate < g.reqRate*0.95) h += `<div class="note">Mức an toàn với bạn là giảm khoảng ${fmt1(g.expRate)} kg/tuần (không ăn dưới ${minKcal(S.profile)} kcal, không cắt quá 25% nhu cầu).</div>`;
  h += `<div class="card"><h2>Tuần ${P.week} · ${dm(P.start)}–${dm(addDays(P.start,6))} <button class="act" id="pCfg">Tùy chỉnh</button></h2>
    <div class="stats"><div class="stat"><span>Mỗi ngày</span><b>${nf(P.kcal)}</b> kcal</div><div class="stat"><span>Dự kiến</span><b>${g.dir===0?"Giữ cân":(g.dir===1?"−":"+")+fmt1(Math.abs(P.expRate))+" kg"}</b>${g.dir===0?"":"/tuần"}</div></div>
    <p class="muted">Thịt cá cân lúc sống; cơm, bún, khoai cân lúc chín. Uống đủ nước, hạn chế nước ngọt, rượu bia, đồ chiên.</p></div>`;
  h += `<div class="chips scroll" style="margin-bottom:10px">`+P.days.map((_,i)=>{ const s=addDays(P.start,i); return `<span class="chip ${i===planDay?"on":""}" data-pd="${i}" style="text-align:center;line-height:1.2">${WD[parseD(s).getDay()]}${s===t?" •":""}<br><small>${dm(s)}</small></span>`; }).join("")+`</div>`;
  const D = P.days[planDay], date = addDays(P.start, planDay), tot = D.meals.reduce((a,m)=>a+m.k,0);
  h += `<div class="card"><h2>Ngày ${planDay+1}: ${nf(tot)} kcal</h2>`;
  D.meals.forEach((m,j)=>{
    h += `<div style="border-top:${j?"1px solid var(--line)":"0"};padding:10px 0"><div class="meal-h"><div class="t"><b>${m.name}</b><span>${esc(m.dish)}</span></div><span class="k" style="font-weight:600">${nf(m.k)} kcal</span></div>
      <table style="margin-top:6px"><tr><th>Thực phẩm</th><th class="n">Lượng</th><th class="n">kcal</th></tr>${m.items.map(itemRow).join("")}</table>
      <button class="btn sm sec" style="margin-top:8px" data-log="${j}">Ghi vào nhật ký ${dayLabel(date).toLowerCase()}</button></div>`;
  });
  h += `</div><button class="btn sec" id="regen">Đổi món cả tuần (giữ nguyên calo)</button><button class="btn ghost" id="shop">Danh sách đi chợ</button><div id="shopL"></div>`;
  $("#app").innerHTML = h;
  $$("[data-pd]").forEach(c=>c.onclick=()=>{ planDay=+c.dataset.pd; render(); });
  $$("[data-log]").forEach(b=>b.onclick=()=>{ addPlanMeals(date, [D.meals[+b.dataset.log]]); b.textContent="✓ Đã ghi"; });
  $("#regen").onclick=()=>{ regenPlan(); render(); toast("Đã đổi món."); };
  $("#pCfg").onclick=planPrefsSheet;
  const nw=$("#newW"); if(nw) nw.onclick=()=>weightSheet(()=>{ const msg=newPlanWeek(); planDay=0; render(); if(msg) setTimeout(()=>alert(msg),50); });
  $("#shop").onclick=()=>{ const sum={};
    P.days.forEach(d=>d.meals.forEach(m=>m.items.forEach(it=>{ sum[it.id]=(sum[it.id]||0)+it.g; })));
    const rows = INGR_GROUPS.concat([["oil","Gia vị"]]).map(([gk,label])=>{ const ids=Object.keys(sum).filter(id=>INGR[id].g===gk); if(!ids.length) return "";
      return `<tr><th colspan="2">${label}</th></tr>`+ids.map(id=>{ const F=INGR[id], v=sum[id]; const tx=F.egg?(v/50)+" quả":(v>=1000?fmt1(v/1000)+(F.ml?" lít":" kg"):v+(F.ml?" ml":" g")); return `<tr><td>${F.n}${F.s?" <span class='muted'>("+F.s+")</span>":""}</td><td class="n">${tx}</td></tr>`; }).join(""); }).join("");
    $("#shopL").innerHTML = `<div class="card" style="margin-top:12px"><h2>Đi chợ cho 7 ngày</h2><p class="muted">Cơm, bún, khoai là lượng chín. Gạo sống ≈ 40% lượng cơm chín.</p><table>${rows}</table></div>`; };
}
function itemRow(it){
  const F = INGR[it.id]; let amt = it.g+(F.ml?" ml":" g"), hint="";
  if(F.egg) amt = (it.g/50)+" quả";
  else if(F.u){ const q=it.g/F.u[0]; hint = "≈ "+(Math.abs(q-Math.round(q))<0.13?Math.round(q):fmt1(q))+" "+F.u[1]; }
  return `<tr><td>${esc(F.n)}${F.s?" <span class='muted'>("+F.s+")</span>":""}${hint?"<br><span class='muted'>"+hint+"</span>":""}</td><td class="n">${amt}</td><td class="n">${Math.round(F.k*it.g/100)}</td></tr>`;
}
function planPrefsSheet(){
  const p = S.profile; p.foods = p.foods || DEFAULT_INGR.slice();
  openSheet("Tùy chỉnh thực đơn", `<p class="muted" style="margin-top:0">Chọn thực phẩm dễ mua với bạn. Cần ít nhất 1 tinh bột, 2 đạm, 2 rau, 1 quả.</p>`+
    INGR_GROUPS.map(([gk,l])=>`<h3>${l}</h3><div class="chips">`+Object.keys(INGR).filter(id=>INGR[id].g===gk).map(id=>`<span class="chip ${p.foods.includes(id)?"on":""}" data-i="${id}">${INGR[id].n}</span>`).join("")+`</div>`).join("")+
    `<label class="l">Số bữa mỗi ngày</label><div class="seg" id="mls">${[3,4,5].map(n=>`<button data-n="${n}" class="${(p.meals||3)===n?"on":""}">${n} bữa</button>`).join("")}</div>
    <button class="btn" id="pSave">Lưu và lập lại thực đơn tuần này</button>`, ()=>{
      let meals = p.meals||3;
      $$("#sheet [data-i]").forEach(c=>c.onclick=()=>c.classList.toggle("on"));
      $$("#mls button").forEach(b=>b.onclick=()=>{ meals=+b.dataset.n; $$("#mls button").forEach(x=>x.classList.toggle("on",x===b)); });
      $("#pSave").onclick=()=>{ const foods=$$("#sheet [data-i].on").map(c=>c.dataset.i); const cnt=gk=>foods.filter(id=>INGR[id].g===gk).length;
        if(cnt("carb")<1||cnt("prot")<2||cnt("veg")<2||cnt("fruit")<1) return toast("Cần ít nhất 1 tinh bột, 2 đạm, 2 rau, 1 quả.");
        p.foods=foods; p.meals=meals; regenPlan(); closeSheet(); render(); toast("Đã lập lại thực đơn."); };
    });
}

/* ======================= TAB: TẬP LUYỆN ======================= */
function viewTrain(){
  $("#top").innerHTML = `<h1>Tập luyện</h1><div class="sub">Lịch tập tăng dần theo tuần</div>`;
  if(!S.plan) newPlanWeek();
  const P = S.plan, t = todayStr(), w = P.startWeight;
  P.done = P.done || {};
  const sessions = P.ex.filter(x=>!x.rest), weekK = sessions.reduce((a,x)=>a+x.kcal,0);
  const steps = Math.min(10000, 6000+(P.week-1)*1000);
  let h = `<div class="card"><h2>Tuần ${P.week} <button class="act" id="tCfg">Tùy chỉnh</button></h2><div class="stats three">
    <div class="stat"><span>Buổi tập</span><b>${Object.keys(P.done).length}/${sessions.length}</b></div><div class="stat"><span>Tiêu hao</span><b>${nf(weekK)}</b></div><div class="stat"><span>Bước/ngày</span><b>${nf(steps)}</b></div></div>
    <p class="muted">Tuần đầu tập nhẹ, các tuần sau tăng dần. Nên có 2 buổi tập cơ mỗi tuần để giữ cơ khi giảm cân. Đau ngực, chóng mặt hay khó thở thì dừng ngay.</p></div>`;
  P.ex.forEach((x,i)=>{ const s=addDays(P.start,i);
    h += `<div class="card"><h2><span>${WD[parseD(s).getDay()]} ${dm(s)}${s===t?" · Hôm nay":""}</span></h2>`;
    if(x.rest) h += `<p style="margin:0"><b>Nghỉ chủ động.</b> <span class="muted">Đi bộ nhẹ cho đủ ${nf(steps)} bước, giãn cơ 10 phút.</span></p>`;
    else { h += `<p style="margin:0 0 4px"><b>${esc(x.name)}</b> · ${x.min} phút · ≈ ${nf(x.kcal)} kcal</p>`;
      if(x.list) h += `<ul style="margin:4px 0;padding-left:20px">${x.list.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`;
      h += `<p class="muted" style="margin:4px 0">${esc(x.how)}${x.extra?" "+esc(x.extra):""}</p>`;
      h += P.done[i] ? `<p class="note ok" style="margin:8px 0 0">✓ Đã tập và ghi vào nhật ký</p>` : `<button class="btn sm" data-done="${i}" style="margin-top:6px">Đã tập xong, ghi vào nhật ký</button>`; }
    h += `</div>`; });
  h += `<button class="btn sec" id="exOther">+ Ghi hoạt động khác hôm nay</button>`;
  $("#app").innerHTML = h;
  $$("[data-done]").forEach(b=>b.onclick=()=>{ const i=+b.dataset.done, x=P.ex[i], s=addDays(P.start,i);
    day(s).ex.push({type:x.type, n:x.name, min:x.min, kcal:x.kcal}); P.done[i]=1; save(); render(); toast("Tuyệt vời! Đã ghi buổi tập."); });
  $("#exOther").onclick=()=>exerciseSheet(t);
  $("#tCfg").onclick=trainPrefsSheet;
}
function trainPrefsSheet(){
  const p = S.profile;
  openSheet("Tùy chỉnh lịch tập", `<label class="l">Hình thức bạn làm được</label><div class="chips">${Object.keys(ACTIVITIES).filter(id=>!["viec_nha","di_bo_cham"].includes(id)).map(id=>`<span class="chip ${(p.exTypes||[]).includes(id)?"on":""}" data-t="${id}">${ACTIVITIES[id].n}</span>`).join("")}</div>
    <div class="row"><div><label class="l">Số buổi mỗi tuần</label><select id="ed">${[0,1,2,3,4,5,6,7].map(n=>`<option ${+p.exDays===n?"selected":""}>${n}</option>`).join("")}</select></div>
    <div><label class="l">Phút mỗi buổi</label><select id="em">${[20,30,40,45,60,75,90].map(n=>`<option ${+p.exMin===n?"selected":""}>${n}</option>`).join("")}</select></div></div>
    <button class="btn" id="tSave">Lưu</button>`, ()=>{
      $$("#sheet [data-t]").forEach(c=>c.onclick=()=>c.classList.toggle("on"));
      $("#tSave").onclick=()=>{ p.exTypes=$$("#sheet [data-t].on").map(c=>c.dataset.t); p.exDays=+$("#ed").value; p.exMin=+$("#em").value;
        if(p.exDays>0 && !p.exTypes.length) return toast("Chọn ít nhất 1 hình thức.");
        S.plan.ex = exercisePlan(p, S.plan.startWeight, S.plan.week); S.plan.done={}; save(); closeSheet(); render(); };
    });
}

/* ======================= TAB: CÁ NHÂN ======================= */
function viewMe(){
  const p = S.profile, g = G(), w = latestWeight();
  $("#top").innerHTML = `<h1>Cá nhân</h1>`;
  const goalTxt = {lose:"Giảm cân",keep:"Giữ cân",gain:"Tăng cân"}[p.goal];
  let h = `<div class="card"><h2>${goalTxt} <button class="act" id="edit">Sửa hồ sơ</button></h2><div class="stats">
    <div class="stat"><span>Cân hiện tại</span><b>${fmt1(w)}</b> kg</div><div class="stat"><span>Mục tiêu</span><b>${fmt1(p.target)}</b> kg</div>
    <div class="stat"><span>BMI</span><b>${fmt1(bmi(p.height,w))}</b></div><div class="stat"><span>Nhu cầu (TDEE)</span><b>${nf(g.tdee)}</b> kcal</div></div></div>`;
  h += `<div class="card"><h2>Mục tiêu hằng ngày</h2><div class="stats">
    <div class="stat"><span>Năng lượng</span><b>${nf(g.kcal)}</b> kcal</div><div class="stat"><span>Đạm / Tinh bột / Béo</span><b style="font-size:15px">${g.protein} / ${g.carb} / ${g.fat} g</b></div>
    <div class="stat"><span>Nước</span><b>${nf(g.water)}</b> ml</div><div class="stat"><span>Bước chân</span><b>${nf(g.steps)}</b></div></div>
    <div class="row" style="margin-top:6px"><div><label class="l">Tự đặt kcal (để trống = tự tính)</label><input id="kc" inputmode="numeric" value="${p.kcalCustom||""}"></div>
    <div><label class="l">Nước (ml)</label><input id="wg" inputmode="numeric" value="${p.waterGoal||""}" placeholder="${g.water}"></div></div>
    <div class="row"><div><label class="l">Bước chân/ngày</label><input id="sg" inputmode="numeric" value="${p.stepGoal||""}" placeholder="8000"></div><div></div></div>
    <label class="toggle"><span>Cộng calo vận động vào mục tiêu ăn</span><input type="checkbox" id="eb" ${p.eatBack!==false?"checked":""}></label>
    <button class="btn sec" id="gSave">Lưu mục tiêu</button></div>`;
  const r = S.rem||{};
  h += `<div class="card"><h2>Nhắc nhở</h2>${NATIVE?"":`<p class="note">Nhắc nhở chỉ chạy trong bản cài đặt (APK hoặc app iOS), không chạy trong bản web.</p>`}
    <label class="toggle"><span>Nhắc uống nước (9h, 11h, 14h, 16h, 20h)</span><input type="checkbox" data-rem="water" ${r.water?"checked":""}></label>
    <label class="toggle"><span>Nhắc ghi bữa ăn (7h30, 12h, 19h)</span><input type="checkbox" data-rem="meals" ${r.meals?"checked":""}></label>
    <label class="toggle" style="border:0"><span>Nhắc cân sáng Chủ nhật (7h)</span><input type="checkbox" data-rem="weigh" ${r.weigh?"checked":""}></label></div>`;
  h += `<div class="card"><h2>Món của tôi</h2>${(S.custom||[]).length?S.custom.map(f=>`<div class="li" data-cf="${f.id}"><div class="t"><b>${esc(f.n)}</b><span>1 ${esc(f.un)} · ${nf(f.k)} kcal</span></div><span class="muted">Sửa ›</span></div>`).join(""):`<p class="muted" style="margin:0">Chưa có. Tạo món mới khi tìm món trong nhật ký.</p>`}
    <button class="btn sec" id="cfNew">+ Tạo món mới</button></div>`;
  h += `<div class="card"><h2>Sao lưu dữ liệu</h2><p class="muted" style="margin-top:0">Dữ liệu chỉ lưu trên điện thoại. Sao chép mã sao lưu cất đi (Ghi chú, Zalo…); khi đổi máy hoặc cài lại thì dán vào để khôi phục.</p>
    <button class="btn sec" id="bk">Sao chép mã sao lưu</button><label class="l">Dán mã để khôi phục</label><textarea id="rs" rows="2"></textarea><button class="btn ghost" id="rsb">Khôi phục</button>
    <button class="btn danger" id="reset">Xóa toàn bộ dữ liệu</button></div>`;
  h += `<p class="muted" style="padding:0 6px 10px">Vừa Đủ chỉ đưa ra gợi ý chung, không thay cho tư vấn của bác sĩ hay chuyên gia dinh dưỡng. Số liệu dinh dưỡng là gần đúng. Người có bệnh mạn tính, đang mang thai, cho con bú hoặc dưới 18 tuổi nên hỏi bác sĩ trước khi ăn kiêng.</p>`;
  $("#app").innerHTML = h;
  $("#edit").onclick=()=>{ OB = Object.assign({}, p, {weight:latestWeight()}); obStep=0; obEditing=true; renderOnboarding(); };
  $("#gSave").onclick=()=>{ p.kcalCustom=Math.round(num($("#kc").value))||0; if(p.kcalCustom && p.kcalCustom<minKcal(p)) { toast("Không nên ăn dưới "+minKcal(p)+" kcal."); }
    p.waterGoal=Math.round(num($("#wg").value))||0; p.stepGoal=Math.round(num($("#sg").value))||0; p.eatBack=$("#eb").checked; save(); render(); toast("Đã lưu."); };
  $$("[data-rem]").forEach(c=>c.onchange=()=>{ S.rem=S.rem||{}; S.rem[c.dataset.rem]=c.checked; save(); syncReminders(); if(NATIVE) toast(c.checked?"Đã bật nhắc nhở.":"Đã tắt."); });
  $$("[data-cf]").forEach(r=>r.onclick=()=>{ const id=r.dataset.cf;
    openSheet("Món của tôi", `<button class="btn sec" id="cfE">Sửa món</button><button class="btn danger" id="cfD">Xóa món</button>`, ()=>{
      $("#cfE").onclick=()=>customFoodSheet(null,id); $("#cfD").onclick=()=>{ S.custom=S.custom.filter(f=>f.id!==id); save(); closeSheet(); render(); }; }); });
  $("#cfNew").onclick=()=>customFoodSheet(null);
  $("#bk").onclick=async()=>{ const txt=JSON.stringify(S); let ok=Native.copy(txt);
    if(!ok && navigator.share){ try{ await navigator.share({title:"Sao lưu Vừa Đủ", text:txt}); return; }catch(e){ if(e.name==="AbortError") return; } }
    if(!ok && navigator.clipboard){ try{ await navigator.clipboard.writeText(txt); ok=true; }catch(e){} }
    toast(ok?"Đã sao chép mã sao lưu.":"Không sao chép được trên trình duyệt này."); };
  $("#rsb").onclick=()=>{ try{ const d=JSON.parse($("#rs").value); if(!d.profile) throw 0; S=d; save(); syncReminders(); tab="home"; render(); toast("Đã khôi phục."); }catch(e){ toast("Mã sao lưu không hợp lệ."); } };
  $("#reset").onclick=()=>{ if(confirm("Xóa toàn bộ dữ liệu? Không hoàn tác được.")){ S=null; localStorage.removeItem(KEY); if(NATIVE_IOS) window.webkit.messageHandlers.native.postMessage({cmd:"save",data:"null"}); Native.setReminders([]); render(); } };
}

/* ======================= BẮT ĐẦU (ONBOARDING) ======================= */
let OB = null, obStep = 0, obEditing = false;
const OB_STEPS = ["goal","body","size","target","act","ex","result"];
function renderOnboarding(){
  if(!OB) OB = {goal:"lose", sex:"f", age:30, height:160, weight:65, target:58, rate:0.5, activity:1.2, exTypes:["di_bo","tap_nha"], exDays:3, exMin:30};
  $("#nav").style.display="none";
  $("#top").innerHTML = obEditing ? `<div class="datenav"><button id="obX" aria-label="Đóng">✕</button><b>Sửa hồ sơ</b><span style="width:38px"></span></div>` : "";
  let steps = OB_STEPS.filter(s=>!(s==="target" && OB.goal==="keep"));
  const st = steps[obStep]; let h = `<div class="ob"><div class="prog"><div style="width:${(obStep+1)/steps.length*100}%"></div></div>`;
  const opt = (k,v,e,t,s) => `<button class="opt ${OB[k]==v?"on":""}" data-k="${k}" data-v="${v}"><span class="e">${e}</span><span><b>${t}</b>${s?`<span>${s}</span>`:""}</span></button>`;
  if(st==="goal") h += `${obEditing?"":`<p class="muted" style="margin:0 0 4px">Chào mừng đến với Vừa Đủ 👋</p>`}<h2>Mục tiêu của bạn là gì?</h2><p class="muted">App sẽ tính lượng calo và lập thực đơn phù hợp.</p>`+
    opt("goal","lose","🔥","Giảm cân","Giảm mỡ, giữ cơ")+opt("goal","keep","⚖️","Giữ cân","Ăn uống cân bằng")+opt("goal","gain","💪","Tăng cân","Tăng cân lành mạnh");
  if(st==="body") h += `<h2>Giới thiệu về bạn</h2><p class="muted">Dùng để tính năng lượng cơ bản (BMR).</p>`+opt("sex","f","👩","Nữ")+opt("sex","m","👨","Nam")+
    `<label class="l">Tuổi</label><input id="o_age" inputmode="numeric" value="${OB.age}">`;
  if(st==="size") h += `<h2>Chiều cao và cân nặng</h2><label class="l">Chiều cao (cm)</label><input id="o_height" inputmode="decimal" value="${OB.height}">
    <label class="l">Cân nặng hiện tại (kg)</label><input id="o_weight" inputmode="decimal" value="${fmt1(OB.weight)}"><p class="muted" id="o_bmi"></p>`;
  if(st==="target"){ const lo=Math.ceil(18.5*(OB.height/100)**2), hi=Math.floor(22.9*(OB.height/100)**2);
    h += `<h2>Cân nặng mục tiêu</h2><p class="muted">Cân nặng khỏe mạnh với chiều cao ${OB.height} cm: ${lo}–${hi} kg.</p>
    <input id="o_target" inputmode="decimal" value="${fmt1(OB.target)}"><label class="l">Tốc độ mỗi tuần</label>
    <div class="chips">${[0.25,0.5,0.75,1].map(r=>`<span class="chip ${OB.rate==r?"on":""}" data-rate="${r}">${fmt1(r)} kg${r===0.5?" (khuyên dùng)":""}</span>`).join("")}</div><div id="o_eta" style="margin-top:12px"></div>`; }
  if(st==="act") h += `<h2>Công việc hằng ngày của bạn?</h2><p class="muted">Chưa tính các buổi tập thể dục.</p>`+ACT.map(([v,t,s],i)=>opt("activity",v,["🪑","🚶","🧍","🏗️"][i],t,s)).join("");
  if(st==="ex") h += `<h2>Bạn muốn vận động thế nào?</h2><p class="muted">Dùng để lập lịch tập mỗi tuần. Có thể đổi sau.</p>
    <div class="chips">${Object.keys(ACTIVITIES).filter(id=>!["viec_nha","di_bo_cham"].includes(id)).map(id=>`<span class="chip ${OB.exTypes.includes(id)?"on":""}" data-ex="${id}">${ACTIVITIES[id].n}</span>`).join("")}</div>
    <div class="row"><div><label class="l">Số buổi mỗi tuần</label><select id="o_exDays">${[0,1,2,3,4,5,6].map(n=>`<option ${OB.exDays==n?"selected":""}>${n}</option>`).join("")}</select></div>
    <div><label class="l">Phút mỗi buổi</label><select id="o_exMin">${[20,30,40,45,60,75,90].map(n=>`<option ${OB.exMin==n?"selected":""}>${n}</option>`).join("")}</select></div></div>`;
  if(st==="result"){ const g = calcGoal(OB, OB.weight);
    h += `<h2>Kế hoạch của bạn</h2><div class="card" style="text-align:center"><div class="muted">Mỗi ngày nên ăn</div><div class="big" style="margin:4px 0;color:var(--pri)">${nf(g.kcal)}</div><div class="muted">kcal</div>
      <div class="macros"><div><span>Đạm</span><b style="color:var(--p)">${g.protein} g</b></div><div><span>Tinh bột</span><b style="color:var(--c)">${g.carb} g</b></div><div><span>Chất béo</span><b style="color:var(--f)">${g.fat} g</b></div></div></div>
      <div class="stats"><div class="stat"><span>Năng lượng cơ bản</span><b>${nf(g.bmr)}</b> kcal</div><div class="stat"><span>Nhu cầu cả ngày</span><b>${nf(g.tdee)}</b> kcal</div>
      <div class="stat"><span>Nước</span><b>${nf(g.water)}</b> ml</div><div class="stat"><span>Tốc độ</span><b>${g.dir===0?"Giữ cân":fmt1(Math.abs(g.expRate))+" kg"}</b>${g.dir===0?"":"/tuần"}</div></div>
      <p class="muted">Thông số chỉ để tham khảo. Hãy hỏi bác sĩ nếu bạn có bệnh mạn tính, đang mang thai hoặc cho con bú.</p>`; }
  h += `<div class="foot">${obStep>0?`<button class="btn ghost" id="obB" style="flex:0 0 30%">Quay lại</button>`:""}<button class="btn" id="obN">${st==="result"?(obEditing?"Lưu thay đổi":"Bắt đầu"):"Tiếp tục"}</button></div></div>`;
  $("#app").innerHTML = h;
  const x=$("#obX"); if(x) x.onclick=()=>{ OB=null; obEditing=false; tab="me"; render(); };
  $$(".opt").forEach(b=>b.onclick=()=>{ const k=b.dataset.k, v=b.dataset.v; OB[k] = k==="activity"?+v:v; if(k==="goal"){ OB.target = v==="keep"?OB.weight:OB.target; } renderOnboarding(); });
  $$("[data-rate]").forEach(c=>c.onclick=()=>{ OB.rate=+c.dataset.rate; readOB(); renderOnboarding(); });
  $$("[data-ex]").forEach(c=>c.onclick=()=>c.classList.toggle("on"));
  const live=()=>{ readOB();
    const b=$("#o_bmi"); if(b && OB.height>0 && OB.weight>0) b.textContent="BMI: "+fmt1(bmi(OB.height,OB.weight));
    const e=$("#o_eta"); if(e){ const g=calcGoal(OB,OB.weight), diff=Math.abs(OB.weight-OB.target), rate=Math.abs(g.expRate);
      let s = ""; if(bmi(OB.height,OB.target)<18.5) s=`<div class="note bad">Cân nặng này cho BMI ${fmt1(bmi(OB.height,OB.target))}, dưới 18,5 (thiếu cân). Hãy chọn từ ${Math.ceil(18.5*(OB.height/100)**2)} kg.</div>`;
      else if(rate>0.02){ const wk=Math.ceil(diff/rate); s=`<div class="note ok">Dự kiến đạt ${fmt1(OB.target)} kg sau khoảng <b>${wk} tuần</b> (${dm(addDays(todayStr(),wk*7))}/${parseD(addDays(todayStr(),wk*7)).getFullYear()}) với ${nf(g.kcal)} kcal/ngày.</div>`;
        if(rate < OB.rate*0.95 && OB.goal==="lose") s+=`<p class="muted">Tốc độ ${fmt1(OB.rate)} kg/tuần cần ăn dưới mức an toàn, nên app dùng ${fmt1(rate)} kg/tuần.</p>`; }
      e.innerHTML=s; } };
  $$("#app input").forEach(i=>i.oninput=live); live();
  const bk=$("#obB"); if(bk) bk.onclick=()=>{ readOB(); obStep--; renderOnboarding(); };
  $("#obN").onclick=()=>{ readOB();
    if(st==="body" && !(OB.age>=16 && OB.age<=90)) return toast("Tuổi cần từ 16 đến 90.");
    if(st==="size" && !(OB.height>=130 && OB.height<=220 && OB.weight>=35 && OB.weight<=300)) return toast("Kiểm tra lại chiều cao và cân nặng.");
    if(st==="size" && OB.goal==="keep") OB.target = OB.weight;
    if(st==="target"){ if(bmi(OB.height,OB.target)<18.5) return toast("Cân nặng mục tiêu quá thấp.");
      if(OB.goal==="lose" && OB.target>=OB.weight) return toast("Mục tiêu giảm cân phải thấp hơn cân hiện tại.");
      if(OB.goal==="gain" && OB.target<=OB.weight) return toast("Mục tiêu tăng cân phải cao hơn cân hiện tại."); }
    if(st==="ex"){ OB.exTypes=$$("[data-ex].on").map(c=>c.dataset.ex); if(OB.exDays>0 && !OB.exTypes.length) return toast("Chọn ít nhất 1 hình thức, hoặc để 0 buổi."); }
    if(st!=="result"){ obStep++; window.scrollTo(0,0); renderOnboarding(); return; }
    finishOnboarding(); };
}
function readOB(){
  const v = id => { const e=$("#o_"+id); return e ? e.value : null; };
  if(v("age")!==null) OB.age = Math.round(num(v("age")));
  if(v("height")!==null) OB.height = num(v("height"));
  if(v("weight")!==null) OB.weight = r1(num(v("weight")));
  if(v("target")!==null) OB.target = r1(num(v("target")));
  if(v("exDays")!==null) OB.exDays = +v("exDays");
  if(v("exMin")!==null) OB.exMin = +v("exMin");
}
function finishOnboarding(){
  const t = todayStr();
  if(obEditing){
    const keep = S.profile;
    S.profile = Object.assign({}, keep, OB, {weight:keep.weight, start:keep.start});
    S.weights = S.weights||{}; if(r1(OB.weight)!==r1(latestWeight())) S.weights[t] = r1(OB.weight);
    regenPlan(); obEditing=false; OB=null; tab="me"; save(); render(); toast("Đã cập nhật hồ sơ."); return;
  }
  S = {v:1, profile:Object.assign({}, OB, {start:t, foods:DEFAULT_INGR.slice(), meals:3, adj:0}), weights:{[t]:r1(OB.weight)}, days:{}, custom:[], recent:[], fast:{h:16,start:null,hist:[]}, rem:{water:false,meals:false,weigh:true}};
  OB=null; obStep=0;
  newPlanWeek(); save(); syncReminders(); tab="home"; cur=t; render();
}

/* ======================= KHỞI ĐỘNG ======================= */
render();
if(S && S.profile && NATIVE){ Native.requestSteps(); syncReminders(); }
document.addEventListener("visibilitychange", ()=>{ if(!document.hidden && S && S.profile){ if(NATIVE) Native.requestSteps(); if(tab==="home" && cur!==todayStr() && cur===addDays(todayStr(),-1)) { cur=todayStr(); render(); } } });
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(()=>{});
if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
