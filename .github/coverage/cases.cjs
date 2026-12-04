const assert=require('node:assert/strict');

module.exports=[
 ['rules open, close and cancel a reset',async(page,go)=>{
  await go(194);
  const rules=page.locator('#rulesDialog');
  await page.locator('#rulesButton').click();await rules.waitFor();
  await page.keyboard.press('Escape');await rules.waitFor({state:'hidden'});
  await page.locator('#rulesButton').click();await rules.waitFor();
  await page.locator('#gotItButton').click();await rules.waitFor({state:'hidden'});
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
