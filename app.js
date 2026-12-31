import { firebaseConfig, adminUid } from './firebase-config.js';
import { standings, orderedGames, validatePlayer, winningPlayers, pairStandings } from './model.js?v=20270101-2';
const $ = id => document.getElementById(id);
const KEY = 'monopoly-winners-v1';
let players=[], games=[], user=null, cloud=null, ready=false;
const demo=!firebaseConfig;
let gameType='monopoly';
const teamFields=Array.from({length:4},(_,i)=>$('team-'+i));
function winnerNames(ids){return ids.map(id=>players.find(p=>p.id===id)?.name||'Unknown player').join(' & ');}
document.querySelectorAll('.game-tabs button[data-game]').forEach(button=>{
  button.onclick=()=>{
    gameType=button.dataset.game;
    document.body.dataset.game=gameType;
    document.querySelectorAll('[data-game]').forEach(tab=>{
      if(tab.tagName==='BUTTON')tab.setAttribute('aria-pressed',String(tab===button));
    });
    render();
  };
});
const canEdit=()=>ready && (demo || user?.uid===adminUid);
const defaultNames=['Sasadhara','Sahan','Malaka','Malindu','Rusiru','Savindu'];
const profilePhotos={sasadhara:'images/Sasadhara.jpg',sahan:'images/Sahan.jpg',malaka:'images/Malaka.jpg',malindu:'images/malindu.jpg',rusiru:'images/rusiru.jpg',savindu:'images/savindu.jpg'};
function sample(){return {players:defaultNames.map(name=>({id:name.toLowerCase(),name,photo:'',startingWins:0})),games:[]};}
function loadDemo(){
  const saved=localStorage.getItem(KEY);let data=saved?JSON.parse(saved):sample();
  if(!Array.isArray(data.players)||!Array.isArray(data.games))throw new Error('Saved demo data could not be loaded. Use Reset demo to start again.');
  // Replace only the untouched original demo. Preserve any results already entered.
  const oldWins={sasadhara:8,nimal:6,kavindu:5,tharindu:2};
  const oldGames={'sample-3':'sasadhara','sample-2':'nimal','sample-1':'sasadhara'};
  const untouched=data.players.length===4 && data.games.length===3
    && data.players.every(p=>Object.hasOwn(oldWins,p.id)&&p.startingWins===oldWins[p.id]&&!p.photo)
    && data.games.every(g=>oldGames[g.id]===g.winnerId);
  if(untouched)data=sample();
  else for(const p of sample().players){if(!data.players.some(existing=>existing.id===p.id||existing.name.toLowerCase()===p.name.toLowerCase()))data.players.push(p);}
  localStorage.setItem(KEY,JSON.stringify(data));players=data.players;games=data.games;ready=true;render();
}
function persist(){localStorage.setItem(KEY,JSON.stringify({players,games}));}
function el(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
function avatar(p){const initials=p.name.trim().split(/\s+/).map(s=>s[0]).slice(0,2).join('').toUpperCase();const palette=['blue','purple','coral','teal','amber','pink'];const index=defaultNames.findIndex(name=>name.toLowerCase()===p.name.toLowerCase());const color=palette[index>=0?index:[...p.name].reduce((sum,c)=>sum+c.charCodeAt(0),0)%palette.length];const fallback=el('span',`avatar avatar-${color}`,initials);const photo=p.photo||profilePhotos[p.name.trim().toLowerCase()];if(!photo)return fallback;const img=el('img','avatar');img.alt=p.name;img.src=photo;img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.replaceWith(fallback),{once:true});return img;}
const dateLabel=t=>new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'}).format(t);
function render(){
  $('mode-label').textContent=demo?'Demo mode · saved only in this browser':canEdit()?'Connected · admin access':'Connected · public leaderboard';
  $('reset-button').hidden=!demo;$('auth-button').hidden=demo;$('auth-button').textContent=user?'Sign out':'Admin sign in';
  $('record-button').disabled=!canEdit();$('player-form').hidden=!canEdit();
  $('highlights').hidden=gameType==='monopoly';
  $('recent-caption').textContent=gameType==='monopoly'?'Winners':'Winning teams';
  const selected=games.filter(g=>(g.gameType||'monopoly')===gameType);
  const sorted=orderedGames(selected);$('recent').replaceChildren();
  sorted.slice(0,3).forEach((g,i)=>{const ids=winningPlayers(g);const p={name:winnerNames(ids)};const portraits=el('div','pair-avatars');ids.forEach(id=>portraits.append(avatar(players.find(p=>p.id===id)||{name:'Unknown player'})));const card=el('article','win-card'+(!i?' latest':''));card.append(el('div','card-label',['LATEST WIN','PREVIOUS GAME','THIRD MOST RECENT'][i]),portraits,el('h3','',p.name),el('p','win-date',dateLabel(g.playedAt)),el('span','winner-tag','★ Winner'));$('recent').append(card);});
  if(!sorted.length)$('recent').append(el('p','empty','Your first game night starts here. Record a win to get going.'));
  $('leaderboard').replaceChildren();const rows=standings(players.map(p=>({...p,startingWins:gameType==='monopoly'?p.startingWins:0})),selected);
  const leaders=rows.filter(p=>p.rank===1&&p.wins>0);
  const pairs=pairStandings(selected);
  const best=pairs.filter(p=>p.wins===pairs[0]?.wins);
  $('best-player').textContent='Best player · '+(leaders.length?leaders.map(p=>p.name).join(', ')+' ('+leaders[0].wins+' wins)':'No wins yet');
  $('best-pair').textContent='Best pair · '+(best.length?best.map(p=>winnerNames(p.ids)).join(' / ')+' ('+best[0].wins+' wins)':'No pair wins yet');rows.forEach(p=>{const row=el('div','leader-row'+(p.rank===1?' first':''));row.append(el('span','rank',String(p.rank)),avatar(p),el('span','player-name',p.name),el('span','wins',`${p.wins} ${p.wins===1?'win':'wins'}`));$('leaderboard').append(row);});
  if(!rows.length)$('leaderboard').append(el('p','empty','Add your roommates to start the leaderboard.'));
  const previous=gameType==='monopoly'?players.reduce((n,p)=>n+p.startingWins,0):0;$('stats').textContent=`${selected.length} recorded games · ${players.length} players${previous?` · includes ${previous} previous wins`:''}`;
  $('history').replaceChildren();sorted.slice(0,50).forEach(g=>{const p={name:winnerNames(winningPlayers(g))};const row=el('div','history-row');row.append(el('span','',`${p?.name||'Unknown player'} won`));const meta=el('div','history-meta');const time=el('time','',new Date(g.playedAt).toLocaleString());time.dateTime=new Date(g.playedAt).toISOString();meta.append(time);if(canEdit()){const b=el('button','delete','Delete');b.setAttribute('aria-label',`Delete ${p?.name||'player'} result from ${dateLabel(g.playedAt)}`);b.onclick=()=>removeGame(g,b);meta.append(b);}row.append(meta);$('history').append(row);});if(!sorted.length)$('history').append(el('p','empty','No results recorded yet.'));if(sorted.length>50)$('history').append(el('p','muted small','Showing the latest 50 results. All results count toward the leaderboard.'));
  $('player-list').replaceChildren();players.forEach(p=>{const row=el('div','leader-row');row.append(avatar(p),el('span','player-name',p.name),el('span','muted small',`${p.startingWins} previous wins`));$('player-list').append(row);});

}
async function removeGame(g,b){if(!canEdit()||!confirm('Delete this game result? Its win will be removed from the leaderboard.'))return;b.disabled=true;try{if(cloud)await cloud.deleteGame(g.id);else{const next=games.filter(x=>x.id!==g.id);localStorage.setItem(KEY,JSON.stringify({players,games:next}));games=next;render();}}catch(e){$('status').textContent=e.message;b.disabled=false;}}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('record-button').onclick=()=>{if(players.length<(gameType==='omi'?4:1)){$('status').textContent=gameType==='omi'?'At least four players are needed to record a match.':'Add a player first.';return;}
  $('win-form').reset();
  $('game-label').textContent=gameType==='omi'?'Omi':'Monopoly';
  const isTeam=gameType==='omi';
  document.querySelector('.teams').hidden=!isTeam;
  teamFields.forEach(field=>field.required=isTeam);
  document.querySelector('label[for="winner"]').textContent=isTeam?'Winning team':'Winner';
  const options=isTeam?[{id:'0',name:'Team 1'},{id:'1',name:'Team 2'}]:players;
  const placeholder=el('option','',isTeam?'Choose a team':'Choose a player');placeholder.value='';
  $('winner').replaceChildren(placeholder,...options.map(p=>{const o=el('option','',p.name);o.value=p.id;return o;}));
  teamFields.forEach(field=>{
    const placeholder=el('option','','Choose a player');
    placeholder.value='';
    field.replaceChildren(placeholder,...players.map(p=>{const o=el('option','',p.name);o.value=p.id;return o;}));
  });const now=new Date();$('played-at').value=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16);$('win-error').textContent='';$('win-dialog').showModal();};
