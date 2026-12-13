/* tools/sketch/sketchplan.mjs — floor plan from a photo; the engine runs in a worker. */
import { mountFileTool } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const MIME = { png: 'image/png', svg: 'image/svg+xml', json: 'application/json', dxf: 'image/vnd.dxf', obj: 'text/plain', mtl: 'text/plain', gltf: 'model/gltf+json', dae: 'model/vnd.collada+xml', fbx: 'application/octet-stream', ms: 'text/plain' };
const FORMATS = [
  ['plan.dxf', F('CAD drawing (AutoCAD, LibreCAD, SketchUp)', 'رسم CAD (أوتوكاد، ليبركاد، سكتش أب)')],
  ['plan.svg', F('Vector plan, scalable and editable', 'مخطط متجهي قابل للتكبير والتحرير')],
  ['plan.json', F('Rooms, walls, openings and scale as data', 'الغرف والجدران والفتحات والمقياس كبيانات')],
  ['model.obj + .mtl', F('3D mesh for Blender and SketchUp', 'مجسم ثلاثي الأبعاد لبلندر وسكتش أب')],
  ['model.gltf', F('glTF scene for most 3D viewers', 'مشهد glTF لمعظم عارضات ثلاثية الأبعاد')],
  ['model.dae', F('Collada 3D for Blender and FreeCAD', 'كولادا لبلندر وفريكاد')],
  ['model.fbx', F('FBX 3D for Unity and Unreal', 'FBX ليونتي وأنريل')],
  ['preview.png', F('PNG preview of the traced plan', 'معاينة PNG للمخطط')],
  ['sketchplan.ms', F('Sketchplan project file', 'ملف مشروع سكتش بلان')],
];

function b64ToBlob(b64, mime) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

let worker = null;
let ready = false;
const listeners = new Set();
function ensureWorker(onStage) {
  if (!worker) {
    worker = new Worker(`${document.documentElement.dataset.base || '/'}assets/js/sp-worker.js`);
    worker.onmessage = (e) => {
      const m = e.data || {};
      if (m.type === 'ready') ready = true;
      for (const fn of [...listeners]) fn(m);
    };
    worker.postMessage({ cmd: 'boot' });
  }
  listeners.add(onStage);
  return worker;
}

export const tools = {
  sketchplan: {
    strings: {
      dropLabel: F('Choose a photo of a floor plan', 'اختر صورة لمخطط أرضي'),
      dropHint: F('JPG or PNG, straight from above, whole plan in frame', 'JPG أو PNG، من أعلى، المخطط كامل في الإطار'),
      run: F('Make the plan', 'أنشئ المخطط'),
      noFile: F('Choose a photo first', 'اختر صورة أولاً'),
      notice: F('This tool downloads the drawing engine once, about 20 MB, and keeps it in your browser cache. The first run takes 15 to 25 seconds. Nothing is uploaded: the photo is read in this tab.', 'تنزّل هذه الأداة محرك الرسم مرة واحدة، نحو 20 ميجابايت، وتحفظه في ذاكرة المتصفح. التشغيل الأول يستغرق 15 إلى 25 ثانية. لا يتم رفع أي شيء: تُقرأ الصورة في هذه النافذة.'),
      formats: F('What you get', 'ما تحصل عليه'),
      engine: F('Loading the engine (about 20 MB)', 'جارٍ تحميل المحرك (نحو 20 ميجابايت)'),
      packages: F('Loading the vision libraries', 'جارٍ تحميل مكتبات الرؤية'),
      unpack: F('Unpacking the plan engine', 'جارٍ فك حزمة المحرك'),
      reading: F('Reading the plan from your photo', 'جارٍ قراءة المخطط من صورتك'),
      writing: F('Writing the CAD and 3D files', 'جارٍ كتابة ملفات CAD والمجسم'),
      done: F('Plan ready', 'المخطط جاهز'),
    },
    mount(root, ctx) {
      const s = (k) => ctx.s(k);
      const notice = document.createElement('p');
      notice.className = 'note note-warn';
      notice.textContent = s('notice');
      root.append(notice);

      const panel = document.createElement('div');
      panel.className = 'panel';
      const title = document.createElement('p');
      title.className = 'fmt-title';
      title.textContent = s('formats');
      const list = document.createElement('ul');
      list.className = 'fmt-list';
      for (const [name, label] of FORMATS) {
        const li = document.createElement('li');
        const code = document.createElement('code');
        code.textContent = name;
        const span = document.createElement('span');
        span.textContent = ' ' + label[ctx.lang];
        li.append(code, span);
        list.append(li);
      }
      panel.append(title, list);
      root.append(panel);

      let ui = null;
      const onStage = (m) => {
        if (!ui) return;
        if (m.type === 'stage') ui.result.status(s(m.stage) + '…');
        else if (m.type === 'error') ui.result.status(ctx.s('tool.error') + ': ' + m.message, 'error');
      };

      ui = mountFileTool(root, ctx, {
        accept: 'image/*',
        dropLabel: s('dropLabel'),
        dropHint: s('dropHint'),
        action: s('run'),
        noFile: s('noFile'),
        async run(files) {
          const bytes = await files[0].arrayBuffer();
          const w = ensureWorker(onStage);
          ui.result.status(s(ready ? 'reading' : 'engine') + '…');
          const done = new Promise((resolve, reject) => {
            const fn = (m) => {
              if (m.type === 'done') { listeners.delete(fn); resolve(m); }
              else if (m.type === 'error') { listeners.delete(fn); reject(new Error(m.message)); }
            };
            listeners.add(fn);
          });
          w.postMessage({ cmd: 'convert', bytes }, [bytes]);
          const res = await done;
          const downloads = Object.entries(res.files).map(([name, b64]) => ({
            blob: b64ToBlob(b64, MIME[name.split('.').pop()] || 'application/octet-stream'),
            name,
          }));
          const sum = res.summary || {};
          const ar = ctx.lang === 'ar';
          const kv = [
            [ar ? 'الغرف' : 'Rooms', String(sum.rooms ?? '—')],
            [ar ? 'الجدران' : 'Walls', String(sum.walls ?? '—')],
            [ar ? 'الأبواب' : 'Doors', String(sum.doors ?? '—')],
            [ar ? 'النوافذ' : 'Windows', String(sum.windows ?? '—')],
            [ar ? 'المساحة' : 'Floor area', sum.floor_area_m2 ? sum.floor_area_m2 + ' m²' : '—'],
            [ar ? 'زمن المعالجة' : 'Processing', res.ms ? (res.ms / 1000).toFixed(1) + ' s' : '—'],
          ];
          const skipped = Object.keys(res.skipped || {});
          if (skipped.length) kv.push([ar ? 'لم يُنتج' : 'Not produced', skipped.join(', ')]);
          const preview = res.files['preview.png'];
          return {
            kv,
            image: preview ? { blob: b64ToBlob(preview, 'image/png'), alt: 'plan preview' } : undefined,
            downloads,
            note: `${s('done')} · ${downloads.length} ${ar ? 'ملفات' : 'files'}`,
          };
        },
      });
      return ui;
    },
  },
};

export default tools;
