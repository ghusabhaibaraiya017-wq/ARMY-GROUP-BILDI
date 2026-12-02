import { useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { tr } from './i18n'
import { uiTr } from './ui-i18n'

type Props={onClose:()=>void;language:string}
const sections=[
 {slug:'about',label:'About',icon:'ℹ️'},{slug:'course',label:'Course',icon:'🎓'},
 {slug:'army-motivation',label:'Special ARMY Motivation',icon:'🇮🇳'},
 {slug:'army-training',label:'ARMY Training Information',icon:'🏃'},
 {slug:'army-force',label:'ARMY FORCE ABOUT',icon:'🪖'},
 {slug:'police',label:'POLICE ABOUT',icon:'👮'},
 {slug:'private-job',label:'PRIVATE JOB',icon:'💼'},
 {slug:'forest',label:'Forest',icon:'🌳'}
]
const fallbackQuestions=[
 {q:'ભારતનું બંધારણ ક્યારે અમલમાં આવ્યું?',a:['15 ઓગસ્ટ 1947','26 જાન્યુઆરી 1950','2 ઓક્ટોબર 1949','26 નવેમ્બર 1949'],correct:1},
 {q:'ભારતની રાજધાની કઈ છે?',a:['મુંબઈ','અમદાવાદ','નવી દિલ્હી','કોલકાતા'],correct:2},
 {q:'ભારતનું રાષ્ટ્રીય પ્રાણી કયું છે?',a:['સિંહ','વાઘ','હાથી','ચિત્તો'],correct:1},
 {q:'ભારતના પ્રથમ રાષ્ટ્રપતિ કોણ હતા?',a:['ડૉ. રાજેન્દ્ર પ્રસાદ','જવાહરલાલ નહેરુ','સરદાર પટેલ','ડૉ. આંબેડકર'],correct:0},
 {q:'ભારતનો સ્વતંત્રતા દિવસ ક્યારે ઉજવાય છે?',a:['26 જાન્યુઆરી','2 ઓક્ટોબર','15 ઓગસ્ટ','14 નવેમ્બર'],correct:2}
]
export default function ExtraMenu({onClose,language}:Props){
 const [page,setPage]=useState('menu')
 const [isClosing,setIsClosing]=useState(false)
 const closePanel=()=>{if(isClosing)return;setIsClosing(true);window.setTimeout(()=>onClose(),300)}
 const [birth,setBirth]=useState('')
 const [answers,setAnswers]=useState<Record<number,number>>({})
 const [result,setResult]=useState(false)
 const [photo,setPhoto]=useState('')
 const [form,setForm]=useState<Record<string,string>>({})
 const [posts,setPosts]=useState<any[]>([])
 const [loading,setLoading]=useState(false)
 const [selected,setSelected]=useState('')
 const [questions,setQuestions]=useState<any[]>([])
 const [templateFields,setTemplateFields]=useState<string[]>([])
 const [gkLoading,setGkLoading]=useState(false)
 const age=useMemo(()=>{if(!birth)return null;const d=new Date(birth+'T00:00:00');if(Number.isNaN(d.getTime()))return null;const now=new Date();let y=now.getFullYear()-d.getFullYear(),m=now.getMonth()-d.getMonth(),day=now.getDate()-d.getDate();if(day<0){m--;day+=new Date(now.getFullYear(),now.getMonth(),0).getDate()}if(m<0){y--;m+=12}return {y,m,day}},[birth])
 const loadSection=async(slug:string)=>{setSelected(slug);setPage('content');setLoading(true);if(supabase){const {data}=await supabase.from('posts').select('id,original_title,original_description,published_at,categories(name,slug),media(file_name,object_path,media_type,is_public)').eq('status','published').not('published_at','is',null).lte('published_at',new Date().toISOString()).order('published_at',{ascending:false}).limit(100);let rows=(data||[]).filter((p:any)=>p.categories?.slug===slug);if(language!=='gu'&&rows.length){const {data:translations}=await supabase.from('post_translations').select('post_id,title,description,translation_status').in('post_id',rows.map((p:any)=>p.id)).eq('language_code',language).in('translation_status',['reviewed','published']);const byPost=new Map((translations||[]).map((t:any)=>[t.post_id,t]));rows=rows.map((p:any)=>({...p,translatedTitle:(byPost.get(p.id) as any)?.title,translatedDescription:(byPost.get(p.id) as any)?.description}))}setPosts(rows)}setLoading(false)}
 const setField=(k:string,v:string)=>setForm(p=>({...p,[k]:v}))
 const downloadPdf=()=>{window.print()}
 const uploadPhoto=(f?:File)=>{if(!f)return;const reader=new FileReader();reader.onload=()=>setPhoto(String(reader.result||''));reader.readAsDataURL(f)}
 const startTool=(tool:string)=>{setPage(tool);setForm({});setPhoto('');setAnswers({});setResult(false);if(tool==='biodata'||tool==='resume'){const defaults=tool==='resume'?['નામ','મોબાઇલ નંબર','ઇમેઇલ','સરનામું','શિક્ષણ','અનુભવ','કૌશલ્ય','ભાષાઓ','વધારાની માહિતી']:['નામ','મોબાઇલ નંબર','ઇમેઇલ','જન્મ તારીખ','સરનામું','શિક્ષણ','પિતાનું નામ','વ્યવસાય','વૈવાહિક સ્થિતિ','ભાષાઓ','વધારાની માહિતી'];setTemplateFields(defaults);if(supabase)supabase.from('document_templates').select('fields').eq('template_type',tool).eq('is_active',true).maybeSingle().then(({data})=>{if(data?.fields)setTemplateFields(data.fields)})}if(tool==='gk'){setGkLoading(true);if(supabase)supabase.from('gk_questions').select('question,options,correct_option,explanation').eq('language_code',language).eq('is_active',true).then(({data})=>{setQuestions(data||[]);setGkLoading(false)});else{setQuestions(fallbackQuestions.map(x=>({question:x.q,options:x.a,correct_option:x.correct,explanation:''})));setGkLoading(false)}}}
 return <div className={`extra-overlay${isClosing?' is-closing':''}`}><section key={page} className="extra-panel">
  <header className="extra-head"><button onClick={()=>page==='menu'?closePanel():setPage('menu')}>←</button><h2>{page==='menu'?tr(language,'more'):page==='biodata'?uiTr(language,'biodata'):page==='resume'?uiTr(language,'resume'):page==='age'?uiTr(language,'age'):page==='gk'?uiTr(language,'gk'):page==='content'?sections.find(s=>s.slug===selected)?.label:'PDF Preview'}</h2><button onClick={closePanel} aria-label="Close">✕</button></header>
  {page==='menu'&&<div className="extra-grid">
   <button onClick={()=>startTool('biodata')}>📝<b>{uiTr(language,'biodata')}</b><small>{uiTr(language,'biodata')} • PDF</small></button>
   <button onClick={()=>startTool('resume')}>📄<b>{uiTr(language,'resume')}</b><small>{uiTr(language,'resume')} • PDF</small></button>
   <button onClick={()=>startTool('age')}>🎂<b>{uiTr(language,'age')}</b><small>{uiTr(language,'age')}</small></button>
   {sections.map(s=><button key={s.slug} onClick={()=>loadSection(s.slug)}>{s.icon}<b>{s.label}</b><small>{uiTr(language,'publishedByAdmin')}</small></button>)}
   <button onClick={()=>startTool('gk')}>🧠<b>{uiTr(language,'gk')}</b><small>ભારતના જનરલ નોલેજની ક્વિઝ</small></button>
  </div>}
  {(page==='biodata'||page==='resume')&&<div className="extra-form">
   <div className="photo-upload"><label>{uiTr(language,'photo')}<input type="file" accept="image/*" onChange={e=>uploadPhoto(e.target.files?.[0])}/></label>{photo&&<img src={photo} alt="તમારો ફોટો"/>}</div>
   {templateFields.map(x=><label key={x}>{x}<input value={form[x]||''} onChange={e=>setField(x,e.target.value)} placeholder={x}/></label>)}
   <label>{uiTr(language,'extraInfo')}<textarea value={form['વધારાની માહિતી']||''} onChange={e=>setField('વધારાની માહિતી',e.target.value)}/></label>
   <button className="extra-primary" onClick={()=>setPage('preview')}>{uiTr(language,'previewPdf')}</button>
  </div>}
  {page==='preview'&&<div className="pdf-preview" id="pdf-preview"><div className="pdf-actions"><button className="extra-primary" onClick={downloadPdf}>⬇ PDF Download / Print</button></div><article className="print-sheet"><h1>{form['નામ']||'તમારું નામ'}</h1>{photo&&<img src={photo} alt="Profile"/>}<h2>PERSONAL DETAILS</h2>{Object.entries(form).filter(([,v])=>v).map(([k,v])=><p key={k}><b>{k}:</b> {v}</p>)}</article></div>}
  {page==='age'&&<div className="age-tool"><h3>{uiTr(language,'selectDob')}</h3><input type="date" max={new Date().toISOString().slice(0,10)} value={birth} onChange={e=>setBirth(e.target.value)}/>{age&&<div className="age-result"><b>{age.y} {uiTr(language,'years')}</b><b>{age.m} {uiTr(language,'months')}</b><b>{age.day} {uiTr(language,'days')}</b></div>}</div>}
  {page==='gk'&&<div className="gk-tool"><p>{uiTr(language,'chooseAnswer')}</p>{gkLoading?<p>પ્રશ્નો લોડ થઈ રહ્યા છે...</p>:questions.length===0?<p>આ ભાષામાં હજી પ્રશ્નો પ્રકાશિત નથી.</p>:questions.map((q,i)=><fieldset key={i}><legend>{i+1}. {q.question}</legend>{q.options.map((a:string,j:number)=><label key={j}><input type="radio" name={'q'+i} checked={answers[i]===j} disabled={result} onChange={()=>setAnswers(p=>({...p,[i]:j}))}/>{a}</label>)}</fieldset>)}{questions.length>0&&(!result?<button className="extra-primary" disabled={Object.keys(answers).length!==questions.length} onClick={()=>setResult(true)}>{uiTr(language,'showResult')}</button>:<div className="age-result"><h3>{uiTr(language,'yourResult')}</h3><b>{questions.filter((q,i)=>answers[i]===q.correct_option).length} / {questions.length} {uiTr(language,'correctAnswers')}</b><p>{questions.map((q,i)=><span key={i} className="gk-answer">{i+1}. {answers[i]===q.correct_option?'✅ સાચો':'❌ ખોટો'} — સાચો જવાબ: {q.options[q.correct_option]}{q.explanation&&' — '+q.explanation}</span>)}</p><button onClick={()=>{setAnswers({});setResult(false)}}>{uiTr(language,'retry')}</button></div>)}</div>}
  {page==='content'&&<div className="content-tool">{loading?<p>{uiTr(language,'loading')}</p>:posts.length===0?<p className="empty-extra">{uiTr(language,'noPosts')}</p>:posts.map(p=><article key={p.id}><h3>{p.translatedTitle||p.original_title}</h3><p>{p.translatedDescription||p.original_description}</p>{p.media?.filter((m:any)=>m.is_public).map((m:any)=><a key={m.object_path} href={supabase?.storage.from('agb-media').getPublicUrl(m.object_path).data.publicUrl} target="_blank" rel="noreferrer">{m.file_name} ખોલો</a>)}</article>)}</div>}
 </section>
 <style>{`
 @keyframes agbSlideRightIn{from{transform:translateX(100%);opacity:.75}to{transform:translateX(0);opacity:1}}@keyframes agbSlideLeftOut{from{transform:translateX(0);opacity:1}to{transform:translateX(-100%);opacity:.75}}.extra-overlay{position:fixed;inset:0;z-index:30;background:#07182dcc;display:flex;justify-content:flex-end;overflow:hidden}.extra-overlay.is-closing{animation:agbBackdropOut 300ms ease both}.extra-panel{width:min(620px,100%);height:100%;overflow:auto;background:#f7f9fc;color:#172b45;padding:18px 18px 90px;animation:agbSlideRightIn 300ms cubic-bezier(.22,.75,.25,1) both;will-change:transform,opacity}.extra-overlay.is-closing .extra-panel{animation:agbSlideLeftOut 300ms cubic-bezier(.4,0,.8,.3) both}@keyframes agbBackdropOut{to{background:transparent}}@media(prefers-reduced-motion:reduce){.extra-panel,.extra-overlay.is-closing{animation-duration:1ms!important}}.extra-head{display:flex;align-items:center;gap:12px;position:sticky;top:-18px;background:#f7f9fc;padding:10px 0;z-index:2;border-bottom:1px solid #dce4ed}.extra-head h2{font-size:19px;flex:1}.extra-head button,.gk-tool button{border:0;border-radius:10px;padding:10px 13px;background:#e8eef5;color:#12345a}.extra-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding-top:18px}.extra-grid button{display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left;padding:17px;background:white;border:1px solid #e1e8f0;border-radius:17px;box-shadow:0 5px 12px #12345a10;color:#12345a;font-size:26px}.extra-grid b{font-size:14px}.extra-grid small{font-size:11px;color:#748397;line-height:1.5}.extra-form{display:grid;gap:12px;padding-top:16px}.extra-form>label{display:grid;gap:5px;font-size:13px;font-weight:700}.extra-form input,.extra-form textarea,.age-tool input{width:100%;padding:12px;border:1px solid #d5dfe9;border-radius:10px;background:white;color:#172b45}.extra-form textarea{min-height:80px}.photo-upload{display:flex;align-items:center;gap:15px}.photo-upload label{padding:12px;background:#e8eef5;border-radius:10px}.photo-upload input{display:block;max-width:220px}.photo-upload img{width:82px;height:82px;object-fit:cover;border-radius:50%}.extra-primary{background:#12345a;color:#fff;border:0;border-radius:11px;padding:13px 18px;font-weight:800}.age-tool,.gk-tool,.content-tool{padding-top:18px}.age-result{margin-top:20px;padding:18px;background:#e9f2fb;border-radius:14px;display:flex;gap:14px;flex-wrap:wrap;color:#12345a}.gk-tool fieldset{border:1px solid #d8e2ed;border-radius:13px;margin:12px 0;padding:12px}.gk-tool legend{font-weight:800}.gk-tool fieldset label{display:flex;gap:8px;padding:7px;font-size:14px}.gk-tool fieldset input{width:auto}.gk-answer{display:block;margin:6px 0}.content-tool article{padding:16px;margin:12px 0;background:white;border:1px solid #e1e8f0;border-radius:14px}.content-tool p{white-space:pre-wrap;line-height:1.7}.empty-extra{padding:22px;background:#fff;border-radius:12px}.print-sheet{background:white;color:#172b45;padding:30px;margin:15px auto;max-width:720px;min-height:900px}.print-sheet h1{border-bottom:3px solid #12345a;padding-bottom:12px}.print-sheet img{width:110px;height:130px;object-fit:cover;float:right}.print-sheet p{border-bottom:1px solid #eee;padding:8px 0}.pdf-actions{position:sticky;top:45px;background:#f7f9fc;padding:8px 0}@media print{body *{visibility:hidden!important}.print-sheet,.print-sheet *{visibility:visible!important}.print-sheet{position:absolute;left:0;top:0;width:100%;margin:0;box-shadow:none}.extra-overlay,.extra-panel{position:static;overflow:visible;background:white;padding:0}.extra-head,.pdf-actions{display:none!important}}
 `}</style></div>
}
