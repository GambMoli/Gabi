const flowerLayer = document.querySelector(".flowers-layer");
const openPhotoBtn = document.getElementById("openPhotoBtn");
const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const photoPlaceholder = document.getElementById("photoPlaceholder");
const photoFrame = document.getElementById("photoFrame");
const downloadWallpaperBtn = document.getElementById("downloadWallpaperBtn");

const flowerIcons = [
  "\u{1F338}",
  "\u{1F33A}",
  "\u{1F337}",
  "\u{1F4AE}",
  "\u{1FAB7}",
  "\u{1F33C}",
];
const flowerCount = window.innerWidth < 768 ? 18 : 26;

if (flowerLayer) {
  for (let i = 0; i < flowerCount; i += 1) {
    const flower = document.createElement("span");
    const drift = Math.round(Math.random() * 180 - 90);
    const duration = (Math.random() * 9 + 9).toFixed(2);
    const delay = (Math.random() * -18).toFixed(2);
    const left = (Math.random() * 100).toFixed(2);
    const size = (Math.random() * 1.4 + 1).toFixed(2);
    const opacity = (Math.random() * 0.35 + 0.5).toFixed(2);

    flower.className = "flower";
    flower.textContent = flowerIcons[Math.floor(Math.random() * flowerIcons.length)];
    flower.style.left = `${left}%`;
    flower.style.fontSize = `${size}rem`;
    flower.style.opacity = opacity;
    flower.style.setProperty("--drift", `${drift}px`);
    flower.style.animationDuration = `${duration}s`;
    flower.style.animationDelay = `${delay}s`;

    flowerLayer.appendChild(flower);
  }
}

let currentImageUrl = "";
let loadedPhoto = null;

if (downloadWallpaperBtn) {
  downloadWallpaperBtn.disabled = true;
}

function loadImage(source) {
  const image = new Image();

  return new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo cargar la imagen."));
    image.src = source;
  });
}

function roundedRectPath(context, x, y, width, height, radius) {
  const limit = Math.min(radius, width / 2, height / 2);

  context.beginPath();
  context.moveTo(x + limit, y);
  context.arcTo(x + width, y, x + width, y + height, limit);
  context.arcTo(x + width, y + height, x, y + height, limit);
  context.arcTo(x, y + height, x, y, limit);
  context.arcTo(x, y, x + width, y, limit);
  context.closePath();
}

function drawCoverImage(context, image, x, y, width, height) {
  const frameRatio = width / height;
  const imageRatio = image.width / image.height;
  let drawWidth = width;
  let drawHeight = height;
  let offsetX = 0;
  let offsetY = 0;

  if (imageRatio > frameRatio) {
    drawWidth = height * imageRatio;
    offsetX = (drawWidth - width) / 2;
  } else {
    drawHeight = width / imageRatio;
    offsetY = (drawHeight - height) / 2;
  }

  context.drawImage(
    image,
    x - offsetX,
    y - offsetY,
    drawWidth,
    drawHeight,
  );
}

function drawFlower(context, x, y, size, rotation, petalColor, centerColor, alpha) {
  context.save();
  context.translate(x, y);
  context.globalAlpha = alpha;

  for (let i = 0; i < 6; i += 1) {
    const angle = rotation + i * (Math.PI / 3);
    const petalX = Math.cos(angle) * size * 0.75;
    const petalY = Math.sin(angle) * size * 0.75;
    context.beginPath();
    context.arc(petalX, petalY, size * 0.42, 0, Math.PI * 2);
    context.fillStyle = petalColor;
    context.fill();
  }

  context.beginPath();
  context.arc(0, 0, size * 0.35, 0, Math.PI * 2);
  context.fillStyle = centerColor;
  context.fill();
  context.restore();
}

function drawWrappedText(context, text, x, startY, maxWidth, lineHeight) {
  const words = text.split(" ");
  const lines = [];
  let line = "";

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const { width } = context.measureText(testLine);

    if (width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = testLine;
    }
  }

  if (line) {
    lines.push(line);
  }

  lines.forEach((currentLine, index) => {
    context.fillText(currentLine, x, startY + lineHeight * index);
  });
}

