import { useParams } from 'react-router-dom';
import { products } from '../lib/products';
import { productsList } from '../data';
import { ProductTemplate } from '../components/ProductTemplate';

export function ProductPage() {
  const { slug } = useParams();
  
  // Cherche dans les produits avancés (lib/products.ts)
  const advancedProduct = products.find(p => p.slug === slug || p.id === slug);
  
  if (advancedProduct) {
    return (
      <div className="pt-2 pb-8 px-2 sm:px-4">
        <ProductTemplate product={advancedProduct} />
      </div>
    );
  }

  // Cherche dans les produits basiques (data.ts)
  const basicProduct = productsList.find(p => p.id === slug);
  
  if (basicProduct) {
    return (
      <div className="pt-2 pb-8 px-2 sm:px-4">
        <ProductTemplate product={basicProduct as any} />
      </div>
    );
  }

  // Fallback si rien n'est trouvé
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-3xl font-extrabold text-foreground mb-4">Produit introuvable</h1>
      <p className="text-muted mb-8">Le produit que vous cherchez n'existe pas ou n'est plus disponible.</p>
      <a href="/collections" className="bg-primary text-white font-bold py-3 px-8 rounded-xl">Retour à la boutique</a>
    </div>
  );
}
