'use client';

import { useEffect, useState, useRef, useCallback, useMemo, Suspense } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Download, Share2, Loader2 } from 'lucide-react';

const o = {
  PHONEPE: 1,
  PAYTM: 2,
  QR: 3
};

function getUrlParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const sp = new URLSearchParams(window.location.search);
    return sp.get(key);
  } catch {
    return null;
  }
}

function getRouteIdFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const path = window.location.pathname;
    const parts = path.split('/payment/');
    if (parts.length > 1) {
      return decodeURIComponent(parts[1].split('?')[0]);
    }
  } catch {}
  return '';
}

function formatRupeeDecimal(amount: number): string {
  const clean = Number.isFinite(amount) ? amount : 0;
  return `₹${clean.toLocaleString('en-IN')}.00`;
}

function PaymentPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const paramsId = useMemo(() => {
    if (typeof window !== 'undefined') {
      const fromUrl = getRouteIdFromUrl();
      if (fromUrl && fromUrl !== '_') return fromUrl;
    }
    if (pathname) {
      const parts = pathname.split('/payment/');
      if (parts.length > 1 && parts[1] && parts[1] !== '_') {
        return decodeURIComponent(parts[1].split('?')[0]);
      }
    }
    return '';
  }, [pathname]);
  const [initialTxnId] = useState<string | null>(() => getUrlParam('txnid'));
  const [initialOrderId] = useState<string | null>(() => getUrlParam('orderId'));

  // Parsing route params safely (preserves existing checkout -> /payment/[selling].[mrp] flow)
  const { selling, mrp } = (() => {
    try {
      const rawId = paramsId || getRouteIdFromUrl();
      if (!rawId) return { selling: 0, mrp: 0 };
      const t = rawId.split('.');
      const s = parseInt((t[0] || '0').replace(/[^0-9]/g, ''), 10) || 0;
      const m = parseInt((t[1] || '0').replace(/[^0-9]/g, ''), 10) || s;
      return { selling: s, mrp: m };
    } catch {
      return { selling: 0, mrp: 0 };
    }
  })();

  const [user, setUser] = useState<any>({});
  const [cartData, setCartData] = useState<any>(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedData = JSON.parse(localStorage.getItem('data') || '{}');
        const items = JSON.parse(localStorage.getItem('cart_items') || localStorage.getItem('cart') || '[]');
        let name = storedData?.name;
        let image = storedData?.image || storedData?.imageUrl;
        let id = storedData?.productId || storedData?.id;

        if (Array.isArray(items) && items.length > 0) {
          if (!name) name = items[0].name;
          if (!image) image = items[0].imageUrl || items[0].image || items[0].image_url;
          if (!id) id = items[0].productId || items[0].id;
        }

        return {
          ...storedData,
          name: name || storedData?.name || '',
          image: image || storedData?.image || '',
          imageUrl: image || storedData?.imageUrl || '',
          id: id || storedData?.id || ''
        };
      } catch {}
    }
    return {};
  });

  const [selectedMethod, setSelectedMethod] = useState<number>(o.PHONEPE);

  // Payment settings & backend intent states (100% preserved from /api/initiate-payment)
  const [txnid, setTxnid] = useState('');
  const [paytmIntent, setPaytmIntent] = useState('');
  const [phonepeIntent, setPhonepeIntent] = useState('');
  const [gpayIntent, setGpayIntent] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [upiUrl, setUpiUrl] = useState('');

  const [upiId, setUpiId] = useState('03400C123L@mairtel');
  const [phonepeUpiId, setPhonepeUpiId] = useState('03400C123L@mairtel');
  const [paytmUpiId, setPaytmUpiId] = useState('03400C123L@mairtel');
  const [merchantName, setMerchantName] = useState('Flpkart');

  const [isLoaded, setIsLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeVerificationApp, setActiveVerificationApp] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  // Synchronized countdown timer shared with Home page ('shared_offer_ends_at' - same start & same end time)
  const [offerTimer, setOfferTimer] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('shared_offer_ends_at');
        if (stored) {
          const remaining = Math.floor((parseInt(stored, 10) - Date.now()) / 1000);
          if (remaining > 0) return remaining;
        }
      } catch {}
    }
    return 15 * 60;
  });
  const pollingRef = useRef(false);
  const initiatingRef = useRef(false);

  // Dynamic Extra Discount calculation matching reference payment page (6% / 4% / 2%)
  const discountPct = selectedMethod === o.PHONEPE ? 6 : selectedMethod === o.PAYTM ? 4 : 2;
  const extraDiscount = selling > 0 ? Math.floor(selling * (discountPct / 100)) : 0;
  const finalPayable = selling > 0 ? Math.max(1, selling - extraDiscount) : 0;

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('user') || '{}'));
      const parsedData = JSON.parse(localStorage.getItem('data') || '{}');
      setCartData((prev: any) => ({ ...prev, ...parsedData }));
    } catch (e) {
      console.error('Local storage error:', e);
    }
  }, []);

  // Sync every second with exact same 'shared_offer_ends_at' timestamp as Home & Product pages
  useEffect(() => {
    const syncSharedOfferTime = () => {
      const now = Date.now();
      const stored = localStorage.getItem('shared_offer_ends_at');
      if (stored) {
        const endsAt = parseInt(stored, 10);
        const remaining = Math.floor((endsAt - now) / 1000);
        if (remaining > 0) {
          setOfferTimer(remaining);
          return;
        }
      }
      const newEndsAt = now + 15 * 60 * 1000;
      localStorage.setItem('shared_offer_ends_at', newEndsAt.toString());
      setOfferTimer(15 * 60);
    };

    syncSharedOfferTime();
    const timer = setInterval(syncSharedOfferTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Initiate Payment Intent using existing backend settings (/api/initiate-payment)
  useEffect(() => {
    if (isLoaded || errorMessage || !selling || selling <= 0 || initiatingRef.current) return;

    const queryTxnId = getUrlParam('txnid') || initialTxnId;
    if (queryTxnId) {
      initiatingRef.current = true;
      setTxnid(queryTxnId);
      const setupExistingIntents = async () => {
        try {
          const res = await fetch('/api/initiate-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              amount: selling,
              productinfo: cartData?.name || 'Order',
              firstname: user?.firstname || '',
              email: user?.email || '',
              phone: user?.phone || '',
              txnid: queryTxnId,
              orderId: getUrlParam('orderId') || initialOrderId
            })
          });
          const t = await res.json();
          if (t.success) {
            setPaytmIntent(t.paytmIntent);
            setPhonepeIntent(t.phonepeIntent);
            setGpayIntent(t.gpayIntent);
            setQrCodeUrl(t.qrCodeUrl);
            setUpiUrl(t.upiUrl);
            if (t.upiId) setUpiId(t.upiId);
            if (t.phonepeUpi) setPhonepeUpiId(t.phonepeUpi);
            if (t.paytmUpi) setPaytmUpiId(t.paytmUpi);
            if (t.merchantName) setMerchantName(t.merchantName);
            setIsLoaded(true);
          } else {
            setErrorMessage(t.error || 'Could not initiate payment details');
            initiatingRef.current = false;
          }
        } catch (e: any) {
          setErrorMessage(e.message || 'Network connection error');
          initiatingRef.current = false;
        }
      };
      setupExistingIntents();
      return;
    }

    const initiateTransaction = async () => {
      initiatingRef.current = true;
      try {
        const res = await fetch('/api/initiate-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: selling,
            productinfo: cartData?.name || 'Order',
            firstname: user?.firstname || user?.username || user?.name || '',
            email: user?.email || '',
            phone: user?.phone || user?.mobile || ''
          })
        });
        const t = await res.json();
        if (!t.success) {
          setErrorMessage(t.error || 'Could not initiate payment');
          initiatingRef.current = false;
          return;
        }
        setTxnid(t.txnid);
        setPaytmIntent(t.paytmIntent);
        setPhonepeIntent(t.phonepeIntent);
        setGpayIntent(t.gpayIntent);
        setQrCodeUrl(t.qrCodeUrl);
        setUpiUrl(t.upiUrl);
        if (t.upiId) setUpiId(t.upiId);
        if (t.phonepeUpi) setPhonepeUpiId(t.phonepeUpi);
        if (t.paytmUpi) setPaytmUpiId(t.paytmUpi);
        if (t.merchantName) setMerchantName(t.merchantName);
        setIsLoaded(true);
      } catch (err: any) {
        setErrorMessage(err.message || 'Network error');
        initiatingRef.current = false;
      }
    };
    initiateTransaction();
  }, [selling, user, cartData, isLoaded, errorMessage, initialTxnId, initialOrderId]);

  // Real-time Automated Verification Polling loop (every 1 second)
  useEffect(() => {
    if (!txnid || !isLoaded) return;

    let isActive = true;
    const pollVerification = async () => {
      while (isActive && !pollingRef.current) {
        try {
          const res = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ txnid })
          });
          const r = await res.json();

          if (!isActive || pollingRef.current) return;

          if (r.status === 'success') {
            pollingRef.current = true;
            router.replace(`/PaymentConfirmation?transactionId=${txnid}&amount=${finalPayable || selling}&status=done&utr=${r.utr || ''}`);
            return;
          }
          if (r.status === 'failure') {
            pollingRef.current = true;
            router.replace(`/PaymentFailed?transactionId=${txnid}&amount=${finalPayable || selling}&amount1=${mrp}&status=Failed`);
            return;
          }
        } catch {
          // Silent retry after delay on network failure
        }
        await new Promise((r) => setTimeout(r, 1000));
      }
    };

    pollVerification();

    return () => {
      isActive = false;
    };
  }, [txnid, isLoaded, router, selling, finalPayable, mrp]);

  const launchIntent = useCallback((intentUrl: string) => {
    if (!intentUrl) return;
    try {
      window.location.href = intentUrl;
    } catch {
      const a = document.createElement('a');
      a.href = intentUrl;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }, []);

  // Preserves exact UPI settings & intent schemes from existing payment configuration
  const handleAppPay = useCallback((app: string, payableAmt: number) => {
    const activePp = (phonepeUpiId || upiId || '03400C123L@mairtel').trim();
    const activePt = (paytmUpiId || upiId || '03400C123L@mairtel').trim();
    const activeName = (merchantName || 'Flpkart').trim();
    const pn_encoded = encodeURIComponent(activeName);

    const randomOrderId = Math.floor(Math.random() * 9000000000) + 1000000000;
    const txnNote = `Paying To Flpkart ORDER${randomOrderId}`;
    const amtNum = parseFloat(String(payableAmt || selling)) || 0;
    const amtStr = amtNum.toFixed(2);

    let intent = '';
    if (app === 'phonepe') {
      try {
        const payload = {
          p2pPaymentCheckoutParams: {
            checkoutType: 'COLLECT',
            initialAmount: Math.round(amtNum * 100),
            note: {
              type: 'text',
              message: txnNote
            },
            supportedInstruments: -1
          },
          contact: {
            type: 'EXTERNAL_MERCHANT',
            name: activeName,
            vpa: activePp
          }
        };
        const base64Data = typeof btoa !== 'undefined' ? btoa(JSON.stringify(payload)) : '';
        intent = `phonepe://native?data=${encodeURIComponent(base64Data)}&id=p2ppayment`;
      } catch {
        intent = phonepeIntent;
      }
    } else if (app === 'paytm') {
      intent = `paytmmp://cash_wallet?pa=${activePt}&pn=${pn_encoded}&am=${amtStr}&cu=INR&tn=${encodeURIComponent(txnNote)}&featuretype=money_transfer`;
    } else if (app === 'gpay') {
      intent = gpayIntent || `tez://upi/pay?pa=${upiId}&pn=${pn_encoded}&am=${amtStr}&cu=INR&tn=${encodeURIComponent(txnNote)}`;
    } else {
      intent = upiUrl || `upi://pay?pa=${activePp}&pn=${pn_encoded}&am=${amtStr}&cu=INR&tn=${encodeURIComponent(txnNote)}&tr=${randomOrderId}`;
    }

    if (intent) {
      setActiveVerificationApp(app);

      if (txnid) {
        fetch('/api/payments/open-upi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ txnid, app })
        }).catch((err) => console.error('Failed to register upi application open:', err));
      }

      setTimeout(() => launchIntent(intent), 50);
    }
  }, [phonepeIntent, gpayIntent, upiUrl, upiId, phonepeUpiId, paytmUpiId, merchantName, selling, launchIntent, txnid]);

  // Dynamic QR URL reflecting selected method's discounted payable amount with configured UPI ID
  const activeQrUrl = (() => {
    if (!finalPayable || finalPayable <= 0) return qrCodeUrl;
    const activeVpa = (upiId || '03400C123L@mairtel').trim();
    const activeName = encodeURIComponent((merchantName || 'Flpkart').trim());
    const encNote = encodeURIComponent(`Paying To Flpkart ${txnid || 'ORDER'}`);
    const dynamicUpi = `upi://pay?pa=${activeVpa}&pn=${activeName}&am=${finalPayable.toFixed(2)}&cu=INR&tn=${encNote}`;
    return `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(dynamicUpi)}&size=300x300`;
  })();

  const handleContinueClick = () => {
    if (selectedMethod === o.PHONEPE) {
      handleAppPay('phonepe', finalPayable);
    } else if (selectedMethod === o.PAYTM) {
      handleAppPay('paytm', finalPayable);
    } else if (selectedMethod === o.QR) {
      setShowQrModal(true);
      if (txnid) {
        fetch('/api/payments/open-upi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ txnid, app: 'qr' })
        }).catch((err) => console.error('Failed to register upi QR open:', err));
      }
    }
  };

  const handleDownloadQr = useCallback(async () => {
    const urlToUse = activeQrUrl || qrCodeUrl;
    if (!urlToUse) return;
    try {
      const res = await fetch(urlToUse);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payment-qr-${txnid || 'upi'}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Download failed:', e);
    }
  }, [activeQrUrl, qrCodeUrl, txnid]);

  const handleShareQr = useCallback(async () => {
    const urlToUse = activeQrUrl || qrCodeUrl;
    if (!urlToUse) return;
    try {
      const res = await fetch(urlToUse);
      const blob = await res.blob();
      const file = new File([blob], `payment-qr-${txnid || 'upi'}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'UPI Payment QR',
          text: `Scan and pay ${formatRupeeDecimal(finalPayable)} securely`
        });
      } else {
        handleDownloadQr();
      }
    } catch {
      handleDownloadQr();
    }
  }, [activeQrUrl, qrCodeUrl, txnid, finalPayable, handleDownloadQr]);

  const formatOfferTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const mStr = mins < 10 ? `0${mins}` : `${mins}`;
    const sStr = secs < 10 ? `0${secs}` : `${secs}`;
    return `${mStr}min ${sStr}sec`;
  };

  const formattedQrTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  if (errorMessage) {
    return (
      <div className="min-h-screen bg-[#f1f3f6] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-md border border-red-200 max-w-sm w-full">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl font-bold">!</span>
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-2">Initialization Error</h2>
          <p className="text-sm text-slate-600 mb-6">{errorMessage}</p>
          <button
            onClick={() => router.push('/')}
            className="w-full bg-[#2874F0] text-white py-3 rounded-xl font-bold text-sm"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f3f6] font-sans flex flex-col items-center">
      <div className="w-full max-w-[520px] min-h-screen bg-[#f1f3f6] pb-[78px] select-none">
        {/* Top Header ("Payments") */}
        <div className="bg-white py-2.5 px-3.5 border-b border-[#e5e7eb] sticky top-0 z-40">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) {
                  router.back();
                } else {
                  let lastProd: string | null = null;
                  try {
                    lastProd = sessionStorage.getItem('last_checkout_product_id');
                  } catch {}
                  router.push(
                    lastProd
                      ? `/checkout?productId=${encodeURIComponent(lastProd)}&step=summary`
                      : '/checkout?step=summary'
                  );
                }
              }}
              aria-label="Back"
              className="p-1.5 -ml-1 flex items-center justify-center cursor-pointer bg-transparent border-none"
            >
              <svg width="19" height="16" viewBox="0 0 19 16" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M17.556 7.847H1M7.45 1L1 7.877l6.45 6.817"
                  stroke="#000"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </button>
            <h4 className="mb-0 ml-2.5 text-[19px] font-medium text-[#212121] leading-tight">
              Payments
            </h4>
          </div>
        </div>

        {/* 3-Step Stepper Card (Exact reference SVG: Address ✓ — Order Summary ✓ — Payment 3) */}
        <div className="bg-white pt-3 pb-1 border-b border-[#dcdcdc] flex justify-center">
          <svg
            width="360"
            height="56"
            viewBox="0 0 360 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="max-w-full h-auto"
          >
            <path fillRule="evenodd" clipRule="evenodd" d="M360 0H0V56H360V0Z" fill="white" />
            <path
              d="M300 27.5C305.247 27.5 309.5 23.2467 309.5 18C309.5 12.7533 305.247 8.5 300 8.5C294.753 8.5 290.5 12.7533 290.5 18C290.5 23.2467 294.753 27.5 300 27.5Z"
              fill="#2874F0"
              stroke="#2874F0"
            />
            <path
              d="M298.785 17.084H299.652C300.09 17.0801 300.436 16.9668 300.689 16.7441C300.947 16.5215 301.076 16.1992 301.076 15.7773C301.076 15.3711 300.969 15.0566 300.754 14.834C300.543 14.6074 300.219 14.4941 299.781 14.4941C299.398 14.4941 299.084 14.6055 298.838 14.8281C298.592 15.0469 298.469 15.334 298.469 15.6895H297.045C297.045 15.252 297.16 14.8535 297.391 14.4941C297.625 14.1348 297.949 13.8555 298.363 13.6562C298.781 13.4531 299.248 13.3516 299.764 13.3516C300.615 13.3516 301.283 13.5664 301.768 13.9961C302.256 14.4219 302.5 15.0156 302.5 15.7773C302.5 16.1602 302.377 16.5215 302.131 16.8613C301.889 17.1973 301.574 17.4512 301.188 17.623C301.656 17.7832 302.012 18.0352 302.254 18.3789C302.5 18.7227 302.623 19.1328 302.623 19.6094C302.623 20.375 302.359 20.9844 301.832 21.4375C301.309 21.8906 300.619 22.1172 299.764 22.1172C298.943 22.1172 298.271 21.8984 297.748 21.4609C297.225 21.0234 296.963 20.4414 296.963 19.7148H298.387C298.387 20.0898 298.512 20.3945 298.762 20.6289C299.016 20.8633 299.355 20.9805 299.781 20.9805C300.223 20.9805 300.57 20.8633 300.824 20.6289C301.078 20.3945 301.205 20.0547 301.205 19.6094C301.205 19.1602 301.072 18.8145 300.807 18.5723C300.541 18.3301 300.146 18.209 299.623 18.209H298.785V17.084Z"
              fill="white"
            />
            <path
              d="M60 27.5C65.2467 27.5 69.5 23.2467 69.5 18C69.5 12.7533 65.2467 8.5 60 8.5C54.7533 8.5 50.5 12.7533 50.5 18C50.5 23.2467 54.7533 27.5 60 27.5Z"
              fill="#F4F8FF"
              stroke="#2874F0"
            />
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M56.13 18.484C56.0382 18.3886 55.9869 18.2614 55.9869 18.129C55.9869 17.9966 56.0382 17.8694 56.13 17.774L56.289 17.612C56.479 17.416 56.789 17.416 56.981 17.612L58.449 19.116C58.641 19.312 58.949 19.316 59.139 19.119L63.024 15.129C63.214 14.935 63.524 14.938 63.713 15.134L63.871 15.298C63.9632 15.3962 64.0136 15.5263 64.0117 15.661C64.0099 15.7957 63.9558 15.9244 63.861 16.02L59.151 20.857C59.1058 20.9039 59.0518 20.9413 58.9921 20.9672C58.9324 20.9931 58.8682 21.0069 58.8031 21.0078C58.738 21.0087 58.6734 20.9968 58.613 20.9726C58.5525 20.9484 58.4975 20.9125 58.451 20.867L56.131 18.484H56.13Z"
              fill="#2874F0"
            />
            <path
              d="M180 27.5C185.247 27.5 189.5 23.2467 189.5 18C189.5 12.7533 185.247 8.5 180 8.5C174.753 8.5 170.5 12.7533 170.5 18C170.5 23.2467 174.753 27.5 180 27.5Z"
              fill="#F4F8FF"
              stroke="#2874F0"
            />
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M176.13 18.484C176.038 18.3886 175.987 18.2614 175.987 18.129C175.987 17.9966 176.038 17.8694 176.13 17.774L176.289 17.612C176.479 17.416 176.789 17.416 176.981 17.612L178.449 19.116C178.641 19.312 178.949 19.316 179.139 19.119L183.024 15.129C183.214 14.935 183.524 14.938 183.713 15.134L183.871 15.298C183.963 15.3962 184.014 15.5263 184.012 15.661C184.01 15.7957 183.956 15.9244 183.861 16.02L179.151 20.857C179.106 20.9039 179.052 20.9413 178.992 20.9672C178.932 20.9931 178.868 21.0069 178.803 21.0078C178.738 21.0087 178.673 20.9968 178.613 20.9726C178.553 20.9484 178.497 20.9125 178.451 20.867L176.131 18.484H176.13Z"
              fill="#2874F0"
            />
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M78 17.5H162V18.5H78V17.5ZM198 17.5H282V18.5H198V17.5Z"
              fill="#2874F0"
            />
            <text x="60" y="43" textAnchor="middle" fill="#666666" fontSize="12" fontFamily="Arial, sans-serif">
              Address
            </text>
            <text x="180" y="43" textAnchor="middle" fill="#666666" fontSize="12" fontFamily="Arial, sans-serif">
              Order Summary
            </text>
            <text x="300" y="43" textAnchor="middle" fill="#212121" fontSize="12" fontWeight="600" fontFamily="Arial, sans-serif">
              Payment
            </text>
          </svg>
        </div>

        {/* Countdown Timer + Payment Option Cards */}
        <div className="bg-white my-1.5 py-2.5 px-3.5 border-y border-[#dcdcdc]">
          {/* Offer Ends In Countdown */}
          <div className="text-center py-3.5 font-bold">
            <h4 className="text-[17px] font-bold text-[#212121] m-0">
              Offer ends in{' '}
              <span style={{ color: 'rgb(251, 100, 27)' }} className="tabular-nums">
                {formatOfferTimer(offerTimer)}
              </span>
            </h4>
          </div>

          {/* 1. PhonePe (Extra 6% OFF) */}
          <div
            onClick={() => setSelectedMethod(o.PHONEPE)}
            className="w-full mb-[11px] rounded-[10px] bg-white cursor-pointer transition-colors"
            style={{
              border: selectedMethod === o.PHONEPE ? '1.5px solid #367dfb' : '1px solid #ccc'
            }}
          >
            <div className="flex items-center justify-between w-full p-[15px]">
              <div className="flex items-center">
                <img
                  src="/uploads/phonepe_pay_logo.svg"
                  alt="PhonePe"
                  className="w-[40px] h-[40px] p-[6px] object-contain shrink-0"
                />
                <span className="text-[18px] text-[#212121] font-normal ml-[13px]">
                  PhonePe
                </span>
              </div>
              <span
                style={{
                  fontSize: '12px',
                  background: '#e4f8e8',
                  color: '#069e06',
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: '4px'
                }}
              >
                Extra 6% OFF
              </span>
            </div>
          </div>

          {/* 2. Paytm (Extra 4% OFF) */}
          <div
            onClick={() => setSelectedMethod(o.PAYTM)}
            className="w-full mb-[11px] rounded-[10px] bg-white cursor-pointer transition-colors"
            style={{
              border: selectedMethod === o.PAYTM ? '1.5px solid #367dfb' : '1px solid #ccc'
            }}
          >
            <div className="flex items-center justify-between w-full p-[15px]">
              <div className="flex items-center">
                <img
                  src="/uploads/paytm_pay_logo.png"
                  alt="Paytm"
                  className="w-[40px] h-[40px] p-[6px] object-contain shrink-0"
                />
                <span className="text-[18px] text-[#212121] font-normal ml-[13px]">
                  Paytm
                </span>
              </div>
              <span
                style={{
                  fontSize: '12px',
                  background: '#e4f8e8',
                  color: '#069e06',
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: '4px'
                }}
              >
                Extra 4% OFF
              </span>
            </div>
          </div>

          {/* 3. Scan To Pay (Extra 2% OFF) */}
          <div
            onClick={() => setSelectedMethod(o.QR)}
            className="w-full mb-[6px] rounded-[10px] bg-white cursor-pointer transition-colors"
            style={{
              border: selectedMethod === o.QR ? '1.5px solid #367dfb' : '1px solid #ccc'
            }}
          >
            <div className="flex items-center justify-between w-full p-[15px]">
              <div className="flex items-center">
                <img
                  src="/uploads/scan_to_pay_logo.png"
                  alt="Scan To Pay"
                  className="w-[40px] h-[40px] p-[4px] object-contain shrink-0"
                />
                <span className="text-[18px] text-[#212121] font-normal ml-[13px]">
                  Scan To Pay
                </span>
              </div>
              <span
                style={{
                  fontSize: '12px',
                  background: '#e4f8e8',
                  color: '#069e06',
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: '4px'
                }}
              >
                Extra 2% OFF
              </span>
            </div>
          </div>
        </div>

        {/* Price Details Section */}
        <div className="bg-white px-4 py-5 mb-2 border-y border-[#dcdcdc]" id="price-detail">
          <h3 className="text-[19px] font-medium text-[#212121] mb-3">Price Details</h3>
          <div className="mt-2">
            <div className="flex items-center justify-between my-3 text-[14px] text-[#212121]">
              <span>Price (1 item)</span>
              <span>{formatRupeeDecimal(selling)}</span>
            </div>

            {extraDiscount > 0 ? (
              <div className="flex items-center justify-between my-3 text-[14px]">
                <span className="text-[#212121]">Extra Discount</span>
                <span className="font-bold" style={{ color: '#069e06' }}>
                  - {formatRupeeDecimal(extraDiscount)}
                </span>
              </div>
            ) : null}

            <div className="flex items-center justify-between my-3 text-[14px]">
              <span className="text-[#212121]">Delivery Charges</span>
              <span style={{ color: '#069e06' }}>FREE</span>
            </div>

            <div
              className="flex items-center justify-between mt-3 pt-3 text-[14px] text-[#212121]"
              style={{ borderTop: '1px dashed #e5e7eb' }}
            >
              <span>Amount Payable</span>
              <span>{formatRupeeDecimal(finalPayable)}</span>
            </div>
          </div>
        </div>

        {/* Bottom Trust Badges & Secure Payment By Banner (Downloaded from reference site) */}
        <div className="bg-white">
          <img
            src="/uploads/SecurePay.jpg"
            alt="7 Day Return, 7 Day Refunds, Genuine Products, Delivery in 2 Days - Secure Payment By PhonePe, Paytm, UPI"
            className="w-full h-auto block"
          />
        </div>
      </div>

      {/* Sticky Bottom Footer Bar */}
      <div
        className="fixed bottom-0 left-0 right-0 z-40 bg-white"
        style={{ boxShadow: '-4px 3px 7px #bdbbbb' }}
      >
        <div className="w-full max-w-[520px] mx-auto p-3 flex items-center justify-between">
          <div className="flex flex-col justify-center">
            {extraDiscount > 0 ? (
              <del className="text-[#6c757d] text-[12px] leading-tight">
                {formatRupeeDecimal(selling)}
              </del>
            ) : mrp > selling ? (
              <del className="text-[#6c757d] text-[12px] leading-tight">
                {formatRupeeDecimal(mrp)}
              </del>
            ) : null}
            <span className="text-[17px] text-[#212121] font-normal leading-tight">
              {formatRupeeDecimal(finalPayable)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleContinueClick}
            className="w-[170px] h-[40px] rounded-[2px] text-[14px] text-black font-normal flex items-center justify-center cursor-pointer active:scale-[0.99] transition-transform"
            style={{
              background: '#ffc200',
              border: '1px solid #ffc200'
            }}
          >
            Continue
          </button>
        </div>
      </div>

      {/* Scannable Payment QR Modal Overlay (for Scan To Pay) */}
      {showQrModal ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1050,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 16,
              padding: 20,
              maxWidth: 360,
              width: '100%',
              position: 'relative',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <button
              onClick={() => setShowQrModal(false)}
              aria-label="Close"
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: 'none',
                background: '#f1f1f1',
                color: '#444',
                fontSize: 18,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              &times;
            </button>

            <h4 style={{ margin: '0 0 4px', fontWeight: 700, textAlign: 'center', fontSize: 16, color: '#111' }}>
              Scan QR to Pay
            </h4>
            <p style={{ margin: 0, color: '#666', fontSize: 13, textAlign: 'center' }}>
              Amount: <strong>{formatRupeeDecimal(finalPayable)}</strong>
            </p>

            <div
              style={{
                margin: '16px auto',
                background: '#fff',
                padding: 12,
                borderRadius: 12,
                border: '1px solid #eee',
                display: 'flex',
                justifyContent: 'center'
              }}
            >
              {activeQrUrl ? (
                <img src={activeQrUrl} alt="Payment QR" style={{ width: 220, height: 220, display: 'block' }} />
              ) : (
                <div style={{ width: 220, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  <Loader2 className="animate-spin h-8 w-8 text-[#2874F0]" />
                </div>
              )}
            </div>

            <div style={{ textAlign: 'center', margin: '0 0 12px' }}>
              <span style={{ display: 'inline-block', color: '#666', fontSize: 12 }}>QR expires in </span>
              <span
                style={{
                  display: 'inline-block',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: 16,
                  color: offerTimer < 60 ? '#d32f2f' : '#222',
                  marginLeft: 4
                }}
              >
                {formattedQrTimer(offerTimer)}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleDownloadQr}
                style={{
                  flex: 1,
                  background: '#f5f5f5',
                  border: '1px solid #ddd',
                  color: '#333',
                  fontWeight: 600,
                  padding: '10px 0',
                  borderRadius: 8,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: 13
                }}
              >
                <Download className="h-4 w-4" /> Download
              </button>

              <button
                onClick={handleShareQr}
                style={{
                  flex: 1,
                  background: '#f5f5f5',
                  border: '1px solid #ddd',
                  color: '#333',
                  fontWeight: 600,
                  padding: '10px 0',
                  borderRadius: 8,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: 13
                }}
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
            </div>

            <p style={{ margin: '12px 0 0', fontSize: 11, color: '#888', textAlign: 'center', lineHeight: 1.4 }}>
              Scan with any UPI app — GPay, PhonePe, Paytm, BHIM. Auto-confirms after payment.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function PaymentClient() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f1f3f6] flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-100 max-w-sm w-full flex flex-col items-center justify-center">
            <div style={{ position: 'relative', width: 48, height: 48, margin: '0 auto 12px' }}>
              <div style={{ position: 'absolute', inset: 0, border: '4px solid #eee', borderRadius: '50%' }} />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  border: '4px solid transparent',
                  borderTopColor: '#2874F0',
                  borderRadius: '50%',
                  animation: 'ringSpin 0.8s linear infinite'
                }}
              />
            </div>
            <p className="text-sm text-slate-500 font-bold">Securely loading payment options...</p>
          </div>
        </div>
      }
    >
      <PaymentPageContent />
    </Suspense>
  );
}
