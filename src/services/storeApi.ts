import axios from 'axios';
import { Garment, StoreProduct } from '../types/dressing';

export async function fetchStoreCatalog(): Promise<StoreProduct[]> {
  const categories = ["women's clothing", "men's clothing", 'jewelery'];
  try {
    const responses = await Promise.all(
      categories.map((cat) =>
        axios
          .get<StoreProduct[]>(
            `https://fakestoreapi.com/products/category/${encodeURIComponent(cat)}`,
            { timeout: 8000 }
          )
          .then((r) => (Array.isArray(r.data) ? r.data : []))
      )
    );
    return responses.flat();
  } catch {
    return [
      {
        id: 901,
        title: 'Bottines cuir lisse imperméables taupe',
        price: 129,
        description: 'Cuir lisse traité contre la pluie, silhouette minimaliste.',
        category: "women's clothing",
        image: ''
      },
      {
        id: 902,
        title: 'Écharpe en cachemire beige sable',
        price: 75,
        description: 'Accessoire chaud et doux pour les journées sous 12°C.',
        category: 'jewelery',
        image: ''
      }
    ];
  }
}

export function filterNonDuplicateRecommendations(
  products: StoreProduct[],
  wardrobe: Garment[]
): Array<StoreProduct & { gapReason: string }> {
  const hasWaterproofShoes = wardrobe.some((g) => g.category === 'Chaussures' && g.waterproof);
  const hasAccessories = wardrobe.some((g) => g.category === 'Accessoires');
  const hasWarmCoat = wardrobe.some((g) => g.category === 'Manteaux' && g.warmthLevel === 3);
  const existingKeywords = wardrobe.map((g) => g.name.toLowerCase());

  return products
    .filter((p) => {
      const title = p.title.toLowerCase();
      const isDuplicate = existingKeywords.some((k) =>
        k.split(' ').some((word) => word.length > 4 && title.includes(word))
      );
      return !isDuplicate;
    })
    .slice(0, 6)
    .map((p) => {
      let gapReason = 'Complète vos looks existants sans doublon dans votre dressing.';
      if (p.category === 'jewelery' && !hasAccessories) {
        gapReason = 'Vous avez peu d’accessoires : cette pièce rehausse vos tenues minimalistes.';
      } else if (!hasWaterproofShoes && p.title.toLowerCase().includes('jacket')) {
        gapReason = 'Renforce votre garde-robe mi-saison / pluie.';
      } else if (!hasWarmCoat) {
        gapReason = 'Apporte une couche supplémentaire pour les journées sous 12°C.';
      }
      return { ...p, gapReason };
    });
}
