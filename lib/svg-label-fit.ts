'use client';

const fittedSvgCache = new Map<string, string>();

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function estimateCharWidth(ch: string): number {
  if (ch === ' ') return 0.3;
  if ('ijlI.,:;\'|!'.includes(ch)) return 0.28;
  if ('frt-·'.includes(ch)) return 0.38;
  if ('mwMW'.includes(ch)) return 0.88;
  if (ch >= 'A' && ch <= 'Z') return 0.7;
  if (ch === ch.toUpperCase() && ch !== ch.toLowerCase()) return 0.7;
  if (ch >= '0' && ch <= '9') return 0.56;
  return 0.54;
}

function estimateTextWidth(
  text: string,
  fontSize: number,
  letterSpacing: number,
  isBold: boolean
): number {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 0;
  let units = 0;
  for (const ch of cleaned) {
    units += estimateCharWidth(ch);
  }
  const weightFactor = isBold ? 1.08 : 1.0;
  const tracking =
    cleaned.length > 1 ? Math.max(0, letterSpacing) * (cleaned.length - 1) : 0;
  return units * fontSize * weightFactor + tracking;
}

function decodeSvgDataUri(uri: string): string | null {
  const commaIdx = uri.indexOf(',');
  if (commaIdx === -1) return null;
  const header = uri.slice(0, commaIdx).toLowerCase();
  const payload = uri.slice(commaIdx + 1);
  try {
    if (header.includes(';base64')) {
      const binary = atob(payload);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes);
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

function encodeSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function getAttr(attrs: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i');
  const m = attrs.match(re);
  return m ? m[1] : null;
}

function getStyleProp(attrs: string, name: string): string | null {
  const style = getAttr(attrs, 'style');
  if (!style) return null;
  const re = new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, 'i');
  const m = style.match(re);
  return m ? m[1].trim() : null;
}

function parseNumeric(value: string | null): number | null {
  if (!value) return null;
  const m = value.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

function getSvgDimensions(svg: string): {
  minX: number;
  minY: number;
  width: number;
  height: number;
} {
  const openTag = svg.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const viewBox = getAttr(openTag, 'viewBox');
  if (viewBox) {
    const nums = viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (nums.length === 4 && nums.every(Number.isFinite) && nums[2] > 0 && nums[3] > 0) {
      return { minX: nums[0], minY: nums[1], width: nums[2], height: nums[3] };
    }
  }
  const w = parseNumeric(getAttr(openTag, 'width')) ?? 400;
  const h = parseNumeric(getAttr(openTag, 'height')) ?? 400;
  return { minX: 0, minY: 0, width: w > 0 ? w : 400, height: h > 0 ? h : 400 };
}

function parseTransformOffset(attrs: string): { dx: number; dy: number } {
  const tr = getAttr(attrs, 'transform');
  if (!tr) return { dx: 0, dy: 0 };
  const m = tr.match(/translate\(\s*(-?\d+(?:\.\d+)?)(?:[\s,]+(-?\d+(?:\.\d+)?))?\s*\)/i);
  if (!m) return { dx: 0, dy: 0 };
  return { dx: Number(m[1]) || 0, dy: Number(m[2]) || 0 };
}

function getPolygonSegments(points: [number, number][]): Segment[] {
  const segs: Segment[] = [];
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    segs.push({ x1, y1, x2, y2 });
  }
  return segs;
}

function polygonWidthAtY(segs: Segment[], y: number, centerX: number): number | null {
  const xs: number[] = [];
  for (const s of segs) {
    if ((s.y1 <= y && s.y2 > y) || (s.y2 <= y && s.y1 > y)) {
      const t = (y - s.y1) / (s.y2 - s.y1);
      xs.push(s.x1 + t * (s.x2 - s.x1));
    }
  }
  if (xs.length < 2) return null;
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  if (centerX < minX || centerX > maxX) return null;
  return maxX - minX;
}

function extractPackagingShapes(
  svg: string,
  canvasW: number,
  canvasH: number,
  centerX: number
): Array<(y: number, cx: number) => number | null> {
  const checkers: Array<(y: number, cx: number) => number | null> = [];

  // Rect shapes that could represent a bottle, jar, or box body
  const rectRe = /<rect\b([^>]*?)\/?\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = rectRe.exec(svg)) !== null) {
    const attrs = match[1];
    const { dx, dy } = parseTransformOffset(attrs);
    const x = (parseNumeric(getAttr(attrs, 'x')) ?? 0) + dx;
    const y = (parseNumeric(getAttr(attrs, 'y')) ?? 0) + dy;
    const w = parseNumeric(getAttr(attrs, 'width')) ?? 0;
    const h = parseNumeric(getAttr(attrs, 'height')) ?? 0;
    // Ignore full-canvas backgrounds, pedestals, and tiny decorative accents
    if (w >= canvasW * 0.14 && w <= canvasW * 0.68 && h >= canvasH * 0.16 && h <= canvasH * 0.85) {
      checkers.push((ty, cx) => {
        if (ty >= y && ty <= y + h && cx >= x && cx <= x + w) return w;
        return null;
      });
    }
  }

  // Polygon shapes (e.g., tapered squeeze tubes)
  const polyRe = /<polygon\b([^>]*?)\/?\s*>/gi;
  while ((match = polyRe.exec(svg)) !== null) {
    const attrs = match[1];
    const ptsAttr = getAttr(attrs, 'points');
    if (!ptsAttr) continue;
    const { dx, dy } = parseTransformOffset(attrs);
    const nums = ptsAttr.trim().split(/[\s,]+/).map(Number);
    const pts: [number, number][] = [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      if (Number.isFinite(nums[i]) && Number.isFinite(nums[i + 1])) {
        pts.push([nums[i] + dx, nums[i + 1] + dy]);
      }
    }
    if (pts.length < 3) continue;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs);
    const bh = Math.max(...ys) - Math.min(...ys);
    if (bw >= canvasW * 0.14 && bw <= canvasW * 0.68 && bh >= canvasH * 0.18 && bh <= canvasH * 0.88) {
      const segs = getPolygonSegments(pts);
      checkers.push((ty, cx) => polygonWidthAtY(segs, ty, cx));
    }
  }

  // Path shapes with straight polygon-like M/L/Z commands (common for tapered tubes)
  const pathRe = /<path\b([^>]*?)\/?\s*>/gi;
  while ((match = pathRe.exec(svg)) !== null) {
    const attrs = match[1];
    const d = getAttr(attrs, 'd');
    if (!d || /[CQAScqas]/.test(d)) continue;
    const { dx, dy } = parseTransformOffset(attrs);
    const tokens = d.match(/[MLHVZmlhvz]|-?\d+(?:\.\d+)?/g);
    if (!tokens) continue;
    const pts: [number, number][] = [];
    let curX = 0;
    let curY = 0;
    let cmd = '';
    let idx = 0;
    while (idx < tokens.length) {
      const tk = tokens[idx];
      if (/^[MLHVZmlhvz]$/.test(tk)) {
        cmd = tk;
        idx += 1;
        if (cmd === 'Z' || cmd === 'z') break;
        continue;
      }
      if (cmd === 'M' || cmd === 'L') {
        curX = Number(tokens[idx]);
        curY = Number(tokens[idx + 1]);
        idx += 2;
      } else if (cmd === 'm' || cmd === 'l') {
        curX += Number(tokens[idx]);
        curY += Number(tokens[idx + 1]);
        idx += 2;
      } else if (cmd === 'H') {
        curX = Number(tokens[idx]);
        idx += 1;
      } else if (cmd === 'h') {
        curX += Number(tokens[idx]);
        idx += 1;
      } else if (cmd === 'V') {
        curY = Number(tokens[idx]);
        idx += 1;
      } else if (cmd === 'v') {
        curY += Number(tokens[idx]);
        idx += 1;
      } else {
        idx += 1;
        continue;
      }
      if (Number.isFinite(curX) && Number.isFinite(curY)) {
        pts.push([curX + dx, curY + dy]);
      }
    }
    if (pts.length < 3) continue;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs);
    const bh = Math.max(...ys) - Math.min(...ys);
    if (
      bw >= canvasW * 0.14 &&
      bw <= canvasW * 0.68 &&
      bh >= canvasH * 0.18 &&
      bh <= canvasH * 0.88 &&
      centerX >= Math.min(...xs) &&
      centerX <= Math.max(...xs)
    ) {
      const segs = getPolygonSegments(pts);
      checkers.push((ty, cx) => polygonWidthAtY(segs, ty, cx));
    }
  }

  return checkers;
}

