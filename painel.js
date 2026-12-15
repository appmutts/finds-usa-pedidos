/* Painel de pedidos Finds USA. Somente a chave publica (publishable): nenhuma chave secreta aqui. */
const SB_URL='https://zjblxxwpfgrpjtpduyvm.supabase.co';
const SB_KEY='sb_publishable_oIfF11P8UIUcaMPRNNITdA_rY1XompC';
const R=document.getElementById('r'),LIVE=document.getElementById('live'),LIVETXT=document.getElementById('liveTxt');
const VOLTA=location.origin+location.pathname.replace(/[^/]*$/,'');
const URL_ERRO=/[#&?](error|error_description)=/.test(location.hash+location.search);
const TITULO='Pedidos | Finds USA';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});

function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
const ICON={
  som:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/></svg>',
  zap:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 01-12.4 7.4L3 20l1.2-5.3A8.4 8.4 0 1121 11.5z"/></svg>',
  pessoa:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/></svg>',
  pg:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>',
  relogio:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  caixa:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>'
};
function ico(nome){const s=el('span');s.innerHTML=ICON[nome];return s.firstChild}

/* ---------- REGRA DE TESTE (unico lugar) ----------
   Um pedido e de teste se: pedidos.teste = true, OU algum item e de produto com teste = true,
   OU o nome do comprador contem "teste" (sem diferenciar maiusculas), OU o e-mail termina em @example.com.
   Reserva/encomenda e de teste se o produto tem teste = true. */
const ehTestePedido=p=>p.teste===true||(p.pedido_itens||[]).some(i=>i.produtos&&i.produtos.teste===true)||/teste/i.test(p.comprador_nome||'')||/@example\.com\s*$/i.test(p.comprador_email||'');
const ehTesteProduto=r=>!!(r.produtos&&r.produtos.teste===true);

const ST={pago:'Pago',pendente:'Pendente',cancelado:'Cancelado',pago_sem_estoque:'Pago sem estoque'};
const TZ='America/Sao_Paulo';
const fmt=d=>new Date(d).toLocaleString('pt-BR',{timeZone:TZ,day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});
const dia=d=>new Date(d).toLocaleDateString('pt-BR',{timeZone:TZ});
const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function pagto(p){
  const w=p.dados_pagamento&&p.dados_pagamento.webhook||{};
  if(w.capture_method==='pix')return 'Pix';
  if(w.capture_method==='credit_card')return 'Cartão '+(parseInt(w.installments,10)||1)+'x';
  return '—';
}
function nomeCor(nome){const i=(nome||'').indexOf(' · ');return i<0?[nome||'',null]:[nome.slice(0,i),nome.slice(i+3)]}

/* ---------- som ---------- */
let ctx=null;
const somOn=()=>localStorage.getItem('painelSom')==='1';
function audio(){if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)ctx=new A()}if(ctx&&ctx.state==='suspended')ctx.resume();return ctx}
function plim(){
  window.__plims=(window.__plims||0)+1;console.info('[painel] plim');
  if(!somOn())return;const c=audio();if(!c)return;
  [[880,0],[1320,.13]].forEach(([f,t])=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime(0,c.currentTime+t);g.gain.linearRampToValueAtTime(.25,c.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.5);
    o.connect(g);g.connect(c.destination);o.start(c.currentTime+t);o.stop(c.currentTime+t+.55)});
}

/* ---------- login ---------- */
function limpa(){R.className='';R.textContent=''}
function setLive(on,txt){LIVE.hidden=false;LIVE.className='live'+(on?'':' off');LIVETXT.textContent=txt}
function login(msg){
  LIVE.hidden=true;limpa();
  const box=el('div','login');box.appendChild(el('h1',null,'Entrar'));
  const f=el('form');f.noValidate=true;
  const l=el('label',null,'E-mail'),i=el('input');i.type='email';i.autocomplete='email';l.appendChild(i);
  const b=el('button','pri','Enviar link de acesso');b.type='submit';const m=el('div');m.id='m';if(msg)m.textContent=msg;
  f.append(l,b,m);box.appendChild(f);R.appendChild(box);
  f.onsubmit=async ev=>{
    ev.preventDefault();m.className='';m.textContent='';const email=i.value.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){m.textContent='Confira o e-mail.';return}
    b.disabled=true;
    const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:VOLTA}});
    b.disabled=false;
    if(error){m.textContent='Não foi possível enviar o link.';return}
    m.className='okm';m.textContent='Link enviado. Abra o e-mail neste aparelho e toque no link.';
  };
}
async function sair(){await sb.auth.signOut();desinscreve();login()}

