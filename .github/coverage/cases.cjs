const assert=require('node:assert/strict');

module.exports=[
 ['rules open, close and cancel a reset',async(page,go)=>{
  await go(194);
  const rules=page.locator('#rulesDialog');
  await page.locator('#rulesButton').click();await rules.waitFor();
  await page.keyboard.press('Tab');assert.ok(await rules.isVisible());
  await page.keyboard.press('Escape');await rules.waitFor({state:'hidden'});
  await page.locator('#rulesButton').click();await rules.waitFor();
  await page.locator('#gotItButton').click();await rules.waitFor({state:'hidden'});
  await page.locator('#rulesButton').click();await rules.waitFor();
  await rules.getByRole('heading',{name:'Win & score'}).click();
  assert.ok(await rules.isVisible());
  await rules.click({position:{x:5,y:5}});await rules.waitFor({state:'hidden'});
  page.once('dialog',dialog=>dialog.dismiss());
  await page.locator('#newGameButton').click();
  assert.match(await page.locator('#roundLabel').innerText(),/HAND 1/);
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#newGameButton').click();
  assert.match(await page.locator('#roundLabel').innerText(),/HAND 1/);
  assert.equal(await page.locator('#seat-0 [data-tile-id]').count(),17);
 }],
 ['select and discard into a live bot round',async(page,go)=>{
  await page.clock.install();await go(16630);
  const hand=page.locator('#seat-0 [data-tile-id]');
  const discard=page.getByRole('button',{name:'Discard',exact:true});
  assert.equal(await discard.isEnabled(),false);
  const id=await hand.first().getAttribute('data-tile-id');
  await hand.first().click();
  assert.match(await page.locator('[data-tile-id="'+id+'"]').getAttribute('class'),/selected/);
  assert.equal(await discard.isEnabled(),true);
  await discard.click();
  await page.clock.runFor(4000);
  assert.match(await page.locator('#wallCount').innerText(),/WALL \d+/);
  assert.equal(await page.locator('#seat-0 [data-tile-id="'+id+'"]').count(),0);
 }]
];

module.exports.push(
 ['Bunot reports the exact payout and carries scores to the next hand',async(page,go)=>{
  await page.clock.install();await go(38453);
  await page.getByRole('button',{name:/Bunot/}).click();
  const dialog=page.locator('#resultDialog');await dialog.waitFor();
  assert.match(await page.locator('#resultTitle').innerText(),/Mahjong!/);
  assert.match(await page.locator('#resultCopy').innerText(),/five báhay and a pair at 2×/);
  assert.match(await page.locator('#resultScore').innerText(),/Ate Nena pays 4/);
  const score=page.locator('.score-chip.current .score-value');
  assert.equal(await score.innerText(),'12');
  await page.locator('#nextHandButton').click();
  await dialog.waitFor({state:'hidden'});
  assert.match(await page.locator('#roundLabel').innerText(),/HAND 2/);
  assert.equal(await score.innerText(),'12');
 }],
 ['Secret Kang collects a point from each opponent and keeps the discard turn',async(page,go)=>{
  await go(132);
  const hand=page.locator('#seat-0 [data-tile-id]');
  assert.equal(await hand.count(),17);
  await page.getByRole('button',{name:/Secret Kang · 7/}).click();
  assert.match(await page.locator('#statusText').innerText(),/declares a Secret Kang/);
  assert.equal(await hand.count(),14);
  assert.ok(await page.locator('#seat-0 [data-tile-id][title="Select 8 Characters"]').count());
  assert.equal(await page.locator('.score-chip.current .score-value').innerText(),'3');
  const discard=page.getByRole('button',{name:'Discard',exact:true});
  assert.equal(await discard.isEnabled(),false);
  await hand.first().click();assert.equal(await discard.isEnabled(),true);
 }]
);

async function firstClaim(page,go,seed) {
  await page.clock.install();await go(seed);
  await page.locator('#seat-0 [data-tile-id]').first().click();
  await page.getByRole('button',{name:'Discard',exact:true}).click();
  await page.clock.runFor(12000);
  await page.locator('[data-claim-index]').first().waitFor();
}

