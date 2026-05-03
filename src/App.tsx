import { useState, useRef, useEffect } from "react";

/* ─── BRAND TOKENS ─────────────────────────────────────────────── */
const C = {
  cream: "#FBF4E6", cream2: "#F5EAD5", cream3: "#EFE0C4",
  mahogany: "#2C1106", maho2: "#3D1A0A", maho3: "#5C2910",
  orange: "#F07B1A", orangeHot: "#FF9535", gold: "#D4A843",
  text: "#1E0A02", muted: "#9B7355", white: "#FFFFFF",
};

/* ─── GLOBAL STYLES ─────────────────────────────────────────────── */
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'DM Sans',sans-serif;background:${C.cream};color:${C.text};overflow-x:hidden}
::-webkit-scrollbar{display:none}
scrollbar-width:none;

.swipe-row{display:flex;overflow-x:scroll;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;gap:14px;padding:4px 20px 20px}
.swipe-row::-webkit-scrollbar{display:none}

.pcard{flex:0 0 200px;scroll-snap-align:start;background:#fff;border-radius:18px;overflow:hidden;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease;box-shadow:0 4px 18px rgba(44,17,6,.1)}
.pcard:active{transform:scale(.96)}
@media(min-width:640px){.pcard{flex:0 0 220px}}
@media(min-width:1024px){.pcard{flex:0 0 240px}}

.btn-o{background:linear-gradient(135deg,${C.orange},${C.orangeHot});color:#fff;border:none;border-radius:14px;font-weight:700;cursor:pointer;font-family:'DM Sans',sans-serif;transition:transform .14s ease,box-shadow .14s ease}
.btn-o:hover{box-shadow:0 6px 22px rgba(240,123,26,.42);transform:translateY(-1px)}
.btn-o:active{transform:scale(.96) translateY(0)}

.btn-dk{background:${C.mahogany};color:${C.cream};border:none;border-radius:14px;font-weight:700;cursor:pointer;font-family:'DM Sans',sans-serif;transition:transform .14s ease}
.btn-dk:active{transform:scale(.96)}

.input-f{width:100%;padding:13px 15px;border:2px solid #E8DDD5;border-radius:12px;font-size:15px;font-family:'DM Sans',sans-serif;outline:none;background:#FDFAF7;transition:border-color .2s}
.input-f:focus{border-color:${C.orange}}

.bundle-opt{border:2px solid #E8DDD5;border-radius:14px;padding:14px 16px;cursor:pointer;transition:all .18s ease;position:relative}
.bundle-opt.sel{border-color:${C.orange};background:#FFF6EE}

.cart-panel{position:fixed;right:0;top:0;bottom:0;width:min(420px,100vw);background:#fff;z-index:200;display:flex;flex-direction:column;animation:slideIn .3s cubic-bezier(.16,1,.3,1);box-shadow:-10px 0 40px rgba(0,0,0,.18)}
.cart-overlay{position:fixed;inset:0;z-index:199;background:rgba(0,0,0,.45);backdrop-filter:blur(2px);animation:fadeIn .2s ease}
@keyframes slideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes fadeUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes checkPop{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}

.fu{animation:fadeUp .5s ease both}
.fu1{animation-delay:.1s}.fu2{animation-delay:.2s}.fu3{animation-delay:.22s}.fu4{animation-delay:.32s}
.pulse{animation:pulse 2.2s ease infinite}
.sticky-buy{position:fixed;bottom:0;left:0;right:0;background:#fff;box-shadow:0 -4px 24px rgba(0,0,0,.12);z-index:50;padding:12px 16px;display:flex;align-items:center;gap:12px}

.tribal{background-image:url("data:image/svg+xml,%3Csvg width='48' height='48' viewBox='0 0 48 48' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none'%3E%3Cpath d='M24 4L44 24L24 44L4 24z' fill='%23fff' fill-opacity='0.04'/%3E%3C/g%3E%3C/svg%3E")}

.disc-badge{background:linear-gradient(135deg,#EF4444,#DC2626);color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px}

.nav-bar{position:sticky;top:0;z-index:100;background:rgba(251,244,230,.92);backdrop-filter:blur(14px);border-bottom:1px solid rgba(44,17,6,.07)}

.glass-pill{background:rgba(255,255,255,.18);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.28);border-radius:24px}

.why-card{background:#fff;border-radius:18px;padding:20px;box-shadow:0 4px 20px rgba(44,17,6,.07);border:1px solid rgba(240,123,26,.1)}
.review-card{background:rgba(255,255,255,.07);border-radius:16px;padding:20px;border:1px solid rgba(255,255,255,.12)}

.img-dot{height:8px;border-radius:4px;border:none;cursor:pointer;transition:all .2s ease;background:rgba(255,255,255,.55)}
.img-dot.act{background:${C.orange}}
`;

/* ─── PRODUCTS ──────────────────────────────────────────────────── */
const PRODUCTS = [
  {
    id:1,name:"Smartwatch Ultra X",cat:"Électronique",
    price:24900,orig:39900,badge:"Best-seller",tag:"🔥 Le Plus Vendu",rating:4.9,reviews:342,
    imgs:[
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&q=85",
      "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=700&q=85",
      "https://images.unsplash.com/photo-1544117519-31a4b719223d?w=700&q=85",
    ],
    desc:"Montre connectée haut de gamme avec suivi santé avancé, GPS intégré et autonomie exceptionnelle de 7 jours. La technologie au service de votre quotidien.",
    benefits:["GPS intégré","Étanche 50m","7j d'autonomie","Santé 24/7"],
  },
  {
    id:2,name:"Casque ProSound Elite",cat:"Audio",
    price:18500,orig:32000,badge:"Populaire",tag:"🎵 Son Premium",rating:4.8,reviews:218,
    imgs:[
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=85",
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=700&q=85",
      "https://images.unsplash.com/photo-1548921441-89c8bd86ffb4?w=700&q=85",
    ],
    desc:"Réduction de bruit active de classe mondiale. Son cristallin, confort inégalé pour 30h d'écoute continue. L'excellence sonore sans compromis.",
    benefits:["ANC Pro","30h autonomie","Bluetooth 5.3","Micro HD"],
  },
  {
    id:3,name:"Portefeuille Cuir Royal",cat:"Accessoires",
    price:8900,orig:15000,badge:"Artisanal",tag:"✨ Artisanat Pur",rating:4.7,reviews:156,
    imgs:[
      "https://images.unsplash.com/photo-1627123424574-724758594e93?w=700&q=85",
      "https://images.unsplash.com/photo-1592659762303-90081d34b277?w=700&q=85",
      "https://images.unsplash.com/photo-1612902534888-84d72e46e3c1?w=700&q=85",
    ],
    desc:"Cuir véritable tannage naturel. Minimaliste et résistant. Un accessoire qui parle de vous avant même que vous parliez.",
    benefits:["Cuir véritable","Anti-RFID","12 emplacements","Garantie 2 ans"],
  },
  {
    id:4,name:"Lunettes Soleil Prestige",cat:"Mode",
    price:12500,orig:22000,badge:"Premium",tag:"☀️ Style Signature",rating:4.8,reviews:203,
    imgs:[
      "https://images.unsplash.com/photo-1577803645773-f96470509666?w=700&q=85",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=700&q=85",
      "https://images.unsplash.com/photo-1473496169904-658ba7574b0d?w=700&q=85",
    ],
    desc:"Protection UV400 totale. Monture métal ultra-légère. Le choix de ceux qui savent que le style est une déclaration de caractère.",
    benefits:["UV400","Monture titane","Verres polarisés","Étui premium"],
  },
  {
    id:5,name:"Brosse Nettoyage Pro",cat:"Maison",
    price:6900,orig:12000,badge:"Innovant",tag:"🏠 Maison Parfaite",rating:4.6,reviews:89,
    imgs:[
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=700&q=85",
      "https://images.unsplash.com/photo-1563453392212-326f5e854473?w=700&q=85",
      "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=700&q=85",
    ],
    desc:"Technologie de nettoyage par vibration 4800 RPM. Vêtements impeccables en moins de 30 secondes. L'innovation quotidienne.",
    benefits:["4800 RPM","USB-C recharg.","Silencieux","Filet 2L"],
  },
  {
    id:6,name:"Parfum Oud Noir Royal",cat:"Beauté",
    price:15900,orig:28000,badge:"Exclusif",tag:"🌹 Sillage Légendaire",rating:4.9,reviews:411,
    imgs:[
      "https://images.unsplash.com/photo-1541643600914-78b084683702?w=700&q=85",
      "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=700&q=85",
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?w=700&q=85",
    ],
    desc:"Oud naturel du Moyen-Orient. Sillage envoûtant, tenue 12 heures. La fraîcheur qui marque les esprits et les mémoires.",
    benefits:["Oud 100% naturel","Tenue 12h+","100ml EDP","Coffret luxe"],
  },
];

const REVIEWS=[
  {name:"Aminata K.",city:"Dakar",rating:5,text:"Qualité incroyable ! La montre est arrivée rapidement et exactement comme décrit. Je recommande Cauri Shop les yeux fermés à toute ma famille.",product:"Smartwatch Ultra X",init:"A"},
  {name:"Ibrahim D.",city:"Abidjan",rating:5,text:"Le casque est fantastique. J'étais sceptique mais le paiement à la réception m'a totalement convaincu. Parfait du premier essai.",product:"Casque ProSound",init:"I"},
  {name:"Fatou M.",city:"Bamako",rating:5,text:"Mon portefeuille est magnifique. Le cuir est vraiment premium. Service client très réactif. Cauri Shop c'est confiance totale !",product:"Portefeuille Royal",init:"F"},
];

/* ─── HELPERS ───────────────────────────────────────────────────── */
const fmt = (n: number) => n.toLocaleString("fr-FR") + " FCFA";
const disc = (p: number, pct: number) => Math.round(p * (1 - pct / 100));
const discPct = (p: any) => Math.round((1 - p.price / p.orig) * 100);

const BUNDLES = [
  {qty:1,label:"1 Pièce",pct:0, badge: undefined},
  {qty:2,label:"2 Pièces",pct:10,badge:"🔥 Populaire"},
  {qty:3,label:"3 Pièces",pct:18,badge:"✨ Meilleure valeur"},
];

/* ═══════════════════════════════════════════════════════════════════
   ROOT APP
═══════════════════════════════════════════════════════════════════ */
export default function CauriShop() {
  const [vw, setVw] = useState("home");
  const [selProd, setSelProd] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [bundle, setBundle] = useState(1);
  const [imgIdx, setImgIdx] = useState(0);
  const [form, setForm] = useState({name:"",phone:"",address:""});
  const [step, setStep] = useState("cart");
  const [orderNum, setOrderNum] = useState<number | null>(null);

  const cartQty = cart.reduce((s,i)=>s+i.qty,0);
  const cartTotal = cart.reduce((s,i)=>s+i.unitPrice*i.qty,0);

  const addToCart = (prod: any, qty: number) => {
    const bundleDisc = BUNDLES.find(b=>b.qty===qty)?.pct||0;
    const unitPrice = disc(prod.price, bundleDisc);
    setCart(prev=>{
      const ex=prev.find(i=>i.id===prod.id);
      if(ex) return prev.map(i=>i.id===prod.id?{...i,qty:i.qty+qty}:i);
      return [...prev,{...prod,qty,unitPrice}];
    });
    setCartOpen(true);
  };

  const openProd = (p: any) => { setSelProd(p); setBundle(1); setImgIdx(0); setVw("product"); window.scrollTo(0,0); };
  const goHome = () => { setVw("home"); window.scrollTo(0,0); };

  const placeOrder = () => {
    if(!form.name||!form.phone||!form.address) return;
    setOrderNum(Math.floor(Math.random()*90000)+10000);
    setVw("thanks");
    setCart([]);
    setCartOpen(false);
    setStep("cart");
    window.scrollTo(0,0);
  };

  return (
    <div style={{fontFamily:"'DM Sans',sans-serif",background:C.cream,color:C.text,minHeight:"100vh",overflowX:"hidden"}}>
      <style>{GLOBAL_CSS}</style>

      {/* NAV */}
      <nav className="nav-bar">
        <div style={{maxWidth:1200,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"space-between",height:58,padding:"0 18px"}}>
          <button onClick={goHome} style={{background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:9}}>
            <div style={{width:34,height:34,borderRadius:"50%",background:C.mahogany,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17}}>🐚</div>
            <span style={{fontFamily:"'Playfair Display',serif",fontWeight:900,fontSize:17,color:C.mahogany,letterSpacing:.3}}>CAURI SHOP</span>
          </button>
          <button onClick={()=>setCartOpen(true)} style={{background:"none",border:"none",cursor:"pointer",position:"relative",padding:8}}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={C.mahogany} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            {cartQty>0&&<span style={{position:"absolute",top:2,right:2,background:C.orange,color:"#fff",borderRadius:"50%",width:17,height:17,fontSize:10,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>{cartQty}</span>}
          </button>
        </div>
      </nav>

      {/* VIEWS */}
      {vw==="home"&&<HomePage openProd={openProd} addToCart={addToCart}/>}
      {vw==="product"&&selProd&&<ProductPage prod={selProd} bundle={bundle} setBundle={setBundle} imgIdx={imgIdx} setImgIdx={setImgIdx} addToCart={addToCart} goBack={goHome}/>}
      {vw==="thanks"&&<ThanksPage form={form} orderNum={orderNum} goHome={()=>{setVw("home");setForm({name:"",phone:"",address:""});}}/>}

      {/* CART SLIDE-OUT */}
      {cartOpen&&<>
        <div className="cart-overlay" onClick={()=>setCartOpen(false)}/>
        <div className="cart-panel">
          <CartPanel cart={cart} setCart={setCart} cartTotal={cartTotal} step={step} setStep={setStep} form={form} setForm={setForm} placeOrder={placeOrder} close={()=>{setCartOpen(false);setStep("cart");}}/>
        </div>
      </>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   HOME PAGE
═══════════════════════════════════════════════════════════════════ */
function HomePage({openProd,addToCart}: any){
  return(<>
    {/* ── HERO ── */}
    <section className="tribal" style={{background:`linear-gradient(140deg,${C.mahogany} 0%,${C.maho3} 55%,${C.maho2} 100%)`,padding:"52px 20px 0",position:"relative",overflow:"hidden"}}>
      {/* Decorative circle */}
      <div style={{position:"absolute",right:-80,top:-80,width:320,height:320,borderRadius:"50%",border:`2px solid rgba(240,123,26,.12)`,pointerEvents:"none"}}/>
      <div style={{position:"absolute",right:-40,top:-40,width:200,height:200,borderRadius:"50%",border:`1px solid rgba(240,123,26,.08)`,pointerEvents:"none"}}/>

      <div style={{maxWidth:900,margin:"0 auto",textAlign:"center",position:"relative"}}>
        <div className="glass-pill fu" style={{display:"inline-flex",alignItems:"center",gap:8,padding:"7px 18px",marginBottom:22}}>
          <span style={{fontSize:15}}>🐚</span>
          <span style={{color:"rgba(251,244,230,.9)",fontSize:13,fontWeight:600}}>Paiement à la Livraison — Zéro Risque</span>
        </div>

        <h1 className="fu fu1" style={{fontFamily:"'Playfair Display',serif",color:C.cream,fontSize:"clamp(30px,7vw,62px)",lineHeight:1.08,marginBottom:16}}>
          Qualité Premium.<br/>
          <em style={{color:C.orange,fontStyle:"normal"}}>Livré Chez Vous.</em>
        </h1>
        <p className="fu fu2" style={{color:"rgba(251,244,230,.68)",fontSize:16,lineHeight:1.7,maxWidth:480,margin:"0 auto 32px"}}>
          Des produits soigneusement sélectionnés pour vous. Payez uniquement à la réception — votre tranquillité avant tout.
        </p>
        <div className="fu fu3" style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap",paddingBottom:8}}>
          <button className="btn-o" style={{padding:"14px 30px",fontSize:15}} onClick={()=>document.getElementById("products")?.scrollIntoView({behavior:"smooth"})}>
            Découvrir les Produits →
          </button>
          <button className="btn-dk" style={{padding:"14px 24px",fontSize:15}} onClick={()=>document.getElementById("why")?.scrollIntoView({behavior:"smooth"})}>
            Pourquoi nous ?
          </button>
        </div>
      </div>

      {/* Wave */}
      <svg viewBox="0 0 1440 56" style={{display:"block",marginTop:36,width:"100%"}} preserveAspectRatio="none">
        <path fill={C.cream} d="M0,28 C360,60 1080,0 1440,28 L1440,56 L0,56 Z"/>
      </svg>
    </section>

    {/* ── TRUST BAR ── */}
    <section style={{background:C.cream,padding:"22px 20px 30px"}}>
      <div style={{maxWidth:560,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
        {[
          {ic:"🐚",lbl:"Paiement\nLivraison"},
          {ic:"🚚",lbl:"Livraison\nRapide"},
          {ic:"🛡️",lbl:"Qualité\nGarantie"},
          {ic:"🔄",lbl:"Retour\nFacile"},
        ].map(t=>(
          <div key={t.lbl} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:7,textAlign:"center"}}>
            <div style={{width:46,height:46,borderRadius:"50%",background:"#FFF3E4",border:`2px solid ${C.orange}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>
              {t.ic}
            </div>
            <span style={{fontSize:11,fontWeight:600,color:C.mahogany,whiteSpace:"pre-line",lineHeight:1.3}}>{t.lbl}</span>
          </div>
        ))}
      </div>
    </section>

    {/* Divider down */}
    <svg viewBox="0 0 1440 42" style={{display:"block",background:C.cream}} preserveAspectRatio="none" width="100%">
      <path fill={C.mahogany} d="M0,0 C480,42 960,42 1440,0 L1440,42 L0,42 Z"/>
    </svg>

    {/* ── PRODUCTS ── */}
    <section id="products" style={{background:`linear-gradient(160deg,${C.maho2} 0%,${C.mahogany} 100%)`,paddingTop:40}}>
      <div style={{padding:"0 20px",maxWidth:1200,margin:"0 auto"}}>
        <p style={{color:C.orange,fontWeight:700,fontSize:12,textTransform:"uppercase",letterSpacing:1.5,marginBottom:6}}>Notre Sélection</p>
        <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(22px,5vw,36px)",color:C.cream,marginBottom:6}}>Produits Premium</h2>
        <p style={{color:"rgba(251,244,230,.55)",fontSize:13,marginBottom:20}}>Swipez → Qualité certifiée sur chaque article</p>
      </div>

      <div className="swipe-row">
        {PRODUCTS.map(p=>(
          <div key={p.id} className="pcard" onClick={()=>openProd(p)}>
            <div style={{position:"relative",overflow:"hidden"}}>
              <img src={p.imgs[0]} alt={p.name} style={{width:"100%",height:155,objectFit:"cover",display:"block",transition:"transform .3s ease"}}
                onMouseEnter={e=>e.currentTarget.style.transform="scale(1.05)"}
                onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}
              />
              <span className="disc-badge" style={{position:"absolute",top:9,left:9}}>-{discPct(p)}%</span>
              <div style={{position:"absolute",top:9,right:9,background:"rgba(44,17,6,.78)",borderRadius:8,padding:"3px 8px"}}>
                <span style={{color:C.cream,fontSize:10,fontWeight:700}}>{p.badge}</span>
              </div>
            </div>
            <div style={{padding:"13px 13px 15px"}}>
              <div style={{fontSize:10,color:C.orange,fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:.8}}>{p.cat}</div>
              <div style={{fontWeight:700,fontSize:14,color:C.mahogany,lineHeight:1.3,marginBottom:6}}>{p.name}</div>
              <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:8}}>
                <span style={{color:"#F59E0B",fontSize:13}}>{"★".repeat(Math.floor(p.rating))}</span>
                <span style={{fontSize:12,fontWeight:600}}>{p.rating}</span>
                <span style={{fontSize:11,color:C.muted}}>({p.reviews})</span>
              </div>
              <div style={{fontWeight:800,fontSize:16,color:C.orange}}>{fmt(p.price)}</div>
              <div style={{fontSize:11,color:C.muted,textDecoration:"line-through",marginBottom:10}}>{fmt(p.orig)}</div>
              <button className="btn-o" style={{width:"100%",padding:"10px",fontSize:13}}
                onClick={e=>{e.stopPropagation();addToCart(p,1);}}>
                Commander
              </button>
            </div>
          </div>
        ))}
      </div>

      <svg viewBox="0 0 1440 42" style={{display:"block"}} preserveAspectRatio="none" width="100%">
        <path fill={C.cream} d="M0,42 C480,0 960,0 1440,42 L1440,42 L0,42 Z"/>
      </svg>
    </section>

    {/* ── WHY US ── */}
    <section id="why" style={{background:C.cream,padding:"42px 20px 52px"}}>
      <div style={{maxWidth:800,margin:"0 auto"}}>
        <p style={{color:C.orange,fontWeight:700,fontSize:12,textTransform:"uppercase",letterSpacing:1.5,textAlign:"center",marginBottom:6}}>Notre Promesse</p>
        <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(22px,5vw,36px)",color:C.mahogany,textAlign:"center",marginBottom:8}}>Pourquoi Cauri Shop ?</h2>
        <p style={{textAlign:"center",color:C.muted,marginBottom:32,fontSize:14}}>La différence que vous méritez, à chaque commande.</p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:14}}>
          {[
            {ic:"🐚",t:"Héritage Authentique",d:"Comme le cauri, symbole ancestral de richesse et confiance, nous incarnons l'excellence et la qualité sans compromis."},
            {ic:"💳",t:"Zéro Risque Garanti",d:"Payez uniquement à la livraison. Inspectez votre commande avant de régler. Votre tranquillité passe avant tout."},
            {ic:"⚡",t:"Livraison Express",d:"Délais maîtrisés, suivi en temps réel. Votre colis arrive intact et dans les meilleurs délais possibles."},
            {ic:"💎",t:"Qualité Vérifiée",d:"Chaque produit est rigoureusement testé et sélectionné. Nous n'acceptons que ce que nous utiliserions nous-mêmes."},
          ].map(w=>(
            <div key={w.t} className="why-card">
              <div style={{fontSize:26,marginBottom:10}}>{w.ic}</div>
              <div style={{fontWeight:700,fontSize:15,color:C.mahogany,marginBottom:7}}>{w.t}</div>
              <div style={{fontSize:13,color:C.muted,lineHeight:1.65}}>{w.d}</div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* ── REVIEWS ── */}
    <svg viewBox="0 0 1440 42" style={{display:"block",background:C.cream}} preserveAspectRatio="none" width="100%">
      <path fill={C.mahogany} d="M0,0 C360,42 1080,42 1440,0 L1440,42 L0,42 Z"/>
    </svg>
    <section style={{background:C.mahogany,padding:"44px 20px 52px"}}>
      <div style={{maxWidth:1000,margin:"0 auto"}}>
        <p style={{color:C.orange,fontWeight:700,fontSize:12,textTransform:"uppercase",letterSpacing:1.5,textAlign:"center",marginBottom:6}}>Témoignages</p>
        <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(22px,5vw,34px)",color:C.cream,textAlign:"center",marginBottom:30}}>
          Ils nous font confiance 🌟
        </h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:16}}>
          {REVIEWS.map((r,i)=>(
            <div key={i} className="review-card">
              <div style={{display:"flex",gap:12,marginBottom:12,alignItems:"center"}}>
                <div style={{width:44,height:44,borderRadius:"50%",background:C.orange,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:17,flexShrink:0}}>{r.init}</div>
                <div>
                  <div style={{fontWeight:700,color:C.cream,fontSize:14}}>{r.name}</div>
                  <div style={{fontSize:12,color:"rgba(251,244,230,.5)"}}>{r.city} · {r.product}</div>
                </div>
              </div>
              <div style={{color:"#F59E0B",marginBottom:8,fontSize:14}}>{"★".repeat(r.rating)}</div>
              <p style={{color:"rgba(251,244,230,.78)",fontSize:14,lineHeight:1.65,fontStyle:"italic"}}>"{r.text}"</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* ── FOOTER ── */}
    <svg viewBox="0 0 1440 36" style={{display:"block",background:C.mahogany}} preserveAspectRatio="none" width="100%">
      <path fill="#150804" d="M0,0 L1440,0 L1440,36 L0,36 Z"/>
    </svg>
    <footer style={{background:"#150804",padding:"28px 20px",textAlign:"center"}}>
      <div style={{fontSize:22,marginBottom:8}}>🐚</div>
      <div style={{fontFamily:"'Playfair Display',serif",color:C.cream,fontWeight:700,fontSize:17,marginBottom:4}}>CAURI SHOP</div>
      <div style={{color:"rgba(251,244,230,.35)",fontSize:12,marginBottom:16}}>© 2025 Cauri Shop · Qualité supérieure, prix incroyables.</div>
      <div style={{display:"flex",justifyContent:"center",gap:20,flexWrap:"wrap"}}>
        {["Confidentialité","Conditions","Contact"].map(l=>(
          <span key={l} style={{color:"rgba(251,244,230,.32)",fontSize:11,cursor:"pointer"}}>{l}</span>
        ))}
      </div>
    </footer>
  </>);
}

/* ═══════════════════════════════════════════════════════════════════
   PRODUCT PAGE
═══════════════════════════════════════════════════════════════════ */
function ProductPage({prod,bundle,setBundle,imgIdx,setImgIdx,addToCart,goBack}: any){
  const selBundle = BUNDLES.find(b=>b.qty===bundle)||BUNDLES[0];
  const finalPrice = disc(prod.price*bundle, selBundle.pct);

  return(
    <div style={{paddingBottom:88}}>
      {/* back */}
      <div style={{padding:"12px 18px"}}>
        <button onClick={goBack} style={{background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:7,color:C.mahogany,fontWeight:600,fontSize:14}}>
          ← Retour
        </button>
      </div>

      {/* ── IMAGE GALLERY ── */}
      <div style={{position:"relative",background:C.cream2,overflow:"hidden"}}>
        <img key={imgIdx} src={prod.imgs[imgIdx]} alt={prod.name}
          style={{width:"100%",height:"min(400px,55vw)",objectFit:"cover",display:"block",animation:"fadeUp .3s ease"}}/>
        {/* dots */}
        <div style={{position:"absolute",bottom:14,left:0,right:0,display:"flex",justifyContent:"center",gap:7}}>
          {prod.imgs.map((_:any,i:number)=>(
            <button key={i} className={`img-dot${i===imgIdx?" act":""}`} onClick={()=>setImgIdx(i)}
              style={{width:i===imgIdx?26:8}}/>
          ))}
        </div>
        {/* thumbs */}
        <div style={{position:"absolute",bottom:38,right:10,display:"flex",flexDirection:"column",gap:6}}>
          {prod.imgs.map((src:string,i:number)=>(
            <img key={i} src={src} alt="" onClick={()=>setImgIdx(i)}
              style={{width:42,height:42,objectFit:"cover",borderRadius:8,cursor:"pointer",border:`2px solid ${i===imgIdx?C.orange:"transparent"}`,transition:"border-color .2s"}}/>
          ))}
        </div>
      </div>

      <div style={{padding:"22px 18px",maxWidth:700,margin:"0 auto"}}>
        {/* Tag & Title */}
        <div style={{fontSize:12,color:C.orange,fontWeight:700,marginBottom:7,textTransform:"uppercase",letterSpacing:.8}}>{prod.tag}</div>
        <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(22px,5vw,34px)",color:C.mahogany,marginBottom:10,lineHeight:1.15}}>{prod.name}</h1>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:18}}>
          <span style={{color:"#F59E0B",fontSize:15}}>{"★".repeat(Math.floor(prod.rating))}</span>
          <span style={{fontWeight:700,color:C.mahogany,fontSize:14}}>{prod.rating}</span>
          <span style={{color:C.muted,fontSize:13}}>({prod.reviews} avis vérifiés)</span>
        </div>

        {/* Description */}
        <p style={{color:C.muted,lineHeight:1.75,fontSize:15,marginBottom:26,borderLeft:`3px solid ${C.orange}`,paddingLeft:14}}>
          {prod.desc}
        </p>

        {/* Benefits */}
        <h3 style={{fontWeight:700,fontSize:15,color:C.mahogany,marginBottom:12}}>Ce que vous obtenez :</h3>
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10,marginBottom:28}}>
          {prod.benefits.map((b:string,i:number)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:9,background:"#FFF3E4",borderRadius:10,padding:"11px 13px"}}>
              <span style={{color:C.orange,fontWeight:800,fontSize:15}}>✓</span>
              <span style={{fontSize:13,fontWeight:600,color:C.mahogany}}>{b}</span>
            </div>
          ))}
        </div>

        {/* Bundle Selector */}
        <h3 style={{fontWeight:700,fontSize:15,color:C.mahogany,marginBottom:12}}>Choisissez votre offre :</h3>
        <div style={{display:"flex",flexDirection:"column",gap:11,marginBottom:28}}>
          {BUNDLES.map(opt=>{
            const optPrice=disc(prod.price*opt.qty,opt.pct);
            return(
              <div key={opt.qty} className={`bundle-opt${bundle===opt.qty?" sel":""}`} onClick={()=>setBundle(opt.qty)}>
                {opt.badge&&<div style={{position:"absolute",top:-10,right:14,background:C.orange,color:"#fff",fontSize:11,fontWeight:700,padding:"2px 11px",borderRadius:20}}>{opt.badge}</div>}
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:20,height:20,borderRadius:"50%",border:`2px solid ${bundle===opt.qty?C.orange:"#DDD"}`,background:bundle===opt.qty?C.orange:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                      {bundle===opt.qty&&<span style={{color:"#fff",fontSize:11}}>✓</span>}
                    </div>
                    <div>
                      <div style={{fontWeight:700,fontSize:15,color:C.mahogany}}>{opt.label}</div>
                      {opt.pct>0&&<div style={{fontSize:12,color:"#22C55E",fontWeight:600}}>Économisez {opt.pct}%</div>}
                    </div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:800,color:C.orange,fontSize:17}}>{fmt(optPrice)}</div>
                    {opt.pct>0&&<div style={{fontSize:11,color:C.muted,textDecoration:"line-through"}}>{fmt(prod.price*opt.qty)}</div>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Trust row */}
        <div style={{display:"flex",justifyContent:"center",gap:18,flexWrap:"wrap",padding:"14px 0",borderTop:`1px solid ${C.cream3}`,borderBottom:`1px solid ${C.cream3}`}}>
          {["🐚 Paiement livraison","🚚 Livraison rapide","🛡️ Garanti premium"].map(t=>(
            <span key={t} style={{fontSize:12,color:C.muted,fontWeight:500}}>{t}</span>
          ))}
        </div>
      </div>

      {/* ── STICKY BUY BAR ── */}
      <div className="sticky-buy">
        <div style={{minWidth:0}}>
          <div style={{fontSize:11,color:C.muted,whiteSpace:"nowrap"}}>Total ({selBundle.label})</div>
          <div style={{fontWeight:800,fontSize:20,color:C.orange,lineHeight:1.1}}>{fmt(finalPrice)}</div>
        </div>
        <button className="btn-o pulse" style={{flex:1,padding:"16px",fontSize:15}}
          onClick={()=>addToCart(prod,bundle)}>
          🛒 Commander Maintenant
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   CART PANEL
═══════════════════════════════════════════════════════════════════ */
function CartPanel({cart,setCart,cartTotal,step,setStep,form,setForm,placeOrder,close}: any){
  const upd=(id:number,d:number)=>setCart((p:any[])=>p.map(i=>i.id===id?{...i,qty:Math.max(0,i.qty+d)}:i).filter((i:any)=>i.qty>0));
  const valid=form.name&&form.phone&&form.address;

  return(<>
    {/* Header */}
    <div style={{padding:"18px 20px 14px",borderBottom:`1px solid ${C.cream3}`,display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
      <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:19,color:C.mahogany}}>
        {step==="cart"?"🛒 Mon Panier":"📦 Finaliser la commande"}
      </h2>
      <button onClick={close} style={{background:"none",border:"none",cursor:"pointer",fontSize:19,color:C.muted,lineHeight:1}}>✕</button>
    </div>

    {/* Body */}
    <div style={{flex:1,overflowY:"auto",padding:"16px 20px"}}>
      {step==="cart"?(
        cart.length===0?(
          <div style={{textAlign:"center",padding:"52px 0",color:C.muted}}>
            <div style={{fontSize:42,marginBottom:14}}>🐚</div>
            <p style={{fontWeight:600,color:C.mahogany}}>Votre panier est vide</p>
            <p style={{fontSize:13,marginTop:4}}>Ajoutez des produits premium</p>
          </div>
        ):(
          <div style={{display:"flex",flexDirection:"column",gap:13}}>
            {cart.map((item:any)=>(
              <div key={item.id} style={{display:"flex",gap:12,alignItems:"center",background:"#FDFAF7",borderRadius:13,padding:12}}>
                <img src={item.imgs[0]} alt={item.name} style={{width:62,height:62,objectFit:"cover",borderRadius:9,flexShrink:0}}/>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:700,fontSize:13,color:C.mahogany,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.name}</div>
                  <div style={{fontWeight:800,color:C.orange,fontSize:14}}>{fmt(item.unitPrice*item.qty)}</div>
                  <div style={{fontSize:11,color:C.muted}}>{fmt(item.unitPrice)} × {item.qty}</div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:7,flexShrink:0}}>
                  <button onClick={()=>upd(item.id,-1)} style={{width:26,height:26,borderRadius:"50%",border:`1px solid #DDD`,background:"#fff",cursor:"pointer",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>−</button>
                  <span style={{fontWeight:700,minWidth:18,textAlign:"center",fontSize:14}}>{item.qty}</span>
                  <button onClick={()=>upd(item.id,1)} style={{width:26,height:26,borderRadius:"50%",border:`1px solid ${C.orange}`,background:"#FFF3E4",cursor:"pointer",fontWeight:700,color:C.orange,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>+</button>
                </div>
              </div>
            ))}

            {/* Zero risk notice */}
            <div style={{background:"#F0FDF4",borderRadius:12,padding:"12px 15px",display:"flex",gap:10,alignItems:"center",marginTop:4}}>
              <span style={{fontSize:18}}>✅</span>
              <div>
                <div style={{fontWeight:700,fontSize:13,color:"#15803D"}}>Paiement à la livraison</div>
                <div style={{fontSize:11,color:"#4ADE80"}}>Vous payez uniquement à la réception</div>
              </div>
            </div>
          </div>
        )
      ):(
        /* ── CHECKOUT FORM ── */
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div style={{background:"#F0FDF4",borderRadius:12,padding:"13px 15px"}}>
            <div style={{fontWeight:700,color:"#15803D",fontSize:13}}>🐚 Récapitulatif — {fmt(cartTotal)}</div>
            <div style={{fontSize:12,color:"#16A34A",marginTop:3}}>Paiement uniquement à la réception de votre colis</div>
          </div>
          <div>
            <label style={{display:"block",fontWeight:600,fontSize:13,color:C.mahogany,marginBottom:7}}>Votre Nom Complet *</label>
            <input className="input-f" placeholder="Ex: Aminata Diallo" value={form.name} onChange={(e:any)=>setForm((f:any)=>({...f,name:e.target.value}))}/>
          </div>
          <div>
            <label style={{display:"block",fontWeight:600,fontSize:13,color:C.mahogany,marginBottom:7}}>Numéro de Téléphone *</label>
            <input className="input-f" placeholder="Ex: +221 77 000 00 00" type="tel" value={form.phone} onChange={(e:any)=>setForm((f:any)=>({...f,phone:e.target.value}))}/>
          </div>
          <div>
            <label style={{display:"block",fontWeight:600,fontSize:13,color:C.mahogany,marginBottom:7}}>Adresse de Livraison *</label>
            <textarea className="input-f" placeholder="Quartier, rue, point de repère visible..." value={form.address} onChange={(e:any)=>setForm((f:any)=>({...f,address:e.target.value}))} rows={3} style={{resize:"none"}}/>
          </div>
          <p style={{fontSize:12,color:C.muted,textAlign:"center"}}>🔒 Informations sécurisées · Jamais partagées</p>
        </div>
      )}
    </div>

    {/* Footer */}
    {cart.length>0&&(
      <div style={{padding:"14px 20px",borderTop:`1px solid ${C.cream3}`,flexShrink:0}}>
        {step==="cart"&&(
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}>
            <span style={{fontWeight:600,color:C.muted}}>Total</span>
            <span style={{fontWeight:800,fontSize:18,color:C.mahogany}}>{fmt(cartTotal)}</span>
          </div>
        )}
        {step==="cart"?(
          <button className="btn-o" style={{width:"100%",padding:"15px",fontSize:15}} onClick={()=>setStep("checkout")}>
            Procéder à la commande →
          </button>
        ):(
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            <button className="btn-o" style={{width:"100%",padding:"15px",fontSize:15,opacity:valid?1:.55,cursor:valid?"pointer":"not-allowed"}} onClick={placeOrder}>
              ✅ Confirmer ma commande
            </button>
            <button onClick={()=>setStep("cart")} style={{background:"none",border:"none",color:C.muted,fontSize:13,cursor:"pointer",padding:"8px",textAlign:"center"}}>
              ← Retour au panier
            </button>
          </div>
        )}
      </div>
    )}
  </>);
}

/* ═══════════════════════════════════════════════════════════════════
   THANK YOU PAGE
═══════════════════════════════════════════════════════════════════ */
function ThanksPage({form,orderNum,goHome}: any){
  return(
    <div style={{minHeight:"82vh",display:"flex",alignItems:"center",justifyContent:"center",padding:"44px 20px"}}>
      <div style={{maxWidth:480,width:"100%",textAlign:"center"}}>
        {/* Animated check */}
        <div style={{width:96,height:96,borderRadius:"50%",background:"linear-gradient(135deg,#22C55E,#16A34A)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 28px",boxShadow:"0 8px 30px rgba(34,197,94,.32)",animation:"checkPop .5s cubic-bezier(.175,.885,.32,1.275) both"}}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>

        <h1 style={{fontFamily:"'Playfair Display',serif",fontSize:"clamp(24px,6vw,34px)",color:C.mahogany,marginBottom:10}}>
          Commande Confirmée !
        </h1>
        <p style={{color:C.muted,fontSize:15,marginBottom:28,lineHeight:1.7}}>
          Merci <strong style={{color:C.mahogany}}>{form.name||"cher client"}</strong> 🙏<br/>
          Votre commande <strong style={{color:C.orange}}>#{orderNum}</strong> est bien enregistrée. Notre équipe vous contactera très bientôt pour confirmer la livraison.
        </p>

        <div style={{background:"#F0FDF4",borderRadius:16,padding:20,marginBottom:22,textAlign:"left"}}>
          <div style={{fontWeight:700,color:"#15803D",marginBottom:12,fontSize:14}}>📦 Ce qui se passe ensuite :</div>
          {[
            "Notre agent vous contacte pour confirmer",
            "Votre commande est préparée avec soin",
            "Livraison express à votre adresse",
            "Vous payez uniquement à la réception ✅",
          ].map((s,i)=>(
            <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:10}}>
              <span style={{background:C.orange,color:"#fff",borderRadius:"50%",width:22,height:22,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,flexShrink:0}}>{i+1}</span>
              <span style={{fontSize:14,color:C.mahogany,lineHeight:1.5}}>{s}</span>
            </div>
          ))}
        </div>

        <div style={{background:"#FFF3E4",borderRadius:16,padding:16,marginBottom:30}}>
          <div style={{display:"flex",gap:10,alignItems:"center",justifyContent:"center"}}>
            <span style={{fontSize:26}}>🐚</span>
            <div style={{textAlign:"left"}}>
              <div style={{fontWeight:700,color:C.mahogany,fontSize:14}}>Zéro Risque Garanti</div>
              <div style={{fontSize:12,color:C.muted}}>Paiement à la réception · Retour facile si insatisfait</div>
            </div>
          </div>
        </div>

        <button className="btn-o" style={{padding:"16px 42px",fontSize:15}} onClick={goHome}>
          Continuer mes achats →
        </button>
      </div>
    </div>
  );
}
