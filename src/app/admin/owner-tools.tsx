"use client";

import { FormEvent, useEffect, useState } from "react";

type Category = { id: string; nameFr: string; nameSh: string; slug: string; _count?: { products: number } };
type Product = {
  id: string;
  nameFr: string;
  nameSh: string;
  descriptionFr: string;
  descriptionSh: string;
  priceKmf: number | null;
  promotionPriceKmf: number | null;
  promotionStartsAt: string | null;
  promotionEndsAt: string | null;
  stock: number;
  available: boolean;
  imageUrl: string | null;
  categoryId: string;
  category: { id: string; nameFr: string; nameSh: string };
};
type Customer = { id: string; name: string; phone: string; suspended: boolean; createdAt: string; _count: { orders: number } };
type LoyaltyAccount = { id: string; phone: string; customerName: string; points: number; transactions: Array<{ id: string; pointsDelta: number; reason: string; createdAt: string }> };
type Feedback = { id: string; rating: number; comment: string; status: "NEW" | "REVIEWED"; createdAt: string; order: { number: string; customerName: string; phone: string } };
type TodayClient = { name: string; phone: string; orders: number; amountKmf: number };
type TodayOrder = { id: string; number: string; customerName: string; phone: string; totalKmf: number; status: string; createdAt: string };
type Stats = {
  totalVisits: number;
  uniqueVisitorsEstimated: number;
  todayVisits: number;
  lastSevenDays: number;
  lastThirtyDays: number;
  dashboard: { customers: number; orders: number; rejectedOrders: number; salesCount: number; salesKmf: number; comments: number };
  today: { clients: number; orders: number; rejectedOrders: number; salesCount: number; salesKmf: number; clientRows: TodayClient[]; orderRows: TodayOrder[] };
};
type Settings = { heroTitleFr: string; heroTitleSh: string; heroSubtitleFr: string; heroSubtitleSh: string; deliveryInfoFr: string; deliveryInfoSh: string; whatsappNumber: string };
type Tab = "products" | "categories" | "customers" | "loyalty" | "feedback" | "stats" | "settings";

