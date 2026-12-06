"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type CartItem = {
  productId: string;
  name: string;
  imageUrl: string | null;
  priceKmf: number | null;
  available: boolean;
  stock: number;
  quantity: number;
};

type DeliveryZone = { id: string; island: string; locality: string; feeKmf: number };
type PlacedOrder = { number: string; totalKmf: number; whatsappNumber: string; phone: string };
const money = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} KMF`;

export default function CartCheckout() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [zoneId, setZoneId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MVOLA">("CASH");

  async function loadCart() {
    const response = await fetch("/api/cart");
    if (!response.ok) throw new Error("Impossible de charger le panier.");
    const data = await response.json();
    setItems(data.items);
  }

  useEffect(() => {
    Promise.all([loadCart(), fetch("/api/delivery-zones").then((response) => response.json())])
      .then(([, zoneData]) => {
        setZones(zoneData.zones);
        setZoneId("");
      })
      .catch(() => setError("Impossible de charger les informations du panier."))
      .finally(() => setLoading(false));
  }, []);

  async function changeQuantity(item: CartItem, quantity: number) {
    setError("");
    const response = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: item.productId, quantity }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Modification du panier impossible.");
      return;
    }
    await loadCart();
  }

  async function removeItem(item: CartItem) {
    const response = await fetch(`/api/cart?productId=${encodeURIComponent(item.productId)}`, { method: "DELETE" });
    if (response.ok) await loadCart();
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.get("customerName"),
          phone: form.get("phone"),
          quarter: form.get("quarter"),
          address: form.get("address"),
          instructions: form.get("instructions"),
          deliveryZoneId: zoneId,
          paymentMethod,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Commande impossible.");
      setOrder({ number: data.number, totalKmf: data.totalKmf, whatsappNumber: data.whatsappNumber, phone: String(form.get("phone")) });
      setItems([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Commande impossible.");
    } finally {
      setSubmitting(false);
    }
  }

  async function sendFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setFeedbackError("");
    setFeedbackSubmitting(true);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: order.number, phone: order.phone, rating, comment }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Envoi du commentaire impossible.");
      setFeedbackSent(true);
    } catch (reason) {
      setFeedbackError(reason instanceof Error ? reason.message : "Envoi du commentaire impossible.");
    } finally {
      setFeedbackSubmitting(false);
    }
  }

  function normalizePlace(value: string) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("fr-FR");
  }

  function selectVillage(value: string) {
    const normalized = normalizePlace(value);
    if (!normalized) return;
    const matchedZone = zones.find((zone) => {
      const locality = normalizePlace(zone.locality);
      return normalized === locality || normalized.includes(locality) || locality.includes(normalized);
    });
    if (matchedZone) setZoneId(matchedZone.id);
  }

  const subtotal = items.reduce((sum, item) => sum + (item.priceKmf ?? 0) * item.quantity, 0);
  const selectedZone = zones.find((zone) => zone.id === zoneId);
  const total = subtotal + (selectedZone?.feeKmf ?? 0);
  const whatsappMessage = order
    ? `Bonjour, ma commande ${order.number} vient d'être enregistrée. Total : ${money(order.totalKmf)}. Merci.`
    : "";

  if (loading) return <p>Chargement du panier…</p>;
  if (order) {
    return (
      <section className="order-success">
        <p className="eyebrow">Commande enregistrée</p>
        <h1>Merci pour votre commande.</h1>
        <p>Référence <strong>{order.number}</strong></p>
        <p>Total à régler à la livraison : <strong>{money(order.totalKmf)}</strong></p>
        <p>Mode de paiement : <strong>{paymentMethod === "MVOLA" ? "MVola" : "Espèces / cash"}</strong></p>
        {feedbackSent ? <p className="notice" role="status">Merci pour votre commentaire.</p> : (
          <form className="feedback-form" onSubmit={sendFeedback}>
            <h2>Votre avis</h2>
            <label>Note
              <select value={rating} onChange={(event) => setRating(Number(event.target.value))}>
                <option value={5}>5 · Excellent</option><option value={4}>4 · Très bien</option><option value={3}>3 · Bien</option><option value={2}>2 · À améliorer</option><option value={1}>1 · Décevant</option>
              </select>
            </label>
            <label>Commentaire<textarea minLength={5} maxLength={1000} rows={3} value={comment} onChange={(event) => setComment(event.target.value)} required /></label>
            {feedbackError && <p className="error-message" role="alert">{feedbackError}</p>}
            <button type="submit" disabled={feedbackSubmitting}>{feedbackSubmitting ? "Envoi…" : "Envoyer mon avis"}</button>
          </form>
        )}
        <a className="primary-link" href={`https://wa.me/${order.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`} target="_blank" rel="noreferrer">
          Confirmer sur WhatsApp
        </a>
        <p className="muted-copy">Le message s’ouvrira dans WhatsApp; aucun message n’est envoyé automatiquement.</p>
        <Link href="/">Retour au marché</Link>
      </section>
    );
  }

  return (
    <div className="content-width">
      <div className="page-heading"><div><p className="eyebrow">Votre sélection</p><h1>Mon panier</h1></div><Link href="/">Continuer les achats</Link></div>
      {error && <p className="error-message" role="alert">{error}</p>}
      {items.length === 0 ? (
        <p className="empty-state">Votre panier est vide. <Link href="/">Voir les produits</Link></p>
      ) : (
        <div className="checkout-layout">
          <section aria-label="Articles du panier" className="cart-items">
            {items.map((item) => (
              <article className="cart-item" key={item.productId}>
                <div className="cart-item-info">
                  {item.imageUrl && <img src={item.imageUrl} alt="" />}
                  <div><h2>{item.name}</h2><p>{item.priceKmf === null ? "Prix à confirmer" : money(item.priceKmf)} / unité</p></div>
                </div>
                <div className="quantity-control" aria-label={`Quantité de ${item.name}`}>
                  <button type="button" aria-label="Diminuer la quantité" onClick={() => changeQuantity(item, item.quantity - 1)}>−</button>
                  <output>{item.quantity}</output>
                  <button type="button" aria-label="Augmenter la quantité" disabled={item.quantity >= item.stock} onClick={() => changeQuantity(item, item.quantity + 1)}>+</button>
                </div>
                <strong>{item.priceKmf === null ? "—" : money(item.priceKmf * item.quantity)}</strong>
                <button className="text-button" type="button" onClick={() => removeItem(item)}>Retirer</button>
                {!item.available && <p className="error-message">Ce produit n’est plus disponible.</p>}
              </article>
            ))}
            <div className="cart-total-row"><span>Sous-total</span><strong>{money(subtotal)}</strong></div>
          </section>
          <form className="checkout-form" onSubmit={placeOrder}>
            <h2>Livraison</h2>
            <label>Zone de livraison
              <select value={zoneId} onChange={(event) => setZoneId(event.target.value)} required disabled={zones.length === 0}>
                <option value="">Sélectionnez ou saisissez votre quartier</option>
                {zones.map((zone) => <option value={zone.id} key={zone.id}>{zone.island} · {zone.locality} — {money(zone.feeKmf)}</option>)}
              </select>
            </label>
            <label>Nom complet<input name="customerName" autoComplete="name" minLength={2} maxLength={80} required /></label>
            <label>Téléphone<input name="phone" type="tel" autoComplete="tel" placeholder="+2691234567" pattern="\+269[0-9]{7}" required /></label>
            <label>Quartier<input name="quarter" autoComplete="address-level3" minLength={2} maxLength={80} required onChange={(event) => selectVillage(event.target.value)} /></label>
            <label>Adresse détaillée<textarea name="address" autoComplete="street-address" minLength={5} maxLength={300} rows={3} required /></label>
            <label>Instructions (facultatif)<textarea name="instructions" maxLength={500} rows={2} /></label>
            {selectedZone && (
              <div className="delivery-preview" role="status">
                <strong>{selectedZone.island} · {selectedZone.locality}</strong>
                <span>Frais de livraison : {money(selectedZone.feeKmf)}</span>
              </div>
            )}
            <div className="checkout-total"><span>Livraison</span><strong>{selectedZone ? money(selectedZone.feeKmf) : "À configurer"}</strong></div>
            <div className="checkout-total grand-total"><span>Total à régler à la livraison</span><strong>{money(total)}</strong></div>
            <fieldset className="payment-method">
              <legend>Mode de paiement</legend>
              <label><input type="radio" name="paymentMethod" value="CASH" checked={paymentMethod === "CASH"} onChange={() => setPaymentMethod("CASH")} /> Espèces / cash à la livraison</label>
              <label><input type="radio" name="paymentMethod" value="MVOLA" checked={paymentMethod === "MVOLA"} onChange={() => setPaymentMethod("MVOLA")} /> MVola</label>
            </fieldset>
            <button className="checkout-submit" type="submit" disabled={submitting || !selectedZone || items.some((item) => !item.available || item.priceKmf === null)}>
              {submitting ? "Enregistrement…" : "Enregistrer la commande"}
            </button>
            <p className="muted-copy">Paiement à la livraison. Aucun paiement en ligne n’est activé.</p>
          </form>
        </div>
      )}
    </div>
  );
}