function replaceFontSize(attrs: string, nextFontSize: number): string {
  const formatted = nextFontSize.toFixed(2).replace(/\.00$/, '');
  let updated = attrs;
  if (/\bfont-size\s*=\s*["'][^"']+["']/i.test(updated)) {
    updated = updated.replace(
      /(\bfont-size\s*=\s*["'])[^"']+(["'])/i,
      `$1${formatted}$2`
    );
  } else if (/\bstyle\s*=\s*["'][^"']*font-size\s*:/i.test(updated)) {
    updated = updated.replace(
      /(font-size\s*:\s*)[^;"']+/i,
      `$1${formatted}px`
    );
  } else {
    updated = `${updated} font-size="${formatted}"`;
  }
  return updated;
}

interface ParsedTextNode {
  fullMatch: string;
  attrs: string;
  inner: string;
  plainText: string;
  x: number;
  y: number;
  fontSize: number;
  letterSpacing: number;
  isBold: boolean;
  safeWidth: number;
  scale: number;
  index: number;
}

export function fitSvgTextInsidePackaging(svg: string): string {
  if (!/<text\b/i.test(svg)) return svg;

  const { minX, minY, width, height } = getSvgDimensions(svg);
  const centerX = minX + width / 2;
  const shapeCheckers = extractPackagingShapes(svg, width, height, centerX);

  const textRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
  const nodes: ParsedTextNode[] = [];
  let match: RegExpExecArray | null;

  while ((match = textRe.exec(svg)) !== null) {
    const [fullMatch, attrs, inner] = match;
    const plainText = inner.replace(/<[^>]+>/g, '').trim();
    if (!plainText) continue;

    const { dx, dy } = parseTransformOffset(attrs);
    const x = (parseNumeric(getAttr(attrs, 'x')) ?? centerX) + dx;
    const y = (parseNumeric(getAttr(attrs, 'y')) ?? minY + height / 2) + dy;
    const fontSize =
      parseNumeric(getAttr(attrs, 'font-size')) ??
      parseNumeric(getStyleProp(attrs, 'font-size')) ??
      16;
    const letterSpacing =
      parseNumeric(getAttr(attrs, 'letter-spacing')) ??
      parseNumeric(getStyleProp(attrs, 'letter-spacing')) ??
      0;
    const fontWeightRaw =
      getAttr(attrs, 'font-weight') ?? getStyleProp(attrs, 'font-weight') ?? '';
    const isBold =
      /bold/i.test(fontWeightRaw) || (parseNumeric(fontWeightRaw) ?? 400) >= 600;

    // Only constrain text that sits roughly centered on the packaging body
    if (Math.abs(x - centerX) > width * 0.2) continue;

    // Split multi-line <tspan> children so we measure the widest individual line
    const tspanLines: string[] = [];
    const tspanRe = /<tspan\b[^>]*>([\s\S]*?)<\/tspan>/gi;
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tspanRe.exec(inner)) !== null) {
      const lineText = tMatch[1].replace(/<[^>]+>/g, '').trim();
      if (lineText) tspanLines.push(lineText);
    }
    const lines = tspanLines.length > 0 ? tspanLines : [plainText];

    // Find the narrowest packaging container width across this text's vertical span
    const sampleYs = lines.map((_, lineIdx) => y + lineIdx * fontSize * 1.15);
    sampleYs.push(sampleYs[sampleYs.length - 1] + fontSize * 0.35);

    let containerWidth: number | null = null;
    for (const sampleY of sampleYs) {
      for (const check of shapeCheckers) {
        const w = check(sampleY, x);
        if (w !== null && (containerWidth === null || w < containerWidth)) {
          containerWidth = w;
        }
      }
    }

    // Safe inner width with comfortable padding inside the packaging edges
    const safeWidth =
      containerWidth !== null ? containerWidth * 0.8 : width * 0.2;

    const estimatedWidth = Math.max(
      ...lines.map((line) =>
        estimateTextWidth(line, fontSize, letterSpacing, isBold)
      )
    );
    const scale = estimatedWidth > safeWidth ? safeWidth / estimatedWidth : 1;

    nodes.push({
      fullMatch,
      attrs,
      inner,
      plainText,
      x,
      y,
      fontSize,
      letterSpacing,
      isBold,
      safeWidth,
      scale,
      index: match.index,
    });
  }

  if (!nodes.some((n) => n.scale < 0.99)) {
    return svg;
  }

  // Group closely stacked lines with the same original font size so multi-line titles
  // shrink harmoniously together (e.g., "Hibiscus" + "PHA Gel Wash").
  const finalScales = new Map<number, number>();
  for (let i = 0; i < nodes.length; i++) {
    const cur = nodes[i];
    let groupScale = cur.scale;
    for (let j = 0; j < nodes.length; j++) {
      const other = nodes[j];
      if (
        Math.abs(other.fontSize - cur.fontSize) <= 1 &&
        Math.abs(other.y - cur.y) <= cur.fontSize * 1.9
      ) {
        groupScale = Math.min(groupScale, other.scale);
      }
    }
    finalScales.set(cur.index, Math.max(0.5, groupScale));
  }

  let result = '';
  let lastIndex = 0;
  for (const node of nodes) {
    result += svg.slice(lastIndex, node.index);
    const scale = finalScales.get(node.index) ?? 1;
    if (scale < 0.99) {
      const nextSize = node.fontSize * scale;
      const nextAttrs = replaceFontSize(node.attrs, nextSize);
      result += `<text${nextAttrs}>${node.inner}</text>`;
    } else {
      result += node.fullMatch;
    }
    lastIndex = node.index + node.fullMatch.length;
  }
  result += svg.slice(lastIndex);
  return result;
}

