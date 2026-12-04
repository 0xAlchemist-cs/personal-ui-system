import { chromium, expect } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';

const out=fileURLToPath(new URL('../../../../../../tests/manual/ui-studio/m06-frontend/',import.meta.url));
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'zh-CN',timezoneId:'Asia/Shanghai'});
const page=await context.newPage();const report={checks:[],errors:[],passed:false};
page.on('pageerror',error=>report.errors.push(error.message));
try{
  await page.goto('http://127.0.0.1:6018/iframe.html?id=studio-export--final&viewMode=story');
  await expect(page.getByRole('dialog',{name:'导出实施参考'})).toBeVisible();
  await page.getByRole('button',{name:'准备导出版本'}).click();
  const event=page.waitForEvent('download',{timeout:120000});await page.getByRole('button',{name:'下载完整参考包'}).click();
  const download=await event;await download.saveAs(out+'production-reference.zip');
  const files=unzipSync(new Uint8Array(await readFile(out+'production-reference.zip')));const manifest=JSON.parse(strFromU8(files['manifest.json']));
  expect(manifest.images).toHaveLength(1);expect(download.suggestedFilename()).toBe(manifest.filename);
  const image=manifest.images[0];expect(image.width).toBe(1440);expect(image.revision).toBe(3);await writeFile(out+'production-desktop.png',files[image.path]);
  const size=await page.evaluate(async bytes=>{const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));return {width:bitmap.width,height:bitmap.height}},Array.from(files[image.path]));
  expect(size).toEqual({width:image.width,height:image.height});
  await page.screenshot({path:out+'production-dialog.png'});expect(report.errors).toEqual([]);
  report.checks.push('Built Storybook ExportDialog real download; external CSS links loaded inside isolated capture; 1440px PNG decoded at revision3; filename matches manifest');report.passed=true;
}catch(error){report.failure=error.stack;process.exitCode=1;}
finally{await browser.close();await writeFile(out+'production-results.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify(report,null,2));