/* ---------- painel ---------- */
const E={aba:'pedidos',pendentes:true,cancelados:false,testes:false,dados:{pedidos:[],reservas:[],encomendas:[]},vistos:null,novos:new Set(),canais:[],timer:null,tick:null,pronto:false};
let corpo=null,resumo=null,tabsBox=null;

function desinscreve(){E.canais.forEach(c=>sb.removeChannel(c));E.canais=[];clearInterval(E.tick);clearInterval(E.poll);E.pronto=false}

async function inicio(){
  const {data:ses}=await sb.auth.getSession();
  const erroLink=URL_ERRO;if(location.hash||location.search)history.replaceState(null,'',location.pathname);
  if(!ses.session){login(erroLink?'Link inválido ou expirado. Peça um novo.':'');return}
  limpa();
  const {data:adm}=await sb.rpc('eh_admin');
  if(adm!==true){
    LIVE.hidden=true;
    const d=el('div','msg','Sem acesso.');const b=el('button','ghost','Sair');b.onclick=sair;d.appendChild(el('p'));d.appendChild(b);R.appendChild(d);return;
  }
  monta();await carrega();assina();
  E.poll=setInterval(carrega,60000);
  E.tick=setInterval(()=>{if(E.aba==='reservas')desenha()},1000);
}

function monta(){
  limpa();
  const bar=el('div','bar');tabsBox=el('div','tabs');
  const acoes=el('div','tabs');
  const sb1=el('button','ghost som');sb1.id='btnSom';sb1.type='button';sb1.onclick=()=>{
    if(somOn()){localStorage.setItem('painelSom','0')}else{localStorage.setItem('painelSom','1');audio();plim()}
    atualizaSom()};
  const out=el('button','ghost','Sair');out.type='button';out.onclick=sair;
  acoes.append(sb1,out);bar.append(tabsBox,acoes);R.appendChild(bar);
  resumo=el('div','sum');R.appendChild(resumo);
  corpo=el('div');R.appendChild(corpo);
  atualizaSom();
  // navegadores so liberam audio depois de um toque: qualquer toque destrava
  document.addEventListener('pointerdown',()=>{if(somOn())audio()},{once:true});
}
function atualizaSom(){
  const b=document.getElementById('btnSom');if(!b)return;b.textContent='';b.appendChild(ico('som'));
  b.appendChild(document.createTextNode(somOn()?'Som ligado':'Ativar som'));b.classList.toggle('on',somOn());
}

async function carrega(){
  const [p,r,e]=await Promise.all([
    sb.from('pedidos').select('id,status,valor_centavos,criado_em,pago_em,comprador_nome,comprador_email,comprador_telefone,retirado_em,teste,dados_pagamento,pedido_itens(nome,quantidade,preco_centavos,produtos(teste))').order('criado_em',{ascending:false}).limit(300),
    sb.from('reservas').select('id,quantidade,expira_em,criado_em,status,produtos(nome,teste)').eq('status','ativa').gt('expira_em',new Date().toISOString()).order('criado_em',{ascending:false}),
    sb.from('encomendas').select('id,nome,telefone,criado_em,produtos(nome,teste)').order('criado_em',{ascending:false}).limit(300)
  ]);
  if(p.error||r.error||e.error){corpo.textContent='';corpo.appendChild(el('div','msg','Não foi possível carregar. Tentando de novo...'));return}
  // som: pedido novo (visivel) ou que virou pago
  const novoMapa=new Map(p.data.filter(x=>E.testes||!ehTestePedido(x)).map(x=>[x.id,x.status]));
  if(E.vistos){
    let toca=false;
    novoMapa.forEach((st,id)=>{const antes=E.vistos.get(id);
      if(antes===undefined||(antes!=='pago'&&st==='pago')){E.novos.add(id);toca=true}});
    if(toca){plim();if(document.hidden){document.title='(1) Novo pedido'}}
  }
  E.vistos=novoMapa;
  E.dados={pedidos:p.data,reservas:r.data,encomendas:e.data};
  desenha();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)document.title=TITULO});