$('players-button').onclick=()=>$('players-dialog').showModal();
$('reset-button').onclick=()=>{if(confirm('Reset local data to your six default players with zero wins? All local game results will be removed.')){try{localStorage.removeItem(KEY);$('status').textContent='';loadDemo();}catch(e){$('status').textContent=e.message;}}};
async function submit(form,errorId,action){const button=form.querySelector('[type="submit"],button.primary');button.disabled=true;$(errorId).textContent='';try{await action();}catch(e){$(errorId).textContent=e.message;}finally{button.disabled=false;}}
$('win-form').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,'win-error',async()=>{if(!canEdit())throw new Error('Admin access is required.');const playedAt=new Date($('played-at').value).getTime();const ids=teamFields.map(field=>field.value);
  const winner=$('winner').value;
  if(!Number.isFinite(playedAt))throw new Error('Choose a valid game date.');
  let game={id:crypto.randomUUID(),playedAt,createdAt:Date.now()};
  if(gameType==='omi'){
    if(new Set(ids).size!==4||ids.some(id=>!players.some(p=>p.id===id)))throw new Error('Choose four different players.');
    if(!['0','1'].includes(winner))throw new Error('Choose a winning team.');
    Object.assign(game,{gameType,teams:[ids.slice(0,2),ids.slice(2)],winnerTeam:Number(winner)});
  }else{
    if(!players.some(p=>p.id===winner))throw new Error('Choose a winner.');
    game.winnerId=winner;
  }
  if(cloud)await cloud.addGame(game);else{const next=[...games,game];localStorage.setItem(KEY,JSON.stringify({players,games:next}));games=next;render();}$('win-dialog').close();});};
