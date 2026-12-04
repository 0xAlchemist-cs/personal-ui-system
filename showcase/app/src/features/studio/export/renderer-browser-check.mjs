import { chromium, expect } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';

const out=fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m06-frontend/',import.meta.url));
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'zh-CN',timezoneId:'Asia/Shanghai'});
const page=await context.newPage();const report={renderer:'A ad8dff1',checks:[],images:[],errors:[],passed:false};
page.on('pageerror',error=>report.errors.push(error.message));
try{
  for(const mode of ['free','flow']){
    await page.goto(`http://127.0.0.1:6018/iframe.html?id=studio-export--styled-${mode}&viewMode=story`);
    const leaf=page.locator('.dt-leaf');await expect(leaf.getByRole('button',{name:'冻结样式按钮'})).toBeVisible();
    const metrics=await leaf.evaluate(node=>{const root=node.closest('.dt-frame').querySelector('.dt-container');const box=node.getBoundingClientRect();const parent=root.getBoundingClientRect();const style=getComputedStyle(node);const button=getComputedStyle(node.querySelector('.ant-btn'));return {x:box.x-parent.x,y:box.y-parent.y,position:style.position,color:button.color,background:button.backgroundColor,fontSize:button.fontSize}});
    expect(metrics.color).toBe('rgb(30, 58, 138)');expect(metrics.background).toBe('rgb(219, 234, 254)');expect(metrics.fontSize).toBe('24px');
    if(mode==='free'){expect(metrics.position).toBe('absolute');expect(metrics.x).toBe(152);expect(metrics.y).toBe(112);}else{expect(metrics.position).not.toBe('absolute');expect(metrics.x).toBe(32);}
    await page.getByRole('button',{name:'导出样式代表稿'}).click();if(mode==='free')await page.getByLabel('手机 375px').check();await page.getByRole('button',{name:'准备导出版本'}).click();
    const event=page.waitForEvent('download',{timeout:120000});await page.getByRole('button',{name:'下载完整参考包'}).click();const download=await event;const path=out+`renderer-${mode}.zip`;await download.saveAs(path);
    const files=unzipSync(new Uint8Array(await readFile(path)));const manifest=JSON.parse(strFromU8(files['manifest.json']));const project=JSON.parse(strFromU8(files['project.json']));
    expect(manifest.images).toHaveLength(mode==='free'?2:1);expect(manifest.documents[0].revision).toBe(project.workingDoc.revision);expect(download.suggestedFilename()).toBe(manifest.filename);
    for(const image of manifest.images){const png=files[image.path];const name=`renderer-${mode}-${image.device}.png`;await writeFile(out+name,png);
      const decoded=await page.evaluate(async bytes=>{const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let minX=Infinity,minY=Infinity,count=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===219&&pixels[i+1]===234&&pixels[i+2]===254){count++;const index=i/4;minX=Math.min(minX,index%canvas.width);minY=Math.min(minY,Math.floor(index/canvas.width));}return {width:bitmap.width,height:bitmap.height,minX,minY,count}},Array.from(png));
      expect(decoded.width).toBe(image.width);expect(decoded.height).toBe(image.height);expect(decoded.count).toBeGreaterThan(1000);expect(decoded.minX).toBe(mode==='flow'?32:image.device==='mobile'?32:152);if(mode==='free')expect(decoded.minY).toBe(image.device==='mobile'?56:112);
      report.images.push({file:name,...decoded,revision:image.revision});
    }
    report.checks.push({mode,metrics,manifest});
  }
  expect(report.errors).toEqual([]);report.passed=true;
}catch(error){report.failure=error.stack;process.exitCode=1;await page.screenshot({path:out+'renderer-failure.png'});}
finally{await browser.close();await writeFile(out+'renderer-results.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify(report,null,2));
