/** Real-input route for Sushi Otter: turn the belt with the on-screen buttons (and keys/swipe) for a whole round. */
const settle = async (page) => { await page.waitForFunction(() => !window.__game.state().busy, null, { timeout: 15000 }); };

export async function play({ page, base, shot, check, state, mobile }) {
  await page.goto(base + '?test&seed=777');
  await page.waitForSelector('#play');
  await page.waitForTimeout(800);
  await shot('01-intro');
  await page.click('#play');
  await page.waitForTimeout(300);
  let s = await state();
  check('round starts with full turn budget and 4 otters', s.turnsLeft === 40 && s.seats.filter(Boolean).length === 4 && s.score === 0);
  await shot('02-start');

  // one turn via swipe (touch) or keyboard (desktop)
  if (mobile) {
    const vp = page.viewportSize();
    await page.touchscreen.tap(vp.width / 2, vp.height / 2); // no-op tap
    const cdp = await page.context().newCDPSession(page);
    const y = vp.height * 0.45;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: vp.width * 0.3, y }] });
    for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: vp.width * (0.3 + i * 0.08), y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.keyboard.press('ArrowRight');
  }
  await page.waitForTimeout(100);
  await settle(page);
  s = await state();
  check(mobile ? 'swipe turns the belt' : 'arrow key turns the belt', s.turnsLeft === 39, `turnsLeft=${s.turnsLeft}`);

  // play the rest of the round with the planner's choice, pressing the real buttons
  let ate = false, together = false, turns = 0;
  while (!(await state()).over && turns < 45) {
    const before = await state();
    const d = await page.evaluate(() => window.__game.suggest());
    await page.click(d === 1 ? '#btn-cw' : '#btn-ccw');
    await page.waitForTimeout(50);
    await settle(page);
    const after = await state();
    if (after.score > before.score) ate = true;
    const eatenBefore = before.seats.reduce((n, o) => n + (o ? o.eaten.filter(Boolean).length : 0), 0);
    if (after.score - before.score >= 50) together = true;
    turns++;
    if (turns === 6) await shot('03-midround');
    if (turns === 14) await shot('04-later');
    void eatenBefore;
  }
  s = await state();
  check('otters ate and the score rose', ate && s.score > 0, `score=${s.score} served=${s.served} missed=${s.missed}`);
  check('the round ended (turn budget or all served)', s.over, `turnsLeft=${s.turnsLeft}`);
  check('several otters served over the round', s.served >= 4, `served=${s.served}`);
  void together;
  await page.waitForSelector('#btn-retry', { timeout: 6000 });
  await page.waitForTimeout(400);
  await shot('05-result');
  const shown = await page.textContent('#final-score');
  check('result card shows the final score', Number(shown) === s.score, `${shown} vs ${s.score}`);
  const best = await page.evaluate(() => JSON.parse(localStorage.getItem('sushi-otter:best') || '0'));
  check('best stored locally', best >= s.score, `best=${best}`);
  await page.click('#btn-retry');
  await page.waitForTimeout(300);
  s = await state();
  check('same round restarts from the same seed', s.seed === 777 && s.turnsLeft === 40 && s.score === 0 && !s.over);
  // spinning one way only for a few turns still works and the help card opens
  for (let i = 0; i < 3; i++) { await page.click('#btn-ccw'); await settle(page); }
  check('counter-clockwise turns are counted', (await state()).turnsLeft === 37);
  await page.click('#btn-help');
  await page.waitForSelector('#play');
  await shot('06-help');
  await page.click('#play');
  await page.click('#btn-restart');
  await page.waitForTimeout(200);
  s = await state();
  check('restart starts a fresh round', s.turnsLeft === 40 && s.score === 0);
}
