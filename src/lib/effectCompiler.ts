import type { CssEffect, Layer } from "../types/studio";

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_");
}

interface TopBlock {
  header: string;
  body: string;
}

function parseTopLevelBlocks(css: string): TopBlock[] {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const blocks: TopBlock[] = [];
  let i = 0;
  const len = cleaned.length;

  while (i < len) {
    while (i < len && /\s/.test(cleaned[i])) i++;
    if (i >= len) break;

    const openBrace = cleaned.indexOf("{", i);
    if (openBrace === -1) break;

    const header = cleaned.slice(i, openBrace).trim();
    let depth = 1;
    let j = openBrace + 1;

    while (j < len && depth > 0) {
      if (cleaned[j] === "{") depth++;
      else if (cleaned[j] === "}") depth--;
      j++;
    }

    const body = cleaned.slice(openBrace + 1, j - 1).trim();
    if (header) {
      blocks.push({ header, body });
    }
    i = j;
  }

  return blocks;
}

function splitDeclarations(body: string): string[] {
  const decls: string[] = [];
  let current = "";
  let parenDepth = 0;
  let quote: string | null = null;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      current += ch;
      if (ch === quote && body[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "(") parenDepth++;
    else if (ch === ")" && parenDepth > 0) parenDepth--;

    if (ch === ";" && parenDepth === 0) {
      const trimmed = current.trim();
      if (trimmed) decls.push(trimmed);
      current = "";
    } else {
      current += ch;
    }
  }

  const tail = current.trim();
  if (tail) decls.push(tail);
  return decls;
}

function renameKeyframeRefs(
  value: string,
  renames: Map<string, string>
): string {
  let out = value;
  for (const [oldName, newName] of renames.entries()) {
    const escaped = oldName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[\\s,])${escaped}(?=$|[\\s,])`, "g");
    out = out.replace(re, `$1${newName}`);
  }
  return out;
}

/**
 * Compiles one or more CssEffect definitions for a single layer without CSS/keyframe collisions.
 * - Replaces `.target` with `#layer-${layerId}`
 * - Renames `@keyframes <name>` to `@keyframes <name>-${layerId}-${effect.id}`
 * - Merges multiple `animation` declarations on `#layer-${layerId}` into a single comma-separated `animation` rule
 */
export function compileLayerEffects(
  layerId: string,
  effects: CssEffect[]
): string {
  if (!effects || effects.length === 0) return "";

  const safeLayer = sanitizeId(layerId);
  const targetSelector = `#layer-${layerId}`;
  const outChunks: string[] = [];
  const combinedAnimations: string[] = [];

  for (const effect of effects) {
    if (!effect?.css_code) continue;
    const safeEffect = sanitizeId(effect.id);
    const suffix = `${safeLayer}-${safeEffect}`;
    const blocks = parseTopLevelBlocks(effect.css_code);

    const keyframeRenames = new Map<string, string>();
    for (const block of blocks) {
      const kfMatch = block.header.match(
        /^@(?:-webkit-)?keyframes\s+([a-zA-Z0-9_-]+)/i
      );
      if (kfMatch) {
        const oldName = kfMatch[1];
        keyframeRenames.set(oldName, `${oldName}-${suffix}`);
      }
    }

    for (const block of blocks) {
      const kfMatch = block.header.match(
        /^(@(?:-webkit-)?keyframes\s+)([a-zA-Z0-9_-]+)([\s\S]*)$/i
      );
      if (kfMatch) {
        const newName = keyframeRenames.get(kfMatch[2]) ?? `${kfMatch[2]}-${suffix}`;
        outChunks.push(`${kfMatch[1]}${newName} {\n${block.body}\n}`);
        continue;
      }

      const replacedSelector = block.header.replace(
        /\.target(?![a-zA-Z0-9_-])/g,
        targetSelector
      );

      const isDirectLayerRule = replacedSelector
        .split(",")
        .map((s) => s.trim())
        .some((s) => s === targetSelector);

      const decls = splitDeclarations(block.body);
      const keptDecls: string[] = [];

      let splitAnimName = "";
      let splitAnimDur = "";
      let splitAnimTiming = "";
      let splitAnimDelay = "";
      let splitAnimIter = "";
      let splitAnimDir = "";
      let splitAnimFill = "";

      for (const decl of decls) {
        const colonIdx = decl.indexOf(":");
        if (colonIdx === -1) continue;
        const prop = decl.slice(0, colonIdx).trim().toLowerCase();
        const val = decl.slice(colonIdx + 1).trim();

        if (prop === "animation") {
          const renamedVal = renameKeyframeRefs(val, keyframeRenames);
          if (isDirectLayerRule) {
            combinedAnimations.push(renamedVal);
          } else {
            keptDecls.push(`animation: ${renamedVal}`);
          }
        } else if (prop === "animation-name" && isDirectLayerRule) {
          splitAnimName = renameKeyframeRefs(val, keyframeRenames);
        } else if (prop === "animation-duration" && isDirectLayerRule) {
          splitAnimDur = val;
        } else if (prop === "animation-timing-function" && isDirectLayerRule) {
          splitAnimTiming = val;
        } else if (prop === "animation-delay" && isDirectLayerRule) {
          splitAnimDelay = val;
        } else if (prop === "animation-iteration-count" && isDirectLayerRule) {
          splitAnimIter = val;
        } else if (prop === "animation-direction" && isDirectLayerRule) {
          splitAnimDir = val;
        } else if (prop === "animation-fill-mode" && isDirectLayerRule) {
          splitAnimFill = val;
        } else {
          keptDecls.push(`${prop}: ${val}`);
        }
      }

      if (isDirectLayerRule && splitAnimName) {
        const parts = [
          splitAnimName,
          splitAnimDur || "1s",
          splitAnimTiming || "ease",
          splitAnimDelay || "0s",
          splitAnimIter || "1",
          splitAnimDir || "normal",
          splitAnimFill || "none",
        ];
        combinedAnimations.push(parts.join(" "));
      }

      if (keptDecls.length > 0) {
        outChunks.push(
          `${replacedSelector} {\n  ${keptDecls.join(";\n  ")};\n}`
        );
      }
    }
  }

  if (combinedAnimations.length > 0) {
    outChunks.push(
      `${targetSelector} {\n  animation: ${combinedAnimations.join(", ")};\n}`
    );
  }

  return outChunks.join("\n");
}

export function parseAppliedEffectIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function compileSceneEffects(
  layers: Layer[],
  allEffects: CssEffect[]
): string {
  const effectById = new Map(allEffects.map((e) => [e.id, e]));
  const chunks: string[] = [];

  for (const layer of layers) {
    if (!layer.visible) continue;
    const ids = parseAppliedEffectIds(layer.applied_effect_ids_json);
    if (ids.length === 0) continue;
    const activeEffects = ids
      .map((id) => effectById.get(id))
      .filter((e): e is CssEffect => Boolean(e));
    if (activeEffects.length === 0) continue;
    const compiled = compileLayerEffects(layer.id, activeEffects);
    if (compiled) chunks.push(compiled);
  }

  return chunks.join("\n");
}
