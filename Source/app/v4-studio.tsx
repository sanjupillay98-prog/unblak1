"use client";

import { useState, useEffect } from "react";
import {responsivePhoto} from "./responsive-photos";
import { money, type Product } from "./drop";

export function V4MysteryCan() {
  return (
    <section
      className="wrap v5-can"
      aria-label="Mystery Can"
    >
      <div className="v5-can-image">
        <img
          src="/img/v81/can-front.webp"
          alt="UNBLAK Mystery Can"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="v5-can-copy">
        <p className="v4-kicker">
          THE SEALED OBJECT
        </p>

        <h2>EXPECT THE UNEXPECTED.</h2>

        <p>
          A sealed expression of individuality.
          Designed to be discovered.
          Created to be collected.
        </p>

        <a
          className="v5-editorial-link"
          href="#films"
        >
          EXPLORE THE FILMS
        </a>

        <a
          className="v5-editorial-link"
          href="/pieces/can"
        >
          DISCOVER THE MYSTERY CAN
        </a>
      </div>
    </section>
  );
}

const films = [
  {
    id:"can",
    name:"THE SEALED OBJECT",
    poster:"/img/v81/can-front.webp"
  },
  {
    id:"tracksuit-01",
    name:"FORM AND TEXTURE",
    poster:"/img/editorial/tracksuit-01.webp"
  },
  {
    id:"orbit",
    name:"OBJECT IN ORBIT",
    poster:"/img/editorial/orbit.webp"
  }
];

export function V4Films({order}:{order?:string[]} = {}) {
  const [playing,setPlaying] = useState("");
  const visible=(order?order.flatMap(id=>films.filter(f=>f.id===id)):films).filter(f=>f.id!=="can");
  if(!visible.length)return <span id="films" hidden/>;

  return (
    <section
      id="films"
      className="wrap v4-film-section"
    >
      <p className="v4-kicker">
        UNBLAK / MOTION PICTURES
      </p>

      <h2>DESIGN IN MOTION.</h2>

      <div className="v4-film-grid">
        {visible.map(film => (
          <article
            className="v4-film-card"
            key={film.id}
          >
            {playing === film.id ? (
              <video
                controls
                autoPlay
                muted
                playsInline
                preload="metadata"
                poster={film.poster}
                src={"/films/" + film.id + ".mp4"}
   onError={() => setPlaying("")}
              />
            ) : (
              <button
                className="v4-film-poster"
                onClick={() =>
                  setPlaying(film.id)
                }
                aria-label={"Play " + film.name}
              >
                <img
                  src={film.poster}
                  {...responsivePhoto(film.poster,"(max-width: 800px) 92vw, 30vw")}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />

                <span className="v4-play">
                  PLAY FILM
                </span>
              </button>
            )}

            <h3>{film.name}</h3>

            {playing === film.id && (
              <button
                className="v4-film-close"
                onClick={() => setPlaying("")}
              >
                CLOSE FILM
              </button>
            )}
          </article>
        ))}
      </div>

      <p className="v4-caption">
        Collection design films.
      </p>
    </section>
  );
}

// 06 - INDIVIDUAL PRODUCT RECOMMENDATIONS

const pairings: Record<string,string[]> = {
  can:["signature-tee","socks","orbit"],
  tee:["jorts","socks","orbit"],
  "signature-tee":["jorts","socks","tribe"],
  jorts:["signature-tee","tee","socks"],
  "tracksuit-01":["socks","orbit","signature-tee"],
  socks:["signature-tee","tracksuit-01","jorts"],
  tribe:["signature-tee","jorts","orbit"],
  orbit:["can","tracksuit-01","tribe"]
};

export function V4Related({
  product
}: {
  product: Product;
}) {
  const [items,setItems] = useState<Product[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          "/api/catalogue",
          {
            signal:controller.signal,
            cache:"no-store"
          }
        );

        if (!response.ok) return;

        const data = await response.json() as {products?:unknown};

        if (!Array.isArray(data.products)) return;

        const catalogue = data.products as Product[];

        const preferred = pairings[product.id] || [];

        const ranked = catalogue.filter(item =>
          item.id !== product.id &&
          item.photos?.length
        ).sort((a,b) => {
          const rank = (item: Product) => {
            const index = preferred.indexOf(item.id);

            if (index >= 0) return index;

            return item.category === product.category
              ? 50 : 100;
          };

          return rank(a)-rank(b);
        });

        setItems(ranked.slice(0,3));
      } catch {
        // Existing catalogue link remains available.
      }
    }

    void load();

    return () => controller.abort();

  },[product.id,product.category]);

  return (
    <section className="v4-related">
      <p className="v4-kicker">
        CURATED FOR THIS PIECE
      </p>

      <h2>COMPLETE THE LOOK.</h2>

      <div className="v4-related-grid">
        {items.map(item => (
          <a
            key={item.id}
            href={"/pieces/" + item.id}
          >
            <img
              src={item.photos[0].src}
              {...responsivePhoto(item.photos[0].src,"(max-width: 800px) 45vw, 30vw")}
              alt={item.name}
              loading="lazy"
              decoding="async"
            />

            <div>
              <strong>{item.name}</strong>
              <span>{money(item.price)}</span>
            </div>
          </a>
        ))}
      </div>

      <a
        href="/#drop"
        className="v4-launch-button"
      >
        EXPLORE THE COLLECTION
      </a>
    </section>
  );
}
