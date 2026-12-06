import Link from "next/link";
import Catalog from "./catalog";

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/">MLAZEMA MARKET</Link>
          <nav aria-label="Navigation principale" className="site-nav">
            <Link className="cart-link" href="/cart">Panier</Link>
            <Link className="account-link" href="/login">Connexion</Link>
          </nav>
        </div>
      </header>
      <Catalog />
    </main>
  );
}