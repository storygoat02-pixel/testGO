import pg from "pg";
import bcrypt from "bcryptjs";
import "dotenv/config";

const { Pool } = pg;
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required. Add your Supabase Session Pooler connection string.");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000
});

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id BIGSERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS questions (
      id BIGSERIAL PRIMARY KEY,
      section TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'Easy',
      question TEXT NOT NULL,
      options JSONB NOT NULL,
      answer INTEGER NOT NULL,
      explanation TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS results (
      id BIGSERIAL PRIMARY KEY,
      student_name TEXT DEFAULT 'Student',
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      accuracy DOUBLE PRECISION NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  const adminCount = await pool.query("SELECT COUNT(*)::int AS n FROM admins");
  if (!adminCount.rows[0].n) {
    const username = process.env.ADMIN_USERNAME || "admin";
    const password = process.env.ADMIN_PASSWORD;
    if (!password || password.length < 12) throw new Error("Set a strong ADMIN_PASSWORD (at least 12 characters) before first start.");
    await pool.query("INSERT INTO admins (username,password_hash) VALUES ($1,$2) ON CONFLICT (username) DO NOTHING", [username, bcrypt.hashSync(password, 12)]);
  }

  const questionCount = await pool.query("SELECT COUNT(*)::int AS n FROM questions");
  if (!questionCount.rows[0].n) {
    const seed = [
      ["General Intelligence","Easy","यदि CAT को DBU लिखा जाता है, तो DOG को कैसे लिखा जाएगा?",["EPH","EOG","FPH","DPH"],0,"हर अक्षर के अगले अक्षर से बदला गया है: D→E, O→P, G→H।"],
      ["General Intelligence","Easy","श्रृंखला पूरी करें: 2, 4, 8, 16, __",["20","24","32","36"],2,"हर पद पिछले पद का दोगुना है। इसलिए 16 × 2 = 32।"],
      ["General Intelligence","Easy","इनमें से अलग कौन है?",["सेब","आम","गाजर","केला"],2,"गाजर सब्जी है, जबकि बाकी फल हैं।"],
      ["General Awareness","Easy","भारत का संविधान कब लागू हुआ?",["15 अगस्त 1947","26 जनवरी 1950","26 नवंबर 1949","2 अक्टूबर 1950"],1,"भारतीय संविधान 26 जनवरी 1950 को लागू हुआ।"],
      ["General Awareness","Easy","भारत की राजधानी क्या है?",["मुंबई","कोलकाता","नई दिल्ली","चेन्नई"],2,"भारत की राजधानी नई दिल्ली है।"],
      ["General Awareness","Easy","भारत का राष्ट्रीय पशु कौन-सा है?",["शेर","बाघ","हाथी","मोर"],1,"बाघ भारत का राष्ट्रीय पशु है।"],
      ["Quantitative Aptitude","Easy","240 का 25% कितना होगा?",["40","50","60","80"],2,"25% = 1/4, इसलिए 240 ÷ 4 = 60।"],
      ["Quantitative Aptitude","Easy","यदि 5 पेन की कीमत ₹50 है, तो 1 पेन की कीमत कितनी है?",["₹5","₹10","₹15","₹20"],1,"एक पेन की कीमत = 50 ÷ 5 = ₹10।"],
      ["Quantitative Aptitude","Easy","12 और 18 का HCF क्या है?",["3","6","9","12"],1,"12 और 18 का सबसे बड़ा समान भाजक 6 है।"],
      ["English Comprehension","Easy","Choose the synonym of 'Happy'.",["Sad","Angry","Joyful","Tired"],2,"'Joyful' means feeling or showing great happiness."],
      ["English Comprehension","Easy","Choose the correctly spelled word.",["Beautifull","Beautiful","Beutiful","Beautifal"],1,"The correct spelling is Beautiful."],
      ["English Comprehension","Easy","Fill in the blank: She ___ to school every day.",["go","going","goes","gone"],2,"With 'she' in the simple present tense, use 'goes'."]
    ];
    for (const q of seed) await pool.query("INSERT INTO questions (section,level,question,options,answer,explanation) VALUES ($1,$2,$3,$4,$5,$6)", [q[0],q[1],q[2],JSON.stringify(q[3]),q[4],q[5]]);
  }
  for (const [key,value] of Object.entries({testDuration:"15",negativeMarking:"0",testTitle:"SSC CGL Foundation Mock Test"})) {
    await pool.query("INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING", [key,value]);
  }
}
export default pool;
