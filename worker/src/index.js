export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Content-Type": "application/json" };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const json = (o, s=200) => new Response(JSON.stringify(o), { status: s, headers: cors });

    if (url.pathname === "/health") return json({ ok: true, version: "Quizora AI v2 Real AI" });

    // --- FREE AI - REAL ---
    if ((url.pathname === "/api/free-ai" || url.pathname === "/api/chat" || url.pathname === "/api/ask") && request.method === "POST") {
      try {
        const b = await request.json().catch(()=>({}));
        const q = b.question || b.prompt || b.message || "";
        if (!q) return json({ error: "No question" }, 400);
        const today = new Date().toLocaleDateString("en-NG", { weekday:"long", year:"numeric", month:"long", day:"numeric", timeZone:"Africa/Lagos" });
        const sys = `You are Quizora AI, friendly Nigerian teacher like ChatGPT. Today is ${today}, Lagos Nigeria. You know Nigerian curriculum (NERDC, Common Entrance, WAEC, NECO, JAMB), Cambridge, University Year 1-5. Answer clearly with examples. If asked lesson plan, make full lesson plan. If asked date, say ${today}. Keep phone-friendly.`;
        const r = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", { messages: [{role:"system",content:sys},{role:"user",content:q}] });
        return json({ ok:true, answer: r.response || "Try again." });
      } catch(e){ return json({ ok:false, error:String(e) }, 500); }
    }

    // --- ADMIN LOGIN ---
    if (url.pathname === "/api/admin/login" && request.method === "POST") {
      const b = await request.json().catch(()=>({}));
      if (b.password === env.SUPER_KEY) return json({ ok:true, token:"admin-"+Date.now(), role:"superadmin" });
      return json({ ok:false, error:"Wrong password" }, 401);
    }

    // --- GENERATE PIN ---
    if (url.pathname === "/api/admin/generate-pin" && request.method === "POST") {
      const b = await request.json().catch(()=>({}));
      if (b.password !== env.SUPER_KEY && b.superKey !== env.SUPER_KEY) return json({ ok:false, error:"Unauthorized" }, 401);
      const pin = "QZ-" + Math.random().toString(36).slice(2,8).toUpperCase();
      const id = crypto.randomUUID();
      const exp = new Date(Date.now()+30*24*60*60*1000).toISOString().slice(0,10);
      try{ await env.DB.prepare("INSERT INTO tutorial_pins (id,pin,curriculum,level,subject,exam,duration_months,amount,expires_at,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id,pin,b.curriculum||"",b.level||"",b.subject||"",b.exam||"",1,0,exp,"active",new Date().toISOString()).run(); }catch(e){}
      return json({ ok:true, pin, expires_at: exp });
    }

    // --- VALIDATE PIN ---
    if (url.pathname === "/api/pin/validate" && request.method === "POST") {
      const b = await request.json().catch(()=>({}));
      try{
        const row = await env.DB.prepare("SELECT * FROM tutorial_pins WHERE pin=?").bind(b.pin).first();
        if(!row) return json({ ok:false, error:"Invalid PIN" }, 404);
        if(row.status==="used" && row.locked_device && row.locked_device!==b.device_id) return json({ ok:false, error:"PIN locked to another device" }, 403);
        // lock on first use
        if(row.status!=="used"){
          await env.DB.prepare("UPDATE tutorial_pins SET status='used', locked_name=?, locked_username=?, locked_phone=?, locked_device=? WHERE pin=?").bind(b.full_name||"",b.username||"",b.phone||"",b.device_id||"",b.pin).run();
        }
        return json({ ok:true, pin:row, expires_at:row.expires_at });
      }catch(e){ return json({ ok:false, error:String(e) }, 500); }
    }

    return json({ ok:true, message:"Quizora API v2 running" });
  }
};