export function isSvgDataUri(src: string): boolean {
  return src.startsWith('data:image/svg+xml');
}

export function isRemoteSvgUrl(src: string): boolean {
  if (!/^https?:\/\//i.test(src)) return false;
  const pathOnly = src.split('?')[0].split('#')[0].toLowerCase();
  return pathOnly.endsWith('.svg');
}

export function getFittedSvgDataUri(src: string): string {
  if (!isSvgDataUri(src)) return src;
  const cached = fittedSvgCache.get(src);
  if (cached) return cached;

  const decoded = decodeSvgDataUri(src);
  if (!decoded) return src;
  const fitted = fitSvgTextInsidePackaging(decoded);
  const encoded = fitted === decoded ? src : encodeSvgDataUri(fitted);
  fittedSvgCache.set(src, encoded);
  return encoded;
}

export async function fetchAndFitRemoteSvg(src: string): Promise<string> {
  const cached = fittedSvgCache.get(src);
  if (cached) return cached;
  try {
    const res = await fetch(src);
    if (!res.ok) return src;
    const text = await res.text();
    if (!/<svg\b/i.test(text)) return src;
    const fitted = fitSvgTextInsidePackaging(text);
    const out = fitted === text ? src : encodeSvgDataUri(fitted);
    fittedSvgCache.set(src, out);
    return out;
  } catch {
    return src;
  }
}
