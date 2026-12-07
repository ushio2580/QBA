import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { io as connect } from 'socket.io-client';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import Database from 'better-sqlite3';

const root=process.cwd();
const port=42000+Math.floor(Math.random()*12000);
const base=`http://127.0.0.1:${port}`;
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'qba-integration-'));
const databasePath=path.join(temp,'test.sqlite');
const server=spawn(process.execPath,['backend/server.js'],{cwd:root,env:{...process.env,NODE_ENV:'test',PORT:String(port),HOST:'127.0.0.1',DATABASE_PATH:databasePath,PUBLIC_BASE_URL:base,SESSION_SECRET:'test-secret-with-at-least-32-random-characters'},stdio:['ignore','pipe','pipe']});
let serverOutput='';
const rememberServerOutput=chunk=>{serverOutput=(serverOutput+chunk.toString()).slice(-6000);};
server.stdout.on('data',rememberServerOutput);
server.stderr.on('data',rememberServerOutput);

async function waitForHealth(){
  for(let i=0;i<80;i++){
    if(server.exitCode!==null)break;
    try{const response=await fetch(`${base}/api/health`);if(response.ok)return;}
    catch{}
    await delay(100);
  }
  const exit=server.exitCode===null?'':` (server exited with code ${server.exitCode})`;
  const output=serverOutput?`\nServer output:\n${serverOutput}`:'';
  throw new Error(`QBA server did not become healthy${exit}.${output}`);
}
async function stopServer(){
  if(server.exitCode!==null||server.signalCode!==null)return;
  await new Promise(resolve=>{
    const forceKill=setTimeout(()=>server.kill('SIGKILL'),1000);
    server.once('exit',()=>{clearTimeout(forceKill);resolve();});
    server.kill('SIGTERM');
  });
}
after(async()=>{
  await stopServer();
  fs.rmSync(temp,{recursive:true,force:true});
});
function eventOnce(socket,event,predicate=()=>true,timeout=7000){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{socket.off(event,listener);reject(new Error(`Timed out waiting for ${event}`));},timeout);
    const listener=value=>{if(!predicate(value))return;clearTimeout(timer);socket.off(event,listener);resolve(value);};
    socket.on(event,listener);
  });
}
async function post(url,body,cookie){
  const response=await fetch(`${base}${url}`,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  const data=await response.json();if(!response.ok)throw new Error(data.error||`POST ${url} failed`);return {data,response};
}
const inputSequences=new WeakMap();
function sendInput(socket,x,y){
  const seq=(inputSequences.get(socket)||0)+1;inputSequences.set(socket,seq);
  socket.emit('game:input',{x,y,seq});
}
async function moveToAnswer(socket,getState,answerIndex){
  const {matchId,questionNumber}=getState();
  const locked=eventOnce(socket,'game:state',state=>state.matchId===matchId&&state.questionNumber===questionNumber&&
    ['ACTIVE','ANSWER_LOCK'].includes(state.phase)&&state.self?.locked===true,9000);
  const timer=setInterval(()=>{
    const state=getState(),zone=state?.zones?.[answerIndex];
    if(state?.phase!=='ACTIVE'||state.self?.locked||!zone)return;
    const dx=zone.x-state.self.x,dy=zone.y-state.self.y,mag=Math.hypot(dx,dy)||1;
    sendInput(socket,dx/mag,dy/mag);
  },50);
  try{return await locked;}finally{clearInterval(timer);}
}
function verifySpawnAndZones(state){
  assert.ok(state.players.some(player=>player.id===state.self.id),'the payload identifies the receiving player');
  assert.equal(state.self.locked,false,'the player starts the question unlocked');
  const {width,height}=state.world;
  assert.deepEqual(state.zones.map(zone=>zone.letter),['A','B','C','D']);
  for(const zone of state.zones){
    assert.ok(zone.x-44>=26&&zone.x+44<=width-26,`${zone.letter} is horizontally inside the arena`);
    assert.ok(zone.y-44>=26&&zone.y+44<=height-26,`${zone.letter} is vertically inside the arena`);
    assert.ok(Math.hypot(zone.x-state.self.x,zone.y-state.self.y)>44,'the spawn is outside the answer zones');
  }
}
async function verifyMovement(socket,state){
  assert.equal(state.phase,'ACTIVE','Q2 movement check starts only after the server activates the question');
  assert.equal(state.questionNumber,2,'the movement check is for Q2');
  assert.equal(state.self.locked,false,'the player must be unlocked in Q2');
  const startX=state.self.x,direction=startX<480?1:-1;
  const moved=eventOnce(socket,'game:state',next=>next.matchId===state.matchId&&next.phase==='ACTIVE'&&next.questionNumber===2&&next.self&&!next.self.locked&&typeof next.self.x==='number'&&direction*(next.self.x-startX)>12,5000);
  const inputs=setInterval(()=>sendInput(socket,direction,0),50);
  try{return await moved;}finally{clearInterval(inputs);sendInput(socket,0,0);}
}

test('two independent Socket.IO players receive a server-run Survival Quiz arena', {timeout:30000}, async t=>{
  const sockets=[];
  t.after(()=>{for(const socket of sockets)socket.disconnect();});
  await waitForHealth();
  const registered=await post('/api/auth/register',{email:'host@example.test',password:'long-test-password',displayName:'Test Host'});
  const cookie=registered.response.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie,'host session cookie is issued');
  const quiz=await post('/api/quizzes',{title:'Socket test',description:'',questions:[
    {question:'Which answer is correct?',answers:['A','B','C','D'],correctAnswerIndex:2,timeLimit:12,wrongAnswerDamage:20,correctAnswerReward:10},
    {question:'Which answer comes second?',answers:['A','B','C','D'],correctAnswerIndex:1,timeLimit:12,wrongAnswerDamage:20,correctAnswerReward:10}
  ]},cookie);
  const room=await post('/api/tournaments',{quizId:quiz.data.id,settings:{questionsPerMatch:2,readingSeconds:1,answerSeconds:12,feedbackSeconds:2,antiCopy:true,randomQuestions:false,randomAnswers:false}},cookie);
  const first=await post('/api/join',{publicId:room.data.publicId,nickname:'Player One',character:'bot'});
  const second=await post('/api/join',{publicId:room.data.publicId,nickname:'Player Two',character:'ninja'});
  const host=connect(base,{transports:['websocket'],extraHeaders:{Cookie:cookie}});sockets.push(host);
  const hostLobby=eventOnce(host,'room:lobby',value=>value.publicId===room.data.publicId);
  host.on('connect',()=>host.emit('host:attach',{publicId:room.data.publicId}));
  await hostLobby;
  const a=connect(base,{transports:['websocket'],auth:{token:first.data.token}});sockets.push(a);
  const b=connect(base,{transports:['websocket'],auth:{token:second.data.token}});sockets.push(b);
  let latestA=null,latestB=null;
  a.on('game:state',state=>{latestA=state;});b.on('game:state',state=>{latestB=state;});
  const readyA=eventOnce(a,'player:ready');const readyB=eventOnce(b,'player:ready');
  a.on('connect',()=>a.emit('player:attach',{token:first.data.token}));
  b.on('connect',()=>b.emit('player:attach',{token:second.data.token}));
  await Promise.all([readyA,readyB]);
  const stateA=eventOnce(a,'game:state',state=>state.phase==='ACTIVE'&&Boolean(state.question));
  const stateB=eventOnce(b,'game:state',state=>state.phase==='ACTIVE'&&Boolean(state.question));
  const bracketState=eventOnce(host,'tournament:state',state=>state.status==='active');
  host.emit('host:start');
  const [aState,bState,bracket]=await Promise.all([stateA,stateB,bracketState]);
  assert.equal(bracket.rounds.length,1,'first round has no sparse null entry');
  assert.ok(Array.isArray(bracket.rounds[0]),'bracket rounds serialize as arrays');
  const activeRoomsResponse=await fetch(`${base}/api/tournaments`,{headers:{Cookie:cookie}});
  const activeRooms=await activeRoomsResponse.json();
  assert.equal(activeRooms[0]?.publicId,room.data.publicId,'a host can recover their live room after navigating away');
  assert.equal(aState.question.question,'Which answer is correct?');
  assert.deepEqual(aState.question.answers,bState.question.answers);
  assert.equal('correctAnswerIndex' in aState.question,false,'clients do not receive the correct answer before resolution');
  for(const state of [aState,bState])verifySpawnAndZones(state);
  const rival=aState.players.find(player=>player.id!==aState.self.id);
  assert.equal(typeof rival?.x,'number','the active player can see the rival outside an answer zone');
  assert.equal(typeof rival?.y,'number','the rival position is synchronized during the battle');
  const dashState=eventOnce(a,'game:state',state=>state.self?.dashing===true);
  a.emit('game:action',{type:'dash'});
  const dashed=await dashState;
  assert.equal(dashed.self.dashReady,false,'dash activation and cooldown are confirmed by the server');
  const shieldState=eventOnce(a,'game:state',state=>state.self?.shielded===true);
  a.emit('game:action',{type:'shield'});
  const shielded=await shieldState;
  assert.equal(shielded.self.abilityReady,false,'shield activation and cooldown are confirmed by the server');
  const startX=aState.self.x;
  for(let i=0;i<6;i++)sendInput(a,1,0);
  const moved=await eventOnce(a,'game:state',state=>state.phase==='ACTIVE'&&state.self.x>startX+12);
  assert.ok(moved.self.x>startX,'the server applied movement intentions to authoritative position');

  const feedbackA=eventOnce(a,'game:state',state=>state.phase==='FEEDBACK'&&state.questionNumber===1);
  const outsideA=aState.zones.reduce((outer,zone)=>
    Math.abs(zone.x-480)>Math.abs(outer.x-480)?zone:outer);
  const verticalB=bState.zones.find(zone=>zone.y===125);
  const [lockedA,lockedB,feedback]=await Promise.all([
    moveToAnswer(a,()=>latestA,outsideA.index),
    moveToAnswer(b,()=>latestB,verticalB.index),
    feedbackA
  ]);
  assert.ok(Math.abs(lockedA.self.x-480)>350,'Player 1 finished Q1 near an outer edge');
  assert.ok(Math.abs(lockedB.self.y-125)<40,'Player 2 finished Q1 on the north zone');
  assert.equal(feedback.feedback.correctAnswerIndex,2,'the server resolves Q1 after both players answer');
  for(const [state,zone] of [[aState,outsideA],[bState,verticalB]]){
    assert.equal(feedback.feedback.outcome.find(player=>player.playerId===state.self.id)?.correct,zone.index===2);
  }

  const secondQuestionA=eventOnce(a,'game:state',state=>state.phase==='ACTIVE'&&state.questionNumber===2&&Boolean(state.question),9000);
  const secondQuestionB=eventOnce(b,'game:state',state=>state.phase==='ACTIVE'&&state.questionNumber===2&&Boolean(state.question),9000);
  const [stateA2,stateB2]=await Promise.all([secondQuestionA,secondQuestionB]);
  assert.equal(stateA2.question.question,'Which answer comes second?');
  assert.equal(stateB2.question.question,'Which answer comes second?');
  assert.equal(stateA2.matchId,stateB2.matchId,'both sockets remain in the same arena');
  for(const [state,first] of [[stateA2,aState],[stateB2,bState]]){
    verifySpawnAndZones(state);
    assert.equal(state.self.id,first.self.id);
    assert.deepEqual([state.self.x,state.self.y],[first.self.x,first.self.y]);
  }
  await delay(1050);
  for(const state of [latestA,latestB]){
    assert.equal(state.questionNumber,2);
    assert.equal(state.self.locked,false,'waiting past the hold timer cannot lock an answer at spawn');
  }
  const [movedA2,movedB2]=await Promise.all([verifyMovement(a,stateA2),verifyMovement(b,stateB2)]);
  assert.ok(Math.abs(movedA2.self.x-stateA2.self.x)>12,'Player 1 moves authoritatively after Q1 resolution');
  assert.ok(Math.abs(movedB2.self.x-stateB2.self.x)>12,'Player 2 moves authoritatively after Q1 resolution');
  const closed=eventOnce(host,'tournament:closed');
  host.emit('host:close');
  await closed;
});

