/** The `checkout` object the API returns for an escrow order or a plan invoice. */
export type GatewayCheckout = {
  provider?: string | null;
  paymentSessionId?: string | null;
  checkoutUrl?: string | null;
};

type CashfreeMode = "sandbox" | "production";
type CashfreeSdk = (options: { mode: CashfreeMode }) => {
  checkout(options: { paymentSessionId: string; redirectTarget: "_self" }): Promise<{ error?: { message?: string } } | undefined>;
};

declare global {
  interface Window {
    Cashfree?: CashfreeSdk;
  }
}

const SDK_URL = "https://sdk.cashfree.com/js/v3/cashfree.js";
/** Must match the API's CASHFREE_ENV. */
const MODE: CashfreeMode = process.env.NEXT_PUBLIC_CASHFREE_MODE === "production" ? "production" : "sandbox";

let loading: Promise<CashfreeSdk> | null = null;

function loadCashfree(): Promise<CashfreeSdk> {
  if (window.Cashfree) return Promise.resolve(window.Cashfree);
  loading ??= new Promise<CashfreeSdk>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null; // let the next tap try again
      script.remove();
      reject(new Error("Could not open the payment page. Check your connection and try again."));
    };
    script.src = SDK_URL;
    script.onload = () => (window.Cashfree ? resolve(window.Cashfree) : fail());
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}

/** Sends the payer to the gateway. Cashfree gives a session id to open with its SDK; other providers give a URL. */
export async function openCheckout(checkout: GatewayCheckout): Promise<void> {
  if (checkout.provider === "CASHFREE" && checkout.paymentSessionId) {
    const cashfree = await loadCashfree();
    const result = await cashfree({ mode: MODE }).checkout({ paymentSessionId: checkout.paymentSessionId, redirectTarget: "_self" });
    if (result?.error) throw new Error(result.error.message ?? "Could not open the payment page.");
  } else if (checkout.checkoutUrl) {
    window.location.href = checkout.checkoutUrl;
  }
}

/**
 * Where the gateway sends the payer back. Cashfree fills in `{order_id}` itself; `from` is the page the payment
 * started on, so the result page can take the payer back there.
 */
export const paymentReturnUrl = (kind: "agreement" | "plan") =>
  `${window.location.origin}/payments/return?kind=${kind}&from=${encodeURIComponent(window.location.pathname)}&order_id={order_id}`;
