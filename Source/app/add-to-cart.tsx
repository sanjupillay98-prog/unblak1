"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent
} from "react";

import {
  maxQuantity,
  money,
  readCart,
  type CartLine,
  type Product
} from "./drop";

type StockRow = {
  product_id: string;
  size: string;
  stock: number;
};

async function fetchCatalogue(): Promise<Product[]> {
  const response = await fetch("/api/catalogue", {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error("Product catalogue unavailable.");
  }

  const data = await response.json() as {
    products: Product[];
  };

  if (!Array.isArray(data.products)) {
    throw new Error("Invalid product catalogue.");
  }

  return data.products;
}

async function fetchStock(productId: string) {
  const response = await fetch(
    "/api/availability",
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Stock availability is unavailable.");
  }

  const data = await response.json() as {
    availability: StockRow[];
  };

  const stock: Record<string, number> = {};

  for (const row of data.availability) {
    if (row.product_id === productId) {
      stock[row.size] = row.stock;
    }
  }

  return stock;
}

export function AddToCart({
  product,
  onAdded
}: {
  product: Product;
  onAdded?: (cart: CartLine[]) => void;
}) {
  const id = useId();
  const adding = useRef(false);

  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [stock, setStock] =
    useState<Record<string, number>>({});

  const [loading, setLoading] = useState(true);
  const [retry,setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const label =
    product.category === "Jorts"
      ? "Waist size"
      : product.id === "can"
      ? "Tee size"
      : "Size";

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setStock({});
    setSize("");
    setQuantity(1);

    fetchStock(product.id)
      .then(result => {
        if (active) setStock(result);
      })
      .catch(() => {
        if (active) {
          setError(
            "Unable to check stock. Please retry."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [product.id,retry]);

  const available = stock[size] ?? 0;
  const quantityLimit = Math.max(1, Math.min(maxQuantity, available));

  const soldOut = product.sizes.every(
    value => (stock[value] ?? 0) === 0
  );

  async function add(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      adding.current ||
      busy ||
      loading ||
      error ||
      !product.sizes.includes(size)
    ) return;

    adding.current = true;
    setBusy(true);
    setMessage("");

    try {
      const [catalogue, latest] =
        await Promise.all([
          fetchCatalogue(),
          fetchStock(product.id)
        ]);

      setStock(latest);
      setQuantity(q=>Math.max(1,Math.min(q,maxQuantity,latest[size]??0)));

      const currentProduct = catalogue.find(
        item => item.id === product.id
      );

      if (
        !currentProduct ||
        !currentProduct.sizes.includes(size)
      ) {
        setMessage(
          "This product or size is no longer available. Refresh the page."
        );
        return;
      }

      if (currentProduct.price !== product.price) {
        setMessage(
          "The product price has changed. Refresh the page before adding it."
        );
        return;
      }

      const cart = readCart(catalogue);

      const line = cart.find(
        item =>
          item.id === product.id &&
          item.size === size
      );

      const requested = onAdded ? 1 : quantity;
      const nextQuantity = (line?.quantity ?? 0) + requested;

      const limit = Math.min(
        maxQuantity,
        latest[size] ?? 0
      );

      if (nextQuantity > limit) {
        setMessage(
          limit === 0
            ? "This size is sold out."
            : `You can add a maximum of ${limit} units in this size.`
        );
        return;
      }

      if (line) {
        line.quantity += requested;
      } else {
        cart.push({
          id: product.id,
          size,
          quantity: requested
        });
      }

      localStorage.setItem(
        "unblak-cart",
        JSON.stringify(cart)
      );

      if (onAdded) onAdded(cart);
      else window.dispatchEvent(new Event("unblak-bag"));

    } catch {
      setMessage(
        "Unable to add this product. Please try again."
      );
    } finally {
      adding.current = false;
      setBusy(false);
    }
  }

  function choose(value: string) {
    setSize(value);
    setQuantity(1);
    setMessage("");
  }

  return (
    <form
      className={
        onAdded
          ? "buy-form quick-add"
          : "buy-form"
      }
      onSubmit={add}
      aria-label={"Add " + product.name + " to bag"}
    >

      <fieldset disabled={loading || busy || !!error}>
        <legend>{label}{size && !loading && !error ? " · " + size : ""}</legend>
        <div className="size-options six-size-options">
          {product.sizes.map(value => <label key={value}><input required type="radio" name={id} value={value} checked={size===value} disabled={(stock[value]??0)===0} onChange={()=>choose(value)}/><span>{value}</span></label>)}
        </div>
      </fieldset>
      {!onAdded && !soldOut && !loading && !error && <div className="six-buy-quantity">
        <span>Quantity</span>
        <div><button type="button" aria-label="Decrease quantity" disabled={!size || busy || quantity<=1} onClick={()=>setQuantity(q=>Math.max(1,q-1))}>−</button><output aria-live="polite">{quantity}</output><button type="button" aria-label="Increase quantity" disabled={!size || busy || quantity>=quantityLimit} onClick={()=>setQuantity(q=>Math.min(quantityLimit,q+1))}>+</button></div>
      </div>}

      <button
        className="button primary"
        type="submit"
        disabled={
          loading ||
          busy ||
          !!error ||
          !size ||
          available === 0
        }
      >
        {loading
          ? "Checking stock..."
          : busy
          ? "Adding..."
          : error
          ? "Stock unavailable"
          : soldOut
          ? "Sold Out"
          : size && available === 0
          ? "Sold Out"
          : size ? "Add to bag — " + money(product.price * (onAdded ? 1 : quantity)) : "Select size"}
      </button>

      <p className="launch-hint" role="status">
        {loading
          ? "Checking availability..."
          : error
          ? error
          : soldOut
          ? "Currently out of stock."
          : !size
          ? "Select your preferred size."
          : available === 0
          ? "This size is sold out."
          : "In stock"}
      </p>

      {error && <button className="six-link" type="button" onClick={()=>setRetry(n=>n+1)}>Retry availability</button>}
      {message && (
        <p className="feedback error" role="status">
          {message}
        </p>
      )}

    </form>
  );
}