for(const [seed,call,tile] of [[4,'PUNG','7 Characters'],[7,'CHOW 7–8','9 Characters'],[52,'KANG','9 Characters']]){
 module.exports.push([call+' takes the actual latest discard',async(page,go)=>{
  await firstClaim(page,go,seed);
  assert.match(await page.locator('#lastDiscard').innerText(),/CLAIM WINDOW OPEN/);
  await page.getByRole('button',{name:call,exact:true}).click();
  const outcome=await page.locator('#statusText').innerText();
  assert.ok(outcome.includes(tile)&&outcome.toLowerCase().includes(call.toLowerCase()));
  assert.match(await page.locator('#lastDiscard').innerText(),/TAKEN BY YOU/);
 }]);
}

module.exports.push(
 ['Todas applies the discard-win result',async(page,go)=>{
  await firstClaim(page,go,290);
  await page.getByRole('button',{name:/TODAS · WIN/}).click();
  await page.locator('#resultDialog').waitFor();
  assert.match(await page.locator('#resultEyebrow').innerText(),/TODAS · DISCARD WIN/);
  assert.match(await page.locator('#resultTitle').innerText(),/Mahjong!/);
 }],
 ['passing an available Pung resumes the table',async(page,go)=>{
  await firstClaim(page,go,4);
  await page.getByRole('button',{name:'Pass',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'PUNG',exact:true}).count(),0);
  assert.equal(await page.locator('#seat-0 .meld-area .meld').count(),0);
 }]
);

for(const ending of [
 {seed:1,kind:'TODAS · DISCARD WIN',title:'Ate Nena wins',wall:23,points:'-1'},
 {seed:8,kind:'BUNOT · SELF-DRAW',title:'Lola Tess wins',wall:0,points:'-3'},
 {seed:10,kind:'WALL EXHAUSTED',title:'No Mahjong this hand',wall:0,points:null}
]){
 module.exports.push(['complete table resolves '+ending.kind,async(page,go)=>{
  await page.clock.install();await go(ending.seed);
  const result=page.locator('#resultDialog'), pass=page.getByRole('button',{name:'Pass',exact:true});
  const discard=page.getByRole('button',{name:'Discard',exact:true});
  const hand=page.locator('#seat-0 [data-tile-id]:enabled');
  let turns=0, passes=0;
  for(let step=0;step<80&&!(await result.isVisible());step++){
   if(await pass.isVisible()){await pass.click();passes++;}
   else if(await discard.isVisible()){await hand.first().click();await discard.click();turns++;}
   await page.clock.runFor(6000);
  }
  await result.waitFor({timeout:15000});
  assert.ok(turns>=8&&passes>=2,'the result followed a real sequence of discards and passes');
  assert.equal(await page.locator('#resultEyebrow').innerText(),ending.kind);
  assert.equal(await page.locator('#resultTitle').innerText(),ending.title);
  assert.equal(await page.locator('#wallCount').innerText(),'WALL '+ending.wall);
  const score=page.locator('.score-chip.current .score-value');
  const savedPoints=await score.innerText();
  if(ending.points!==null)assert.equal(savedPoints,ending.points);
  const allScores=await page.locator('.score-chip .score-value').allTextContents();
  assert.equal(allScores.reduce((sum,points)=>sum+Number(points),0),0);
  await page.locator('#nextHandButton').click();
  await result.waitFor({state:'hidden'});
  assert.equal(await page.locator('#roundLabel').innerText(),'HAND 2');
  assert.equal(await score.innerText(),savedPoints);
 }]);
}

