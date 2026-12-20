"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { ModifierChoice } from "@/lib/types";
import { Dialog } from "./Dialog";
import { MOST, NOTE } from "./cart";
import { useCommerce } from "./Commerce";
import { kwacha } from "./live/kit";

const rule = ({ min_selections: min, max_selections: max }: ModifierChoice) =>
  min === 0 ? `Choose up to ${max}` : min === max ? `Choose ${min}` : `Choose ${min} to ${max}`;

export function ProductDetails() {
  const commerce = useCommerce();
  const { cart } = commerce;
  const dish = commerce.dish!;
  const { item, groups, from, line } = dish;
  const sizes = item.variants.filter((variant) => variant.available);
  const [size, setSize] = useState(
    sizes.find((variant) => (line ? variant.id === line.variant_id : variant.is_default)) ??
      sizes[0],
  );
  const [extras, setExtras] = useState<number[]>(
    line?.modifiers.flatMap((group) => group.option_ids) ?? [],
  );
  const [quantity, setQuantity] = useState(line?.quantity ?? 1);
  const [instructions, setInstructions] = useState(line?.instructions ?? "");
  const [added, setAdded] = useState(false);
  const [problem, setProblem] = useState("");
  const cartFrom = cart.from;
  const replacing = cartFrom !== null && cartFrom.branchId !== from.branchId;
  const chosenIn = (group: ModifierChoice) =>
    group.options.filter((option) => option.available && extras.includes(option.id));
  const picked = groups.flatMap(chosenIn);
  const unit =
    (size?.price_minor ?? 0) + picked.reduce((sum, option) => sum + option.price_minor, 0);
  const missing = groups.find((group) => chosenIn(group).length < group.min_selections);

  const toggle = (group: ModifierChoice, id: number) => {
    const without = extras.filter((value) =>
      // A group that takes one choice swaps it; others only drop the one pressed.
      group.max_selections === 1
        ? !group.options.some((option) => option.id === value)
        : value !== id,
    );
    setExtras(extras.includes(id) ? without : [...without, id]);
  };

  return (
    <Dialog title={added ? "A good choice" : "Make it yours"} close={() => commerce.setDish(null)}>
      {added ? (
        <div className="quote-success">
          <span>
            <Check size={32} />
          </span>
          <h3>Added to your bag</h3>
          <p>
            {quantity} × {item.name}
            <br />
            Your selection is ready in the cart.
          </p>
          <Button size="pill" onClick={() => commerce.setDish(null)}>
            Keep exploring
            <ShoppingBag size={16} />
          </Button>
        </div>
      ) : (
        <>
          {item.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="product-detail-image" src={item.image.url} alt={item.name} />
          )}
          <form
            className="product-form"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!size || missing || cart.busy) return;
              setProblem("");
              const choices = {
                variant_id: size.id,
                modifiers: groups
                  .map((group) => ({
                    group_id: group.id,
                    option_ids: chosenIn(group).map((option) => option.id),
                  }))
                  .filter((group) => group.option_ids.length),
                quantity,
                instructions: instructions.trim() || null,
              };
              const shown = {
                price: unit,
                options: [
                  ...(item.variants.length > 1 ? [size.name] : []),
                  ...picked.map((option) => option.name),
                ].join(" · "),
              };
              try {
                if (line) {
                  await cart.edit(line.id, choices, shown);
                  commerce.setDish(null);
                } else {
                  await cart.add(dish, choices, shown);
                  setAdded(true);
                }
              } catch (error) {
                setProblem(
                  error instanceof ApiError ? error.message : "Something went wrong. Try again.",
                );
              }
            }}
          >
            <div className="dish-heading">
              <span>{from.name}</span>
              <h2>{item.name}</h2>
              {item.description && <p>{item.description}</p>}
            </div>
            <div className="allergen-note">
              {item.allergen_info ??
                "The restaurant hasn’t listed allergens for this dish. For dietary needs, check with them before ordering."}
            </div>
            {replacing && (
              <div className="allergen-note">
                <b>Start a new order?</b>
                <br />
                Your cart contains food from{" "}
                {cartFrom.slug === from.slug ? "another branch" : cartFrom.name}. Adding this dish
                will replace that cart so your order comes from one kitchen.
              </div>
            )}
            {item.variants.length > 1 && (
              <fieldset className="option-fieldset">
                <legend>
                  Choose a size <small>Required</small>
                </legend>
                <RadioGroup
                  aria-label="Size"
                  className="gap-0"
                  value={size?.id ?? null}
                  onValueChange={(id) => setSize(sizes.find((variant) => variant.id === id) ?? size)}
                >
                  {item.variants.map((variant) => (
                    <Label key={variant.id}>
                      <RadioGroupItem
                        value={variant.id}
                        disabled={!variant.available}
                        className="size-5 [&_[data-slot=radio-group-indicator]]:size-full"
                      />
                      <span>{variant.name}</span>
                      <b>{variant.available ? kwacha(variant.price_minor) : "Sold out"}</b>
                    </Label>
                  ))}
                </RadioGroup>
              </fieldset>
            )}
            {groups.map((group) => (
              <fieldset className="option-fieldset" key={group.id}>
                <legend>
                  {group.name} <small>{rule(group)}</small>
                </legend>
                {group.options.map((option) => {
                  const checked = extras.includes(option.id);
                  const full =
                    group.max_selections > 1 && chosenIn(group).length >= group.max_selections;
                  return (
                    <Label key={option.id}>
                      <Checkbox
                        disabled={!option.available || (full && !checked)}
                        checked={checked}
                        onCheckedChange={() => toggle(group, option.id)}
                        className="size-5 rounded-[6px]"
                      />
                      <span>{option.name}</span>
                      <b>
                        {!option.available
                          ? "Sold out"
                          : option.price_minor
                            ? `+ ${kwacha(option.price_minor)}`
                            : "Included"}
                      </b>
                    </Label>
                  );
                })}
              </fieldset>
            ))}
            <Label>
              Preparation instructions
              <Textarea
                maxLength={NOTE}
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder="Anything the kitchen should know?"
              />
            </Label>
            <div className="product-buy-row">
              <div className="quantity">
                <Button variant="ghost" size="icon"
                  aria-label="Decrease quantity"
                  disabled={quantity === 1}
                  onClick={() => setQuantity(quantity - 1)}
                >
                  <Minus size={16} />
                </Button>
                <span>{quantity}</span>
                <Button variant="ghost" size="icon"
                  aria-label="Increase quantity"
                  disabled={quantity >= MOST}
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus size={16} />
                </Button>
              </div>
              <Button type="submit" size="pill" disabled={!size || Boolean(missing) || cart.busy}>
                {cart.busy
                  ? "One moment"
                  : missing
                    ? `${missing.name}: ${rule(missing).toLowerCase()}`
                    : `${line ? "Update" : replacing ? "Replace cart" : "Add"} · ${kwacha(unit * quantity)}`}
              </Button>
            </div>
            {problem && (
              <p className="form-error" role="alert">
                {problem}
              </p>
            )}
          </form>
        </>
      )}
    </Dialog>
  );
}
