"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { Dialog } from "./SecondaryPages";
import { useCommerce } from "./Commerce";

export function ProductDetails() {
  const commerce = useCommerce();
  const dish = commerce.dish!;
  const [size, setSize] = useState("Regular");
  const [extras, setExtras] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState("");
  const [added, setAdded] = useState(false);
  const replacing = commerce.lines.length > 0 && commerce.lines[0].place !== dish.place;
  const unitPrice = dish.price + (size === "Large" ? 2500 : 0) + extras.length * 1200;
  return (
    <Dialog title={added ? "A good choice." : "Make it yours"} close={() => commerce.setDish(null)}>
      {added ? (
        <div className="quote-success">
          <span>
            <Check size={32} />
          </span>
          <h3>Added to your bag</h3>
          <p>
            {quantity} × {dish.name}
            <br />
            Your selection is ready in the cart.
          </p>
          <button className="form-submit" onClick={() => commerce.setDish(null)}>
            Keep exploring
            <ShoppingBag size={16} />
          </button>
        </div>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="product-detail-image" src={dish.image} alt={dish.name} />
          <form
            className="product-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (replacing) commerce.clear();
              commerce.add(
                { ...dish, price: unitPrice },
                quantity,
                [size, ...extras].join(" · "),
                instructions,
              );
              setAdded(true);
            }}
          >
            <div className="dish-heading">
              <span>{dish.place}</span>
              <h2>{dish.name}</h2>
              <p>
                A freshly prepared favourite with seasonal ingredients and our signature house
                dressing.
              </p>
            </div>
            <div className="allergen-note">
              Contains possible allergens: dairy, wheat and nuts. For dietary needs, check with the
              restaurant before ordering.
            </div>
            {replacing && (
              <div className="allergen-note">
                <b>Start a new order?</b>
                <br />
                Your cart contains food from {commerce.lines[0].place}. Adding this dish will
                replace that cart so your order comes from one kitchen.
              </div>
            )}
            <fieldset className="option-fieldset">
              <legend>
                Choose your portion <small>Required</small>
              </legend>
              {["Regular", "Large"].map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="portion"
                    checked={size === option}
                    onChange={() => setSize(option)}
                  />
                  <span>{option}</span>
                  <b>{option === "Regular" ? "Included" : "+ MWK 2,500"}</b>
                </label>
              ))}
            </fieldset>
            <fieldset className="option-fieldset">
              <legend>
                A little extra <small>Optional</small>
              </legend>
              {["Avocado", "Roasted vegetables", "Extra house sauce"].map((option) => (
                <label key={option}>
                  <input
                    type="checkbox"
                    checked={extras.includes(option)}
                    onChange={() =>
                      setExtras(
                        extras.includes(option)
                          ? extras.filter((item) => item !== option)
                          : [...extras, option],
                      )
                    }
                  />
                  <span>{option}</span>
                  <b>+ MWK 1,200</b>
                </label>
              ))}
            </fieldset>
            <label>
              Preparation instructions
              <textarea
                maxLength={250}
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder="Anything the kitchen should know?"
              />
            </label>
            <div className="product-buy-row">
              <div className="quantity">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity === 1}
                  onClick={() => setQuantity(quantity - 1)}
                >
                  <Minus size={16} />
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= 20}
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus size={16} />
                </button>
              </div>
              <button className="form-submit">
                {replacing ? "Replace cart" : "Add"} · MWK {(unitPrice * quantity).toLocaleString()}
                <Plus size={17} />
              </button>
            </div>
          </form>
        </>
      )}
    </Dialog>
  );
}
