const { chromium } = require('playwright');
const path = require('node:path');
const serve = require('../../tests/server');
const output = process.argv[2];
if (!output) throw Error('Supply a screenshot output directory');

async function main() {
  const server = await serve();
  let browser;
  try {
    browser = await chromium.launch({args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page = await browser.newPage({viewport: {width:844,height:390}, locale:'en-GB', timezoneId:'UTC'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      let seed=721;
      Math.random=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
    });
    await page.goto(server.url);
    await page.waitForSelector('.logo');
    const shot = async name => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:path.join(output,name+'.png'),animations:'disabled'});
    };
    await shot('title');
    await page.evaluate(() => {
      const s=A.State.newGame(), r=A.Rules;
      Object.assign(s,{phase:'play',introDone:true,starter:'lumifern',res:{gold:2000,food:300,gems:20}});
      s.settings.creatures3d=false; A.Perf.forceTier='saver';
      ['lumifern','kairyu','gaiaroki'].forEach((id,i)=>r.addAmina(s,id,8+i));
      for (const id of ['hollow','tidegate','hatchery','forge']) {
        s.struct[id]=true;
        Object.assign(s.buildings[id],{level:1,state:'built'});
      }
      s.missions={m_hollow:'claimed'};
      r.drain(); A.State.save(); A.UI.showIsland();
    });
    await page.waitForSelector('#world [data-bid=forge]');
    await page.evaluate(()=>{ A.UI.queue.length=0; A.UI.closeAll(); });
    await page.mouse.move(2,2);
    await page.waitForFunction(()=>A.ModelSlots?.status('hatchery').state==='ready',null,{timeout:120000,polling:250});
    // The companion card cycles on wall time. Use the same companion at both sizes.
    await page.evaluate(() => {
      const ui = A.UI;
      ui.selPause(300000);
      ui.selUid = ui.selOrder(A.State.state).find(a => a.sp === 'kairyu').uid;
      ui.selRender();
    });
    await page.waitForTimeout(1800);
    await shot('island');
    // Compare the modal independently of the animated world behind it.
    await page.addStyleTag({content:'#world {visibility:hidden !important}'});
    for (const [width,height,name] of [[667,375,'compact'],[932,430,'wide']]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>A.UI.forge('craft'));
      await page.waitForSelector('.sheet.forge');
      await page.waitForTimeout(400);
      if (!await page.$eval('.sheet.forge', e=>{
        const b=e.getBoundingClientRect();
        return b.left>=-1 && b.top>=-1 && b.right<=innerWidth+1 && b.bottom<=innerHeight+1;
      })) throw Error('Forge clipped on '+name);
      await shot('forge-'+name);
      await page.click('[data-act=fCraft][data-id=driftclub]');
      await page.waitForSelector('[data-act=fConfirm]');
      await shot('confirm-'+name);
      await page.evaluate(()=>A.UI.closeAll());
    }
    if(errors.length) throw Error(errors.join('\n'));
  } finally {
    if(browser) await browser.close();
    server.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