// The coverage runner alone stages the deck/hand; clicks still use the shipped event handlers.
module.exports.push(
 ['Siete Pares, flush, and all-Pung scoring preserve the promised hand bonuses',async(page,go)=>{
  await page.clock.install();await go(12);
  for(const [name,expected] of [['siete','Siete Pares'],['sieteChow','Siete Pares'],['pungs','Puro Pung'],['escalera','Escalera']]){
   await page.evaluate(kind=>{
    byId('resultDialog').hidden=true;createGame(false,1);
    const p=state.players[0];
    const suits={
     siete:[['dots',[1,1,1,4,4,7,7]],['bamboo',[2,2,5,5,8,8]],['characters',[3,3,6,6]]],
     sieteChow:[['dots',[1,2,3,4,4,7,7]],['bamboo',[2,2,5,5,8,8]],['characters',[3,3,6,6]]],
     pungs:[['dots',[1,1,1,2,2,2,4,4,4,6,6,6,8,8,8,9,9]]],
     escalera:[['dots',[1,2,3,4,5,6,7,8,9]],['bamboo',[2,2,2]],['characters',[1,2,3,8,8]]],
    };
    p.flowers=[];p.melds=[];
    p.hand=suits[kind].flatMap(([suit,ranks])=>ranks.map(rank=>makeTile(suit,rank)));
    state.drawnTileId=p.hand.at(-1).id;
    state.players.forEach(player=>player.score=0);
    render();
   },name);
   await page.getByRole('button',{name:/Bunot/}).click();
   await page.locator('#resultDialog').waitFor();
   const description=await page.locator('#resultCopy').innerText();
   assert.ok(description.includes(expected),description);
   assert.match(description,/Lihim · Concealed/);
   assert.match(description,/No Flores/);
   if(name==='pungs')assert.match(description,/Flush/);
   const scores=await page.locator('.score-value').allTextContents();
   assert.equal(scores.map(Number).reduce((a,b)=>a+b,0),0);
  }
 }],
 ['Sagása upgrades an exposed Pung without secret-Kang payments',async(page,go)=>{
  await go(7);
  await page.evaluate(()=>{
   const p=state.players[0], drawn=makeTile('bamboo',6);
   p.hand=[drawn,makeTile('dots',1),makeTile('dots',3),makeTile('characters',2)];
   p.melds=[{type:'pung',tiles:[makeTile('bamboo',6),makeTile('bamboo',6),makeTile('bamboo',6)],concealed:false,fromIndex:2}];
   state.wall=[makeTile('characters',7)];state.front=0;state.back=0;
   state.drawnTileId=drawn.id;
   render();
  });
  await page.getByRole('button',{name:/Sag.sa/}).click();
  const seat=page.locator('#seat-0');
  assert.match(await seat.locator('.meld-name').innerText(),/^KANG$/);
  assert.match(await seat.locator('.meld-source').innerText(),/TESS/);
  assert.match(await page.locator('#activityFeed').innerText(),/upgraded a Pung to Kang/);
  assert.equal(await seat.locator('.last-drawn').getAttribute('title'),'Select 7 Characters');
  assert.deepEqual(await page.locator('.score-value').allTextContents(),['0','0','0','0']);
 }],
 ['an equal-priority closer claim takes precedence and a stale reply does not win',async(page,go)=>{
  await page.clock.install();await go(32);
  await page.evaluate(()=>{
   const tile=makeTile('dots',5);
   for(const p of state.players){p.hand=[];p.melds=[];p.discards=[];}
   state.players[0].hand=[makeTile('dots',5),makeTile('dots',5),makeTile('characters',1)];
   state.players[3].hand=[makeTile('bamboo',1),makeTile('dots',5),makeTile('dots',5)];
   // Seat 2 discarded. Seat 3's equal Pung is nearer than seat 0's.
   const entry={tile,from:2,claimed:false};
   state.players[2].discards.push(entry);
   state.lastDiscard=state.pending={tile,from:2,entry};
   state.phase='claim';state.turn=2;
   beginClaims();
  });
  assert.match(await page.locator('#actionHint').innerText(),/lower-priority call/i);
  assert.equal(await page.getByRole('button',{name:'PUNG',exact:true}).count(),0);
  await page.evaluate(()=>resolveClaims({type:'pung',key:'dots-5',priority:2,label:'Pung'}));
  assert.match(await page.locator('#activityFeed').innerText(),/Your Pung was beaten by Pung/);
  assert.match(await page.locator('#seat-3 .meld-name').innerText(),/PUNG/);
  const audit=await page.locator('#activityFeed').innerText();
  await page.evaluate(()=>resolveClaims(null));
  assert.equal(await page.locator('#activityFeed').innerText(),audit);
 }],
 ['empty replacement draw and stale bot work cannot mutate a completed hand',async(page,go)=>{
  await page.clock.install();await go(7);
  await page.evaluate(()=>{
   const p=state.players[0];
   p.hand=Array.from({length:4},()=>makeTile('dots',8));
   state.wall=[makeTile(null,null,FLOWERS[0])];state.front=0;state.back=0;
   state.phase='discard';state.turn=0;
   render();
  });
  await page.getByRole('button',{name:/Secret Kang/}).click();
  assert.match(await page.locator('#resultEyebrow').innerText(),/WALL EXHAUSTED/);
  const scores=await page.locator('.score-value').allTextContents();
  await page.evaluate(()=>{finishDraw();runBotDiscard();finishHand(1,'Bunot',null);});
  assert.deepEqual(await page.locator('.score-value').allTextContents(),scores);
  await page.evaluate(()=>{
   byId('resultDialog').hidden=true;createGame(false,1);
   state.wall=[];state.front=0;state.back=-1;state.turn=1;state.phase='draw';
   void runBotTurn();
  });
  await page.clock.runFor(500);
  assert.match(await page.locator('#resultEyebrow').innerText(),/WALL EXHAUSTED/);
 }]
);

