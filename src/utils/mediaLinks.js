export function isInstagramUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\/(www\.)?(instagram\.com|instagr\.am)\//i.test(url.trim());
}

export function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return '';
  const match = url.trim().match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return match ? match[1] : '';
}

export function getYouTubeThumbnail(url) {
  const id = extractYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '';
}

export function resolveCardMedia(imageUrl = '', sourceUrl = '') {
  const rawImg = (imageUrl || '').trim();
  const rawSrc = (sourceUrl || '').trim();

  // If user put an Instagram link into imageUrl directly, treat it as sourceUrl
  if (isInstagramUrl(rawImg)) {
    return {
      displayImageUrl: '',
      linkUrl: rawSrc || rawImg,
      linkLabel: 'Открыть в Instagram',
    };
  }

  // If user put a YouTube link into imageUrl directly, use YouTube thumbnail + link
  const ytFromImg = getYouTubeThumbnail(rawImg);
  if (ytFromImg) {
    return {
      displayImageUrl: ytFromImg,
      linkUrl: rawSrc || rawImg,
      linkLabel: 'Смотреть на YouTube',
    };
  }

  // Normal image (uploaded data URI or external image URL) + optional source link
  let linkLabel = 'Открыть ссылку';
  if (isInstagramUrl(rawSrc)) linkLabel = 'Открыть в Instagram';
  else if (extractYouTubeId(rawSrc)) linkLabel = 'Смотреть на YouTube';

  return {
    displayImageUrl: rawImg,
    linkUrl: rawSrc,
    linkLabel,
  };
}

export function compressImageFile(file, maxWidth = 720, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Выбери файл изображения (JPG, PNG, WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Не удалось обработать изображение.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 220000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.6);
        }
        if (dataUrl.length > 240000) {
          reject(new Error('Фото слишком тяжёлое даже после сжатия. Попробуй другое изображение.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
