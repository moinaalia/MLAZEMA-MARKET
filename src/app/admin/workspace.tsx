"use client";

import { FormEvent, useState } from "react";

type OrderStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
type OrderItem = { nameSnapshot: string; unitPriceKmf: number; quantity: number };
type AdminOrder = {
  id: string;
  number: string;
  customerName: string;
  phone: string;
  island: string;
  locality: string;
  quarter: string;
  address: string;
  instructions: string;
  subtotalKmf: number;
  deliveryFeeKmf: number;
  totalKmf: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
  paymentMethod: "CASH" | "MVOLA";
};
type DeliveryZone = { id: string; island: string; locality: string; feeKmf: number; active: boolean };

const statuses: Array<{ value: OrderStatus; label: string }> = [
  { value: "PENDING", label: "En attente" },
  { value: "CONFIRMED", label: "Confirmée" },
  { value: "PREPARING", label: "En préparation" },
  { value: "OUT_FOR_DELIVERY", label: "En livraison" },
  { value: "DELIVERED", label: "Livrée" },
  { value: "CANCELLED", label: "Rejetée / annulée" },
];
const money = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} KMF`;

export default function AdminWorkspace({ initialOrders, initialZones }: { initialOrders: AdminOrder[]; initialZones: DeliveryZone[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [zones, setZones] = useState(initialZones);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function updateOrder(id: string, status: OrderStatus) {
    setError("");
    const response = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id, status }),
    });
    const data = await response.json();
    if (!response.ok) return setError(data.error || "Mise à jour impossible.");
    setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order));
    setNotice("Statut de commande mis à jour.");
  }

  async function updateZone(zone: DeliveryZone) {
    setError("");
    const response = await fetch("/api/admin/delivery-zones", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: zone.id, feeKmf: zone.feeKmf, active: zone.active }),
    });
    const data = await response.json();
    if (!response.ok) return setError(data.error || "Mise à jour de la zone impossible.");
    setNotice("Zone de livraison mise à jour.");
  }

  async function createZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch("/api/admin/delivery-zones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ island: form.get("island"), locality: form.get("locality"), feeKmf: Number(form.get("feeKmf")) }),
    });
    const data = await response.json();
    if (!response.ok) return setError(data.error || "Création de la zone impossible.");
    setZones((current) => [...current, data.zone].sort((a, b) => a.locality.localeCompare(b.locality, "fr")));
    formElement.reset();
    setNotice("Zone de livraison créée.");
  }

  return (
    <div className="admin-workspace">
      {error && <p className="error-message" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      <section className="admin-section" aria-labelledby="orders-heading">
        <div className="admin-section-heading"><div><p className="eyebrow">Ventes</p><h2 id="orders-heading">Commandes</h2></div><span>{orders.length} récentes</span></div>
        {orders.length === 0 ? <p className="empty-state">Aucune commande enregistrée.</p> : (
          <div className="admin-order-list">
            {orders.map((order) => (
              <article className="admin-order" key={order.id}>
                <div className="admin-order-heading">
                  <div><strong>{order.number}</strong><p>{new Date(order.createdAt).toLocaleString("fr-FR")}</p></div>
                  <label>Statut<select value={order.status} onChange={(event) => updateOrder(order.id, event.target.value as OrderStatus)}>
                    {statuses.map((status) => <option value={status.value} key={status.value}>{status.label}</option>)}
                  </select></label>
                </div>
                <div className="admin-order-details">
                  <div><strong>{order.customerName}</strong><p><a href={`tel:${order.phone}`}>{order.phone}</a></p><p>{order.island} · {order.locality}, {order.quarter}</p><p>{order.address}</p><p>Paiement : <strong>{order.paymentMethod === "MVOLA" ? "MVola" : "Espèces / cash"}</strong></p>{order.instructions && <p>Note : {order.instructions}</p>}</div>
                  <div className="admin-order-items">{order.items.map((item, index) => <p key={`${order.id}-${index}`}>{item.quantity} × {item.nameSnapshot} <span>{money(item.unitPriceKmf * item.quantity)}</span></p>)}<p>Articles <span>{money(order.subtotalKmf)}</span></p><p>Livraison <span>{money(order.deliveryFeeKmf)}</span></p><strong>Total <span>{money(order.totalKmf)}</span></strong></div>
                  <div className="admin-order-payment"><strong>Méthode de paiement :</strong> {order.paymentMethod === "CASH" ? "Espèces" : "MVOLA"}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="admin-section" aria-labelledby="delivery-heading">
        <div className="admin-section-heading"><div><p className="eyebrow">Configuration</p><h2 id="delivery-heading">Zones et frais de livraison</h2></div></div>
        {zones.length === 0 && <p className="empty-state">Aucune zone configurée.</p>}
        <div className="zone-list">
          {zones.map((zone) => (
            <div className="zone-row" key={zone.id}>
              <strong>{zone.island} · {zone.locality}</strong>
              <label>Frais (KMF)<input type="number" min="0" max="2000000000" step="1" value={zone.feeKmf} onChange={(event) => setZones((current) => current.map((item) => item.id === zone.id ? { ...item, feeKmf: Number(event.target.value) } : item))} /></label>
              <label className="zone-active"><input type="checkbox" checked={zone.active} onChange={(event) => setZones((current) => current.map((item) => item.id === zone.id ? { ...item, active: event.target.checked } : item))} /> Active</label>
              <button type="button" onClick={() => updateZone(zone)}>Enregistrer</button>
            </div>
          ))}
        </div>
        <form className="zone-create-form" onSubmit={createZone}>
          <h3>Ajouter une zone</h3>
          <label>Île<input name="island" minLength={2} maxLength={40} required /></label>
          <label>Localité<input name="locality" minLength={2} maxLength={80} required /></label>
          <label>Frais (KMF)<input name="feeKmf" type="number" min="0" max="2000000000" step="1" required /></label>
          <button type="submit">Ajouter la zone</button>
        </form>
      </section>
    </div>
  );
}