module.exports.push(
 ['a winning call stays available while a lesser Chow is blocked',async(page,go)=>{
  await page.clock.install();await go(22);
  const stateBefore=await page.evaluate(()=>{
   for(const p of state.players){p.hand=[];p.melds=[];p.discards=[];}
   state.players[0].hand=[
    ...[1,1,1,3,4,9,9,9].map(n=>makeTile('dots',n)),
    ...[1,2,3].map(n=>makeTile('bamboo',n)),
    ...[1,2,3,8,8].map(n=>makeTile('characters',n)),
   ];
   state.players[1].hand=[makeTile('dots',5),makeTile('dots',5)];
   const tile=makeTile('dots',5),entry={tile,from:3,claimed:false};
   state.players[3].discards.push(entry);
   state.lastDiscard=state.pending={entry,tile,from:3};
   state.phase='claim';state.turn=3;
   beginClaims();
   return state.blockedClaimOptions.length;
  });
  assert.equal(stateBefore,1);
  assert.match(await page.locator('#actionHint').innerText(),/Only calls that beat the higher-priority claim/);
  assert.equal(await page.getByRole('button',{name:/Chow/}).count(),0);
  await page.getByRole('button',{name:'TODAS · WIN',exact:true}).click();
  assert.match(await page.locator('#resultEyebrow').innerText(),/TODAS/);
  assert.match(await page.locator('#resultTitle').innerText(),/Mahjong!/);
 }],
 ['a reset invalidates computer timers both before and after the draw',async(page,go)=>{
  await page.clock.install();await go(67);
  for(const delay of [380,810]){
   await page.evaluate(()=>{
    createGame(false,1);
    state.players[1].hand=[makeTile('dots',3)];
    state.wall=[makeTile('dots',4)];state.front=0;state.back=0;
    startTurn(1);
   });
   await page.clock.runFor(delay);
   page.once('dialog',dialog=>dialog.accept());
   await page.locator('#newGameButton').click();
   const tiles=await page.locator('#seat-0 [data-tile-id]').allTextContents();
   const wall=await page.locator('#wallCount').innerText();
   await page.clock.runFor(1800);
   assert.deepEqual(await page.locator('#seat-0 [data-tile-id]').allTextContents(),tiles);
   assert.equal(await page.locator('#wallCount').innerText(),wall);
   assert.match(await page.locator('#actionHint').innerText(),/Choose a tile/);
  }
 }],
 ['a computer Kang exposes the called tile and safely conceals its replacement',async(page,go)=>{
  await page.clock.install();await go(77);
  await page.evaluate(()=>{
   for(const p of state.players){p.hand=[];p.melds=[];p.discards=[];}
   state.players[1].hand=[...Array.from({length:3},()=>makeTile('dots',5)),makeTile('characters',1)];
   const tile=makeTile('dots',5),entry={tile,from:0,claimed:false};
   state.players[0].discards.push(entry);
   state.lastDiscard=state.pending={entry,tile,from:0};
   state.phase='claim';state.turn=0;
   state.wall=[makeTile('bamboo',7)];state.front=0;state.back=0;
   beginClaims();
  });
  await page.clock.runFor(510);
  assert.equal(await page.locator('#seat-1 .meld-name').innerText(),'KANG');
  assert.match(await page.locator('#activityFeed').innerText(),/Ate Nena took a replacement from the back wall/);
  assert.doesNotMatch(await page.locator('#activityFeed').innerText(),/7 Sticks/);
  assert.match(await page.locator('#wallCount').innerText(),/^WALL 0$/);
 }]
);

