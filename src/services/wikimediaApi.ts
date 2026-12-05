import axios from 'axios';

/**
 * Récupère une photo de la ville choisie via l'API Wikimedia (REST Summary / Commons).
 */
export async function fetchCityPhoto(cityName: string): Promise<string | null> {
  const cleanCity = cityName.replace(/\s*\([A-Z]{2}\)\s*$/, '').trim();
  if (!cleanCity) return null;

  try {
    const res = await axios.get(
      `https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanCity)}`,
      { timeout: 8000 }
    );
    const imageUrl: string | undefined =
      res.data?.originalimage?.source ?? res.data?.thumbnail?.source;
    if (imageUrl) return imageUrl;

    // Repli sur Wikimedia Commons si la page résumé n'a pas d'image
    const commonsRes = await axios.get('https://commons.wikimedia.org/w/api.php', {
      params: {
        action: 'query',
        generator: 'search',
        gsrsearch: `${cleanCity} skyline`,
        gsrnamespace: 6,
        gsrlimit: 1,
        prop: 'imageinfo',
        iiprop: 'url',
        format: 'json',
        origin: '*'
      },
      timeout: 8000
    });
    const pages = commonsRes.data?.query?.pages;
    if (pages) {
      const firstKey = Object.keys(pages)[0];
      const commonsUrl = pages[firstKey]?.imageinfo?.[0]?.url;
      if (commonsUrl) return commonsUrl;
    }
    return null;
  } catch {
    return null;
  }
}
