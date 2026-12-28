import type { User } from '../types';

/** Actual profile photo for the signed-in user: server copy first, then the
 *  copy saved on this device at upload time (covers photos uploaded before
 *  the server accepted them). */
export function getUserAvatarSrc(user?: User | null): string | null {
  if (!user) return null;
  const server = (user as any).professionalProfile?.avatarUrl;
  if (typeof server === 'string' && server.trim()) return server;
  try {
    const local = localStorage.getItem(`vaziro_avatar_${user.id}`);
    if (local && local.trim()) return local;
  } catch { /* storage unavailable */ }
  return null;
}

/** Center-crop + resize an image source to a small square JPEG data URL
 *  (~256px) so it can be stored on the server and loads fast everywhere. */
export async function resizeAvatarSource(src: string, size = 256): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not read this photo. Please try another JPG or PNG.'));
    el.src = src;
  });
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process this photo on this device.');
  ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function resizeAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read this photo. Please try again.'));
    reader.readAsDataURL(file);
  });
  return resizeAvatarSource(dataUrl);
}
