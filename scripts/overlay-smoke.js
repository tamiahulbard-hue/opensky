// Draw and inspect only OpenSkydive's overlay in a temporary profile.
const { app, BrowserWindow, session } = require("electron");
const { join } = require("node:path");
const { mkdirSync } = require("node:fs");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
app.setPath("userData", process.argv[2]);
app.commandLine.appendSwitch("disable-background-networking");
app.commandLine.appendSwitch("force-prefers-reduced-motion");
async function run() {
  await app.whenReady();
  session.defaultSession.setPermissionRequestHandler((_w, _p, done) =>
    done(false),
  );
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.webRequest.onBeforeRequest((request, done) =>
    done({ cancel: !request.url.startsWith("file:") }),
  );
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      preload: join(__dirname, "../app/preload.js"),
    },
  });
  try {
    await win.loadFile(join(__dirname, "../app/overlay.html"));
    win.showInactive();
    let total = 0;
    for (const [width, height] of [
      [240, 500],
      [800, 600],
      [1280, 720],
    ])
      for (const zoom of [1, 2]) {
        win.setContentSize(width, height);
        win.webContents.setZoomFactor(zoom);
        await wait(80);
        const result = await win.webContents.executeJavaScript(`(()=>{try{
   const labels=['保存显示设置并返回当前窗口','儲存顯示設定並返回目前視窗','Keep the current display settings and return to the window'];
   let cases=0;
   const width=innerWidth,height=innerHeight;
   for(const text of labels){
    for(const [x,y] of [[10,10],[500,10],[990,10],[10,500],[990,500],[10,990],[500,990],[990,990]]){
     const el=document.createElement('div');el.className='mark label';document.body.append(el);
     el.style.animation='none';
     const px=x*width/1000,py=y*height/1000;
     place(el,px,py,0,0);placeLabel(el,{text,x,y},px,py);
     const box=el.firstChild.getBoundingClientRect();
     if(box.left<7||box.right>width-7||box.top<7||box.bottom>height-7)throw Error('Label outside '+width+' '+text);
     if(box.top<=py&&box.bottom>=py&&box.left<=px&&box.right>=px)throw Error('Label covers target');
     el.remove();cases++;
    }
   }
   movePointer({x:500,y:500,slow:true});
   const motion=getComputedStyle(document.querySelector('.pointer'));
   if(motion.transitionProperty!=='none'||motion.animationName!=='none')throw Error('Reduced motion failed');
   document.body.replaceChildren();
   document.body.style.background='var(--color-surface-solid)';
   const el=document.createElement('div');el.className='mark label';document.body.append(el);place(el,400,300,0,0);placeLabel(el,{text:labels[0],x:500,y:500});
   return cases;}catch(error){return {error:error.message};}
  })()`);
        assert.equal(result, 24);
        total += result;
      }
    await win.webContents.executeJavaScript(
      "new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))",
    );
    const folder = join(__dirname, "../coverage");
    mkdirSync(folder, { recursive: true });
    require("node:fs").writeFileSync(
      join(folder, "windows-overlay.png"),
      (await win.webContents.capturePage()).toPNG(),
    );
    console.log(
      "Overlay labels " +
        total +
        "/144, 100%/200% zoom and reduced motion passed",
    );
  } finally {
    win.destroy();
    app.quit();
  }
}
run().catch((error) => {
  console.error(error.message);
  app.exit(1);
});
