import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const out = fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/', import.meta.url));
for (const name of ['m06-frontend', 'm07-frontend']) await mkdir(`${out}${name}`, { recursive: true });
const profile = await mkdtemp(`${tmpdir()}/ui-studio-frontend-b-`);
const plugin = { name: 'isolated-frontend-journey', configureServer(server) {
  server.middlewares.use('/__frontend', async (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(await server.transformIndexHtml('/__frontend', `<!doctype html><html lang="zh-CN"><title>独立 M06 M07 前端旅程</title><div id="root"></div><script type="module">
      import React from 'react'; import {createRoot} from 'react-dom/client';
      import {ShowcaseThemeProvider} from '/src/theme/ShowcaseThemeProvider.tsx';
      import {LibraryJourney} from '/src/features/studio/storage/ProjectLibrary.stories.tsx';
      import {ExportDialog} from '/src/features/studio/export/ExportDialog.tsx';
      import {ProjectSaveBoundary} from '/src/features/studio/storage/ProjectSaveBoundary.tsx';
      import {referenceProject} from '/src/features/studio/export/frontend-fixtures.ts';
      import '/src/components/shell.css';
      window.api = {...await import('/src/features/studio/storage/projects.ts'), ...await import('/src/features/studio/storage/preferences.ts'), ...await import('/src/features/studio/export/snapshot.ts'), ...await import('/src/features/studio/export/capture.tsx'), referenceProject};
      const root=createRoot(document.getElementById('root'));
      window.showLibrary=()=>root.render(React.createElement(ShowcaseThemeProvider,null,React.createElement(LibraryJourney)));
      window.showExport=(multi=false, free=false, fail=false)=>{ let project=referenceProject(multi); if(free){project.candidates=[];project.sourceVariantId=null;}
        const render=()=>root.render(React.createElement(ShowcaseThemeProvider,null,React.createElement(ExportDialog,{project,onProjectChange:next=>{project=next;render()},onClose:()=>root.unmount(),...(fail?{capture:async request=>{throw new Error(request.pageTitle+' '+request.device+' 模拟单页捕获失败')}}:{})})));render(); };
      window.showFailedSave=()=>{let project=referenceProject(); const session={project,metadata:null,requiresReconfirmation:false,confirmationIssue:null};
        const FailedEditor=({project,commit})=>{const [exporting,setExporting]=React.useState(false);return React.createElement('section',null,React.createElement('button',{onClick:()=>commit({...project,purpose:'失败时仍保留此内存稿'})},'提交失败保存'),React.createElement('button',{onClick:()=>setExporting(true)},'在未保存稿打开导出'),exporting&&React.createElement(ExportDialog,{project,onProjectChange:commit,onClose:()=>setExporting(false)}));};
        root.render(React.createElement(ShowcaseThemeProvider,null,React.createElement(ProjectSaveBoundary,{session,onChange:()=>{},onLeave:()=>{},write:async()=>{throw new Error('测试磁盘写入失败')},children:({project,commit})=>React.createElement(FailedEditor,{project,commit})})));};
      window.showLibrary();
    </script></html>`));
  });
} };
const server = await createServer({ root, configFile: false, plugins: [react(), plugin], optimizeDeps: { noDiscovery: true,
  include: ['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','antd','antd/locale/zh_CN','dayjs','fflate','modern-screenshot'] },
  server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const origin = server.resolvedUrls.local[0];
const options = { channel: 'chrome', headless: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', deviceScaleFactor: 1, viewport: { width: 1440, height: 900 } };
const checks = []; const errors = [];
const report = { profile, origin, options, started: new Date().toISOString(), checks, errors, passed: false };
let context;
let activePage;
const load = async page => { await page.goto(`${origin}__frontend`); await expect(page).toHaveTitle('独立 M06 M07 前端旅程'); await page.waitForFunction(() => Boolean(window.api)); await expect(page.getByRole('heading', {name:'项目库',exact:true})).toBeVisible(); };
try {
  context = await chromium.launchPersistentContext(profile, options);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  report.browser = context.browser().version();
  let page = await context.newPage(); activePage=page; await load(page);
  if (!process.env.FRONTEND_CHECK) {
  await page.getByLabel('项目名称', {exact:true}).fill('真实按钮新建项目'); await page.getByRole('button',{name:'新建项目',exact:true}).click();
  await expect(page.getByRole('heading',{name:'项目状态 · 真实按钮新建项目'})).toBeVisible();
  await page.getByLabel('项目用途',{exact:true}).fill('第一次完整提交'); await page.getByRole('button',{name:'提交完整编辑'}).click();
  await page.getByLabel('项目用途',{exact:true}).fill('较新的完整提交'); await page.getByRole('button',{name:'提交完整编辑'}).click();
  await expect(page.getByRole('status')).toContainText('已保存到本机');
  await page.getByRole('button',{name:'收藏组件',exact:true}).click(); await expect(page.getByRole('button',{name:'取消收藏'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'保存并返回项目库'}).click();
  const row = page.locator('.sl-projects li').filter({hasText:'真实按钮新建项目'});
  await row.getByRole('button',{name:/改\s*名/}).click(); await page.getByLabel('新的项目名称').fill('按钮改名后的项目'); await page.getByRole('button',{name:'保存名称',exact:true}).click();
  await expect(page.locator('.sl-projects')).toContainText('按钮改名后的项目');
  await page.locator('.sl-projects li').filter({hasText:'按钮改名后的项目'}).getByRole('button',{name:/复\s*制/}).click();
  const copy = page.locator('.sl-projects li').filter({hasText:'按钮改名后的项目 副本'});
  await expect(copy).toBeVisible(); await copy.getByRole('button',{name:/删\s*除/}).click();
  await expect(page.getByRole('dialog')).toContainText('按钮改名后的项目 副本'); await page.getByRole('button',{name:'保留项目'}).click(); await expect(copy).toBeVisible();
  await copy.getByRole('button',{name:/删\s*除/}).click(); await page.getByRole('button',{name:'确认删除'}).click(); await expect(copy).toHaveCount(0);
  checks.push('M07: real form new/edit/800ms autosave/newer commit/favorite/rename/copy/delete confirmation');

  const source = await page.evaluate(async () => { const project = window.api.referenceProject(true); window.importSource = project; return JSON.stringify(project); });
  const beforeImport = await page.evaluate(() => window.api.listProjects());
  await page.getByLabel('导入项目 JSON').setInputFiles({name:'project.json',mimeType:'application/json',buffer:Buffer.from(source)});
  await expect(page.getByRole('dialog',{name:'确认导入为新项目'})).toContainText('团队设计参考'); await expect(page.getByRole('dialog',{name:'确认导入为新项目'})).toContainText('1.0');
  expect(await page.evaluate(() => window.api.listProjects())).toEqual(beforeImport);
  await page.getByRole('button',{name:'确认新 ID 导入'}).click(); await expect(page.getByRole('heading',{name:'项目状态 · 团队设计参考'})).toBeVisible();
  const imported = JSON.parse(await page.getByTestId('project-json').textContent()); const original = JSON.parse(source);
  expect(imported.id).not.toBe(original.id); expect({...imported,id:original.id}).toEqual(original);
  const downloadJson = page.waitForEvent('download'); await page.getByRole('button',{name:'下载项目 JSON'}).click();
  const backup = await downloadJson; await backup.saveAs(`${out}m07-frontend/project-backup.json`);
  expect(JSON.parse(await readFile(`${out}m07-frontend/project-backup.json`,'utf8'))).toEqual(imported);
  await page.getByRole('button',{name:'保存并返回项目库'}).click();
  for (const [label, data, expected] of [['bad','{','JSON 格式损坏'],['version',JSON.stringify({...original,schemaVersion:'99'}),'schemaVersion'],['unknown',JSON.stringify({...original,cart:[{...original.cart[0],componentId:'UnknownComponent'}]}),'project.cart[0].componentId: unknown component']]) {
    await page.getByLabel('导入项目 JSON').setInputFiles({name:`${label}.json`,mimeType:'application/json',buffer:Buffer.from(data)}); await expect(page.getByRole('alert')).toContainText(expected);
    expect(await page.evaluate(() => window.api.listProjects())).toHaveLength(2);
  }
  checks.push('M07: import summary before write/new ID/full semantic equality/JSON backup/bad JSON/version/unknown component leave current records intact');

  // Sidecar restoration is read through the real Open button, not inferred from planConfirmed.
  const sidecar = await page.evaluate(async () => { const project=window.api.referenceProject(true);project.id='sidecar-ui';project.title='含确认侧车的项目'; const {groupingInput}=await import('/src/features/studio/cart/transitions.ts'); const metadata={alternatives:{},confirmedInputKey:groupingInput(project)}; await window.api.saveProject(project,metadata); await window.api.setFavorite({componentId:'retired-component',variantId:'old'},true); return {project,metadata}; });
  await page.reload(); await expect(page.getByRole('heading',{name:'项目库',exact:true})).toBeVisible();
  await page.locator('.sl-projects li').filter({hasText:sidecar.project.title}).getByRole('button',{name:/打\s*开/}).click();
  expect(JSON.parse(await page.getByTestId('session-confirmation').textContent())).toEqual({metadata:sidecar.metadata,requiresReconfirmation:false});
  await page.getByRole('button',{name:'保存并返回项目库'}).click();
  const invalid = page.locator('.sl-favorites li').filter({hasText:'已失效'}); await expect(invalid).toContainText('retired-component'); await invalid.getByRole('button',{name:'移除收藏'}).click(); await expect(invalid).toHaveCount(0);
  await page.screenshot({path:`${out}m07-frontend/library-desktop.png`,fullPage:true});
  const durable = await page.evaluate(async () => ({projects:await Promise.all((await window.api.listProjects()).map(item=>window.api.loadProjectSession(item.id))),preferences:await window.api.loadPreferences()}));
  await context.close(); context = await chromium.launchPersistentContext(profile,options); page=await context.newPage(); activePage=page; await load(page);
  const reopened = await page.evaluate(async () => ({projects:await Promise.all((await window.api.listProjects()).map(item=>window.api.loadProjectSession(item.id))),preferences:await window.api.loadPreferences()}));
  expect(reopened).toEqual(durable);
  await page.locator('.sl-projects li').filter({hasText:'按钮改名后的项目'}).getByRole('button',{name:/打\s*开/}).click();
  await expect(page.getByLabel('项目用途',{exact:true})).toHaveValue('较新的完整提交');
  await page.getByRole('button',{name:'保存并返回项目库'}).click();
  checks.push('M07: sidecar restored through Open; unavailable favorite removable; actual browser process closed/reopened on dedicated profile and origin; complete sessions/preferences equal');
  await page.setViewportSize({width:375,height:812}); await page.screenshot({path:`${out}m07-frontend/library-mobile.png`,fullPage:true});
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375); await page.setViewportSize({width:1440,height:900});
  await page.evaluate(() => window.showFailedSave()); await page.getByRole('button',{name:'提交失败保存'}).click();
  await expect(page.getByRole('alert')).toContainText('未保存'); const failedDownload = page.waitForEvent('download'); await page.getByRole('button',{name:'下载项目 JSON'}).click();
  const failedBackup=await failedDownload;await failedBackup.saveAs(`${out}m07-frontend/failed-save-backup.json`);
  expect(JSON.parse(await readFile(`${out}m07-frontend/failed-save-backup.json`,'utf8')).purpose).toBe('失败时仍保留此内存稿');
  await page.getByRole('button',{name:'保存并返回项目库'}).click();await expect(page.getByRole('dialog')).toContainText('项目尚未保存'); await page.getByRole('button',{name:'继续编辑'}).click();
  await page.screenshot({path:`${out}m07-frontend/unsaved.png`,fullPage:true});
  checks.push('M07: actual Boundary writer rejection clears success, retains JSON memory, blocks leave with explicit confirmation');
  }

  if(process.env.FRONTEND_CHECK==='storage-failure-only'){
    await page.evaluate(()=>window.showFailedSave());await page.getByRole('button',{name:'提交失败保存'}).click();await expect(page.getByRole('alert')).toContainText('未保存');
    await page.getByRole('button',{name:'在未保存稿打开导出'}).click();await page.getByRole('button',{name:'准备导出版本'}).click();expect(await page.getByLabel('完整提示词').inputValue()).toContain('失败时仍保留此内存稿');
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied')}}}));await page.getByRole('button',{name:'复制提示词',exact:true}).click();await expect(page.getByRole('dialog').getByRole('alert')).toContainText('手动复制');
    const manual=await page.getByLabel('完整提示词').evaluate(node=>({selected:node.selectionEnd-node.selectionStart,length:node.value.length}));expect(manual.selected).toBe(manual.length);
    await page.screenshot({path:out+'m07-frontend/failed-save-prompt.png'});checks.push('M07: failed saver keeps current memory purpose in ExportDialog snapshot; clipboard denial still allows full manual copy');
    await page.reload();await page.waitForFunction(()=>Boolean(window.api));await page.getByLabel('项目名称',{exact:true}).fill('事务失败保留项目');await page.getByRole('button',{name:'新建项目',exact:true}).click();await page.getByRole('button',{name:'保存并返回项目库'}).click();
    await page.locator('.sl-projects li').filter({hasText:'事务失败保留项目'}).getByRole('button',{name:/改\s*名/}).click();await page.getByLabel('新的项目名称').fill('不应保存的名称');
    await page.evaluate(()=>{const original=IDBDatabase.prototype.transaction;window.restoreTransaction=()=>{IDBDatabase.prototype.transaction=original};IDBDatabase.prototype.transaction=function(...args){const tx=original.apply(this,args);if(args[0]==='projects'&&args[1]==='readwrite')queueMicrotask(()=>tx.abort());return tx;};});
    await page.getByRole('button',{name:'保存名称',exact:true}).click();await expect(page.getByRole('dialog',{name:'修改项目名称'}).getByRole('alert')).toContainText('本机存储事务已取消');
    await page.evaluate(()=>window.restoreTransaction());expect((await page.evaluate(()=>window.api.listProjects())).some(item=>item.title==='事务失败保留项目')).toBe(true);await page.screenshot({path:out+'m07-frontend/library-operation-failed.png'});
    checks.push('M07: actual IndexedDB write transaction abort leaves original project intact and shows error inside active rename modal');
  }
  if (!['assets-only','visual-only','storage-failure-only'].includes(process.env.FRONTEND_CHECK)) {
  await page.reload();await page.waitForFunction(()=>Boolean(window.api));await page.evaluate(()=>window.showExport(true));
  await page.getByLabel('平板 768px').check(); await page.getByLabel('手机 375px').check(); await page.getByRole('button',{name:'准备导出版本'}).click();
  const prompt = await page.getByLabel('完整提示词').inputValue(); expect(prompt).toContain('团队成员 · 冻结版本');
  await page.evaluate(() => { Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied')}}}); });
  await page.getByRole('button',{name:'复制提示词',exact:true}).click();await expect(page.getByRole('alert')).toContainText('手动复制');
  expect(await page.getByLabel('完整提示词').evaluate(node=>node.selectionEnd-node.selectionStart)).toBe(prompt.length);
  await page.getByLabel('项目实际用途').fill('准备后 UI 变化不应混入冻结包');
  const zipDownload=page.waitForEvent('download',{timeout:120000}); await page.getByRole('button',{name:/下载.*参考包|重试下载同一版本/}).click();
  const zip = await zipDownload; const zipPath=`${out}m06-frontend/${zip.suggestedFilename()}`;await zip.saveAs(zipPath);
  const files=unzipSync(new Uint8Array(await readFile(zipPath)));const manifest=JSON.parse(strFromU8(files['manifest.json']));const exported=JSON.parse(strFromU8(files['project.json']));
  expect(zip.suggestedFilename()).toBe(manifest.filename);expect(strFromU8(files['prompt.md'])).toBe(prompt);expect(exported.purpose).not.toBe('准备后 UI 变化不应混入冻结包');
  expect(manifest.images).toHaveLength(12);expect(manifest.documents[0].revision).toBe(exported.workingDoc.revision);
  for(const image of manifest.images){expect(image.revision).toBe(exported.workingDoc.revision);const png=files[image.path];expect(png.length).toBeGreaterThan(1000);const size=await page.evaluate(async bytes=>{const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));return {width:bitmap.width,height:bitmap.height}},Array.from(png));expect(size).toEqual({width:image.width,height:image.height});await writeFile(`${out}m06-frontend/${image.pageId}-${image.device}.png`,png);}
  await writeFile(`${out}m06-frontend/manifest.json`,JSON.stringify(manifest,null,2));await page.screenshot({path:`${out}m06-frontend/dialog.png`,fullPage:true});
  checks.push('M06: real DocumentPreview 4 pages × 3 devices, PNG decode/dimensions/manifest revision, downloaded ZIP filename and same frozen prompt/project despite live purpose edit, clipboard denial manual full selection');
  await page.reload();await page.waitForFunction(()=>Boolean(window.api));await page.evaluate(()=>window.showExport(false,true)); await expect(page.getByLabel('全部三套（工作稿仅替换其来源候选）')).toBeDisabled();
  await expect(page.getByRole('dialog')).toContainText('自由拼装只有一份工作稿');
  await page.reload();await page.waitForFunction(()=>Boolean(window.api));await page.evaluate(()=>window.showExport(true,false,true)); await page.getByRole('button',{name:'准备导出版本'}).click();
  let partialDownload=false;page.on('download',()=>{partialDownload=true});await page.getByRole('button',{name:'下载完整参考包'}).click();await expect(page.getByRole('alert')).toContainText('模拟单页捕获失败');expect(partialDownload).toBe(false); await expect(page.getByLabel('完整提示词')).not.toBeEmpty();await page.screenshot({path:`${out}m06-frontend/capture-failed.png`,fullPage:true});
  checks.push('M06: free draft all disabled with explanation; single-page capture failure no ZIP, same-snapshot prompt remains and retry offered');
  await page.reload();await page.waitForFunction(()=>Boolean(window.api));await page.evaluate(()=>window.showExport());
  await page.getByLabel('全部三套（工作稿仅替换其来源候选）').check();await page.getByRole('button',{name:'准备导出版本'}).click();
  const allDownload=page.waitForEvent('download',{timeout:120000});await page.getByRole('button',{name:'下载完整参考包'}).click();const allZip=await allDownload;
  const allPath=`${out}m06-frontend/${allZip.suggestedFilename()}`;await allZip.saveAs(allPath);const allFiles=unzipSync(new Uint8Array(await readFile(allPath)));
  const allManifest=JSON.parse(strFromU8(allFiles['manifest.json']));const allProject=JSON.parse(strFromU8(allFiles['project.json']));
  expect(allManifest.documents).toHaveLength(3);expect(allManifest.images).toHaveLength(3);expect(allManifest.documents.filter(doc=>doc.edited)).toHaveLength(1);
  for(const doc of allManifest.documents){const expected=doc.variantId===allProject.sourceVariantId?allProject.workingDoc:allProject.candidates.find(item=>item.id===doc.variantId).doc;expect(doc.docId).toBe(expected.id);expect(doc.revision).toBe(expected.revision);expect(doc.pageIds).toEqual(expected.pages.map(page=>page.id));}
  await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:text=>new Promise(resolve=>{window.copiedText=text;window.finishCopy=resolve})}})});
  await page.getByRole('button',{name:'复制提示词',exact:true}).click();expect(await page.getByRole('status').textContent()).not.toContain('提示词已复制');await page.evaluate(()=>window.finishCopy());await expect(page.getByRole('status')).toContainText('提示词已复制');expect(await page.evaluate(()=>window.copiedText)).toBe(await page.getByLabel('完整提示词').inputValue());
  await page.locator('.ant-modal-body').evaluate(node=>node.scrollTop=0);await page.screenshot({path:`${out}m06-frontend/dialog-top-and-actions.png`});
  await page.setViewportSize({width:375,height:812});await page.screenshot({path:`${out}m06-frontend/dialog-mobile.png`});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);await page.setViewportSize({width:1440,height:900});
  checks.push('M06: all actual download selects exactly 3 documents, one source-matched edited replacement; delayed clipboard success only after awaited resolution; modal header/actions remain usable at 1440/375');
  }
  if(process.env.FRONTEND_CHECK==='visual-only'){
    await page.evaluate(()=>window.showExport());await page.getByRole('button',{name:'准备导出版本'}).click();
    for(const size of [{width:1440,height:900},{width:768,height:1024},{width:375,height:812}]){
      await page.setViewportSize(size);await page.locator('.ant-modal-body').evaluate(node=>node.scrollTop=0);
      const box=await page.getByRole('button',{name:'下载完整参考包'}).boundingBox();expect(box.y+box.height).toBeLessThanOrEqual(size.height);expect(box.y).toBeGreaterThan(0);
      await page.screenshot({path:out+'m06-frontend/dialog-'+size.width+'.png'});
    }checks.push('M06: header and actual download button fit 1440×900, 768×1024, 375×812; body scroll keeps all settings and prompt accessible');
  }else if(process.env.FRONTEND_CHECK!=='storage-failure-only'){
  const assetFailures=await page.evaluate(async()=>{
    const request=window.api.prepareExport(window.api.referenceProject()).requests[0];const results=[];
    for(const [name,css] of [['image','.dt-frame{background-image:url("/missing-capture-image.png")!important}'],['font','@font-face{font-family:CaptureMissingFont;src:url("/missing-capture-font.woff2")} .dt-frame *{font-family:CaptureMissingFont!important}']]){
      const style=document.createElement('style');style.textContent=css;document.head.append(style);
      try{await window.api.capture(request);results.push({name,success:true});}catch(error){results.push({name,success:false,message:error.message});}finally{style.remove();}
    }return results;
  });
  await writeFile(`${out}m06-frontend/asset-failure-results.json`,JSON.stringify(assetFailures,null,2));
  for(const result of assetFailures){expect(result.success).toBe(false);expect(result.message).toContain('示例页面');expect(result.message).toMatch(/资源加载失败|字体加载失败/);}
  checks.push('M06: real capture rejects missing CSS image and failed font on named page; no transparent asset fallback');
  }
  report.passed=true;
} catch(error) { report.failure=error.stack; if(activePage&&!activePage.isClosed()){report.dom=await activePage.locator('body').innerText();await activePage.screenshot({path:`${out}m07-frontend/failure-${Date.now()}.png`,fullPage:true});}console.error(error); process.exitCode=1; }
finally { if(context)await context.close();await server.close();report.ended=new Date().toISOString();for(const name of process.env.FRONTEND_CHECK==='storage-failure-only'?['m07-frontend']:process.env.FRONTEND_CHECK?['m06-frontend']:['m06-frontend','m07-frontend']){await writeFile(`${out}${name}/browser-results.json`,JSON.stringify(report,null,2));await writeFile(`${out}${name}/browser-${report.started.replaceAll(':','-')}.json`,JSON.stringify(report,null,2));} }
console.log(JSON.stringify(report,null,2));
