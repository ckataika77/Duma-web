import { customerPages } from "@/components/swivt/pages";

/** The pages that are the same for everyone, made ahead so a refresh opens on them. */
export function generateStaticParams() {
  return customerPages
    .filter((page) => page !== "restaurant")
    .map((page) => ({ path: page === "home" ? [] : [page] }));
}

/** The layout's app shows the page for the address. */
export default function Page() {
  return null;
}
