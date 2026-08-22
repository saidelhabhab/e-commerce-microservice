import { Injectable, computed, signal } from '@angular/core';

export type LangCode = 'en' | 'fr';

const STORAGE_KEY = 'signal-store:lang';

/**
 * Scope note: this covers header, footer, and home-page copy only — the
 * rest of the app (catalog, cart, checkout, admin, etc.) isn't wired
 * through this yet. Wiring the whole app would mean touching every
 * feature page; this gives the language selector real, working
 * coverage for the surfaces this phase touches instead of a switch
 * that silently does nothing.
 */
const DICTIONARY: Record<LangCode, Record<string, string>> = {
  en: {
    'nav.products': 'Products',
    'nav.categories': 'Categories',
    'nav.promotions': 'Promotions',
    'nav.orders': 'Orders',
    'nav.wishlist': 'Wishlist',
    'nav.admin': 'Admin Dashboard',
    'nav.search': 'Search products…',
    'nav.signIn': 'Sign in',
    'nav.signUp': 'Create account',
    'nav.profile': 'Profile',
    'nav.dashboard': 'Dashboard',
    'nav.signOut': 'Sign out',
    'nav.notifications': 'Notifications',
    'nav.noNotifications': "You're all caught up",
    'home.heroEyebrow': 'New arrivals, weekly',
    'home.heroTitle': 'Tech that earns its shelf space.',
    'home.heroSub': 'Phones, watches, tablets and PCs — curated, in stock, shipped fast.',
    'home.heroCta': 'Shop the catalog',
    'home.heroSecondaryCta': "See today's pick",
    'home.heroProductCta': 'Shop now',
    'home.categories': 'Shop by category',
    'trust.shipping': 'Free shipping',
    'trust.shippingSub': 'On orders over 500 MAD',
    'trust.secure': 'Secure payment',
    'trust.secureSub': 'Encrypted checkout',
    'trust.returns': 'Easy returns',
    'trust.returnsSub': '30-day return window',
    'trust.support': 'Real support',
    'trust.supportSub': 'We reply within a day',
    'home.latest': 'Just landed',
    'home.bestSellers': 'Best sellers',
    'home.recommended': 'Picked for you',
    'home.bestRated': 'Top rated by customers',
    'home.flashSale': 'Flash sale',
    'home.flashSaleSub': 'Discounted stock, while it lasts.',
    'home.brands': 'Shop by brand',
    'home.brandsEyebrow': 'Trusted brands',
    'home.testimonials': 'What customers say',
    'home.testimonialsSub': 'Real feedback from real orders.',
    'home.newsletterTitle': 'Get the restock alerts',
    'home.newsletterSub': "New drops and price drops, no spam. Unsubscribe any time.",
    'home.newsletterPlaceholder': 'you@email.com',
    'home.newsletterCta': 'Subscribe',
    'home.newsletterSuccess': "You're subscribed.",
    'home.viewAll': 'View all',
    'home.emptyProducts': 'No products to show yet.',
    'home.errorProducts': "Couldn't load products — pull to refresh.",
    'footer.about': 'About',
    'footer.categories': 'Categories',
    'footer.links': 'Useful links',
    'footer.support': 'Support',
    'footer.contact': 'Contact',
    'footer.newsletter': 'Newsletter',
    'footer.copyright': 'Signal Store. Built on a Spring Boot microservices backend.',
  },
  fr: {
    'nav.products': 'Produits',
    'nav.categories': 'Catégories',
    'nav.promotions': 'Promotions',
    'nav.orders': 'Commandes',
    'nav.wishlist': 'Favoris',
    'nav.admin': 'Tableau admin',
    'nav.search': 'Rechercher un produit…',
    'nav.signIn': 'Connexion',
    'nav.signUp': 'Créer un compte',
    'nav.profile': 'Profil',
    'nav.dashboard': 'Tableau de bord',
    'nav.signOut': 'Déconnexion',
    'nav.notifications': 'Notifications',
    'nav.noNotifications': 'Rien de nouveau',
    'home.heroEyebrow': 'Nouveautés chaque semaine',
    'home.heroTitle': "De la tech qui mérite sa place.",
    'home.heroSub': 'Téléphones, montres, tablettes et PC — sélectionnés, en stock, livrés vite.',
    'home.heroCta': 'Voir le catalogue',
    'home.heroSecondaryCta': 'Voir la sélection du jour',
    'home.heroProductCta': 'Acheter',
    'home.categories': 'Par catégorie',
    'trust.shipping': 'Livraison gratuite',
    'trust.shippingSub': "Dès 500 MAD d'achat",
    'trust.secure': 'Paiement sécurisé',
    'trust.secureSub': 'Paiement chiffré',
    'trust.returns': 'Retours faciles',
    'trust.returnsSub': "30 jours pour changer d'avis",
    'trust.support': 'Support réactif',
    'trust.supportSub': 'Réponse sous 24h',
    'home.latest': 'Nouveautés',
    'home.bestSellers': 'Meilleures ventes',
    'home.recommended': 'Sélectionnés pour vous',
    'home.bestRated': 'Les mieux notés',
    'home.flashSale': 'Vente flash',
    'home.flashSaleSub': "Stock à prix réduit, jusqu'à épuisement.",
    'home.brands': 'Par marque',
    'home.brandsEyebrow': 'Marques de confiance',
    'home.testimonials': 'Ce que disent nos clients',
    'home.testimonialsSub': 'De vrais avis, de vraies commandes.',
    'home.newsletterTitle': 'Recevez les alertes de réassort',
    'home.newsletterSub': 'Nouveautés et baisses de prix, sans spam. Désabonnement à tout moment.',
    'home.newsletterPlaceholder': 'vous@email.com',
    'home.newsletterCta': "S'abonner",
    'home.newsletterSuccess': 'Vous êtes abonné(e).',
    'home.viewAll': 'Tout voir',
    'home.emptyProducts': 'Aucun produit à afficher.',
    'home.errorProducts': 'Impossible de charger les produits.',
    'footer.about': 'À propos',
    'footer.categories': 'Catégories',
    'footer.links': 'Liens utiles',
    'footer.support': 'Assistance',
    'footer.contact': 'Contact',
    'footer.newsletter': 'Newsletter',
    'footer.copyright': "Signal Store. Construit sur un backend microservices Spring Boot.",
  },
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<LangCode>(this.readInitialLang());
  readonly dict = computed(() => DICTIONARY[this.lang()]);

  setLang(lang: LangCode): void {
    this.lang.set(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }

  t(key: string): string {
    return DICTIONARY[this.lang()][key] ?? key;
  }

  private readInitialLang(): LangCode {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'en' || stored === 'fr') return stored;
    } catch {
      // ignore
    }
    return 'en';
  }
}