function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(",");
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mimeType = mimeMatch ? mimeMatch[1] : "image/png";
  const binaryString = atob(parts[1]);
  const length = binaryString.length;
  const bytes = new Uint8Array(length);

  for (let i = 0; i < length; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return new Blob([bytes], { type: mimeType });
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== "function") {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        resolve(dataUrlToBlob(dataUrl));
      } catch (error) {
        reject(new Error("No se pudo generar la imagen final."));
      }
      return;
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("No se pudo generar la imagen final."));
        return;
      }

      resolve(blob);
    }, "image/png");
  });
}

function isLikelyIOS() {
  const userAgent = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function triggerBlobDownload(blob, filename) {
  if (!("download" in HTMLAnchorElement.prototype)) {
    openBlobForManualSave(blob);
    return false;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 2000);

  return true;
}

function openBlobForManualSave(blob) {
  const url = URL.createObjectURL(blob);
  const openedTab = window.open(url, "_blank");

  if (!openedTab) {
    window.location.href = url;
  }

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60000);
}

async function downloadWallpaper() {
  if (!loadedPhoto) {
    alert("Primero sube una foto para crear el fondo.");
    return;
  }

  if (!downloadWallpaperBtn) {
    return;
  }

  const originalLabel = downloadWallpaperBtn.textContent || "Descargar fondo para telefono";
  downloadWallpaperBtn.disabled = true;
  downloadWallpaperBtn.textContent = "Generando fondo...";

  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const width = 1440;
    const height = 2560;

    if (!context) {
      throw new Error("No se pudo crear el lienzo.");
    }

    canvas.width = width;
    canvas.height = height;

    const baseGradient = context.createLinearGradient(0, 0, width, height);
    baseGradient.addColorStop(0, "#fff1f5");
    baseGradient.addColorStop(0.5, "#ffe3ee");
    baseGradient.addColorStop(1, "#ffd6e7");
    context.fillStyle = baseGradient;
    context.fillRect(0, 0, width, height);

    const topGlow = context.createRadialGradient(
      width * 0.15,
      height * 0.13,
      width * 0.05,
      width * 0.15,
      height * 0.13,
      width * 0.6,
    );
    topGlow.addColorStop(0, "rgba(255, 239, 210, 0.95)");
    topGlow.addColorStop(1, "rgba(255, 239, 210, 0)");
    context.fillStyle = topGlow;
    context.fillRect(0, 0, width, height);

    const rightGlow = context.createRadialGradient(
      width * 0.88,
      height * 0.17,
      width * 0.04,
      width * 0.88,
      height * 0.17,
      width * 0.52,
    );
    rightGlow.addColorStop(0, "rgba(255, 208, 232, 0.95)");
    rightGlow.addColorStop(1, "rgba(255, 208, 232, 0)");
    context.fillStyle = rightGlow;
    context.fillRect(0, 0, width, height);

    for (let i = 0; i < 24; i += 1) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const size = Math.random() * 28 + 16;
      const rotation = Math.random() * Math.PI * 2;
      const alpha = Math.random() * 0.3 + 0.2;
      const petalPalette = ["#f8b9cd", "#f7a8c3", "#ef8eb1", "#fbc9da"];
      const petalColor = petalPalette[Math.floor(Math.random() * petalPalette.length)];

      drawFlower(context, x, y, size, rotation, petalColor, "#ffe8a8", alpha);
    }

    context.fillStyle = "#6f224a";
    context.font = "700 114px Georgia, serif";
    context.textAlign = "center";
    context.fillText("Feliz Dia de la Mujer", width / 2, 300);

    context.fillStyle = "#70264c";
    context.font = "600 54px 'Trebuchet MS', 'Segoe UI', sans-serif";
    drawWrappedText(
      context,
      "Te amo muchisimo, eres lo mejor que me ha pasado.",
      width / 2,
      420,
      width - 260,
      68,
    );

    const photoX = 170;
    const photoY = 640;
    const photoWidth = width - 340;
    const photoHeight = 1380;
    const radius = 78;

    context.save();
    context.shadowColor = "rgba(100, 25, 56, 0.28)";
    context.shadowBlur = 42;
    context.shadowOffsetY = 18;
    context.fillStyle = "rgba(255, 255, 255, 0.93)";
    roundedRectPath(context, photoX, photoY, photoWidth, photoHeight, radius);
    context.fill();
    context.restore();

    context.save();
    roundedRectPath(context, photoX + 22, photoY + 22, photoWidth - 44, photoHeight - 44, 58);
    context.clip();
    drawCoverImage(
      context,
      loadedPhoto,
      photoX + 22,
      photoY + 22,
      photoWidth - 44,
      photoHeight - 44,
    );
    context.restore();

    context.strokeStyle = "rgba(146, 52, 95, 0.6)";
    context.lineWidth = 4;
    roundedRectPath(context, photoX + 22, photoY + 22, photoWidth - 44, photoHeight - 44, 58);
    context.stroke();

    context.fillStyle = "rgba(255, 251, 253, 0.85)";
    roundedRectPath(context, 150, 2130, width - 300, 260, 52);
    context.fill();

    context.fillStyle = "#70244c";
    context.font = "700 62px Georgia, serif";
    context.fillText("Mi gran mujer", width / 2, 2245);
    context.font = "600 42px 'Trebuchet MS', 'Segoe UI', sans-serif";
    context.fillText("Con todo mi amor para ti", width / 2, 2322);

    const blob = await canvasToBlob(canvas);
    const filename = "fondo-dia-de-la-mujer.png";

    if (isLikelyIOS()) {
      openBlobForManualSave(blob);
      alert("Se abrio la imagen. Manten presionada y toca 'Guardar en Fotos'.");
    } else {
      const startedDownload = triggerBlobDownload(blob, filename);
      if (!startedDownload) {
        alert("Se abrio la imagen. Manten presionada y guardala.");
      }
    }
  } catch (error) {
    alert("No se pudo crear el fondo. Intenta con otra foto.");
  } finally {
    downloadWallpaperBtn.textContent = originalLabel;
    downloadWallpaperBtn.disabled = !loadedPhoto;
  }
}

