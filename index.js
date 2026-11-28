import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import "dotenv/config";
import db, { initDb } from "./db.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);
const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) throw new Error("Set JWT_SECRET to a random string of at least 32 characters.");
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: "1mb" }));

const publicQuestion = q => ({ id:q.id, section:q.section, level:q.level, question:q.question, options:q.options, explanation:q.explanation });
const requireAdmin = (req,res,next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\\s+/i,"");
  try { if (!token) throw new Error("Missing token"); req.admin = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({error:"Admin login required"}); }
};
const rows = async (sql, params=[]) => (await db.query(sql,params)).rows;

app.get("/api/health", (_req,res) => res.json({ok:true,app:"testGO"}));
app.get("/api/questions", async (_req,res,next) => { try {
  const questions=await rows("SELECT * FROM questions ORDER BY id");
  const settings=await rows("SELECT key,value FROM settings");
  res.json({questions:questions.map(publicQuestion),settings:Object.fromEntries(settings.map(x=>[x.key,x.value]))});
} catch(e){next(e);} });
app.post("/api/results", async (req,res,next) => { try {
  const {score,total,studentName="Student"}=req.body||{};
  if(!Number.isInteger(score)||!Number.isInteger(total)||total<1||score<0||score>total) return res.status(400).json({error:"Invalid result"});
  await db.query("INSERT INTO results (student_name,score,total,accuracy) VALUES ($1,$2,$3,$4)",[String(studentName).slice(0,80),score,total,score/total*100]);
  res.json({saved:true});
} catch(e){next(e);} });
app.post("/api/admin/login", async (req,res,next) => { try {
  const {username,password}=req.body||{};
  const found=await rows("SELECT * FROM admins WHERE username=$1",[String(username||"")]);
  const admin=found[0];
  if(!admin||!bcrypt.compareSync(String(password||""),admin.password_hash)) return res.status(401).json({error:"Username ya password galat hai"});
  const token=jwt.sign({id:admin.id,username:admin.username},SECRET,{expiresIn:"8h"});
  res.json({token,username:admin.username,expiresIn:"8h"});
} catch(e){next(e);} });
app.get("/api/admin/me",requireAdmin,(req,res)=>res.json({username:req.admin.username}));
app.post("/api/admin/change-password",requireAdmin,async(req,res,next)=>{try{
  const {currentPassword,newPassword}=req.body||{};
  if(typeof newPassword!=="string"||newPassword.length<10)return res.status(400).json({error:"New password kam se kam 10 characters ka ho"});
  const found=await rows("SELECT * FROM admins WHERE id=$1",[req.admin.id]);
  if(!found[0]||!bcrypt.compareSync(String(currentPassword||""),found[0].password_hash))return res.status(400).json({error:"Current password galat hai"});
  await db.query("UPDATE admins SET password_hash=$1 WHERE id=$2",[bcrypt.hashSync(newPassword,12),req.admin.id]);res.json({changed:true});
}catch(e){next(e);}});
app.get("/api/admin/stats",requireAdmin,async(_req,res,next)=>{try{
  const q=await rows("SELECT COUNT(*)::int AS n FROM questions");const r=await rows("SELECT COUNT(*)::int AS n, COALESCE(AVG(accuracy),0) AS avg FROM results");
  res.json({totalQuestions:q[0].n,results:r[0].n,averageAccuracy:Math.round(Number(r[0].avg))});
}catch(e){next(e);}});
app.get("/api/admin/questions",requireAdmin,async(_req,res,next)=>{try{res.json((await rows("SELECT * FROM questions ORDER BY id DESC")).map(publicQuestion));}catch(e){next(e);}});
app.post("/api/admin/questions",requireAdmin,async(req,res,next)=>{try{
  const q=req.body||{};if(!q.section||!q.question||!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>!String(x).trim())||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)return res.status(400).json({error:"Question, section, 4 options aur correct answer zaroori hain"});
  const r=await rows("INSERT INTO questions (section,level,question,options,answer,explanation) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",[String(q.section).slice(0,100),["Easy","Medium","Hard"].includes(q.level)?q.level:"Easy",String(q.question).slice(0,1000),JSON.stringify(q.options.map(x=>String(x).slice(0,300))),q.answer,String(q.explanation||"").slice(0,1000)]);res.json({id:r[0].id});
}catch(e){next(e);}});
app.put("/api/admin/questions/:id",requireAdmin,async(req,res,next)=>{try{
  const q=req.body||{};if(!q.section||!q.question||!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>!String(x).trim())||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)return res.status(400).json({error:"Question, section, 4 options aur correct answer zaroori hain"});
  const r=await db.query("UPDATE questions SET section=$1,level=$2,question=$3,options=$4,answer=$5,explanation=$6 WHERE id=$7",[String(q.section).slice(0,100),["Easy","Medium","Hard"].includes(q.level)?q.level:"Easy",String(q.question).slice(0,1000),JSON.stringify(q.options),q.answer,String(q.explanation||"").slice(0,1000),Number(req.params.id)]);if(!r.rowCount)return res.status(404).json({error:"Question not found"});res.json({updated:true});
}catch(e){next(e);}});
app.delete("/api/admin/questions/:id",requireAdmin,async(req,res,next)=>{try{await db.query("DELETE FROM questions WHERE id=$1",[Number(req.params.id)]);res.json({deleted:true});}catch(e){next(e);}});
app.get("/api/admin/settings",requireAdmin,async(_req,res,next)=>{try{res.json(Object.fromEntries((await rows("SELECT key,value FROM settings")).map(x=>[x.key,x.value])));}catch(e){next(e);}});
app.put("/api/admin/settings",requireAdmin,async(req,res,next)=>{try{
  const {testDuration,negativeMarking,testTitle}=req.body||{};const vals={testDuration:String(Math.max(1,Math.min(180,Number(testDuration)||15))),negativeMarking:String(Math.max(0,Math.min(1,Number(negativeMarking)||0))),testTitle:String(testTitle||"SSC CGL Mock Test").slice(0,100)};
  for(const [k,v] of Object.entries(vals))await db.query("INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",[k,v]);res.json({saved:true});
}catch(e){next(e);}});
app.get("/api/admin/results",requireAdmin,async(_req,res,next)=>{try{res.json(await rows("SELECT * FROM results ORDER BY id DESC LIMIT 100"));}catch(e){next(e);}});

app.use(express.static(path.resolve(__dirname, "../dist")));
app.get("*", (_req,res,next) => { if (_req.path.startsWith("/api/")) return next(); res.sendFile(path.resolve(__dirname, "../dist/index.html"), err => { if (err) next(); }); });
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({error:"Server error"});});
await initDb();
app.listen(PORT,()=>console.log(`testGO API running on port ${PORT}`));