module.exports.push(
 ['a last flower ends the hand whether drawn or taken as a Kang replacement',async(page,go)=>{
  await go(77);
  for(const route of ['front','back']){
   await page.evaluate(from=>{
    byId('resultDialog').hidden=true;createGame(false,1);
    for(const p of state.players){p.hand=[];p.melds=[];p.discards=[];p.flowers=[];}
    state.wall=[makeTile(null,null,FLOWERS[0])];state.front=0;state.back=0;
    if(from==='front'){startTurn(0);return;}
    state.players[0].hand=Array.from({length:3},()=>makeTile('dots',5));
    const tile=makeTile('dots',5),entry={tile,from:3,claimed:false};
    state.players[3].discards.push(entry);
    state.lastDiscard=state.pending={entry,tile,from:3};
    state.phase='claim';state.turn=3;
    beginClaims();
   },route);
   if(route==='back')await page.getByRole('button',{name:'KANG',exact:true}).click();
   assert.match(await page.locator('#resultEyebrow').innerText(),/WALL EXHAUSTED/);
   assert.deepEqual(await page.locator('.score-value').allTextContents(),['0','0','0','0']);
  }
 }]
);

module.exports.push(
 ['a computer can win on the replacement from either kind of Kang',async(page,go)=>{
  await page.clock.install();await go(77);
  for(const route of ['called','secret']){
   await page.evaluate(kind=>{
    byId('resultDialog').hidden=true;createGame(false,1);
    for(const p of state.players){p.hand=[];p.melds=[];p.discards=[];p.flowers=[];p.score=0;}
    state.players[1].hand=[
     ...[1,2,3,5,5,5,7,8,9].map(n=>makeTile('dots',n)),
     ...[1,2,3].map(n=>makeTile('bamboo',n)),
     ...[4,4,4,8].map(n=>makeTile('characters',n)),
    ];
    const fourth=makeTile('characters',4), match=makeTile('characters',8);
    if(kind==='secret'){
     state.wall=[fourth,match];state.front=0;state.back=1;startTurn(1);return;
    }
    state.wall=[match];state.front=0;state.back=0;
    const entry={tile:fourth,from:0,claimed:false};
    state.players[0].discards.push(entry);
    state.lastDiscard=state.pending={entry,tile:fourth,from:0};
    state.phase='claim';state.turn=0;
    beginClaims();
   },route);
   await page.clock.runFor(2500);
   assert.match(await page.locator('#resultEyebrow').innerText(),/BUNOT/);
   assert.match(await page.locator('#resultTitle').innerText(),/Ate Nena/);
   assert.equal(await page.locator('#seat-1 .meld-name').innerText(),route==='secret'?'SECRET KANG':'KANG');
   const scores=(await page.locator('.score-value').allTextContents()).map(Number);
   assert.ok(scores[1]>0);
   assert.equal(scores.reduce((total,n)=>total+n,0),0);
  }
 }]
);

module.exports.push(
 ['seven pairs can win with an open set, but not from a stale win button',async(page,go)=>{
  await go(22);
  await page.evaluate(()=>{
   const p=state.players[0];
   p.hand=[
    ...[1,1,4,4,7,7].map(n=>makeTile('dots',n)),
    ...[2,2,5,5,8,8].map(n=>makeTile('bamboo',n)),
    ...[3,3].map(n=>makeTile('characters',n)),
   ];
   p.melds=[{type:'pung',tiles:[makeTile('characters',6),makeTile('characters',6),makeTile('characters',6)],concealed:false,fromIndex:3}];
   p.flowers=[makeTile(null,null,FLOWERS[0])];
   state.drawnTileId=p.hand.at(-1).id;
   render();
  });
  const win=page.getByRole('button',{name:/Bunot/});
  await win.waitFor();
  // Keep the rendered action alive for one callback after the hand changes.
  await page.evaluate(()=>{state.players[0].hand.pop();});
  await win.click();
  assert.match(await page.locator('#statusText').innerText(),/does not make a legal win/);
  assert.equal(await page.locator('#resultDialog').isVisible(),false);
  await page.evaluate(()=>{
   const tile=makeTile('characters',3);
   state.players[0].hand.push(tile);
   state.drawnTileId=tile.id;
   render();
  });
  await win.click();
  const summary=await page.locator('#resultCopy').innerText();
  assert.match(summary,/Siete Pares/);
  assert.doesNotMatch(summary,/Concealed|No Flores/);
 }]
);