window.addEventListener('focus',()=>{document.title=TITULO});

function assina(){
  desinscreve();
  const agenda=()=>{clearTimeout(E.timer);E.timer=setTimeout(carrega,300)};
  const ch=sb.channel('painel-finds');
  ['pedidos','reservas','encomendas'].forEach(t=>ch.on('postgres_changes',{event:'*',schema:'public',table:t},pl=>{console.info('[painel] evento',t,pl.eventType);agenda()}));
  ch.subscribe(st=>{
    console.info('[painel] canal',st);
    if(st==='SUBSCRIBED'){setLive(true,'Ao vivo');carrega()}
    else if(st==='CLOSED'&&!E.canais.length)return;
    else setLive(false,'Reconectando')
  });
  E.canais.push(ch);
}

function desenha(){
  if(!corpo)return;
  const d=E.dados;
  const ped=d.pedidos.filter(x=>E.testes||!ehTestePedido(x));
  const res=d.reservas.filter(x=>E.testes||!ehTesteProduto(x));
  const enc=d.encomendas.filter(x=>E.testes||!ehTesteProduto(x));
  tabsBox.textContent='';
  [['pedidos','Pedidos',ped.length],['reservas','Reservas ativas',res.length],['encomendas','Encomendas',enc.length]].forEach(([k,n,c])=>{
    const b=el('button','tab'+(E.aba===k?' on':''),n);b.type='button';b.appendChild(el('span','n',String(c)));b.onclick=()=>{E.aba=k;desenha()};tabsBox.appendChild(b)});
  // contador do dia
  const hoje=dia(new Date());
  const pagosHoje=ped.filter(x=>(x.status==='pago'||x.status==='pago_sem_estoque')&&x.pago_em&&dia(x.pago_em)===hoje);
  resumo.textContent='';
  const c1=el('div');c1.append(el('b',null,String(pagosHoje.length)),el('span',null,'pagos hoje'));
  const c2=el('div');c2.append(el('b',null,brl(pagosHoje.reduce((s,x)=>s+x.valor_centavos,0))),el('span',null,'valor pago hoje'));
  resumo.append(c1,c2);
  corpo.textContent='';
  if(E.aba==='pedidos')telaPedidos(ped);else if(E.aba==='reservas')telaReservas(res);else telaEnc(enc);
}

