import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import ExtraMenu from './ExtraMenu'
import { tr } from './i18n'
import { categoryTr } from './ui-i18n'

const languages = [
  ['gu','ગુજરાતી'],['hi','हिन्दी'],['bn','বাংলা'],['mr','मराठी'],['ta','தமிழ்'],['te','తెలుగు'],
  ['kn','ಕನ್ನಡ'],['ml','മലയാളം'],['pa','ਪੰਜਾਬੀ'],['ur','اردو'],['or','ଓଡ଼ିଆ'],['as','অসমীয়া'],
  ['kok','कोंकणी'],['mai','मैथिली'],['mni','মৈতৈলোন্'],['ne','नेपाली'],['ks','कॉशुर'],
  ['sat','ᱥᱟᱱᱛᱟᱲᱤ'],['sd','سنڌي'],['brx','बड़ो'],['doi','डोगरी']
] as const

const categories = [
  {slug:'youth',label:'યુવાનો',icon:'👥',color:'blue'},
  {slug:'students',label:'વિદ્યાર્થીઓ',icon:'🎓',color:'purple'},
  {slug:'farmers',label:'ખેડૂતો',icon:'🌾',color:'green'},
  {slug:'jobs',label:'સરકારી નોકરી',icon:'💼',color:'orange'},
  {slug:'disability-support',label:'દિવ્યાંગ સહાય',icon:'♿',color:'cyan'},
  {slug:'schemes',label:'સરકારી યોજનાઓ',icon:'🏛️',color:'green'},
  {slug:'education',label:'શિક્ષણ',icon:'📚',color:'purple'},
  {slug:'agriculture',label:'ખેતી',icon:'🚜',color:'green'},
  {slug:'news',label:'સમાચાર',icon:'📰',color:'blue'},
  {slug:'announcements',label:'મહત્વપૂર્ણ જાહેરાતો',icon:'📢',color:'orange'}
] as const

type Media = {file_name:string;object_path:string;media_type:string;alt_text:string|null;is_public:boolean}
type ResellingProduct = {id:string;name:string;description:string;mrp:number;price:number;image_url:string}
type FeedPost = {id:string;title:string;description:string;media_path:string;media_type:'image'|'video';media_name:string;created_at:string}
type Post = {
  id:string; slug:string; original_title:string; original_description:string;
  translatedTitle?:string; translatedDescription?:string; published_at:string|null;
  is_featured:boolean; categories?:{name:string;slug:string}|null; media?:Media[]
}

