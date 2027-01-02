'use client';

import { useEffect, useState, useRef, useCallback, useMemo, Suspense } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import QRCode from 'react-qr-code';
import { formatOfferTimerColon, useSharedOfferTimer } from '../../../lib/offer-timer';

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

function formatRupeeWhole(amount: number): string {
  const clean = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${clean.toLocaleString('en-IN')}`;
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
  const [giftCardExpanded, setGiftCardExpanded] = useState(false);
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
  const [showPriceDetails, setShowPriceDetails] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  // Payment settings & backend intent states (100% preserved from /api/initiate-payment)
  const [txnid, setTxnid] = useState('');
  const [paytmIntent, setPaytmIntent] = useState('');
  const [phonepeIntent, setPhonepeIntent] = useState('');
  const [gpayIntent, setGpayIntent] = useState('');
  const [upiUrl, setUpiUrl] = useState('');

  const [upiId, setUpiId] = useState('03400C123L@mairtel');
  const [phonepeUpiId, setPhonepeUpiId] = useState('03400C123L@mairtel');
  const [paytmUpiId, setPaytmUpiId] = useState('03400C123L@mairtel');
  const [merchantName, setMerchantName] = useState('Flipkart Payment');

  const [isLoaded, setIsLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeVerificationApp, setActiveVerificationApp] = useState<string | null>(null);
  const [paymentFailedModalOpen, setPaymentFailedModalOpen] = useState(false);

  // Synchronized countdown timer shared with Home & Product pages (same start & same end time)
  const offerTimer = useSharedOfferTimer();
  const pollingRef = useRef(false);
  const initiatingRef = useRef(false);
  const paymentTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const paymentStartedAtRef = useRef<number | null>(null);

  const clearPaymentWaitingTimer = useCallback(() => {
    if (paymentTimeoutRef.current) {
      clearTimeout(paymentTimeoutRef.current);
      paymentTimeoutRef.current = null;
    }
    paymentStartedAtRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearPaymentWaitingTimer();
    };
  }, [clearPaymentWaitingTimer]);

  useEffect(() => {
    if (!activeVerificationApp || paymentFailedModalOpen) return;
    const checkElapsedOnReturn = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        paymentStartedAtRef.current &&
        Date.now() - paymentStartedAtRef.current >= 25000 &&
        !pollingRef.current
      ) {
        clearPaymentWaitingTimer();
        setPaymentFailedModalOpen(true);
      }
    };
    document.addEventListener('visibilitychange', checkElapsedOnReturn);
    window.addEventListener('focus', checkElapsedOnReturn);
    return () => {
      document.removeEventListener('visibilitychange', checkElapsedOnReturn);
      window.removeEventListener('focus', checkElapsedOnReturn);
    };
  }, [activeVerificationApp, paymentFailedModalOpen, clearPaymentWaitingTimer]);

  const finalPayable = selling > 0 ? selling : 0;

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('user') || '{}'));
      const parsedData = JSON.parse(localStorage.getItem('data') || '{}');
      setCartData((prev: any) => ({ ...prev, ...parsedData }));
    } catch (e) {
      console.error('Local storage error:', e);
    }
  }, []);

  // Payment intent initialization follows below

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

  // Poll verification only after UPI app launch (5s interval, max 12 attempts = 60s)
  useEffect(() => {
    if (!txnid || !isLoaded || !activeVerificationApp) return;

    let isActive = true;
    const MAX_POLL_ATTEMPTS = 12;
    let attempts = 0;
    const pollVerification = async () => {
      while (isActive && !pollingRef.current && attempts < MAX_POLL_ATTEMPTS) {
        attempts += 1;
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
            clearPaymentWaitingTimer();
            router.replace(`/PaymentConfirmation?transactionId=${txnid}&amount=${finalPayable || selling}&status=done&utr=${r.utr || ''}`);
            return;
          }
          if (r.status === 'failure') {
            pollingRef.current = true;
            clearPaymentWaitingTimer();
            setPaymentFailedModalOpen(true);
            setActiveVerificationApp((prev) => prev || 'upi');
            return;
          }
        } catch {
          // Silent retry after delay on network failure
        }
        await new Promise((r) => setTimeout(r, 5000));
      }
    };

    pollVerification();

    return () => {
      isActive = false;
    };
  }, [txnid, isLoaded, activeVerificationApp, router, selling, finalPayable, mrp, clearPaymentWaitingTimer]);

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
    const activeName = (merchantName || 'Flipkart Payment').trim();
    const pn_encoded = encodeURIComponent(activeName);

    const randomOrderId = Math.floor(Math.random() * 9000000000) + 1000000000;
    const txnNote = `Flipkart Verified Order Payment`;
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
      clearPaymentWaitingTimer();
      setPaymentFailedModalOpen(false);
      setActiveVerificationApp(app);
      paymentStartedAtRef.current = Date.now();
      paymentTimeoutRef.current = setTimeout(() => {
        if (!pollingRef.current) {
          setPaymentFailedModalOpen(true);
        }
        paymentTimeoutRef.current = null;
        paymentStartedAtRef.current = null;
      }, 25000);

      if (txnid) {
        fetch('/api/payments/open-upi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ txnid, app })
        }).catch((err) => console.error('Failed to register upi application open:', err));
      }

      setTimeout(() => launchIntent(intent), 900);
    }
  }, [phonepeIntent, gpayIntent, upiUrl, upiId, phonepeUpiId, paytmUpiId, merchantName, selling, launchIntent, txnid, clearPaymentWaitingTimer]);

  const handleContinueClick = () => {
    if (selectedMethod === o.QR) {
      setQrModalOpen(true);
    } else if (selectedMethod === o.PAYTM) {
      handleAppPay('paytm', finalPayable);
    } else {
      handleAppPay('phonepe', finalPayable);
    }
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
    <div className="min-h-screen bg-[#f1f3f6] text-[#212121] flex flex-col items-center pb-[88px]">
      <div className="w-full max-w-[500px] min-h-screen bg-[#f1f3f6] select-none">
        {/* Header: STEP 3 OF 3 / Payments / 100% Secure + Product & Total Amount Summary Card */}
        <header className="sticky top-0 z-30 bg-white px-4 py-3 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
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
                className="p-1 -ml-1 text-gray-800 hover:text-gray-600 transition bg-transparent border-none cursor-pointer"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5" />
                  <path d="M12 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">STEP 3 OF 3</span>
                <h1 className="text-lg font-bold text-gray-900 leading-tight">Payments</h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 bg-[#eff6ff] text-[#2874f0] border border-[#dbeafe] rounded-md px-2.5 py-1 text-xs font-semibold select-none">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>100% Secure</span>
            </div>
          </div>

          <div className="mt-3 bg-[#f2f7ff] border border-[#dbeafe] rounded-xl p-3">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-white rounded-lg border border-gray-100 p-1 flex items-center justify-center flex-shrink-0 overflow-hidden shadow-xs">
                <img
                  src={cartData?.image || cartData?.imageUrl || '/uploads/product_ready_placeholder.png'}
                  alt={cartData?.name || 'Product'}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xs font-semibold text-gray-900 truncate leading-snug">
                  {cartData?.name || 'Order Summary'}
                </h2>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-base font-bold text-[#2874f0]">
                    {formatRupeeWhole(finalPayable)}
                  </span>
                  {mrp > finalPayable ? (
                    <span className="text-xs text-gray-400 line-through">
                      {formatRupeeWhole(mrp)}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {showPriceDetails ? (
              <div className="overflow-hidden transition-all duration-300 max-h-40 opacity-100">
                <div className="pt-2.5 mt-2.5 border-t border-blue-100/80 space-y-1.5 text-xs text-gray-600">
                  <div className="flex items-center justify-between">
                    <span>Price (1 item)</span>
                    <span className="font-medium text-gray-800">
                      {formatRupeeWhole(mrp > finalPayable ? mrp : finalPayable)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Protect Promise Fee</span>
                    <span className="text-emerald-700 font-bold">FREE</span>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="border-t border-blue-200/60 my-2.5" />

            <div
              role="button"
              tabIndex={0}
              onClick={() => setShowPriceDetails((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setShowPriceDetails((prev) => !prev);
                }
              }}
              className="flex items-center justify-between cursor-pointer select-none"
            >
              <div className="flex items-center gap-1 text-xs font-semibold text-[#2874f0]">
                <span>Total Amount</span>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform duration-300"
                  style={{ transform: showPriceDetails ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  aria-hidden="true"
                >
                  <path d="m18 15-6-6-6 6" />
                </svg>
              </div>
              <span className="text-base font-extrabold text-gray-900">
                {formatRupeeWhole(finalPayable)}
              </span>
            </div>
          </div>
        </header>

        <div className="px-3.5 pt-3 space-y-3">
          {/* 95% Cashback Green Offer Box */}
          <section className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-3.5 flex items-center justify-between shadow-xs">
            <div>
              <div className="text-sm font-bold text-[#059669]">95% Cashback</div>
              <div className="text-xs text-[#16a34a] mt-0.5 font-medium">
                Claim now with UPI payment offers
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white shadow-xs p-1 border border-pink-100">
                <img className="w-full h-full object-contain" src="/uploads/axis_bank_v2.svg" alt="Axis" />
              </span>
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white shadow-xs p-1 border border-blue-100">
                <img className="w-full h-full object-contain" src="/uploads/sbi_bank_v2.svg" alt="SBI" />
              </span>
            </div>
          </section>

          {/* UPI Payment Options Card */}
          <section className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-auto rounded-md flex items-center justify-center tracking-tight shrink-0">
                <img src="/uploads/upi_badge_v2.svg" alt="UPI Apps" className="w-10 h-auto object-contain" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900 leading-tight">UPI</h3>
                <p className="text-xs text-gray-500 mt-0.5">Pay by any UPI app</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {/* PhonePe */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSelectedMethod(o.PHONEPE)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMethod(o.PHONEPE);
                  }
                }}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition select-none ${
                  selectedMethod === o.PHONEPE
                    ? 'border-2 border-[#2874f0] bg-[#f6faff]'
                    : 'border border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0 shadow-xs">
                    <img src="/uploads/phonepe_pay_logo.svg" alt="PhonePe" className="w-8 h-8 object-contain" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900 leading-tight">PhonePe</div>
                    <span className="inline-block bg-[#dcfce7] text-[#15803d] text-[10px] font-bold px-2 py-0.5 rounded mt-0.5">
                      Fastest
                    </span>
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    selectedMethod === o.PHONEPE ? 'border-[#2874f0]' : 'border-gray-300'
                  }`}
                >
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      selectedMethod === o.PHONEPE ? 'bg-[#2874f0]' : 'bg-transparent'
                    }`}
                  />
                </div>
              </div>

              {/* Paytm */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSelectedMethod(o.PAYTM)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMethod(o.PAYTM);
                  }
                }}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition select-none ${
                  selectedMethod === o.PAYTM
                    ? 'border-2 border-[#2874f0] bg-[#f6faff]'
                    : 'border border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                    <img src="/uploads/paytm_pay_logo.png" alt="Paytm" className="w-8 h-auto object-contain" />
                  </div>
                  <div className="text-sm font-semibold text-gray-900 leading-tight">Paytm</div>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    selectedMethod === o.PAYTM ? 'border-[#2874f0]' : 'border-gray-300'
                  }`}
                >
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      selectedMethod === o.PAYTM ? 'bg-[#2874f0]' : 'bg-transparent'
                    }`}
                  />
                </div>
              </div>

              {/* Scan QR Code */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSelectedMethod(o.QR)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMethod(o.QR);
                  }
                }}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition select-none ${
                  selectedMethod === o.QR
                    ? 'border-2 border-[#2874f0] bg-[#f6faff]'
                    : 'border border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 flex items-center justify-center text-gray-900 flex-shrink-0">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="5" height="5" x="3" y="3" rx="1" />
                      <rect width="5" height="5" x="16" y="3" rx="1" />
                      <rect width="5" height="5" x="3" y="16" rx="1" />
                      <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                      <path d="M21 21v.01" />
                      <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                      <path d="M3 12h.01" />
                      <path d="M12 3h.01" />
                      <path d="M12 16v.01" />
                      <path d="M16 12h1" />
                      <path d="M21 12v.01" />
                      <path d="M12 21v-1" />
                    </svg>
                  </div>
                  <div className="text-sm font-semibold text-gray-900 leading-tight">Scan QR Code</div>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    selectedMethod === o.QR ? 'border-[#2874f0]' : 'border-gray-300'
                  }`}
                >
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      selectedMethod === o.QR ? 'bg-[#2874f0]' : 'bg-transparent'
                    }`}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Gift Card + Unavailable Methods */}
          <section className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs">
            {/* Have a Flipkart Gift Card? */}
            <div className="border-b border-gray-100">
              <button
                type="button"
                onClick={() => setGiftCardExpanded((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between bg-white border-none cursor-pointer text-left"
              >
                <div className="flex items-center gap-3">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
                    <rect x="2.5" y="4.5" width="19" height="15" rx="2.2" stroke="#212121" strokeWidth="1.5" />
                    <line x1="2.5" y1="10.5" x2="21.5" y2="10.5" stroke="#212121" strokeWidth="1.4" />
                    <line x1="8.5" y1="4.5" x2="8.5" y2="19.5" stroke="#212121" strokeWidth="1.4" />
                    <path d="M8.5 10.5C7 8.2 5.2 8.8 6.4 10.5" stroke="#212121" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M8.5 10.5C10 8.2 11.8 8.8 10.6 10.5" stroke="#212121" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="text-xs font-semibold text-gray-800">Have a Flipkart Gift Card?</span>
                </div>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
                  <circle cx="12" cy="12" r="9.5" stroke="#2874f0" strokeWidth="1.6" />
                  <path d="M12 8.2V15.8M8.2 12H15.8" stroke="#2874f0" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
              {giftCardExpanded ? (
                <div className="px-4 pb-3.5 pt-1 border-t border-gray-100 text-[12px] text-[#878787]">
                  Flipkart Gift Card is currently unavailable for this special offer order.
                </div>
              ) : null}
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between border-b border-gray-100 opacity-60">
              <div className="flex items-center gap-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="14" x="2" y="5" rx="2" />
                  <line x1="2" x2="22" y1="10" y2="10" />
                </svg>
                <span className="text-xs font-semibold text-gray-800">Credit / Debit / ATM Card</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                Unavailable
              </span>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between border-b border-gray-100 opacity-60">
              <div className="flex items-center gap-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="3" x2="21" y1="22" y2="22" />
                  <line x1="6" x2="6" y1="18" y2="11" />
                  <line x1="10" x2="10" y1="18" y2="11" />
                  <line x1="14" x2="14" y1="18" y2="11" />
                  <line x1="18" x2="18" y1="18" y2="11" />
                  <polygon points="12 2 20 7 4 7" />
                </svg>
                <span className="text-xs font-semibold text-gray-800">Net Banking</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                Unavailable
              </span>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between opacity-60">
              <div className="flex items-center gap-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="12" x="2" y="6" rx="2" />
                  <circle cx="12" cy="12" r="2" />
                  <path d="M6 12h.01M18 12h.01" />
                </svg>
                <span className="text-xs font-semibold text-gray-800">Cash on Delivery</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                Unavailable
              </span>
            </div>
          </section>
        </div>

        {/* Fixed Bottom CTA Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-3 shadow-lg">
          <div className="max-w-[500px] mx-auto">
            <button
              id="pay-now-btn"
              type="button"
              onClick={handleContinueClick}
              className="w-full bg-[#fb641b] hover:bg-[#e85a15] active:bg-[#d64e0e] text-white py-3.5 rounded-lg font-bold text-base transition shadow-md flex items-center justify-center gap-2 select-none cursor-pointer border-none"
            >
              {selectedMethod === o.QR ? (
                <span className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="5" height="5" x="3" y="3" rx="1" />
                    <rect width="5" height="5" x="16" y="3" rx="1" />
                    <rect width="5" height="5" x="3" y="16" rx="1" />
                    <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                    <path d="M21 21v.01" />
                    <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                    <path d="M3 12h.01" />
                    <path d="M12 3h.01" />
                    <path d="M12 16v.01" />
                    <path d="M16 12h1" />
                    <path d="M21 12v.01" />
                    <path d="M12 21v-1" />
                  </svg>
                  <span>View QR</span>
                </span>
              ) : (
                <span>Pay {formatRupeeWhole(finalPayable)}</span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Scan & Pay QR Modal */}
      {qrModalOpen ? (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 text-center shadow-2xl border border-gray-100 relative">
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              aria-label="Close QR"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 border-none cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-bold text-gray-900">Scan &amp; Pay with any UPI App</h3>
            <p className="text-xs text-gray-500 mt-1">
              Pay <strong className="text-[#2874f0]">{formatRupeeWhole(finalPayable)}</strong> to Flipkart
            </p>
            <div className="mt-4 p-4 bg-white border border-gray-200 rounded-xl inline-flex items-center justify-center">
              <QRCode
                value={
                  upiUrl ||
                  `upi://pay?pa=${(phonepeUpiId || upiId || '03400C123L@mairtel').trim()}&pn=Flipkart&am=${Math.round(finalPayable).toFixed(2)}&cu=INR`
                }
                size={190}
              />
            </div>
            <p className="text-[11px] text-gray-400 mt-3">
              Open PhonePe, Paytm, GPay or any UPI app and scan this QR code to complete payment.
            </p>
          </div>
        </div>
      ) : null}

      {/* Payment Waiting Overlay (Processing Payment - matches reference site) */}
      {activeVerificationApp && !paymentFailedModalOpen ? (
        <div
          id="paymentWaitingOverlay"
          className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
        >
          <style>{`
            @keyframes modalPop {
              0% { transform: scale(0.92); opacity: 0; }
              100% { transform: scale(1); opacity: 1; }
            }
          `}</style>
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl border border-gray-100 relative"
            style={{ animation: 'modalPop 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
          >
            <div className="relative w-20 h-20 mx-auto mb-4 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-blue-100/70 animate-ping opacity-60" />
              <div className="w-16 h-16 rounded-full bg-[#f4f8ff] border-2 border-blue-200 flex items-center justify-center relative shadow-sm">
                <img
                  src={activeVerificationApp === 'paytm' ? '/uploads/paytm_pay_logo.png' : '/uploads/phonepe_pay_logo.svg'}
                  alt={activeVerificationApp === 'paytm' ? 'Paytm' : 'PhonePe'}
                  className="w-10 h-10 object-contain"
                />
              </div>
            </div>

            <h3 className="text-base font-bold text-gray-900 leading-snug">
              Processing Payment
            </h3>
            <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
              Redirecting to{' '}
              <strong className="text-gray-900">
                {activeVerificationApp === 'paytm'
                  ? 'Paytm'
                  : activeVerificationApp === 'gpay'
                  ? 'Google Pay'
                  : 'PhonePe'}
              </strong>{' '}
              securely...
            </p>

            <div className="mt-4 p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-xs text-gray-600 font-medium">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  className="text-[#2874f0] animate-spin"
                  style={{ animationDuration: '1.1s' }}
                  aria-hidden="true"
                >
                  <path
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M21 12a9 9 0 1 1-6.219-8.56"
                  />
                </svg>
                <span>Paying to Flipkart</span>
              </div>
              <span className="text-sm font-extrabold text-[#2874f0]">
                {formatRupeeWhole(finalPayable)}
              </span>
            </div>

            <p className="text-[11px] text-gray-400 mt-3 flex items-center justify-center gap-1">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                className="text-gray-400"
                aria-hidden="true"
              >
                <g
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </g>
              </svg>
              <span>Please do not press back or close this window</span>
            </p>
          </div>
        </div>
      ) : null}

      {/* Payment Failed Popup (matches reference site) */}
      {paymentFailedModalOpen ? (
        <div
          id="paymentFailedPopup"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(2px)',
            WebkitBackdropFilter: 'blur(2px)',
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            style={{
              width: '88%',
              maxWidth: 320,
              background: 'linear-gradient(145deg, #ffffff, #f4f4f4)',
              padding: '28px 24px',
              borderRadius: 18,
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.20)',
              fontFamily: "'Inter', sans-serif"
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                margin: '0 auto 16px',
                borderRadius: '50%',
                background: '#ffe5e5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(255,0,0,0.25)'
              }}
            >
              <X size={38} strokeWidth={3} color="#d10000" />
            </div>

            <div style={{ fontSize: 20, fontWeight: 700, color: '#c40000', marginBottom: 6 }}>
              Payment Failed
            </div>

            <p style={{ fontSize: 14, color: '#555', lineHeight: 1.45, marginBottom: 20, marginTop: 0 }}>
              The transaction couldn&apos;t be completed and was declined by your bank.
              <br />
              <br />
              If any amount has been debited from your account, it will be refunded automatically
              within <b>1–2 days</b>.
            </p>

            <button
              id="tryAgainBtn"
              type="button"
              onClick={() => {
                clearPaymentWaitingTimer();
                pollingRef.current = false;
                setPaymentFailedModalOpen(false);
                setActiveVerificationApp(null);
              }}
              style={{
                background: '#2874f0',
                padding: 11,
                width: '100%',
                borderRadius: 8,
                fontWeight: 600,
                color: 'white',
                fontSize: 14,
                outline: 'none',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(40,116,240,0.35)'
              }}
            >
              Try Again
            </button>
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
