/**
 * Canvas renderer for tamper annotations
 * Used for advanced overlay rendering on document previews
 */

export function renderAnnotationsOnCanvas(canvas, imageUrl, annotations) {
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.crossOrigin = 'anonymous';

  return new Promise((resolve) => {
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);

      // Draw tamper boxes
      annotations.forEach(a => {
        if (!a.coordinates) return;
        const { x, y, width, height } = a.coordinates;

        // Red box with glow
        ctx.shadowColor = 'rgba(239, 68, 68, 0.6)';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);

        // Semi-transparent fill
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
        ctx.fillRect(x, y, width, height);

        // Label
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillStyle = '#ef4444';
        const label = a.severity || 'ALERT';
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
        ctx.fillRect(x, y - 16, tw + 8, 16);
        ctx.fillStyle = '#fff';
        ctx.fillText(label, x + 4, y - 4);
      });

      resolve(canvas);
    };
    img.src = imageUrl;
  });
}
