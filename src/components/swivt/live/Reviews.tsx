"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import type { Order, OrderReview, Rating, RestaurantReview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Dialog } from "../Dialog";
import { ApiForm, Loaded, moment, useApi, useToast } from "./kit";

const day = (iso: string) => moment(iso).split(", ").slice(0, -1).join(", ");
export const reviewCount = (count: number) => `${count} ${count === 1 ? "review" : "reviews"}`;

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className={cn("flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden
          className={cn("size-4", star <= value ? "text-brand" : "text-input")}
          fill={star <= value ? "currentColor" : "none"}
          strokeWidth={1.75}
        />
      ))}
    </span>
  );
}

/** A restaurant's average, beside its name. Nothing before its first review. */
export function RatingMark({ rating }: { rating?: Rating }) {
  if (!rating) return null;
  return (
    <span
      className="flex shrink-0 items-center gap-1 text-[13px] font-semibold tabular-nums"
      aria-label={`Rated ${rating.average} out of 5, ${reviewCount(rating.count)}`}
    >
      <Star aria-hidden className="size-3.5 text-brand" fill="currentColor" />
      {rating.average.toFixed(1)}
    </span>
  );
}

function Reply({ reply, name }: { reply: NonNullable<OrderReview["reply"]>; name: string }) {
  return (
    <div className="mt-3 rounded-[14px] bg-muted px-4 py-3 text-sm">
      <b className="font-semibold">{name} replied</b>
      <p className="mt-1 whitespace-pre-line">{reply.body}</p>
    </div>
  );
}

/** What customers said about a restaurant, the newest first. */
export function ReviewsDialog({ slug, name, close }: { slug: string; name: string; close: () => void }) {
  const [page, setPage] = useState(1);
  const reviews = useApi<RestaurantReview[]>(
    `catalog/restaurants/${encodeURIComponent(slug)}/reviews?page=${page}`,
  );
  const last = reviews.meta?.last_page ?? 1;
  return (
    <Dialog title="Reviews" close={close}>
      <Loaded from={reviews}>
        {(list) => (
          <>
            {!list.length && <p className="text-sm text-muted-foreground">There are no reviews yet.</p>}
            <ul>
              {list.map((review) => (
                <li key={review.id} className="border-b border-border py-5 first:pt-0 last:border-0">
                  <div className="flex items-center justify-between gap-4">
                    <b className="truncate text-[15px] font-semibold">{review.author ?? "A customer"}</b>
                    <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">
                      {day(review.created_at)}
                    </span>
                  </div>
                  <Stars value={review.restaurant_rating} className="mt-1.5" />
                  {review.comment && (
                    <p className="mt-2 text-[15px] leading-6 break-words whitespace-pre-line">{review.comment}</p>
                  )}
                  <p className="mt-2 text-[13px] text-muted-foreground tabular-nums">
                    {[
                      `Food ${review.food_rating} of 5`,
                      ...(review.delivery_rating ? [`Delivery ${review.delivery_rating} of 5`] : []),
                    ].join(" · ")}
                  </p>
                  {review.reply && <Reply reply={review.reply} name={name} />}
                </li>
              ))}
            </ul>
            {last > 1 && (
              <div className="live-actions mt-4">
                <Button variant="outline" size="action" disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Newer
                </Button>
                <Button variant="outline" size="action" disabled={page >= last} onClick={() => setPage(page + 1)}>
                  Older
                </Button>
              </div>
            )}
          </>
        )}
      </Loaded>
    </Dialog>
  );
}

/** Five stars to choose from. They are radio buttons, so the arrow keys work. */
function StarChoice({ label, name, optional }: { label: string; name: string; optional?: boolean }) {
  const [value, setValue] = useState(0);
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-4">
      <legend className="float-left text-[15px] font-medium">
        {label}
        {optional && " (optional)"}
      </legend>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            className="grid! size-11 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-foreground"
          >
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => setValue(star)}
              className="sr-only"
              aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
            />
            <Star
              aria-hidden
              className={cn("size-7", star <= value ? "text-brand" : "text-muted-foreground")}
              fill={star <= value ? "currentColor" : "none"}
              strokeWidth={1.5}
            />
          </label>
        ))}
      </span>
    </fieldset>
  );
}

/** The customer's review of an order they received, or the way to write it. */
export function ReviewPanel({ order, reload }: { order: Order; reload: () => void }) {
  const toast = useToast();
  const [writing, setWriting] = useState(false);
  const { review } = order;
  // The API sends this only for an order that was handed over.
  if (review === undefined) return null;
  return (
    <section className="ops-panel p-6" aria-label="Your review">
      {review ? (
        <>
          <h3 className="text-[15px] font-semibold">Your review</h3>
          <Stars value={review.restaurant_rating} className="mt-2" />
          {review.comment && (
            <p className="mt-2 text-[15px] leading-6 break-words whitespace-pre-line">{review.comment}</p>
          )}
          <p className="mt-2 text-[13px] text-muted-foreground tabular-nums">
            {[
              `Food ${review.food_rating} of 5`,
              ...(review.delivery_rating ? [`Delivery ${review.delivery_rating} of 5`] : []),
            ].join(" · ")}
          </p>
          {review.hidden && (
            <p className="mt-2 text-sm text-muted-foreground">DumaBuy has hidden this review from others.</p>
          )}
          {review.reply && <Reply reply={review.reply} name={order.restaurant.name} />}
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold">How was it?</h3>
            <p className="mt-1 text-sm text-muted-foreground">Your review helps others choose.</p>
          </div>
          <Button size="pill" onClick={() => setWriting(true)}>
            Write a review
          </Button>
        </div>
      )}
      {writing && (
        <Dialog title={`Review ${order.restaurant.name}`} close={() => setWriting(false)}>
          <ApiForm
            submit="Post review"
            send={async (values) => {
              const stars = (name: string) => Number(values.text(name)) || null;
              if (!stars("restaurant_rating") || !stars("food_rating"))
                throw new ApiError("Choose stars for the restaurant and the food.", 0);
              try {
                await api("POST", `me/orders/${order.reference}/review`, {
                  restaurant_rating: stars("restaurant_rating"),
                  food_rating: stars("food_rating"),
                  ...(order.channel === "delivery" && { delivery_rating: stars("delivery_rating") }),
                  comment: values.text("comment") || null,
                });
              } catch (error) {
                // It may have been sent before, when the answer was lost.
                if (error instanceof ApiError && error.code === "already_reviewed") reload();
                throw error;
              }
              reload();
              toast("Your review is posted");
              setWriting(false);
            }}
          >
            <StarChoice label="Restaurant" name="restaurant_rating" />
            <StarChoice label="Food" name="food_rating" />
            {order.channel === "delivery" && <StarChoice label="Delivery" name="delivery_rating" optional />}
            <Label>
              Tell others about it (optional)
              <Textarea name="comment" maxLength={1000} />
            </Label>
            <p className="text-sm!">
              Everyone can read this with your first name. You can’t change it once it’s posted.
            </p>
          </ApiForm>
        </Dialog>
      )}
    </section>
  );
}
