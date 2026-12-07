const express = require('express');
const path = require('path');
const app = express();
app.disable('x-powered-by');
app.use(express.json({limit:'16kb'}));
app.get('/api/config', (_req,res) => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return res.status(503).json({error:'Supabase settings are missing. Add SUPABASE_URL and SUPABASE_ANON_KEY.'});
  res.set('Cache-Control','no-store');
  res.json({supabaseUrl,supabaseAnonKey});
});
app.use(express.static(path.join(__dirname,'public'),{etag:true,maxAge:'1h'}));
app.get('*',(_req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log(`SmartPaisa listening on ${PORT}`));
