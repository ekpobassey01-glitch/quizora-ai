export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Content-Type": "application/json" };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const json = (o, s=200) => new Response(JSON.stringify(o), { status: s, headers: cors });

    if (url.pathname === "/health") return json({ ok:true, version:"Quizora AI v2 Real AI" });

    // --- REAL AI HELPER ---
    async function realAI(prompt, systemExtra="") {
      const today = new Date().toLocaleDateString("en-NG", { weekday:"long", year:"numeric", month:"long", day:"numeric", timeZone:"Africa/Lagos" });
      const sys = `You are Quizora AI, friendly Nigerian teacher like ChatGPT. Today is ${today}, Lagos Nigeria. You know Nigerian curriculum (NERDC, Common Entrance, WAEC, NECO, JAMB), Cambridge, University Year 1-5. Answer clearly with examples. If asked lesson plan, make full lesson plan. If asked date, say ${today}. Keep phone-friendly. ${systemExtra}`;
      const r = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", { messages: [{role:"system",content:sys},{role:"user",content:prompt}] });
      return r.response || "Try again.";
    }

    // --- FREE AI - matches frontend /ai/chat ---
    if ((url.pathname === "/ai/chat" || url.pathname === "/api/free-ai" || url.pathname === "/api/chat") && request.method === "POST") {
      try {
        const b = await request.json().catch(()=>({}));
        const q = b.prompt || b.question || b.message || "";
        if (!q) return json({ error:"Type a question" },400);
        const ans = await realAI(q);
        return json({ ok:true, answer:ans });
      } catch(e){ return json({ error:String(e) },500); }
    }

    // --- TUTORIAL ORACLE - same AI, but for subscribers ---
    if ((url.pathname === "/tutorial/oracle" || url.pathname === "/api/tutorial/oracle") && request.method === "POST") {
      try {
        const b = await request.json().catch(()=>({}));
        const ans = await realAI(b.prompt||"", "You are Oracle, the expert Tutorial teacher. Give deep step-by-step teaching.");
        return json({ ok:true, answer:ans });
      } catch(e){ return json({ error:String(e) },500); }
    }

    // --- TUTORIAL VERIFY PIN - matches frontend ---
    if ((url.pathname === "/tutorial/verify" || url.pathname === "/api/pin/validate") && request.method === "POST") {
      try {
        const b = await request.json().catch(()=>({}));
        const row = await env.DB.prepare("SELECT * FROM tutorial_pins WHERE pin=?").bind(b.pin).first();
        if(!row) return json({ error:"Invalid PIN" },404);
        if(row.status==="used" && row.locked_device && row.locked_device!==b.deviceId) return json({ error:"PIN locked to another device" },403);
        if(row.status!=="used"){
          await env.DB.prepare("UPDATE tutorial_pins SET status='used', locked_username=?, locked_device=? WHERE pin=?").bind(b.username||"", b.deviceId||"", b.pin).run();
        }
        const exp = new Date(row.expires_at); const daysLeft = Math.max(0, Math.ceil((exp - new Date())/86400000));
        return json({ ok:true, name:b.username||row.locked_name||"Student", curriculum:row.curriculum||"Nigerian (NERDC)", level:row.level||"", subject:row.subject||"", expiresAt:row.expires_at, daysLeft });
      } catch(e){ return json({ error:String(e) },500); }
    }

    // --- TUTORIAL REGISTER ---
    if (url.pathname === "/tutorial/register" && request.method === "POST") {
      try {
        const b = await request.json().catch(()=>({}));
        const row = await env.DB.prepare("SELECT * FROM tutorial_pins WHERE pin=?").bind(b.pin).first();
        if(!row) return json({ error:"Invalid PIN - pay first" },404);
        await env.DB.prepare("UPDATE tutorial_pins SET locked_name=?, locked_username=?, locked_phone=?, locked_device=?, curriculum=?, level=?, subject=?, exam=? WHERE pin=?").bind(b.fullName||"", b.username||"", b.phone||"", b.deviceId||"", b.curriculum||"", b.level||"", b.subject||"", b.exam||"", b.pin).run();
        return json({ ok:true, message:"Registered" });
      } catch(e){ return json({ error:String(e) },500); }
    }

    // --- LIVE JOIN ---
    if (url.pathname === "/live/join" && request.method === "POST") {
      return json({ ok:true, message:"Joined" });
    }

    // --- ADMIN LOGIN / GENERATE PIN ---
    if (url.pathname === "/api/admin/login" && request.method === "POST") {
      const b = await request.json().catch(()=>({}));
      if (b.password === env.SUPER_KEY) return json({ ok:true, token:"admin" });
      return json({ error:"Wrong password" },401);
    }
    if (url.pathname === "/api/admin/generate-pin" && request.method === "POST") {
      const b = await request.json().catch(()=>({}));
      if (b.password !== env.SUPER_KEY && b.superKey !== env.SUPER_KEY) return json({ error:"Unauthorized" },401);
      const pin = "QZ-" + Math.random().toString(36).slice(2,8).toUpperCase();
      const exp = new Date(Date.now()+30*24*60*60*1000).toISOString().slice(0,10);
      try{ await env.DB.prepare("INSERT INTO tutorial_pins (id,pin,curriculum,level,subject,exam,duration_months,amount,expires_at,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),pin,b.curriculum||"",b.level||"",b.subject||"",b.exam||"",1,0,exp,"active",new Date().toISOString()).run(); }catch(e){}
      return json({ ok:true, pin, expires_at:exp });
    }

    return json({ ok:true, message:"Quizora API v2 running" });
  }
};