test('host practice runs a private arena against a bot and leaves tournaments untouched', {timeout:45000}, async t=>{
  await waitForHealth();
  const sockets=[];
  t.after(()=>{for(const socket of sockets)socket.disconnect();});
  function practiceSocket(cookie, origin){
    const extraHeaders={...(cookie?{Cookie:cookie}:{}),...(origin?{Origin:origin}:{})};
    const socket=connect(base,{transports:['websocket'],extraHeaders});
    sockets.push(socket);
    socket.on('connect',()=>socket.emit('practice:start'));
    return socket;
  }
  const guest=practiceSocket();
  assert.match((await eventOnce(guest,'room:error')).error,/sign in/i);
  guest.disconnect();
  const {response}=await post('/api/auth/register',{email:'practice@example.test',password:'long-test-password',displayName:'Practice Host'});
  const cookie=response.headers.get('set-cookie').split(';')[0];
  const foreign=practiceSocket(cookie,'https://foreign.example.test');
  assert.match((await eventOnce(foreign,'room:error')).error,/origin/i);
  foreign.disconnect();
  const db=new Database(databasePath,{readonly:true});
  t.after(()=>db.close());
  const savedCounts=()=>['tournaments','matches','question_attempts'].map(table=>db.prepare(`SELECT count(*) AS total FROM ${table}`).get().total);
  const before=savedCounts();
  const player=practiceSocket(cookie,base);
  let latest=null;
  player.on('game:state',state=>{latest=state;});
  const initial=await eventOnce(player,'game:state',state=>state.phase==='ACTIVE');
  const duplicate=practiceSocket(cookie,base);
  assert.match((await eventOnce(duplicate,'room:error')).error,/other practice tab/i);
  duplicate.disconnect();
  const completed=eventOnce(player,'practice:complete',()=>true,40000);
  for(const number of [1,2,3]){
    const active=number===1?initial:await eventOnce(player,'game:state',state=>state.phase==='ACTIVE'&&state.questionNumber===number,10000);
    verifySpawnAndZones(active);
    assert.equal('correctAnswerIndex' in active.question,false);
    assert.ok(active.players.some(p=>p.nickname==='Practice Bot'&&p.id!==active.self.id));
    const feedback=eventOnce(player,'game:state',state=>state.phase==='FEEDBACK'&&state.questionNumber===number);
    const locked=await moveToAnswer(player,()=>latest,number-1);
    assert.equal(locked.self.locked,true);
    const scored=await feedback;
    assert.ok(scored.feedback.outcome.every(p=>p.answered),'both the human and the bot lock an answer');
    assert.ok(scored.feedback.explanation);
    assert.ok(scored.endsAt - Date.now() > 4000, 'practice allows about five seconds to read the explanation');
  }
  assert.equal((await completed).total,3);
  assert.deepEqual(savedCounts(),before,'practice never inserts a tournament, match or answer attempt');
  const rooms=await fetch(`${base}/api/tournaments`,{headers:{Cookie:cookie}}).then(response=>response.json());
  assert.deepEqual(rooms,[]);
  const restarted=practiceSocket(cookie,base);
  const fresh=await eventOnce(restarted,'game:state',state=>state.phase==='PREPARE');
  assert.notEqual(fresh.matchId,initial.matchId);
});

