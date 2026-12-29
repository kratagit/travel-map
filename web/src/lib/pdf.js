/* Mały generator PDF. Strona udaje fragment Canvas 2D, więc ten sam kod rysuje zdjęcie i PDF,
   a w pliku zostają prawdziwe linie i tekst, ostre przy każdym powiększeniu. */
import medium from '@fontsource/barlow/files/barlow-latin-500-normal.woff?url';
import mediumExt from '@fontsource/barlow/files/barlow-latin-ext-500-normal.woff?url';
import mediumViet from '@fontsource/barlow/files/barlow-vietnamese-500-normal.woff?url';
import semibold from '@fontsource/barlow/files/barlow-latin-600-normal.woff?url';
import semiboldExt from '@fontsource/barlow/files/barlow-latin-ext-600-normal.woff?url';
import semiboldViet from '@fontsource/barlow/files/barlow-vietnamese-600-normal.woff?url';

const pipe = async (b, t) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
const latin = (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
const num = (v) => String(+v.toFixed(2)), hex4 = (n) => n.toString(16).padStart(4, '0');
const rgb = (c) => [1, 3, 5].map((i) => +(parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');

/** Czyta plik WOFF: tabele do osadzenia, numery glifów i ich szerokości. */
async function readFont(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('Nie udało się pobrać czcionki.');
  const raw = new Uint8Array(await r.arrayBuffer()), v = new DataView(raw.buffer), T = {};
  for (let i = 0, n = v.getUint16(12); i < n; i++) {
    const o = 44 + 20 * i, at = v.getUint32(o + 4), size = v.getUint32(o + 8), full = v.getUint32(o + 12), part = raw.subarray(at, at + size);
    T[String.fromCharCode(...raw.subarray(o, o + 4))] = { sum: v.getUint32(o + 16), data: size < full ? await pipe(part, new DecompressionStream('deflate')) : part };
  }
  const view = (t) => new DataView(T[t].data.buffer, T[t].data.byteOffset, T[t].data.byteLength);

  const cmap = view('cmap'), glyph = new Map();
  for (let i = 0; i < cmap.getUint16(2); i++) {
    const o = cmap.getUint32(8 + 8 * i); if (cmap.getUint16(o) !== 4) continue;
    const n = cmap.getUint16(o + 6), end = o + 14, start = end + n + 2, delta = start + n, range = delta + n;
    for (let s = 0; s < n; s += 2) for (let c = cmap.getUint16(start + s); c <= cmap.getUint16(end + s) && c < 0xffff; c++) {
      const ro = cmap.getUint16(range + s), g = ro ? cmap.getUint16(range + s + ro + 2 * (c - cmap.getUint16(start + s))) : c, id = ro && !g ? 0 : (g + cmap.getUint16(delta + s)) & 0xffff;
      if (id) glyph.set(c, id);
    }
    break;
  }
  const head = view('head'), hhea = view('hhea'), hmtx = view('hmtx'), k = 1000 / head.getUint16(18), many = hhea.getUint16(34);

  // PDF nie potrzebuje tabel z układem tekstu, wystarczą kształty.
  const tags = ['cvt ', 'fpgm', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'prep'].filter((t) => T[t]), pad = (n) => (n + 3) & ~3;
  const file = new Uint8Array(12 + 16 * tags.length + tags.reduce((n, t) => n + pad(T[t].data.length), 0)), w = new DataView(file.buffer), pow = 2 ** Math.floor(Math.log2(tags.length));
  w.setUint32(0, 0x10000); w.setUint16(4, tags.length); w.setUint16(6, 16 * pow); w.setUint16(8, Math.log2(pow)); w.setUint16(10, 16 * (tags.length - pow));
  let at = 12 + 16 * tags.length;
  tags.forEach((t, i) => { const o = 12 + 16 * i, d = T[t].data; file.set(latin(t), o); w.setUint32(o + 4, T[t].sum); w.setUint32(o + 8, at); w.setUint32(o + 12, d.length); file.set(d, at); at += pad(d.length); });

  return {
    file, glyph, used: new Map(), width: (g) => hmtx.getUint16(4 * Math.min(g, many - 1)) * k,
    ascent: Math.round(hhea.getInt16(4) * k), descent: Math.round(hhea.getInt16(6) * k), box: [36, 38, 40, 42].map((o) => Math.round(head.getInt16(o) * k))
  };
}

let fonts;
const loadFonts = () => (fonts ??= Promise.all([medium, mediumExt, mediumViet, semibold, semiboldExt, semiboldViet].map(readFont)).catch((e) => { fonts = null; throw e; }));

class Page {
  fillStyle = '#000000'; strokeStyle = '#000000'; lineWidth = 1; font = '500 10px Barlow'; textAlign = 'left';
  out = []; path = []; stack = [];
  constructor(doc, w, h) { this.doc = doc; this.w = w; this.h = h; this.out.push(`1 0 0 -1 0 ${num(h)} cm 1 J 1 j`); }

  save() { this.stack.push([this.fillStyle, this.strokeStyle, this.lineWidth, this.font, this.textAlign]); this.out.push('q'); }
  restore() { [this.fillStyle, this.strokeStyle, this.lineWidth, this.font, this.textAlign] = this.stack.pop(); this.out.push('Q'); }
  translate(x, y) { this.out.push(`1 0 0 1 ${num(x)} ${num(y)} cm`); }
  scale(k) { this.out.push(`${k.toFixed(5)} 0 0 ${k.toFixed(5)} 0 0 cm`); }

  beginPath() { this.path = []; }
  moveTo(x, y) { this.path.push(`${num(x)} ${num(y)} m`); }
  lineTo(x, y) { this.path.push(`${num(x)} ${num(y)} l`); }
  bezierCurveTo(a, b, c, d, x, y) { this.path.push([a, b, c, d, x, y].map(num).join(' ') + ' c'); }
  closePath() { this.path.push('h'); }
  #paint(color, op) { if (this.path.length) this.out.push(color, this.path.join('\n'), op); }
  fill() { this.#paint(`${rgb(this.fillStyle)} rg`, 'f'); }
  stroke() { this.#paint(`${rgb(this.strokeStyle)} RG ${num(this.lineWidth)} w`, 'S'); }
  clip() { this.#paint('', 'W n'); }

  /** Dzieli tekst na odcinki, bo polskie i wietnamskie znaki są w osobnych plikach czcionki. */
  #runs(text) {
    const [, weight, size] = /^(\d+) ([\d.]+)px/.exec(this.font), at = weight === '600' ? 3 : 0, runs = []; let wide = 0;
    for (const ch of text) {
      const c = ch.codePointAt(0), i = [at, at + 1, at + 2].find((n) => this.doc.fonts[n].glyph.has(c)); if (i === undefined) continue;
      const f = this.doc.fonts[i], g = f.glyph.get(c); f.used.set(g, c); wide += (f.width(g) * size) / 1000;
      if (runs.at(-1)?.i === i) runs.at(-1).s += hex4(g); else runs.push({ i, s: hex4(g) });
    }
    return { runs, wide, size: +size };
  }
  measureText(text) { return { width: this.#runs(text).wide }; }
  #text(text, x, y, mode) {
    const { runs, wide, size } = this.#runs(text); if (!runs.length) return;
    const left = x - (this.textAlign === 'center' ? wide / 2 : this.textAlign === 'right' ? wide : 0);
    this.out.push(`BT ${mode} 1 0 0 -1 ${num(left)} ${num(y)} Tm ${runs.map((r) => `/F${r.i} ${num(size)} Tf <${r.s}> Tj`).join(' ')} ET`);
  }
  fillText(text, x, y) { this.#text(text, x, y, `0 Tr ${rgb(this.fillStyle)} rg`); }
  /** Obwódka napisu; bez własnej treści, żeby przy kopiowaniu nazwa nie wychodziła podwójnie. */
  strokeText(text, x, y) { this.out.push('/Span << /ActualText () >> BDC'); this.#text(text, x, y, `1 Tr ${rgb(this.strokeStyle)} RG ${num(this.lineWidth)} w`); this.out.push('EMC'); }
}

/** Tworzy PDF: `pages` to lista { w, h, draw(strona) } z rozmiarem w punktach. */
export async function makePdf(title, pages) {
  const doc = { fonts: (await loadFonts()).map((f) => ({ ...f, used: new Map() })) }, objects = [];
  const add = (body) => objects.push(body), stream = async (data, dict = '') => { const z = await pipe(data, new CompressionStream('deflate')); return [latin(`<< ${dict} /Filter /FlateDecode /Length ${z.length} >>\nstream\n`), z, latin('\nendstream')]; };
  const wide = (s) => '<feff' + Array.from({ length: s.length }, (_, i) => hex4(s.charCodeAt(i))).join('') + '>';

  add('<< /Type /Catalog /Pages 2 0 R /Lang (pl) >>'); add('');
  add(`<< /Title ${wide(title)} /Producer (Travel Map) >>`); add('');
  const kids = [];
  for (const { w, h, draw } of pages) {
    const page = new Page(doc, w, h); draw(page);
    const content = add(await stream(latin(page.out.join('\n'))));
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(w)} ${num(h)}] /Resources 4 0 R /Contents ${content} 0 R >>`));
  }
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] >>`;

  const names = [];
  for (const [i, f] of doc.fonts.entries()) {
    if (!f.used.size) continue;
    const name = `Barlow-${i < 3 ? 'Medium' : 'SemiBold'}${['', 'Ext', 'Viet'][i % 3]}`, used = [...f.used].sort((a, b) => a[0] - b[0]), map = [];
    for (let j = 0; j < used.length; j += 100) { const part = used.slice(j, j + 100); map.push(`${part.length} beginbfchar`, ...part.map(([g, c]) => `<${hex4(g)}> <${hex4(c)}>`), 'endbfchar'); }
    const file = add(await stream(f.file, `/Length1 ${f.file.length}`));
    const about = add(`<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [${f.box.join(' ')}] /ItalicAngle 0 /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight 700 /StemV 90 /FontFile2 ${file} 0 R >>`);
    const cid = add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${about} 0 R /CIDToGIDMap /Identity /DW 500 /W [${used.map(([g]) => `${g} [${num(f.width(g))}]`).join(' ')}] >>`);
    // Dzięki tej tabeli nazwy z mapy da się wyszukać i skopiować.
    const text = add(await stream(latin(`/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n${map.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`)));
    names.push(`/F${i} ${add(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${text} 0 R >>`)} 0 R`);
  }
  objects[3] = `<< /Font << ${names.join(' ')} >> >>`;

  const parts = [latin('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')], where = []; let size = parts[0].length;
  const put = (b) => { parts.push(b); size += b.length; };
  objects.forEach((o, i) => { where.push(size); put(latin(`${i + 1} 0 obj\n`)); for (const b of Array.isArray(o) ? o : [latin(o)]) put(b); put(latin('\nendobj\n')); });
  const start = size;
  put(latin(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${where.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`));
  return new Blob(parts, { type: 'application/pdf' });
}
