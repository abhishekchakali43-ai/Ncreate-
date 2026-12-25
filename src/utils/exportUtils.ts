import type { GeneratedContentPackage } from '../db/schema.ts';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function safeSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48) || 'ncreate-package'
  );
}

export function formatPackageAsText(pkg: GeneratedContentPackage): string {
  const lines: string[] = [
    `NCREATE CONTENT PACKAGE`,
    `Title: ${pkg.projectTitle}`,
    `Language: ${pkg.language} | Duration: ${pkg.durationSeconds}s | Est. Narration: ${pkg.estimatedNarrationSeconds}s (~${pkg.estimatedWordCount} words)`,
    ``,
    `SUMMARY`,
    pkg.summary,
    ``,
    `HOOKS (${pkg.hooks.length})`,
    ...pkg.hooks.map((h) => `${h.id}. [${h.type}] ${h.text}\n   Delivery: ${h.delivery}\n   Note: ${h.reason}`),
    ``,
    `SCRIPT`,
    pkg.script.fullScript,
    ``,
    `VOICE-OVER NARRATION`,
    pkg.voiceOver.cleanText,
    `Delivery: ${pkg.voiceOver.deliveryNotes}`,
    `Pauses: ${pkg.voiceOver.pauseMarkers}`,
    `Speed: ${pkg.voiceOver.speakingSpeed}`,
    ``,
    `SCENES`,
    ...pkg.scenes.map(
      (s) =>
        `Scene ${s.sceneNumber} (${s.startSeconds}s-${s.endSeconds}s)\nVisual: ${s.visualDescription}\nPrompt: ${s.generationPrompt}\nCamera: ${s.cameraMovement}\nVO: ${s.voiceOver}\nOn-Screen: ${s.onScreenText}\nSFX: ${s.soundEffects}\nTransition: ${s.transition}\n`,
    ),
    `YOUTUBE TITLES`,
    ...pkg.seo.titles.map((t, i) => `${i + 1}. ${t}`),
    ``,
    `SHORT DESCRIPTION`,
    pkg.seo.shortDescription,
    ``,
    `LONG DESCRIPTION`,
    pkg.seo.longDescription,
    ``,
    `INSTAGRAM CAPTIONS`,
    ...pkg.seo.instagramCaptions.map((c, i) => `${i + 1}. ${c}`),
    ``,
    `HASHTAGS`,
    pkg.seo.hashtags.join(' '),
    ``,
    `KEYWORDS`,
    pkg.seo.keywords.join(', '),
    ``,
    `THUMBNAIL TEXT IDEAS`,
    ...pkg.thumbnail.map((t, i) => `${i + 1}. ${t.mainText} — ${t.secondaryText} (${t.layout})`),
    ``,
    `EDITORIAL RETENTION RECOMMENDATIONS (not measured analytics)`,
    `Opening: ${pkg.retention.openingStrategy}`,
    `Pacing: ${pkg.retention.pacing}`,
    `Curiosity: ${pkg.retention.curiosityStrategy}`,
    `Payoff: ${pkg.retention.payoffStrategy}`,
    `CTA: ${pkg.retention.ctaPlacement}`,
  ];
  return lines.join('\n');
}

export function formatPackageAsMarkdown(pkg: GeneratedContentPackage): string {
  return `# ${pkg.projectTitle}

**Language:** ${pkg.language} · **Duration:** ${pkg.durationSeconds}s · **Est. Narration:** ${pkg.estimatedNarrationSeconds}s (~${pkg.estimatedWordCount} words)

## Summary
${pkg.summary}

## Hooks
${pkg.hooks.map((h) => `- **${h.id}. ${h.type}:** ${h.text}\n  - *Delivery:* ${h.delivery}`).join('\n')}

## Script
${pkg.script.fullScript}

## Voice-Over
${pkg.voiceOver.cleanText}

- **Delivery notes:** ${pkg.voiceOver.deliveryNotes}
- **Pauses:** ${pkg.voiceOver.pauseMarkers}
- **Speaking speed:** ${pkg.voiceOver.speakingSpeed}

## Scene Breakdown
| Scene | Time | Visual | Prompt | Camera | On-Screen Text |
| :--- | :--- | :--- | :--- | :--- | :--- |
${pkg.scenes
  .map(
    (s) =>
      `| ${s.sceneNumber} | ${s.startSeconds}–${s.endSeconds}s | ${s.visualDescription.replace(/\|/g, '/')} | ${s.generationPrompt.replace(/\|/g, '/')} | ${s.cameraMovement.replace(/\|/g, '/')} | ${s.onScreenText.replace(/\|/g, '/')} |`,
  )
  .join('\n')}

## Titles & SEO
### YouTube Shorts Titles
${pkg.seo.titles.map((t) => `- ${t}`).join('\n')}

### Description
${pkg.seo.longDescription}

### Hashtags
${pkg.seo.hashtags.join(' ')}

### Keywords
${pkg.seo.keywords.join(', ')}

## Editorial Retention Recommendations
> AI editorial recommendations, not measured audience retention.

- **Opening:** ${pkg.retention.openingStrategy}
- **Pacing:** ${pkg.retention.pacing}
- **Curiosity:** ${pkg.retention.curiosityStrategy}
- **Payoff:** ${pkg.retention.payoffStrategy}
`;
}

export function formatScenesAsCsv(pkg: GeneratedContentPackage): string {
  const esc = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'Scene',
    'Start (s)',
    'End (s)',
    'Visual Description',
    'AI Generation Prompt',
    'Camera Movement',
    'Voice-Over',
    'On-Screen Text',
    'Sound Effects',
    'Transition',
  ];
  const rows = pkg.scenes.map((s) =>
    [
      s.sceneNumber,
      s.startSeconds,
      s.endSeconds,
      s.visualDescription,
      s.generationPrompt,
      s.cameraMovement,
      s.voiceOver,
      s.onScreenText,
      s.soundEffects,
      s.transition,
    ]
      .map(esc)
      .join(','),
  );
  return [headers.map(esc).join(','), ...rows].join('\n');
}

export function exportThumbnailPng(options: {
  mainText: string;
  secondaryText: string;
  bgColor: string;
  textColor: string;
  fontSize: number;
  position: 'top' | 'center' | 'bottom';
  filename: string;
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
  grad.addColorStop(0, options.bgColor);
  grad.addColorStop(1, '#08080D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle accent glow
  const radial = ctx.createRadialGradient(540, 620, 60, 540, 620, 680);
  radial.addColorStop(0, 'rgba(139, 92, 246, 0.28)');
  radial.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 1080, 1920);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const scaledSize = Math.round(options.fontSize * 3);
  ctx.font = `700 ${scaledSize}px "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = options.textColor;

  const yBase = options.position === 'top' ? 520 : options.position === 'center' ? 920 : 1380;

  // Word wrap main text
  const words = options.mainText.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > 900 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineHeight = scaledSize * 1.28;
  lines.forEach((line, idx) => {
    const y = yBase + (idx - (lines.length - 1) / 2) * lineHeight;
    ctx.fillText(line, 540, y);
  });

  if (options.secondaryText.trim()) {
    ctx.font = `500 44px "Noto Sans Telugu", "DM Sans", sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(options.secondaryText.trim(), 540, yBase + (lines.length * lineHeight) / 2 + 76);
  }

  const link = document.createElement('a');
  link.download = `${safeSlug(options.filename)}-thumbnail.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