test('six players advance through three rounds to one champion', {timeout:60000}, async t => {
  await waitForHealth();
  const sockets = [];
  t.after(() => sockets.forEach(socket => socket.disconnect()));
  function openSocket(options = {}) {
    const socket = connect(base, { transports: ['websocket'], autoConnect: false, ...options });
    sockets.push(socket);
    return socket;
  }

  const { response } = await post('/api/auth/register', {
    email: 'six@example.test', password: 'long-test-password', displayName: 'Class host'
  });
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const { data: quiz } = await post('/api/quizzes', {
    title: 'Class tournament',
    questions: [{ question: 'How much is two plus two?', answers: ['Four', 'Five'], correctAnswerIndex: 0 }]
  }, cookie);
  const { data: room } = await post('/api/tournaments', {
    quizId: quiz.id,
    settings: { maxPlayers: 6, questionsPerMatch: 1, readingSeconds: 1, feedbackSeconds: 2,
      restSeconds: 2, randomAnswers: false }
  }, cookie);
  const qr = await fetch(`${base}/api/tournaments/${room.publicId}/qr`, { headers: { Cookie: cookie } }).then(r => r.json());
  assert.equal(qr.joinUrl, `${base}/join/${room.publicId}`);
  assert.match(qr.dataUrl, /^data:image\/png;base64,/);

  const host = openSocket({ extraHeaders: { Cookie: cookie } });
  host.on('connect', () => host.emit('host:attach', { publicId: room.publicId }));
  host.connect();
  const clients = new Map();
  for (const nickname of ['Ana', 'Bruno', 'Carla', 'Dani', 'Eva', 'Luis']) {
    const { data: player } = await post('/api/join', { publicId: room.publicId, nickname });
    const socket = openSocket();
    const client = { socket, state: null };
    clients.set(player.playerId, client);
    socket.on('game:state', state => { client.state = state; });
    socket.on('connect', () => socket.emit('player:attach', { token: player.token }));
    const ready = eventOnce(socket, 'player:ready');
    socket.connect();
    await ready;
  }
  const lobby = await fetch(`${base}/api/tournaments/${room.publicId}`, { headers: { Cookie: cookie } }).then(r => r.json());
  assert.equal(lobby.connectedCount, 6);

  async function playDuel(match) {
    const result = eventOnce(host, 'match:result', value => value.matchId === match.id, 15000);
    const answers = match.players.map(async (player, index) => {
      const client = clients.get(player.id);
      await eventOnce(client.socket, 'game:state', state => state.matchId === match.id && state.phase === 'ACTIVE');
      // The first player chooses Four, the second chooses Five, through their own answer zones.
      return moveToAnswer(client.socket, () => client.state, index);
    });
    const [outcome] = await Promise.all([result, ...answers]);
    assert.equal(outcome.winnerId, match.players[0].id);
    return outcome.winnerId;
  }

  let survivors = new Set(clients.keys());
  let results;
  host.on('tournament:complete', value => { results = value; });
  for (const [i, expectedDuels] of [3, 1, 1].entries()) {
    const nextRound = eventOnce(host, 'tournament:state', state => state.status === 'active' && state.round === i + 1);
    if (i === 0) host.emit('host:start');
    const bracket = await nextRound;
    const rows = bracket.rounds[i];
    const participants = rows.flatMap(row => row.players.map(player => player.id));
    assert.equal(participants.length, survivors.size);
    assert.deepEqual(new Set(participants), survivors);
    const duels = rows.filter(row => row.status === 'active');
    const byes = rows.filter(row => row.status === 'bye');
    assert.equal(duels.length, expectedDuels);
    assert.ok(duels.every(row => row.players.length === 2));
    assert.equal(byes.length, i === 1 ? 1 : 0);
    for (const bye of byes) assert.deepEqual(bye.players, [bye.winner]);
    const roundComplete = eventOnce(host, 'tournament:state', state =>
      state.round === i + 1 && state.rounds[i].every(row => row.status === 'complete' || row.status === 'bye')
      && (i < 2 || state.status === 'complete'), 15000);
    const [finished, winners] = await Promise.all([roundComplete, Promise.all(duels.map(playDuel))]);
    survivors = new Set([...winners, ...byes.map(row => row.winner.id)]);
    if (i === 2) assert.equal(finished.rounds.flat().filter(row => row.status === 'complete').length, 5);
  }
  assert.deepEqual([...survivors], [results.champion.id]);
  assert.equal(results.gamingRanking[0].id, results.champion.id);
  assert.deepEqual(new Set(results.educationalRanking.map(player => player.id)), new Set(clients.keys()));
});
