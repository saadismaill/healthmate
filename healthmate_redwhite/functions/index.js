import { onRequest } from "firebase-functions/v2/https";
import admin from "firebase-admin";
import { GoogleGenerativeAI } from "@google/generative-ai";
admin.initializeApp();
export const analyzeReport = onRequest({ region: 'us-central1', cors: true, timeoutSeconds: 540, memory: '1GiB' }, async (req,res)=>{
  if(req.method!=='POST'){ res.status(405).end(); return; }
  try{ const apiKey=process.env.GEMINI_API_KEY; if(!apiKey){ res.status(500).json({error:'Missing GEMINI_API_KEY'}); return; }
    const { storagePath, mimeType, date, type } = req.body||{}; if(!storagePath||!mimeType){ res.status(400).json({error:'Missing storagePath or mimeType'}); return; }
    const buf=(await admin.storage().bucket().file(storagePath).download())[0];
    const base=buf.toString('base64');
    const gen=new GoogleGenerativeAI(apiKey).getGenerativeModel({ model:'gemini-1.5-pro' });
    const prompt='Analyze the attached medical report. Return strict JSON with keys: english, abnormalities, doctorQuestions, dietAdvice, homeRemedies, disclaimer. english in clear layperson English. abnormalities concise. doctorQuestions 3-5. dietAdvice with avoid and better options. homeRemedies safe. disclaimer to consult a doctor.';
    const r=await gen.generateContent([{ inlineData:{ data: base, mimeType } }, { text:`Date: ${date||''}, Type: ${type||''}\n${prompt}`}]);
    let out; try{ out=JSON.parse(r.response.text()); }catch{ out={ english:r.response.text(), abnormalities:[], doctorQuestions:[], dietAdvice:{}, homeRemedies:[], disclaimer:'Always consult your doctor before making any decision.' }; }
    res.json(out);
  }catch(e){ res.status(500).json({error:'Analysis failed'}); }
});