if (openPhotoBtn && photoInput) {
  openPhotoBtn.addEventListener("click", () => {
    photoInput.click();
  });
}

if (photoInput && photoPreview && photoPlaceholder && photoFrame) {
  photoInput.addEventListener("change", async () => {
    const fileList = photoInput.files;
    const file = fileList && fileList.length > 0 ? fileList[0] : null;

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("Por favor elige un archivo de imagen.");
      photoInput.value = "";
      return;
    }

    loadedPhoto = null;

    if (currentImageUrl) {
      URL.revokeObjectURL(currentImageUrl);
    }

    currentImageUrl = URL.createObjectURL(file);

    try {
      loadedPhoto = await loadImage(currentImageUrl);
    } catch (error) {
      alert("La foto no se pudo abrir. Intenta con otra imagen.");
      URL.revokeObjectURL(currentImageUrl);
      currentImageUrl = "";
      photoInput.value = "";
      photoPreview.hidden = true;
      photoPlaceholder.hidden = false;
      photoFrame.classList.remove("has-image");
      if (downloadWallpaperBtn) {
        downloadWallpaperBtn.disabled = true;
      }
      return;
    }

    photoPreview.src = currentImageUrl;
    photoPreview.hidden = false;
    photoPlaceholder.hidden = true;
    photoFrame.classList.add("has-image");
    if (downloadWallpaperBtn) {
      downloadWallpaperBtn.disabled = false;
    }
  });
}

if (downloadWallpaperBtn) {
  downloadWallpaperBtn.addEventListener("click", downloadWallpaper);
}
