import { Suspense } from "react";
import App from "@/components/swivt/App";

/** The app sits above its pages, so moving between them keeps its cart and session. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Addresses only known on a request, such as one restaurant's, wait here. */}
      <Suspense>
        <App />
      </Suspense>
      {children}
    </>
  );
}
