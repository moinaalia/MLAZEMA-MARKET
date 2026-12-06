"use client";

import { useEffect, useState } from "react";

type Language = "fr" | "sh";
type Category = { id: string; nameFr: string; nameSh: string; slug: string };
type DeliveryZone = { id: string; island: string; locality: string; feeKmf: number };
type Product = {
  id: string;
  nameFr: string;
  nameSh: string;
  descriptionFr: string;
  descriptionSh: string;
  priceKmf: number | null;
  basePriceKmf: number | null;
  promotionPriceKmf: number | null;
  stock: number;
  imageUrl: string | null;
  category: Category;
};
type CatalogData = {
  products: Product[];
  categories: Category[];
  deliveryZones: DeliveryZone[];
  settings: { heroTitleFr: string; heroTitleSh: string; heroSubtitleFr: string; heroSubtitleSh: string; deliveryInfoFr: string; deliveryInfoSh: string; whatsappNumber: string };
};

const text = {
  fr: {
    market: "Le marché", search: "Rechercher", placeholder: "Produit ou catégorie", all: "Tout voir", promos: "Promotions",
    add: "Ajouter au panier", adding: "Ajout…", available: "Disponible", empty: "Aucun produit n’est disponible pour le moment. Revenez prochainement.",
    noResults: "Aucun produit ne correspond à cette recherche.", noCategories: "Les catégories seront disponibles prochainement.",
    photo: "Photo à venir", delivery: "Livraison à Grande Comore", loading: "Chargement de la boutique…", error: "Impossible de charger la boutique. Réessayez plus tard.",
  },
  sh: {
    market: "Soko", search: "Tafuta", placeholder: "Bidhaa ao jamii", all: "Zote", promos: "Ofa",
    add: "Weka kwenye kikapu", adding: "Inaongezwa…", available: "Iko", empty: "Hakuna bidhaa kwa sasa.",
    noResults: "Hakuna bidhaa iliyoonekana.", noCategories: "Jamii zitapatikana baadaye.",
    photo: "Picha itakuja", delivery: "Ufikishaji Grande Comore", loading: "Duka linafunguka…", error: "Duka halifunguki. Jaribu tena baadaye.",
  },
};

