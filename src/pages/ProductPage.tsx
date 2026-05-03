import { useParams } from 'react-router-dom';
import { products } from '../lib/products';
import { productsList } from '../data';
import { AnnouncementBar } from '../components/AnnouncementBar';
import { TrustStrip } from '../components/TrustStrip';
import { HeroSection } from '../components/HeroSection';
import { PainSolutionSection } from '../components/PainSolutionSection';
import { IngredientsSection } from '../components/IngredientsSection';
import { AuthoritySection } from '../components/AuthoritySection';
import { TimelineSection } from '../components/TimelineSection';
import { TestimonialsSection } from '../components/TestimonialsSection';
import { ComparisonSection } from '../components/ComparisonSection';
import { GuaranteeSection } from '../components/GuaranteeSection';
import { FAQSection } from '../components/FAQSection';
import { CrossSellSection } from '../components/CrossSellSection';
import { StickyProductCTA } from '../components/StickyProductCTA';
import { GenericProductView } from '../components/GenericProductView';

export function ProductPage() {
  const { slug } = useParams();
  
  // Cherche dans les produits avancés (lib/products.ts)
  const advancedProduct = products.find(p => p.slug === slug || p.id === slug);
  
  if (advancedProduct) {
    return (
      <>
        <AnnouncementBar />
        <TrustStrip />
        <HeroSection product={advancedProduct} />
        <PainSolutionSection product={advancedProduct} />
        <IngredientsSection product={advancedProduct} />
        <AuthoritySection product={advancedProduct} />
        <TimelineSection product={advancedProduct} />
        <TestimonialsSection product={advancedProduct} />
        <ComparisonSection product={advancedProduct} />
        <GuaranteeSection />
        <FAQSection product={advancedProduct} />
        {advancedProduct.crossSells && advancedProduct.crossSells.length > 0 && (
          <CrossSellSection product={advancedProduct} />
        )}
        <StickyProductCTA product={advancedProduct} />
      </>
    );
  }

  // Cherche dans les produits basiques (data.ts)
  const basicProduct = productsList.find(p => p.id === slug);
  
  if (basicProduct) {
    return (
      <>
        <AnnouncementBar />
        <TrustStrip />
        <GenericProductView product={basicProduct} />
        <GuaranteeSection />
      </>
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