const emptyDraft = {
  nameFr: "", nameSh: "", descriptionFr: "", descriptionSh: "", priceKmf: "", promotionPriceKmf: "",
  promotionStartsAt: "", promotionEndsAt: "", stock: "0", available: true, categoryId: "", imageUrl: "",
};
const emptySettings: Settings = {
  heroTitleFr: "", heroTitleSh: "", heroSubtitleFr: "", heroSubtitleSh: "", deliveryInfoFr: "", deliveryInfoSh: "", whatsappNumber: "2694626213",
};
const tabs: Array<{ id: Tab; label: string }> = [
  { id: "products", label: "Produits" }, { id: "categories", label: "Catégories" },
  { id: "customers", label: "Clients" }, { id: "loyalty", label: "Fidélité" },
  { id: "feedback", label: "Commentaires" }, { id: "stats", label: "Statistiques" }, { id: "settings", label: "Paramètres" },
];
const money = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} KMF`;

function localDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

async function responseData(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Opération impossible.");
  return data;
}

export default function OwnerTools() {
  const [tab, setTab] = useState<Tab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loyaltyAccounts, setLoyaltyAccounts] = useState<LoyaltyAccount[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [settings, setSettings] = useState<Settings>(emptySettings);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingProduct, setEditingProduct] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [promotionEnabled, setPromotionEnabled] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState({ nameFr: "", nameSh: "", slug: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const categoryPresets = [
    { nameFr: "Épicerie", nameSh: "Chakula cha vyombo", slug: "epicerie" },
    { nameFr: "Boissons", nameSh: "Vinywaji", slug: "boissons" },
    { nameFr: "Produits frais", nameSh: "Bidhaa safi", slug: "produits-frais" },
    { nameFr: "Petit-déjeuner", nameSh: "Kiamsha kinywa", slug: "petit-dejeuner" },
    { nameFr: "Conserves", nameSh: "Bidhaa zilizohifadhiwa", slug: "conserves" },
    { nameFr: "Hygiène", nameSh: "Usafi", slug: "hygiene" },
    { nameFr: "Ménage", nameSh: "Nyumba", slug: "menage" },
  ];

  async function loadProducts() {
    const data = await responseData(await fetch("/api/admin/products", { cache: "no-store" }));
    setProducts(data.products);
  }
  async function loadCategories() {
    const data = await responseData(await fetch("/api/admin/categories", { cache: "no-store" }));
    setCategories(data.categories);
  }
  async function loadCustomers() {
    const data = await responseData(await fetch("/api/admin/customers", { cache: "no-store" }));
    setCustomers(data.customers);
  }
  async function loadStats() {
    const data = await responseData(await fetch("/api/admin/stats", { cache: "no-store" }));
    setStats(data);
  }
  async function loadSettings() {
    const data = await responseData(await fetch("/api/admin/settings", { cache: "no-store" }));
    if (data.settings) setSettings(data.settings);
  }
  async function loadLoyalty() {
    const data = await responseData(await fetch("/api/admin/loyalty", { cache: "no-store" }));
    setLoyaltyAccounts(data.accounts);
  }
  async function loadFeedback() {
    const data = await responseData(await fetch("/api/admin/feedback", { cache: "no-store" }));
    setFeedback(data.feedback);
  }

  useEffect(() => {
    Promise.all([loadProducts(), loadCategories(), loadCustomers(), loadStats(), loadSettings(), loadLoyalty(), loadFeedback()])
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Chargement impossible."));
  }, []);

  function editProduct(product: Product) {
    setEditingProduct(product.id);
    setImagePreview(product.imageUrl ?? "");
    setPromotionEnabled(product.promotionPriceKmf !== null);
    setDraft({
      nameFr: product.nameFr,
      nameSh: product.nameSh,
      descriptionFr: product.descriptionFr,
      descriptionSh: product.descriptionSh,
      priceKmf: product.priceKmf === null ? "" : String(product.priceKmf),
      promotionPriceKmf: product.promotionPriceKmf === null ? "" : String(product.promotionPriceKmf),
      promotionStartsAt: localDate(product.promotionStartsAt),
      promotionEndsAt: localDate(product.promotionEndsAt),
      stock: String(product.stock),
      available: product.available,
      categoryId: product.categoryId,
      imageUrl: product.imageUrl ?? "",
    });
    setTab("products");
    document.getElementById("product-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const form = new FormData(formElement);
      const image = form.get("image");
      let imageUrl = draft.imageUrl || null;
      if (image instanceof File && image.size) {
        const upload = new FormData();
        upload.set("image", image);
        const uploaded = await responseData(await fetch("/api/admin/product-images", { method: "POST", body: upload }));
        imageUrl = uploaded.imageUrl;
      }
      const input = {
        nameFr: form.get("nameFr"), nameSh: form.get("nameSh"),
        descriptionFr: form.get("descriptionFr"), descriptionSh: form.get("descriptionSh"),
        priceKmf: form.get("priceKmf") === "" ? null : Number(form.get("priceKmf")),
        promotionPriceKmf: promotionEnabled && form.get("promotionPriceKmf") !== "" ? Number(form.get("promotionPriceKmf")) : null,
        promotionStartsAt: promotionEnabled && form.get("promotionStartsAt") ? new Date(String(form.get("promotionStartsAt"))).toISOString() : null,
        promotionEndsAt: promotionEnabled && form.get("promotionEndsAt") ? new Date(String(form.get("promotionEndsAt"))).toISOString() : null,
        stock: Number(form.get("stock")), available: form.get("available") === "on",
        categoryId: form.get("categoryId"), imageUrl,
      };
      const url = editingProduct ? `/api/admin/products/${editingProduct}` : "/api/admin/products";
      await responseData(await fetch(url, {
        method: editingProduct ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }));
      await loadProducts();
      setDraft(emptyDraft);
      setImagePreview("");
      setPromotionEnabled(false);
      setEditingProduct("");
      formElement.reset();
      setNotice("Produit enregistré.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Enregistrement du produit impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Supprimer « ${product.nameFr} » ?`)) return;
    try {
      const result = await responseData(await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" }));
      await loadProducts();
      setNotice(result.archived ? "Produit retiré de la boutique; son historique de commandes est conservé." : "Produit supprimé.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Suppression impossible.");
    }
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    try {
      await responseData(await fetch("/api/admin/categories", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(categoryDraft),
      }));
      await loadCategories();
      setCategoryDraft({ nameFr: "", nameSh: "", slug: "" });
      formElement.reset();
      setNotice("Catégorie créée.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Création de la catégorie impossible.");
    }
  }

  async function updateCategory(category: Category) {
    try {
      await responseData(await fetch(`/api/admin/categories/${category.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nameFr: category.nameFr, nameSh: category.nameSh, slug: category.slug }),
      }));
      await loadCategories();
      setNotice("Catégorie mise à jour.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Modification impossible.");
    }
  }

  async function deleteCategory(category: Category) {
    if (!window.confirm(`Supprimer la catégorie « ${category.nameFr} » ?`)) return;
    try {
      await responseData(await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" }));
      await loadCategories();
      setNotice("Catégorie supprimée.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Suppression impossible.");
    }
  }

  async function toggleCustomer(customer: Customer) {
    try {
      await responseData(await fetch("/api/admin/customers", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: customer.id, suspended: !customer.suspended }),
      }));
      setCustomers((current) => current.map((item) => item.id === customer.id ? { ...item, suspended: !item.suspended } : item));
      setNotice(customer.suspended ? "Compte client réactivé." : "Compte client suspendu.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Modification du client impossible.");
    }
  }

  async function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await responseData(await fetch("/api/admin/settings", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings),
      }));
      setNotice("Paramètres du site enregistrés.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Enregistrement des paramètres impossible.");
    }
  }

  async function adjustPoints(event: FormEvent<HTMLFormElement>, account: LoyaltyAccount) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await responseData(await fetch("/api/admin/loyalty", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: account.phone, pointsDelta: Number(form.get("pointsDelta")), reason: form.get("reason") }),
      }));
      await loadLoyalty();
      formElement.reset();
      setNotice("Points fidélité mis à jour avec historique.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Modification des points impossible.");
    }
  }

  async function markFeedback(feedbackItem: Feedback) {
    const status = feedbackItem.status === "NEW" ? "REVIEWED" : "NEW";
    try {
      await responseData(await fetch("/api/admin/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackId: feedbackItem.id, status }),
      }));
      setFeedback((current) => current.map((item) => item.id === feedbackItem.id ? { ...item, status } : item));
      setNotice("Commentaire mis à jour.");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Mise à jour impossible.");
    }
  }

  return (
    <section className="owner-tools">
      <div className="owner-tools-heading"><div><p className="eyebrow">Propriétaire</p><h2>Gestion de la boutique</h2></div></div>
      {stats && <div className="owner-overview" aria-label="Résumé des ventes et clients">
        <Stat label="Clients" value={stats.dashboard.customers} />
        <Stat label="Ventes livrées" value={stats.dashboard.salesCount} />
        <Stat label="Montant vendu" value={money(stats.dashboard.salesKmf)} />
        <Stat label="Commandes rejetées" value={stats.dashboard.rejectedOrders} />
        <Stat label="Commandes totales" value={stats.dashboard.orders} />
      </div>}
      <div className="owner-tabs" role="tablist" aria-label="Outils propriétaire">
        {tabs.map((item) => <button type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? "owner-tab active" : "owner-tab"} onClick={() => setTab(item.id)} key={item.id}>{item.label}</button>)}
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}

      {tab === "products" && (
        <div className="owner-panel">
          <form id="product-form" className="owner-form product-editor" onSubmit={submitProduct}>
            <h3>{editingProduct ? "Modifier le produit" : "Ajouter un produit"}</h3>
            <div className="form-two-columns">
              <label>Nom français<input name="nameFr" value={draft.nameFr} onChange={(event) => setDraft({ ...draft, nameFr: event.target.value })} minLength={2} maxLength={120} required /></label>
              <label>Nom shikomori<input name="nameSh" value={draft.nameSh} onChange={(event) => setDraft({ ...draft, nameSh: event.target.value })} minLength={2} maxLength={120} required /></label>
              <label>Description français<textarea name="descriptionFr" value={draft.descriptionFr} onChange={(event) => setDraft({ ...draft, descriptionFr: event.target.value })} maxLength={2000} rows={2} /></label>
              <label>Description shikomori<textarea name="descriptionSh" value={draft.descriptionSh} onChange={(event) => setDraft({ ...draft, descriptionSh: event.target.value })} maxLength={2000} rows={2} /></label>
              <label>Prix normal (KMF)<input name="priceKmf" type="number" min="0" max="2000000000" step="1" value={draft.priceKmf} onChange={(event) => setDraft({ ...draft, priceKmf: event.target.value })} /></label>
              <label className="promotion-checkbox"><input type="checkbox" checked={promotionEnabled} onChange={(event) => {
                const enabled = event.target.checked;
                setPromotionEnabled(enabled);
                if (!enabled) setDraft({ ...draft, promotionPriceKmf: "", promotionStartsAt: "", promotionEndsAt: "" });
              }} /> Produit en promotion</label>
              {promotionEnabled && <>
                <label>Prix promotionnel (KMF)<input name="promotionPriceKmf" type="number" min="0" max="2000000000" step="1" value={draft.promotionPriceKmf} onChange={(event) => setDraft({ ...draft, promotionPriceKmf: event.target.value })} required /></label>
                <label>Début promotion (optionnel)<input name="promotionStartsAt" type="datetime-local" value={draft.promotionStartsAt} onChange={(event) => setDraft({ ...draft, promotionStartsAt: event.target.value })} /></label>
                <label>Fin promotion (optionnel)<input name="promotionEndsAt" type="datetime-local" value={draft.promotionEndsAt} onChange={(event) => setDraft({ ...draft, promotionEndsAt: event.target.value })} /></label>
              </>}
              <label>Stock<input name="stock" type="number" min="0" max="100000" step="1" value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: event.target.value })} required /></label>
              <label>Catégorie<select name="categoryId" value={draft.categoryId} onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })} required>
                <option value="">Sélectionner</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.nameFr}</option>)}
              </select></label>
              <label>Photo produit<input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) setImagePreview(URL.createObjectURL(file));
              }} /></label>
              {imagePreview && <div className="current-product-image"><img src={imagePreview} alt="Aperçu de la photo du produit" /><span>Photo du produit</span><button type="button" className="secondary-button" onClick={() => { setImagePreview(""); setDraft({ ...draft, imageUrl: "" }); }}>Retirer</button></div>}
            </div>
            <label className="checkbox-label"><input name="available" type="checkbox" checked={draft.available} onChange={(event) => setDraft({ ...draft, available: event.target.checked })} /> Disponible dans la boutique</label>
            <div className="form-actions"><button type="submit" disabled={busy || categories.length === 0}>{busy ? "Enregistrement…" : editingProduct ? "Enregistrer" : "Créer le produit"}</button>{editingProduct && <button type="button" className="secondary-button" onClick={() => { setEditingProduct(""); setDraft(emptyDraft); }}>Annuler</button>}</div>
            {categories.length === 0 && <p className="muted-copy">Créez d’abord une catégorie pour ajouter des produits.</p>}
          </form>
          <div className="owner-record-list">
            <h3>Produits enregistrés · {products.length}</h3>
            {products.length === 0 && <p className="muted-copy">Aucun produit enregistré.</p>}
            {products.map((product) => (
              <article className="owner-product-row" key={product.id}>
                {product.imageUrl ? <img src={product.imageUrl} alt="" /> : <div className="owner-image-placeholder">—</div>}
                <div className="owner-record-main"><strong>{product.nameFr}</strong><span>{product.category.nameFr} · {product.priceKmf === null ? "Prix à définir" : money(product.priceKmf)} · Stock {product.stock}</span><span>{product.available ? "Disponible" : "Masqué"}</span></div>
                <div className="record-actions"><button type="button" onClick={() => editProduct(product)}>Modifier</button><button type="button" className="danger-button" onClick={() => deleteProduct(product)}>Supprimer</button></div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div className="owner-panel">
          <form className="owner-form" onSubmit={submitCategory}>
            <h3>Ajouter une catégorie</h3>
            <div className="category-presets" aria-label="Catégories fréquentes">
              {categoryPresets.map((preset) => <button type="button" key={preset.slug} onClick={() => setCategoryDraft(preset)}>{preset.nameFr}</button>)}
            </div>
            <div className="form-three-columns">
              <label>Nom français<input name="nameFr" value={categoryDraft.nameFr} minLength={2} maxLength={80} required onChange={(event) => setCategoryDraft({ ...categoryDraft, nameFr: event.target.value })} /></label>
              <label>Nom shikomori<input name="nameSh" value={categoryDraft.nameSh} minLength={2} maxLength={80} required onChange={(event) => setCategoryDraft({ ...categoryDraft, nameSh: event.target.value })} /></label>
              <label>Slug URL<input name="slug" value={categoryDraft.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={100} required onChange={(event) => setCategoryDraft({ ...categoryDraft, slug: event.target.value })} /></label>
            </div>
            <button type="submit">Ajouter la catégorie</button>
          </form>
          <div className="owner-record-list"><h3>Catégories · {categories.length}</h3>
            {categories.map((category) => <article className="category-row" key={category.id}>
              <label>Français<input value={category.nameFr} onChange={(event) => setCategories((current) => current.map((item) => item.id === category.id ? { ...item, nameFr: event.target.value } : item))} /></label>
              <label>Shikomori<input value={category.nameSh} onChange={(event) => setCategories((current) => current.map((item) => item.id === category.id ? { ...item, nameSh: event.target.value } : item))} /></label>
              <label>Slug<input value={category.slug} onChange={(event) => setCategories((current) => current.map((item) => item.id === category.id ? { ...item, slug: event.target.value } : item))} /></label>
              <span>{category._count?.products ?? 0} produits</span>
              <div className="record-actions"><button type="button" onClick={() => updateCategory(category)}>Enregistrer</button><button type="button" className="danger-button" onClick={() => deleteCategory(category)}>Supprimer</button></div>
            </article>)}
            {categories.length === 0 && <p className="muted-copy">Aucune catégorie enregistrée.</p>}
          </div>
        </div>
      )}

      {tab === "customers" && (
        <div className="owner-record-list"><h3>Comptes clients · {customers.length}</h3>
          {customers.length === 0 && <p className="muted-copy">Aucun compte client enregistré.</p>}
          {customers.map((customer) => <article className="customer-row" key={customer.id}>
            <div className="owner-record-main"><strong>{customer.name}</strong><a href={`tel:${customer.phone}`}>{customer.phone}</a><span>{customer._count.orders} commandes · Inscrit le {new Date(customer.createdAt).toLocaleDateString("fr-FR")}</span></div>
            <button type="button" className={customer.suspended ? "secondary-button" : "danger-button"} onClick={() => toggleCustomer(customer)}>{customer.suspended ? "Réactiver le compte" : "Suspendre le compte"}</button>
          </article>)}
        </div>
      )}

      {tab === "loyalty" && (
        <div className="owner-record-list"><h3>Fidélité · {loyaltyAccounts.length} clients</h3>
          {loyaltyAccounts.length === 0 && <p className="muted-copy">Aucune commande n’a encore créé de compte fidélité.</p>}
          {loyaltyAccounts.map((account) => <article className="loyalty-row" key={account.id}>
            <div className="owner-record-main"><strong>{account.customerName}</strong><a href={`tel:${account.phone}`}>{account.phone}</a><span>Solde : {account.points} points</span>
              {account.transactions.map((transaction) => <small key={transaction.id}>{transaction.pointsDelta > 0 ? "+" : ""}{transaction.pointsDelta} · {transaction.reason}</small>)}
            </div>
            <form className="points-form" onSubmit={(event) => adjustPoints(event, account)}>
              <label>Points à ajouter ou retirer<input name="pointsDelta" type="number" min="-100000" max="100000" step="1" required /></label>
              <label>Motif<input name="reason" minLength={3} maxLength={160} required /></label>
              <button type="submit">Appliquer</button>
            </form>
          </article>)}
          <p className="stats-note">Les points sont ajustés manuellement par le propriétaire et chaque mouvement garde son motif. Aucune règle automatique de conversion n’est configurée.</p>
        </div>
      )}

      {tab === "feedback" && (
        <div className="owner-record-list"><h3>Commentaires clients · {feedback.length}</h3>
          {feedback.length === 0 && <p className="muted-copy">Aucun commentaire reçu.</p>}
          {feedback.map((item) => <article className="feedback-row" key={item.id}>
            <div className="owner-record-main"><strong>{item.order.customerName} · {item.rating}/5</strong><span>Commande {item.order.number} · {new Date(item.createdAt).toLocaleString("fr-FR")}</span><p>{item.comment}</p><a href={`tel:${item.order.phone}`}>{item.order.phone}</a></div>
            <button type="button" className={item.status === "REVIEWED" ? "secondary-button" : ""} onClick={() => markFeedback(item)}>{item.status === "NEW" ? "Marquer lu" : "Remettre à traiter"}</button>
          </article>)}
        </div>
      )}

      {tab === "stats" && (
        <div className="stats-board">
          {!stats && <p className="muted-copy">Chargement des statistiques réelles…</p>}
          {stats && <>
            <div className="stats-day-heading"><p className="eyebrow">Suivi du jour</p><h3>Aujourd’hui</h3></div>
            <Stat label="Vente du jour" value={money(stats.today.salesKmf)} />
            <Stat label="Ventes livrées aujourd’hui" value={stats.today.salesCount} />
            <Stat label="Clients du jour" value={stats.today.clients} />
            <Stat label="Commandes du jour" value={stats.today.orders} />
            <Stat label="Commandes rejetées du jour" value={stats.today.rejectedOrders} />
            <div className="daily-tracking-table" role="table" aria-label="Tableau des clients du jour">
              <h4>Clients du jour</h4>
              <div className="daily-tracking-row daily-tracking-head" role="row"><strong>Client</strong><strong>Téléphone</strong><strong>Commandes</strong><strong>Ventes livrées</strong></div>
              {stats.today.clientRows.length === 0 && <p className="muted-copy">Aucun client n’a commandé aujourd’hui.</p>}
              {stats.today.clientRows.map((client) => (
                <div className="daily-tracking-row" role="row" key={client.phone}><span>{client.name}</span><a href={`tel:${client.phone}`}>{client.phone}</a><span>{client.orders}</span><strong>{money(client.amountKmf)}</strong></div>
              ))}
            </div>
            <div className="daily-tracking-table" role="table" aria-label="Tableau des commandes du jour">
              <h4>Commandes du jour</h4>
              <div className="daily-tracking-row daily-tracking-head" role="row"><strong>N°</strong><strong>Client</strong><strong>Heure</strong><strong>Statut</strong><strong>Total</strong></div>
              {stats.today.orderRows.length === 0 && <p className="muted-copy">Aucune commande aujourd’hui.</p>}
              {stats.today.orderRows.map((order) => (
                <div className="daily-tracking-row" role="row" key={order.id}><span>{order.number}</span><span>{order.customerName}</span><span>{new Date(order.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span><span>{order.status}</span><strong>{money(order.totalKmf)}</strong></div>
              ))}
            </div>
            <Stat label="Visites enregistrées" value={stats.totalVisits} />
            <Stat label="Visiteurs uniques estimés" value={stats.uniqueVisitorsEstimated} />
            <Stat label="Visites aujourd’hui" value={stats.todayVisits} />
            <Stat label="7 derniers jours" value={stats.lastSevenDays} />
            <Stat label="30 derniers jours" value={stats.lastThirtyDays} />
            <Stat label="Clients totaux" value={stats.dashboard.customers} />
            <Stat label="Ventes livrées totales" value={stats.dashboard.salesCount} />
            <Stat label="Commandes rejetées totales" value={stats.dashboard.rejectedOrders} />
            <Stat label="Commentaires reçus" value={stats.dashboard.comments} />
            <Stat label="Montant vendu total" value={money(stats.dashboard.salesKmf)} />
            <p className="stats-note">Le montant du jour ne compte que les commandes livrées. Les ventes sont calculées avec l’heure des Comores.</p>
          </>}
        </div>
      )}

      {tab === "settings" && (
        <form className="owner-form settings-form" onSubmit={submitSettings}>
          <h3>Contenu public et contact</h3>
          <div className="form-two-columns">
            <label>Titre français<input maxLength={120} value={settings.heroTitleFr} onChange={(event) => setSettings({ ...settings, heroTitleFr: event.target.value })} /></label>
            <label>Titre shikomori<input maxLength={120} value={settings.heroTitleSh} onChange={(event) => setSettings({ ...settings, heroTitleSh: event.target.value })} /></label>
            <label>Présentation française<textarea rows={3} maxLength={300} value={settings.heroSubtitleFr} onChange={(event) => setSettings({ ...settings, heroSubtitleFr: event.target.value })} /></label>
            <label>Présentation shikomori<textarea rows={3} maxLength={300} value={settings.heroSubtitleSh} onChange={(event) => setSettings({ ...settings, heroSubtitleSh: event.target.value })} /></label>
            <label>Informations livraison français<textarea rows={3} maxLength={500} value={settings.deliveryInfoFr} onChange={(event) => setSettings({ ...settings, deliveryInfoFr: event.target.value })} /></label>
            <label>Informations livraison shikomori<textarea rows={3} maxLength={500} value={settings.deliveryInfoSh} onChange={(event) => setSettings({ ...settings, deliveryInfoSh: event.target.value })} /></label>
            <label>WhatsApp (269 + 7 chiffres)<input inputMode="numeric" pattern="269[0-9]{7}" maxLength={10} value={settings.whatsappNumber} onChange={(event) => setSettings({ ...settings, whatsappNumber: event.target.value })} required /></label>
          </div>
          <button type="submit">Enregistrer les paramètres</button>
        </form>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <article className="stat-item"><span>{label}</span><strong>{typeof value === "number" ? new Intl.NumberFormat("fr-FR").format(value) : value}</strong></article>;
}