// QUIZORA AI - WORKER v1 FRESH
// FREE AI + LOCKED Tutorial (PIN + 1 Device, NOT transferable)
// Opay 8147699555 | WhatsApp 08147699555 | Admin sets duration 1 month+
const PRICE_PER_MONTH = 50000;
const CORS = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,PATCH,DELETE,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization"};
function json(d,s=200){return new Response(JSON.stringify(d),{status:s,headers:{...CORS,"Content-Type":"application/json"}})}
function uid(){return crypto.randomUUID()}
function addMonths(dateStr,m){const d=new Date(dateStr);d.setMonth(d.getMonth()+m);return d.toISOString()}
function daysLeft(exp){return Math.ceil((new Date(exp)-new Date())/(1000*60*60*24))}
function hashPw(p){return "h"+[...p].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0).toString(36)}
function freeAIAnswer(prompt,username){
  const p=(prompt||"").toLowerCase(); const name=username?` ${username},`:"";
  if(p.includes("hello")||p==="hi") return `Hello${name} I am Quizora AI - FREE. Ask me anything: Maths, English, Science, Code, Writing. For Live Tutorial + Oracle + WAEC/JAMB/Cambridge, subscribe - Opay 8147699555, WhatsApp 08147699555.`;
  if(p.includes("quadratic")||p.includes("x²")||p.includes("x^2")) return `Maths - Quadratic:\n1) ax²+bx+c=0\n2) Factorise: find two numbers multiply to a*c, add to b\n3) Example: x²+5x+6=0 → (x+2)(x+3)=0 → x=-2 or -3\nFor full Oracle tutorial, unlock Tutorial with PIN.`;
  if(p.includes("lesson plan")) return `Lesson Plan (NERDC): Topic, Class, Duration, Objectives, Materials, Previous Knowledge, Introduction, Presentation Step 1/2/3, Evaluation, Assignment. For auto full lesson plan, unlock Tutorial.`;
  if(p.includes("jamb")||p.includes("waec")||p.includes("neco")) return `WAEC/NECO/JAMB Tip: Read question twice. Write formula first, substitute, answer with unit. Practice past questions daily. For Oracle + Live Class, subscribe - Opay 8147699555.`;
  if(p.includes("code")||p.includes("python")) return `Code Help: Tell me what to build. I will write code, explain each line, fix errors.`;
  return `Great question${name}!\n1) Break into small parts\n2) Define key terms\n3) Give 3 points with examples\n4) Conclude\nTell me your class + subject and I will explain like a teacher.\nWant Tutorial? Opay 8147699555, WhatsApp 08147699555.`;
}
function oracleAnswer(prompt,student){
  return `🎓 QUIZORA ORACLE - ${student.curriculum||"Nigerian"} | ${student.level||""} | ${student.subject||""} | ${student.exam||"WAEC"}\n\nStudent: ${student.full_name||student.locked_username||"Student"}\nTopic: ${prompt}\n\nStep 1: Understand - Break down in simple words for ${student.level}\nStep 2: Rule / Formula - Write rule first\nStep 3: Worked Example - Full working step-by-step\nStep 4: Practice (${student.exam} Style) - Q1, Q2, Q3\nStep 5: Common Mistakes - Don't forget unit, don't skip steps\nPIN expires ${student.expires_at?student.expires_at.slice(0,10):""}.`;
}
export default{
async fetch(req,env){
  const url=new URL(req.url); const path=url.pathname;
  if(req.method==="OPTIONS") return new Response(null,{headers:CORS});
  const db=env.DB;
  if(path==="/health") return json({ok:true,version:"Quizora AI v1 Fresh",free:"Quizora AI - ask anything free",locked:"Tutorial PIN + 1 Device",opay:"8147699555",whatsapp:"08147699555"});

  // FREE AI
  if(path==="/ai/chat"&&req.method==="POST"){const {prompt,username}=await req.json().catch(()=>({})); if(!prompt) return json({error:"Type a question"}); return json({answer:freeAIAnswer(prompt,username),mode:"FREE"})}

  // SUPER ADMIN - FIRST TIME PASSWORD
  if(path==="/admin/setup-check"&&req.method==="GET"){const r=await db.prepare("SELECT id FROM super_admin LIMIT 1").first(); return json({hasAdmin:!!r})}
  if(path==="/admin/setup"&&req.method==="POST"){const {username,password,passportUrl}=await req.json().catch(()=>({})); const ex=await db.prepare("SELECT id FROM super_admin LIMIT 1").first(); if(ex) return json({error:"Admin already created. Login."}); if(!username||!password||password.length<6) return json({error:"Username + Password min 6 chars"}); await db.prepare("INSERT INTO super_admin (id,username,password_hash,passport_url,created_at) VALUES (?,?,?,?,?)").bind(uid(),username,hashPw(password),passportUrl||"",new Date().toISOString()).run(); return json({ok:true,message:"Admin Created! Now login."})}
  if(path==="/admin/login"&&req.method==="POST"){const {username,password}=await req.json().catch(()=>({})); const row=await db.prepare("SELECT * FROM super_admin WHERE username=? AND password_hash=?").bind(username,hashPw(password||"")).first(); if(!row) return json({error:"Wrong Username or Password"}); return json({ok:true,username:row.username,passport:row.passport_url,adminKey:env.SUPER_KEY})}

  // TUTORIAL REGISTER - COMPLETE DETAILS + PASSPORT
  if(path==="/tutorial/register"&&req.method==="POST"){
    const b=await req.json().catch(()=>({})); const {fullName,username,dob,gender,phone,parent,address,school,curriculum,level,subject,exam,passportUrl,pin,deviceId}=b;
    if(!fullName||!username||!phone||!passportUrl||!pin) return json({error:"Complete: Full Name, Username, Phone, Passport, PIN"});
    const pinRow=await db.prepare("SELECT * FROM tutorial_pins WHERE pin=?").bind(pin).first(); if(!pinRow) return json({error:"Invalid PIN. Opay 8147699555"});
    if(pinRow.status==="suspended") return json({error:"PIN Suspended"});
    if(pinRow.locked_username&&pinRow.locked_username.toLowerCase()!==username.toLowerCase()) return json({error:`PIN NOT Transferable. Belongs to ${pinRow.locked_username}`});
    if(pinRow.locked_device&&pinRow.locked_device!==deviceId) return json({error:"PIN already used on another device. NOT transferable. WhatsApp 08147699555"});
    if(new Date(pinRow.expires_at)<new Date()) return json({error:`PIN Expired ${pinRow.expires_at.slice(0,10)}. Renew Opay 8147699555`});
    await db.prepare("INSERT INTO tutorial_students (id,full_name,username,dob,gender,phone,parent,address,school,curriculum,level,subject,exam,passport_url,pin,device_id,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(uid(),fullName,username,dob||"",gender||"",phone,parent||"",address||"",school||"",curriculum||"Nigerian (NERDC)",level||"",subject||"",exam||"",passportUrl,pin,deviceId||"",new Date().toISOString()).run();
    await db.prepare("UPDATE tutorial_pins SET locked_username=?,locked_name=?,locked_phone=?,locked_device=?,curriculum=?,level=?,subject=?,exam=? WHERE pin=?").bind(username,fullName,phone,deviceId||"",curriculum||pinRow.curriculum,level||pinRow.level,subject||pinRow.subject,exam||pinRow.exam,pin).run();
    return json({ok:true,message:"Registration Complete! PIN Activated.",expiresAt:pinRow.expires_at,daysLeft:daysLeft(pinRow.expires_at)});
  }

  // TUTORIAL VERIFY
  if(path==="/tutorial/verify"&&req.method==="POST"){
    const {pin,username,deviceId}=await req.json().catch(()=>({})); if(!pin||!username) return json({error:"Enter Username + PIN"});
    const row=await db.prepare("SELECT * FROM tutorial_pins WHERE pin=?").bind(pin).first(); if(!row) return json({error:"Invalid PIN. Opay 8147699555"});
    if(row.status==="suspended") return json({error:"PIN Suspended"});
    if(row.locked_username&&row.locked_username.toLowerCase()!==username.toLowerCase()) return json({error:`PIN NOT Transferable. Belongs to ${row.locked_username}`});
    if(row.locked_device&&row.locked_device!==deviceId) return json({error:"PIN already used on another device. NOT transferable."});
    if(new Date(row.expires_at)<new Date()) return json({error:`PIN Expired ${row.expires_at.slice(0,10)}. Renew Opay 8147699555`});
    if(!row.locked_device) await db.prepare("UPDATE tutorial_pins SET locked_username=?,locked_device=? WHERE pin=?").bind(username,deviceId||"",pin).run();
    const st=await db.prepare("SELECT * FROM tutorial_students WHERE pin=? ORDER BY created_at DESC").bind(pin).first();
    return json({ok:true,name:row.locked_name||st?.full_name||username,username,curriculum:row.curriculum,level:row.level,subject:row.subject,exam:row.exam,expiresAt:row.expires_at,daysLeft:daysLeft(row.expires_at),durationMonths:row.duration_months,passport:st?.passport_url||""});
  }

  // ORACLE
  if(path==="/tutorial/oracle"&&req.method==="POST"){const {pin,prompt}=await req.json().catch(()=>({})); if(!pin||!prompt) return json({error:"PIN + Question"}); const row=await db.prepare("SELECT * FROM tutorial_pins WHERE pin=?").bind(pin).first(); if(!row) return json({error:"Invalid PIN"}); if(new Date(row.expires_at)<new Date()) return json({error:"PIN Expired"}); const st=await db.prepare("SELECT * FROM tutorial_students WHERE pin=?").bind(pin).first(); const merged={...row,...(st||{}),full_name:st?.full_name||row.locked_name}; return json({answer:oracleAnswer(prompt,merged),oracle:true})}

  // LIVE JOIN
  if(path==="/live/join"&&req.method==="POST"){const {username,classCode,deviceId}=await req.json().catch(()=>({})); if(!username||!classCode) return json({error:"Username + Class Code"}); const pr=await db.prepare("SELECT * FROM tutorial_pins WHERE pin=?").bind(classCode).first(); if(pr){if(pr.locked_device&&pr.locked_device!==deviceId) return json({error:"Class Code already used on another device. NOT transferable."}); if(new Date(pr.expires_at)<new Date()) return json({error:"Class Code Expired."}); return json({ok:true,username,classCode,message:"Joined Live Class"}) } const cls=await db.prepare("SELECT * FROM live_classes WHERE class_code=?").bind(classCode).first(); if(!cls) return json({error:"Invalid Class Code."}); return json({ok:true,username,classCode,topic:cls.topic})}

  // ADMIN GENERATE PIN - DURATION YOU SET
  if(path==="/admin/tutorial-pins"&&req.method==="POST"){const {adminKey,name,phone,curriculum,level,subject,exam,durationMonths}=await req.json().catch(()=>({})); if(adminKey!==env.SUPER_KEY) return json({error:"Only Mr. B"}); const months=Math.max(1,Number(durationMonths||1)); const pin="QZT-"+Math.random().toString(36).slice(2,8).toUpperCase(); const amount=months*PRICE_PER_MONTH; const expiresAt=addMonths(new Date().toISOString(),months); await db.prepare("INSERT INTO tutorial_pins (id,pin,locked_name,locked_phone,curriculum,level,subject,exam,duration_months,amount,expires_at,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(uid(),pin,name||"",phone||"",curriculum||"Nigerian (NERDC)",level||"",subject||"",exam||"",months,amount,expiresAt,"active",new Date().toISOString()).run(); return json({ok:true,pin,amount,durationMonths:months,expiresAt,message:`PIN for ${name} - ${months} month(s) - Expires ${expiresAt.slice(0,10)} - Collect ₦${amount}`})}
  if(path==="/admin/tutorial-pins"&&req.method==="GET"){const rows=await db.prepare("SELECT * FROM tutorial_pins ORDER BY created_at DESC LIMIT 100").all(); return json({pins:rows.results})}
  if(path.startsWith("/admin/tutorial-pins/")&&req.method==="PATCH"){const id=path.split("/").pop(); const {adminKey,extendMonths}=await req.json().catch(()=>({})); if(adminKey!==env.SUPER_KEY) return json({error:"Only Mr. B"}); const row=await db.prepare("SELECT * FROM tutorial_pins WHERE id=?").bind(id).first(); if(!row) return json({error:"Not found"}); const m=Math.max(1,Number(extendMonths||1)); const newExp=addMonths(row.expires_at,m); await db.prepare("UPDATE tutorial_pins SET expires_at=?,duration_months=duration_months+? WHERE id=?").bind(newExp,m,id).run(); return json({ok:true,newExpiresAt:newExp,amountToCollect:m*PRICE_PER_MONTH})}
  if(path.startsWith("/admin/reset-device/")&&req.method==="POST"){const pin=path.split("/").pop(); const {adminKey}=await req.json().catch(()=>({})); if(adminKey!==env.SUPER_KEY) return json({error:"Only Mr. B"}); await db.prepare("UPDATE tutorial_pins SET locked_device='' WHERE pin=?").bind(pin).run(); return json({ok:true,message:"Device reset."})}
  if(path.startsWith("/admin/suspend/")&&req.method==="POST"){const pin=path.split("/").pop(); const {adminKey}=await req.json().catch(()=>({})); if(adminKey!==env.SUPER_KEY) return json({error:"Only Mr. B"}); await db.prepare("UPDATE tutorial_pins SET status='suspended' WHERE pin=?").bind(pin).run(); return json({ok:true})}
  if(path==="/admin/students"&&req.method==="GET"){const rows=await db.prepare("SELECT * FROM tutorial_students ORDER BY created_at DESC LIMIT 100").all(); return json({students:rows.results})}
  return json({error:"Not found - Quizora AI v1"},404);
}};