$('player-form').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,'player-error',async()=>{if(!canEdit())throw new Error('Admin access is required.');const name=$('player-name').value.trim(),photo=$('player-photo').value.trim(),startingWins=Number($('starting-wins').value);validatePlayer(name,photo,startingWins);if(players.some(p=>p.name.toLowerCase()===name.toLowerCase()))throw new Error('A player with that name already exists.');const player={id:crypto.randomUUID(),name,photo,startingWins};if(cloud)await cloud.addPlayer(player);else{const next=[...players,player];localStorage.setItem(KEY,JSON.stringify({players:next,games}));players=next;render();}e.target.reset();$('starting-wins').value='0';});};
$('auth-button').onclick=async()=>{if(user){try{await cloud.signOut();}catch(e){$('status').textContent=e.message;}}else $('auth-dialog').showModal();};
$('auth-form').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,'auth-error',async()=>{await cloud.signIn($('email').value,$('password').value);$('auth-dialog').close();$('password').value='';});};
async function start(){try{if(demo){loadDemo();return;}if(!adminUid)throw new Error('Set adminUid in firebase-config.js before connecting Firebase.');
  const [{initializeApp},dbApi,authApi]=await Promise.all([import('https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js'),import('https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js')]);
  const app=initializeApp(firebaseConfig),db=dbApi.getFirestore(app),auth=authApi.getAuth(app);
  cloud={addPlayer:p=>dbApi.setDoc(dbApi.doc(db,'players',p.id),p),addGame:g=>dbApi.setDoc(dbApi.doc(db,'games',g.id),g),deleteGame:id=>dbApi.deleteDoc(dbApi.doc(db,'games',id)),signIn:(email,password)=>authApi.signInWithEmailAndPassword(auth,email,password),signOut:()=>authApi.signOut(auth)};
  authApi.onAuthStateChanged(auth,u=>{user=u;render();});let playerReady=false,gameReady=false;
  const fail=e=>{ready=false;$('status').textContent=`Could not load shared data: ${e.message}`;render();$('mode-label').textContent='Connection error';};
  dbApi.onSnapshot(dbApi.collection(db,'players'),s=>{players=s.docs.map(d=>({...d.data(),id:d.id}));playerReady=true;ready=playerReady&&gameReady;render();},fail);
  dbApi.onSnapshot(dbApi.collection(db,'games'),s=>{games=s.docs.map(d=>({...d.data(),id:d.id}));gameReady=true;ready=playerReady&&gameReady;render();},fail);
}catch(e){$('status').textContent=e.message;$('mode-label').textContent='Setup required';$('reset-button').hidden=!demo;$('record-button').disabled=true;}}
start();