function filtros(extra){
  const f=el('div','filtros');
  const mk=(txt,chave)=>{const l=el('label'),cb=el('input');cb.type='checkbox';cb.checked=E[chave];cb.onchange=()=>{E[chave]=cb.checked;if(chave==='testes')E.vistos=null;carrega()};l.append(cb,document.createTextNode(txt));return l};
  extra.forEach(([t,k])=>f.appendChild(mk(t,k)));return f;
}
function linhaItens(p){
  const w=el('div','itens');
  const its=p.pedido_itens||[];
  if(!its.length){w.appendChild(el('div',null,'—'));return w}
  its.forEach(i=>{const [n,cor]=nomeCor(i.nome);const l=el('div');l.appendChild(document.createTextNode(i.quantidade+'x '+n));
    if(cor)l.appendChild(el('span','cor',' · '+cor));w.appendChild(l)});
  return w;
}
function telaPedidos(lista){
  corpo.appendChild(filtros([['Mostrar pendentes','pendentes'],['Mostrar cancelados','cancelados'],['Mostrar testes','testes']]));
  const v=lista.filter(p=>(E.pendentes||p.status!=='pendente')&&(E.cancelados||p.status!=='cancelado'));
  if(!v.length){corpo.appendChild(el('div','msg','Nenhum pedido por aqui.'));return}
  v.forEach(p=>{
    const c=el('div','card'+(E.novos.has(p.id)?' nova':''));
    const r1=el('div','row1');const esq=el('div');
    esq.appendChild(el('div','when',fmt(p.criado_em)));
    r1.append(esq,el('div','val',brl(p.valor_centavos)));c.appendChild(r1);
    c.appendChild(linhaItens(p));
    const m=el('div','meta');
    m.appendChild(el('span','badge b-'+p.status,ST[p.status]||p.status));
    const pg=el('span','pg');pg.append(ico('pg'),document.createTextNode(' '+pagto(p)));m.appendChild(pg);
    if(p.comprador_nome){const s=el('span');s.append(ico('pessoa'),document.createTextNode(' '+p.comprador_nome));m.appendChild(s)}
    if(p.comprador_telefone){const a=el('a',null,p.comprador_telefone);a.href='https://wa.me/'+p.comprador_telefone.replace(/\D/g,'');a.target='_blank';a.rel='noopener noreferrer';const s=el('span');s.append(ico('zap'),document.createTextNode(' '),a);m.appendChild(s)}
    if(p.status==='pago'||p.status==='pago_sem_estoque'){const s=el('span');s.append(ico('caixa'),document.createTextNode(p.retirado_em?' Retirado':' Não retirado'));m.appendChild(s)}
    c.appendChild(m);corpo.appendChild(c);
  });
  setTimeout(()=>E.novos.clear(),3000);
}
function contagem(ate){
  const s=Math.max(0,Math.floor((new Date(ate)-Date.now())/1000));
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function telaReservas(lista){
  const v=lista.filter(x=>new Date(x.expira_em)>Date.now());
  corpo.appendChild(filtros([['Mostrar testes','testes']]));
  if(!v.length){corpo.appendChild(el('div','msg','Nenhuma reserva ativa.'));return}
  v.forEach(x=>{
    const [n,cor]=nomeCor(x.produtos&&x.produtos.nome);
    const c=el('div','card');const r1=el('div','row1');
    const t=el('div','itens');t.appendChild(document.createTextNode(x.quantidade+'x '+n));if(cor)t.appendChild(el('span','cor',' · '+cor));
    r1.append(t);c.appendChild(r1);
    const m=el('div','meta');const s=el('span');s.append(ico('relogio'),document.createTextNode(' expira em '+contagem(x.expira_em)));m.appendChild(s);
    m.appendChild(el('span',null,'reservado '+fmt(x.criado_em)));c.appendChild(m);corpo.appendChild(c);
  });
}
function telaEnc(lista){
  corpo.appendChild(filtros([['Mostrar testes','testes']]));
  if(!lista.length){corpo.appendChild(el('div','msg','Nenhuma encomenda.'));return}
  lista.forEach(x=>{
    const [n,cor]=nomeCor(x.produtos&&x.produtos.nome);
    const c=el('div','card');
    const t=el('div','itens');t.appendChild(document.createTextNode(n));if(cor)t.appendChild(el('span','cor',' · '+cor));c.appendChild(t);
    const m=el('div','meta');const s=el('span');s.append(ico('pessoa'),document.createTextNode(' '+x.nome));m.appendChild(s);
    const a=el('a',null,x.telefone);a.href='https://wa.me/'+x.telefone.replace(/\D/g,'');a.target='_blank';a.rel='noopener noreferrer';const s2=el('span');s2.append(ico('zap'),document.createTextNode(' '),a);m.appendChild(s2);
    m.appendChild(el('span',null,fmt(x.criado_em)));c.appendChild(m);corpo.appendChild(c);
  });
}

sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_OUT'){desinscreve()}});
inicio();