export default function App() {
  const [language,setLanguage] = useState(localStorage.getItem('agb-language-confirmed') === 'yes' ? (localStorage.getItem('agb-language') || 'gu') : '')
  const [category,setCategory] = useState('')
  const [search,setSearch] = useState('')
  const [posts,setPosts] = useState<Post[]>([])
  const [banners,setBanners] = useState<any[]>([])
  const [bannerIndex,setBannerIndex] = useState(0)
  const [loading,setLoading] = useState(true)
  const [dark,setDark] = useState(() => localStorage.getItem('agb-theme') === 'dark')
  const [selected,setSelected] = useState<Post|null>(null)
  const [notice,setNotice] = useState('')
  const [showSplash,setShowSplash] = useState(localStorage.getItem('agb-language-confirmed') === 'yes')
  const [showExtra,setShowExtra] = useState(false)
  const [showReselling,setShowReselling] = useState(false)
  const [showFeed,setShowFeed] = useState(false)
  const [feedPosts,setFeedPosts] = useState<FeedPost[]>([])
  const [resellingProducts,setResellingProducts] = useState<ResellingProduct[]>([])
  const [buyProduct,setBuyProduct] = useState<ResellingProduct|null>(null)
  const [buyerName,setBuyerName] = useState('')
  const [buyerPhone,setBuyerPhone] = useState('')
  const [buyerAddress,setBuyerAddress] = useState('')
  const [buyQuantity,setBuyQuantity] = useState(1)
  const [placingOrder,setPlacingOrder] = useState(false)
  const [orderMessage,setOrderMessage] = useState('')

  useEffect(() => { if (!language) { setShowSplash(false); return } setShowSplash(true); const timer = window.setTimeout(() => setShowSplash(false),3000); return () => window.clearTimeout(timer) },[language])

  useEffect(() => { if (language) localStorage.setItem('agb-language',language) },[language])
  useEffect(() => { localStorage.setItem('agb-theme',dark?'dark':'light') },[dark])

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    let active = true
    async function fetchFeed() {
      setLoading(true)
      const {data,error} = await supabase
        .from('posts')
        .select('id,slug,original_title,original_description,published_at,is_featured,categories(name,slug),media(file_name,object_path,media_type,alt_text,is_public)')
        .eq('status','published').not('published_at','is',null)
        .lte('published_at',new Date().toISOString())
        .order('published_at',{ascending:false}).limit(100)
      if (!active) return
      if (error) {
        setNotice(tr(language,'networkError'))
        setPosts([])
      } else {
        let rows = (data || []) as unknown as Post[]
        if (language !== 'gu' && rows.length) {
          const {data:translations} = await supabase.from('post_translations')
            .select('post_id,title,description,translation_status')
            .in('post_id',rows.map(p=>p.id)).eq('language_code',language)
            .in('translation_status',['reviewed','published'])
          const byPost = new Map((translations || []).map(t=>[t.post_id,t]))
          rows = rows.map(p=>({...p,translatedTitle:byPost.get(p.id)?.title,translatedDescription:byPost.get(p.id)?.description}))
        }
        if (active) { setPosts(rows); setNotice('') }
      }
      if (active) setLoading(false)
    }
    fetchFeed()
    return () => { active = false }
  },[language])

  useEffect(() => {
    if (!supabase) return
    supabase.from('reselling_products').select('id,name,description,mrp,price,image_url,scheduled_at').eq('is_active',true).or('scheduled_at.is.null,scheduled_at.lte.'+new Date().toISOString()).order('created_at',{ascending:false}).then(({data})=>setResellingProducts((data||[]) as ResellingProduct[]))
  },[])

  useEffect(() => {
    if (!supabase) { setFeedPosts([]); return }
    let active = true
    supabase.from('feed_posts').select('id,title,description,media_path,media_type,media_name,created_at')
      .eq('is_published',true).order('created_at',{ascending:false}).limit(100)
      .then(({data,error}) => { if(active) setFeedPosts(error ? [] : (data || []) as FeedPost[]) })
    return () => { active = false }
  },[])

  useEffect(() => {
    if (!supabase) { setBanners([]); return }
    let active = true
    async function fetchBanners() {
      const {data,error} = await supabase
        .from('posts')
        .select('id,original_title,source_url,categories!inner(name,slug),media(file_name,object_path,media_type,alt_text,is_public)')
        .eq('categories.slug','photo')
        .eq('status','published').not('published_at','is',null)
        .lte('published_at',new Date().toISOString())
        .order('published_at',{ascending:false}).limit(20)
      if (!active) return
      if (error) { setBanners([]); return }
      setBanners((data || []).filter((item:any) => item.source_url && item.media?.some((m:any)=>m.media_type==='image'&&m.is_public)))
    }
    fetchBanners()
    return () => { active = false }
  },[])

  useEffect(() => {
    if (banners.length < 2) { setBannerIndex(0); return }
    const timer = window.setInterval(() => setBannerIndex(index => (index + 1) % banners.length),2000)
    return () => window.clearInterval(timer)
  },[banners.length])

  const visible = useMemo(() => posts.filter(p =>
    (!category || p.categories?.slug === category) &&
    ((p.translatedTitle || p.original_title).toLowerCase().includes(search.toLowerCase()) ||
     (p.translatedDescription || p.original_description).toLowerCase().includes(search.toLowerCase()))
  ),[posts,category,search])
  const activeLanguage = languages.find(x=>x[0]===language)?.[1] || 'ગુજરાતી'
  const activeCategory = categories.find(x=>x.slug===category)
  const categoryLabel = (slug?:string|null) => { const index=categories.findIndex(x=>x.slug===slug); return index>=0?categoryTr(language,index):'માહિતી' }
  const locale=({gu:'gu-IN',hi:'hi-IN',bn:'bn-BD',mr:'mr-IN',ta:'ta-IN',te:'te-IN',kn:'kn-IN',ml:'ml-IN',pa:'pa-IN',ur:'ur-PK',or:'or-IN',as:'as-IN',kok:'kok-IN',mai:'mai-IN',mni:'mni-IN',ne:'ne-NP',ks:'ks-IN',sat:'sat-IN',sd:'sd-IN',brx:'brx-IN',doi:'doi-IN'} as Record<string,string>)[language]||'en-IN'
  const mediaUrl = (item:Media) => supabase?.storage.from('agb-media').getPublicUrl(item.object_path).data.publicUrl || ''
  const feedMediaUrl = (path:string) => /^https?:\\/\\//i.test(path) ? path : (supabase?.storage.from('agb-media').getPublicUrl(path).data.publicUrl || '')

  const chooseLanguage = (code:string) => {
    localStorage.setItem('agb-language',code)
    localStorage.setItem('agb-language-confirmed','yes')
    setLanguage(code)
  }

  if (!language) return <main className={dark?'app dark language-gate':'app language-gate'}>
    <div className="language-welcome">
      <img src="/agb-logo.svg" alt="ARMY GROUP BILDI"/>
      <p className="language-kicker">ARMY GROUP BILDI</p>
      <h1>{tr('gu','choose')}</h1>
      <p className="language-subtitle">Choose your language • अपनी भाषा चुनें</p>
      <div className="language-choice-grid">
        {languages.map(([code,name])=><button key={code} onClick={()=>chooseLanguage(code)}>{name}<span>{code.toUpperCase()}</span></button>)}
      </div>
      <small>{tr('gu','chooseHint')}</small>
    </div>
  </main>

  return <main className={dark?'app dark':'app'}>
    {showSplash&&<div className="splash-screen splash-jet"><div className="splash-tricolor"><i/><i/><i/></div><div className="jet-trail"/><div className="fighter-jet" aria-hidden="true">✈</div><img src="/agb-logo.svg" alt="ARMY GROUP BILDI લોગો"/><strong>ARMY GROUP BILDI</strong><span>{tr(language,'tagline')}</span><small className="splash-tagline">સેવા • સમર્પણ • એકતા</small></div>}
    <header className="topbar">
      <img className="brand-logo" src="/agb-logo.svg" alt="ARMY GROUP BILDI લોગો"/>
      <div className="brand"><strong>ARMY GROUP BILDI</strong><span>{tr(language,'tagline')}</span></div>
      <div className="top-actions"><a className="about-shortcut" href="#about">{tr(language,'about')}</a>
        <select aria-label={tr(language,'language')} value={language} onChange={e=>setLanguage(e.target.value)}>{languages.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select>
        <button className="icon-button" onClick={()=>setDark(!dark)} aria-label={tr(language,'theme')}>{dark?'☀️':'🌙'}</button>
      </div>
    </header>

    {!category && !showReselling && !showFeed && !selected && <>
      <section className="hero">
        <div className="flag-line"><i/><i/><i/></div>
        <p className="eyebrow">{tr(language,'heroEyebrow')}</p>
        <h1>{tr(language,'heroTitle')}<br/><em>{tr(language,'heroTitle2')}</em></h1>
        <p className="hero-copy">{tr(language,'heroCopy')}</p>
        {banners.length>0&&<div className="home-banner" aria-label={tr(language,'latest')}>
          {banners.map((banner:any,index:number)=>{
            const image=banner.media?.find((m:any)=>m.media_type==='image'&&m.is_public)
            const imageUrl=image?mediaUrl(image):''
            return <a key={banner.id} className={index===bannerIndex?'banner-slide active':'banner-slide'} href={banner.source_url} target="_blank" rel="noopener noreferrer" aria-label={banner.original_title} style={{pointerEvents:index===bannerIndex?'auto':'none'}}>
              <img src={imageUrl} alt={image?.alt_text||banner.original_title} loading={index===bannerIndex?'eager':'lazy'}/>
            </a>
          })}
          {banners.length>1&&<div className="banner-dots">{banners.map((banner:any,index:number)=><button key={banner.id} className={index===bannerIndex?'active':''} onClick={()=>setBannerIndex(index)} aria-label={`બેનર ${index+1} જુઓ`}/>)}</div>}
        </div>}
        <div className="search-box"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={tr(language,'search')} /></div>
      </section>
      <section className="section">
        <div className="section-heading"><div><p className="eyebrow">{tr(language,'forYou')}</p><h2>{tr(language,'mainSections')}</h2></div><span className="language-pill">{activeLanguage}</span></div>
        <div className="category-grid">{categories.map((item,index)=><button key={item.slug} onClick={()=>setCategory(item.slug)} className={'category-card category-'+item.color}>
          <span className="category-icon">{item.icon}</span><b>{categoryTr(language,index)}</b><small>{language==='gu'?'માહિતી જુઓ ↗':'View information ↗'}</small>
        </button>)}</div>
      </section>
    </>}

{showFeed&&<section className="section feed-section feed-timeline">
      <div className="section-heading"><div><p className="eyebrow">ARMY GROUP BILDI</p><h2>FEED — ફોટા અને વિડિયો</h2></div><button className="text-button" onClick={()=>setShowFeed(false)}>← પાછા જાઓ</button></div>
      {feedPosts.length===0?<div className="empty"><span>🎬</span><b>હાલમાં કોઈ Feed પોસ્ટ ઉપલબ્ધ નથી</b><p>નવી પોસ્ટ Admin દ્વારા ઉમેરવામાં આવશે.</p></div>:<div className="feed-post-list">{feedPosts.map(item=><article className="feed-post" key={item.id}>
        <div className="feed-post-heading"><div className="feed-avatar">AGB</div><div className="feed-post-author"><b>ARMY GROUP BILDI</b><small>{new Date(item.created_at).toLocaleDateString(locale)}</small></div></div>
        {item.media_type==='video'
          ? <div className="feed-video-frame"><video className="feed-video-player" src={feedMediaUrl(item.media_path)} controls playsInline preload="metadata" controlsList="nodownload" aria-label={item.title}><source src={feedMediaUrl(item.media_path)}/></video></div>
          : <div className="feed-photo-frame"><img className="feed-photo" src={feedMediaUrl(item.media_path)} alt={item.title} loading="lazy"/></div>}
        <div className="feed-post-caption"><b>{item.title}</b>{item.description&&<p>{item.description}</p>}</div>
      </article>)}</div>}
    </section>}

    {showReselling&&<section className="section feed-section"><div className="section-heading"><div><p className="eyebrow">RESELING</p><h2>વેચાણ માટેની વસ્તુઓ</h2></div><button className="text-button" onClick={()=>{setShowReselling(false);setBuyProduct(null);setOrderMessage('')}}>← પાછા જાઓ</button></div>{orderMessage&&<div className="notice" role="status">{orderMessage}</div>}{resellingProducts.length===0?<div className="empty"><span>🛍️</span><b>હાલમાં કોઈ વસ્તુ ઉપલબ્ધ નથી</b><p>નવી વસ્તુઓ Admin દ્વારા ઉમેરવામાં આવશે.</p></div>:<div className="post-grid">{resellingProducts.map(item=><article className="post-card" key={item.id}><img className="post-image" src={item.image_url} alt={item.name} loading="lazy"/><div className="post-card-content"><h3>{item.name}</h3><p>{item.description}</p><div className="post-card-footer"><small><s>MRP ₹{Number(item.mrp).toFixed(2)}</s></small><b>₹{Number(item.price).toFixed(2)}</b></div><button className="read-more" onClick={()=>{setBuyProduct(item);setOrderMessage('')}}>ઓર્ડર કરો · COD</button></div></article>)}</div>}{buyProduct&&<div className="modal-backdrop" role="presentation" onClick={()=>setBuyProduct(null)}><article className="modal" role="dialog" aria-modal="true" aria-label="COD ઓર્ડર" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setBuyProduct(null)}>✕</button><h2>ઓર્ડર વિગતો</h2><b>{buyProduct.name}</b><p>ભાવ: ₹{Number(buyProduct.price).toFixed(2)} · માત્ર Cash on Delivery</p><form onSubmit={async e=>{e.preventDefault();if(!supabase||!buyProduct)return;setPlacingOrder(true);setOrderMessage('');const {data,error}=await supabase.from('reselling_orders').insert({product_id:buyProduct.id,product_name:buyProduct.name,unit_price:Number(buyProduct.price),quantity:buyQuantity,customer_name:buyerName.trim(),customer_phone:buyerPhone.trim(),delivery_address:buyerAddress.trim(),payment_method:'COD',status:'pending'}).select('id').single();setPlacingOrder(false);if(error){setOrderMessage('ઓર્ડર નોંધાયો નથી. કૃપા કરીને ફરી પ્રયાસ કરો. ('+error.message+')')}else{setOrderMessage('તમારો ઓર્ડર નોંધાઈ ગયો છે. ઓર્ડર નંબર: '+data.id);setBuyProduct(null);setBuyerName('');setBuyerPhone('');setBuyerAddress('');setBuyQuantity(1)}}}><label>તમારું નામ<input value={buyerName} onChange={e=>setBuyerName(e.target.value)} required minLength={2} maxLength={120}/></label><label>મોબાઇલ નંબર<input type="tel" value={buyerPhone} onChange={e=>setBuyerPhone(e.target.value)} required pattern="[0-9+() -]{10,18}" placeholder="મોબાઇલ નંબર"/></label><label>સરનામું<textarea value={buyerAddress} onChange={e=>setBuyerAddress(e.target.value)} required minLength={8} maxLength={600}/></label><label>જથ્થો<input type="number" min="1" max="20" value={buyQuantity} onChange={e=>setBuyQuantity(Math.max(1,Math.min(20,Number(e.target.value))))} required/></label><p><b>કુલ રકમ: ₹{(Number(buyProduct.price)*buyQuantity).toFixed(2)}</b></p><button type="submit" disabled={placingOrder}>{placingOrder?'ઓર્ડર નોંધાઈ રહ્યો છે...':'Cash on Delivery ઓર્ડર કન્ફર્મ કરો'}</button></form></article></div>}</section>}

    {!showReselling&&!showFeed&&!selected&&<section className="section feed-section">
      <div className="section-heading">
        <div><p className="eyebrow">{category?tr(language,'sectionInfo'):tr(language,'latest')}</p><h2>{category?(activeCategory?categoryTr(language,categories.findIndex(x=>x.slug===activeCategory.slug)):tr(language,'sectionInfo'))+' — '+tr(language,'sectionPosts'):tr(language,'recent')}</h2></div>
        {category&&<button className="text-button" onClick={()=>{setCategory('');setSearch('')}}>{'← '+tr(language,'back')}</button>}
      </div>
      {category&&<div className="category-detail-banner"><span className="detail-icon">{activeCategory?.icon}</span><div><b>{activeCategory?categoryTr(language,categories.findIndex(x=>x.slug===activeCategory.slug)):''}</b><p>{tr(language,'noContent')}</p></div></div>}
      {notice&&<div className="notice">{notice}</div>}
      {loading&&<p className="muted">{tr(language,'loading')}</p>}
      {!loading&&supabase&&visible.length===0&&<div className="empty"><span>📭</span><b>{tr(language,'empty')}</b><p>{tr(language,'emptyHint')}</p></div>}
      {!supabase&&<div className="notice">{tr(language,'noServer')}</div>}
      <div className="post-grid">{visible.map(post=>{
        const image=post.media?.find(m=>m.media_type==='image'&&m.is_public)
        const pdfs=post.media?.filter(m=>m.media_type==='pdf'&&m.is_public) || []
        return <article className="post-card" key={post.id}>
          {image?<img className="post-image" src={mediaUrl(image)} alt={image.alt_text || post.original_title} loading="lazy"/>:<div className="post-image post-image-placeholder" aria-hidden="true">📄</div>}
          <div className="post-card-content">
            <span className="post-category">{categoryLabel(post.categories?.slug)}</span>
            <button className="post-title-button" onClick={()=>setSelected(post)}>{post.translatedTitle || post.original_title} <span aria-hidden="true">↗</span></button>
          </div>
        </article>
      } )}</div>
    </section>}

    {!showReselling&&!showFeed&&!selected&&<><section className="about-section" id="about"><img src="/agb-logo.svg" alt="ARMY GROUP BILDI લોગો"/><div><p className="eyebrow">{tr(language,'about')}</p><h2>ARMY GROUP BILDI</h2><p>{tr(language,'aboutText')}</p></div></section>
    <footer><img className="footer-logo" src="/agb-logo.svg" alt="ARMY GROUP BILDI લોગો"/><div><b>ARMY GROUP BILDI</b><span>{tr(language,'footer')}</span></div><small>© {new Date().getFullYear()} ARMY GROUP BILDI</small></footer></>}

    {!showReselling&&!showFeed&&selected&&<section className="section post-detail-page">
      <div className="section-heading"><div><p className="eyebrow">{categoryLabel(selected.categories?.slug)}</p><h2>{selected.translatedTitle || selected.original_title}</h2></div><button className="text-button" onClick={()=>setSelected(null)}>← {tr(language,'back')}</button></div>
      {selected.media?.filter(m=>m.media_type==='image'&&m.is_public).slice(0,1).map(item=><img className="detail-banner-image" key={item.object_path} src={mediaUrl(item)} alt={item.alt_text || selected.original_title}/>)}
      <article className="detail-content">
        <p className="detail-description">{selected.translatedDescription || selected.original_description}</p>
        {selected.media?.filter(m=>m.is_public&&m.media_type!=='image').map(item=><a className="detail-file" key={item.object_path} href={mediaUrl(item)} target="_blank" rel="noreferrer">📄 {item.file_name} {tr(language,'open')}</a>)}
        <small>{tr(language,'published')}: {selected.published_at?new Date(selected.published_at).toLocaleDateString(locale):'—'}</small>
      </article>
    </section>}

    {!selected&&<nav className="bottom-nav">
      <button onClick={()=>{setShowExtra(true);setShowFeed(false);setShowReselling(false)}} aria-label="વધુ સુવિધાઓ" className="extra-menu-button">☰<span>{tr(language,'more')}</span></button>
      <button className={!category&&!showReselling&&!showFeed?'active':''} onClick={()=>{setCategory('');setShowReselling(false);setShowFeed(false)}}>⌂<span>{tr(language,'home')}</span></button>
      <button className={category==='jobs'?'active':''} onClick={()=>{setShowReselling(false);setShowFeed(false);setCategory('jobs')}}>▤<span>{tr(language,'jobs')}</span></button>
      <button className={category==='schemes'?'active':''} onClick={()=>{setShowReselling(false);setShowFeed(false);setCategory('schemes')}}>◈<span>{tr(language,'schemes')}</span></button>
      <button className={showReselling?'active':''} onClick={()=>{setCategory('');setShowFeed(false);setShowReselling(true)}}>🛍️<span>વેચાણ</span></button>
      <button className={showFeed?'active':''} onClick={()=>{setCategory('');setShowReselling(false);setShowFeed(true)}}>🎬<span>FEED</span></button>
    </nav>
    {!selected&&showExtra&&<ExtraMenu onClose={()=>setShowExtra(false)} language={language}/>}
  </main>
}
