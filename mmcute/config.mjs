// Use the customer's Supabase project. Only put the public publishable key here.
export const projectUrl = '';
export const publishableKey = '';
export const liveCatalog = false;
export const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(projectUrl) &&
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey);
export const table = 'mmcute_products';
export const bucket = 'mmcute-product-images';
export const categories = ['สื่อแต่งห้อง','ภาษาไทย','ภาษาอังกฤษ','ภาษาจีน','วันและเดือน','สีและตัวเลข','สุขภาพและอนามัย','สื่อแจกฟรี','สูตรคูณ','เทศกาล'];
export function safePhoto(src) {
  if (typeof src !== 'string') return false;
  if (/^\/images\/catalog\/[a-zA-Z0-9-]+\.(webp|png|jpe?g)$/i.test(src)) return true;
  const prefix=projectUrl+'/storage/v1/object/public/'+bucket+'/';
  return configured && src.startsWith(prefix) && /^[a-z0-9-]+\.(webp|png|jpe?g)$/i.test(src.slice(prefix.length));
}
export const categoryTable='mmcute_categories';
export const bannerTable='mmcute_banners';
export function bannerUrl(name) {
  return configured && typeof name==='string' && /^[a-f0-9-]{36}\.(webp|png|jpg)$/.test(name)
    ? projectUrl+'/storage/v1/object/public/'+bucket+'/'+name : '';
}

export const scanEnabled = false; // Enable on Preview only after owner approval and server configuration.

export const assistantsEnabled = false; // Turn on only after verifying the owner, permissions, and invitation email delivery.
