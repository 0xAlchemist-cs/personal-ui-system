import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { domToBlob } from 'modern-screenshot';
import { DocumentPreview } from '../document/DocTree';
import type { DesignDoc } from '../document/types';
import type { Capture, CaptureResult } from './snapshot';

/** An isolated viewport renders only the frozen page, never the live editor DOM. */
export const capture: Capture = async request => {
  // Runtime-frozen input; renderer only reads it. Avoid expanding recursive Frozen<Json>.
  const doc = request.doc as unknown as DesignDoc;
  const frame = document.createElement('iframe');
  frame.title = `导出 ${request.pageTitle}`;
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = `position:fixed;left:-100000px;top:0;width:${request.viewportWidth}px;height:${{ desktop: 900, tablet: 1024, mobile: 812 }[request.device]}px;border:0;pointer-events:none;`;
  document.body.append(frame);
  const target = frame.contentDocument!;
  target.open(); target.write('<!doctype html><html><head></head><body style="margin:0"><div id="capture"></div></body></html>'); target.close();
  const root = createRoot(target.getElementById('capture')!);
  try {
    flushSync(() => root.render(<DocumentPreview doc={doc} pageId={request.pageId}
      device={request.device} mode="preview" runtime={{ active: false, reducedMotion: true }} />));
    // Ant Design injects its styles during the render above; copy after that render.
    const links: Promise<void>[] = [];
    for (const original of document.querySelectorAll('style,link[rel="stylesheet"]')) {
      const copy = original.cloneNode(true) as HTMLElement;
      if (copy.tagName === 'LINK') links.push(new Promise((resolve, reject) => {
        copy.onload = () => resolve(); copy.onerror = () => reject(new Error('样式加载失败'));
      }));
      target.head.append(copy);
    }
    const stableStyle = target.createElement('style');
    stableStyle.textContent = '*{animation:none!important;transition:none!important;caret-color:transparent!important} .dt-frame{border:0!important;max-width:none!important}';
    target.head.append(stableStyle);
    await Promise.all(links);
    await target.fonts.ready;
    await Promise.all([...target.images].map(async image => {
      image.loading = 'eager';
      await image.decode();
      if (!image.naturalWidth) throw new Error(`图片加载失败：${image.currentSrc}`);
    }));
    if ([...target.fonts].some(font => font.status === 'error')) throw new Error('字体加载失败');
    const surface = target.querySelector<HTMLElement>('.studio-theme')!;
    // Allow layout/React effects to settle for two complete paint frames.
    await new Promise<void>(resolve => frame.contentWindow!.requestAnimationFrame(() => frame.contentWindow!.requestAnimationFrame(() => resolve())));
    if (surface.querySelector('.dt-missing')) throw new Error('预览包含缺失组件');
    for (const skeleton of surface.querySelectorAll('.ant-skeleton')) {
      const nodeId = skeleton.closest('[data-node-id]')?.getAttribute('data-node-id');
      if (!nodeId || doc.nodes[nodeId]?.componentId !== 'Skeleton' || !doc.nodes[nodeId]?.props.initialLoading) throw new Error('预览包含非设计初始态的未加载骨架');
    }
    const height = Math.ceil(Math.max(surface.scrollHeight, surface.getBoundingClientRect().height));
    let failedAsset = '';
    const blob = await domToBlob(surface, { width: request.viewportWidth, height, scale: 1, type: 'image/png',
      // The library otherwise substitutes missing assets with transparent pixels.
      fetchFn: async url => {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
          if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error(`资源加载失败：${url}`);
          const asset = await response.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader(); reader.onload = () => resolve(reader.result as string); reader.onerror = () => reject(reader.error); reader.readAsDataURL(asset);
          });
          if (asset.type.startsWith('image/')) { const image = new Image(); image.src = dataUrl; await image.decode(); }
          return dataUrl;
        } catch (error) { failedAsset = url; throw error; }
      },
    });
    if (failedAsset) throw new Error(`资源加载失败：${failedAsset}`);
    if (!blob) throw new Error('PNG 生成失败');
    const bitmap = await createImageBitmap(blob);
    const width = bitmap.width; const actualHeight = bitmap.height; bitmap.close();
    if (width !== request.viewportWidth || actualHeight !== height) throw new Error('PNG 尺寸与页面不一致');
    const result: CaptureResult = { exportId: request.exportId, docId: request.docId, revision: request.revision,
      variantId: request.variantId, pageId: request.pageId, device: request.device, width, height,
      png: new Uint8Array(await blob.arrayBuffer()),
      frame: `真实运行预览初始静态帧；active=false、reducedMotion=true，动画停用，字体与图片已就绪；PNG 非动态录像。${surface.querySelector('.ant-skeleton') ? 'Skeleton 为文档声明的初始加载演示态。' : ''}` };
    return result;
  } catch (error) {
    throw new Error(`${request.pageTitle}（${request.device}，修订 ${request.revision}）：${error instanceof Error ? error.message : String(error)}`);
  } finally { root.unmount(); frame.remove(); }
};
