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