const money = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} KMF`;

export default function Catalog() {
  const [data, setData] = useState<CatalogData>({
    products: [],
    categories: [],
    deliveryZones: [],
    settings: { heroTitleFr: "", heroTitleSh: "", heroSubtitleFr: "", heroSubtitleSh: "", deliveryInfoFr: "", deliveryInfoSh: "", whatsappNumber: "2694626213" },
  });
  const [language, setLanguage] = useState<Language>("fr");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [promotionsOnly, setPromotionsOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState("");
  const [addingId, setAddingId] = useState("");
  const [visitCount, setVisitCount] = useState<number | null>(null);
  const [todayVisitCount, setTodayVisitCount] = useState<number | null>(null);
  const [totalVisitCount, setTotalVisitCount] = useState<number | null>(null);
  const copy = text[language];

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("catalogue");
        return response.json();
      })
      .then((catalog: CatalogData) => setData(catalog))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
    let visitorId: string | null = null;
    try {
      visitorId = window.localStorage.getItem("mm_visitor_id");
      if (!visitorId) {
        visitorId = window.crypto.randomUUID();
        window.localStorage.setItem("mm_visitor_id", visitorId);
      }
    } catch {
      visitorId = null;
    }
    fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(visitorId ? { visitorId } : {}),
    })
      .then((response) => response.ok ? response.json() : null)
      .then((result: { uniqueVisitors: number; todayVisits: number; totalVisits: number } | null) => {
        if (!result) return;
        setVisitCount(result.uniqueVisitors);
        setTodayVisitCount(result.todayVisits);
        setTotalVisitCount(result.totalVisits);
      })
      .catch(() => undefined);
  }, []);

  async function addToCart(product: Product) {
    setAddingId(product.id);
    setMessage("");
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Ajout au panier impossible.");
      setMessage(`${language === "fr" ? product.nameFr : product.nameSh} · ${copy.add}`);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Ajout au panier impossible.");
    } finally {
      setAddingId("");
    }
  }

  const query = search.trim().toLocaleLowerCase();
  const visibleProducts = data.products.filter((product) => {
    const categoryMatches = !categoryId || product.category.id === categoryId;
    const promoMatches = !promotionsOnly || product.promotionPriceKmf !== null;
    const searchable = [product.nameFr, product.nameSh, product.descriptionFr, product.descriptionSh, product.category.nameFr, product.category.nameSh]
      .join(" ")
      .toLocaleLowerCase();
    return categoryMatches && promoMatches && searchable.includes(query);
  });

  return (
    <>
      <section className="home-intro">
        <div className="content-width">
          <p className="eyebrow">{language === "fr" ? "Livraison à Grande Comore" : "Ufikishaji Grande Comore"}</p>
          <h1>{(language === "fr" ? data.settings.heroTitleFr : data.settings.heroTitleSh) || (language === "fr" ? "Vos courses, livrées simplement." : "Bidhaa zako, kwa urahisi.")}</h1>
          <p>{(language === "fr" ? data.settings.heroSubtitleFr : data.settings.heroSubtitleSh) || (language === "fr" ? "Alimentation générale, disponible à Grande Comore." : "Vyakula na mahitaji, Grande Comore.")}</p>
          {(todayVisitCount !== null || totalVisitCount !== null) && (
            <p className="visitor-count">
              {language === "fr"
                ? `Visites aujourd’hui : ${new Intl.NumberFormat("fr-FR").format(todayVisitCount ?? 0)} · Total : ${new Intl.NumberFormat("fr-FR").format(totalVisitCount ?? 0)}`
                : `Mazingira ya leo: ${new Intl.NumberFormat("fr-FR").format(todayVisitCount ?? 0)} · Jumla: ${new Intl.NumberFormat("fr-FR").format(totalVisitCount ?? 0)}`}
            </p>
          )}
        </div>
      </section>
    <section className="catalog-section" aria-labelledby="catalog-title">
      <div className="content-width">
        <div className="shop-toolbar">
          <div className="shop-title"><p className="eyebrow">{copy.market}</p><h2 id="catalog-title">{language === "fr" ? "Alimentation générale" : "Vyakula na mahitaji"}</h2></div>
          <div className="shop-controls">
            <label className="search-control">
              <span>{copy.search}</span>
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.placeholder} />
            </label>
            <div className="language-switch" role="group" aria-label="Langue / Lugha">
              <button type="button" aria-pressed={language === "fr"} onClick={() => setLanguage("fr")}>FR</button>
              <button type="button" aria-pressed={language === "sh"} onClick={() => setLanguage("sh")}>SH</button>
            </div>
          </div>
        </div>
        <div className="category-strip" aria-label={language === "fr" ? "Catégories" : "Jamii"}>
          <button type="button" className={!categoryId && !promotionsOnly ? "filter-chip selected" : "filter-chip"} aria-pressed={!categoryId && !promotionsOnly} onClick={() => { setCategoryId(""); setPromotionsOnly(false); }}>{copy.all}</button>
          <button type="button" className={promotionsOnly ? "filter-chip selected promo-chip" : "filter-chip promo-chip"} aria-pressed={promotionsOnly} onClick={() => { setCategoryId(""); setPromotionsOnly(!promotionsOnly); }}>{copy.promos}</button>
          {data.categories.map((category) => (
            <button type="button" className={categoryId === category.id ? "filter-chip selected" : "filter-chip"} aria-pressed={categoryId === category.id} onClick={() => { setCategoryId(category.id); setPromotionsOnly(false); }} key={category.id}>
              {language === "fr" ? category.nameFr : category.nameSh}
            </button>
          ))}
        </div>
        {message && <p className="notice" role="status">{message}</p>}
        {loading && <p className="empty-state">{copy.loading}</p>}
        {error && <p className="empty-state" role="alert">{copy.error}</p>}
        {!loading && !error && data.categories.length === 0 && data.products.length === 0 && <p className="empty-state">{copy.noCategories}</p>}
        {!loading && !error && visibleProducts.length === 0 && (data.products.length > 0 || data.categories.length > 0) && (
          <p className="empty-state">{query || categoryId || promotionsOnly ? copy.noResults : copy.empty}</p>
        )}
        <div className="product-grid">
          {visibleProducts.map((product) => {
            const name = language === "fr" ? product.nameFr : product.nameSh;
            const description = language === "fr" ? product.descriptionFr : product.descriptionSh;
            const price = product.promotionPriceKmf ?? product.priceKmf;
            return (
              <article className="product-item" key={product.id}>
                <div className="product-visual">
                  {product.imageUrl ? <img className="product-image" src={product.imageUrl} alt={name} loading="lazy" decoding="async" /> : <div className="product-image product-image-empty">{copy.photo}</div>}
                  {product.promotionPriceKmf !== null && <span className="product-promotion">{copy.promos}</span>}
                </div>
                <div className="product-details">
                  <p className="product-category">{language === "fr" ? product.category.nameFr : product.category.nameSh}</p>
                  <h3>{name}</h3>
                  {description && <p>{description}</p>}
                  <p className="product-availability">{copy.available} · {product.stock}</p>
                  <div className="product-price">
                    <strong>{price === null ? "—" : money(price)}</strong>
                    {product.promotionPriceKmf !== null && product.basePriceKmf !== null && <del>{money(product.basePriceKmf)}</del>}
                  </div>
                  <button type="button" disabled={addingId === product.id || product.stock < 1} onClick={() => addToCart(product)}>
                    {addingId === product.id ? copy.adding : copy.add}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        <aside className="delivery-note">
          <strong>{copy.delivery}</strong>
        </aside>
      </div>
    </section>
    <footer className="site-footer">
      <div className="content-width footer-inner">
        <div><strong>MLAZEMA MARKET</strong><p>Grande Comore — Ngazidja</p></div>
        <a href={`https://wa.me/${data.settings.whatsappNumber}`} target="_blank" rel="noreferrer">WhatsApp : +{data.settings.whatsappNumber.replace(/^269/, "269 ")}</a>
      </div>
    </footer>
    </>
  );
}