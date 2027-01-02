'use client';

import { useEffect, useState, useRef, useCallback, useMemo, Suspense } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { formatOfferTimerColon, useSharedOfferTimer } from '../../../lib/offer-timer';

const o = {
  PHONEPE: 1,
  PAYTM: 2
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
  const [upiMethodOpen, setUpiMethodOpen] = useState(true);
  const [showPriceDetails, setShowPriceDetails] = useState(false);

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
    if (selectedMethod === o.PAYTM) {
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
    <div className="min-h-screen bg-[#f1f3f6] text-[#212121] flex flex-col items-center pb-[20px]">
      <div className="w-full max-w-[520px] min-h-screen bg-[#f1f3f6] select-none">
        {/* Header: Back arrow + Step 3 of 3 / Payments + 100% Secure badge */}
        <div
          className="bg-white px-4 py-4 flex items-center sticky top-0 z-40"
          style={{ boxShadow: '0 1px 1px rgba(0,0,0,0.05)' }}
        >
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
            className="mr-3 p-0 border-none bg-transparent flex items-center justify-center cursor-pointer"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#212121">
              <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
          </button>

          <div className="flex-1">
            <div className="text-[10px] text-[#878787] font-medium leading-tight">Step 3 of 3</div>
            <div className="text-[16px] font-medium text-[#212121] leading-tight">Payments</div>
          </div>

          <div className="bg-[#f0f0f0] text-[#878787] text-[11px] px-2 py-1 rounded-[4px] flex items-center gap-1 font-medium shrink-0">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="#878787" aria-hidden="true">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" />
            </svg>
            <span>100% Secure</span>
          </div>
        </div>

        {/* Orange Timer Banner */}
        <div
          className="flex items-center gap-2 px-4 py-[10px] text-[13px] font-medium"
          style={{
            background: '#fff3e0',
            color: '#e65100',
            borderBottom: '1px solid #ffe0b2'
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#e65100" aria-hidden="true">
            <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
          </svg>
          <span>
            Complete your payment in{' '}
            <span className="tabular-nums font-medium">
              {offerTimer === null ? '\u00A0' : formatOfferTimerColon(offerTimer, true)}
            </span>
          </span>
        </div>

        {/* Total Amount Expandable Price Summary */}
        <div className="bg-white mb-2 px-4">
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
            className="py-4 flex justify-between items-center cursor-pointer"
          >
            <div className="text-[14px] font-medium text-[#2874f0] flex items-center gap-1">
              <span>Total Amount</span>
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="#2874f0"
                className="transition-transform duration-300"
                style={{ transform: showPriceDetails ? 'rotate(180deg)' : 'rotate(0deg)' }}
                aria-hidden="true"
              >
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
              </svg>
            </div>
            <div className="text-[14px] font-semibold text-[#2874f0]">
              {formatRupeeWhole(finalPayable)}
            </div>
          </div>

          {showPriceDetails ? (
            <div className="pb-4 border-t border-[#f0f0f0] text-[#212121]">
              <div className="flex justify-between text-[14px] mt-3">
                <span>Price (1 items)</span>
                <span>{formatRupeeWhole(finalPayable)}</span>
              </div>
              <div
                className="flex justify-between text-[14px] font-semibold mt-3 pt-[10px]"
                style={{ borderTop: '1px dashed #e0e0e0' }}
              >
                <span>Total Payable</span>
                <span>{formatRupeeWhole(finalPayable)}</span>
              </div>
            </div>
          ) : null}
        </div>

        {/* 5% Cashback Green Offer Box */}
        <div
          className="my-3 mx-4 px-4 py-3 rounded-[4px] flex justify-between items-center"
          style={{
            background: '#e6f9e9',
            border: '1px solid #ccebc5'
          }}
        >
          <div>
            <div className="text-[#007f30] text-[14px] font-semibold leading-snug">
              5% Cashback
            </div>
            <div className="text-[#007f30] text-[12px] mt-[2px] leading-snug">
              Claim now with payment offers
            </div>
          </div>
          <div className="flex items-center justify-center shrink-0">
            <div className="w-[32px] h-[32px] rounded-full bg-white flex items-center justify-center border border-[#ccebc5] overflow-hidden">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M11.9353 1.44C13.1523 3.53064 14.3798 5.61512 15.5836 7.71366C13.6379 11.146 11.7202 14.5949 9.70859 17.9895C8.93678 19.2925 8.18605 20.6078 7.42302 21.9152C4.94868 21.9302 2.47434 21.9293 0 21.9258C0.0755122 21.7563 0.150146 21.586 0.241463 21.4244C4.13737 14.7618 8.0482 8.10791 11.9353 1.44Z"
                  fill="#AE285D"
                />
                <path
                  d="M11.9362 14.1858C14.4193 14.1849 16.9024 14.1673 19.3856 14.2086C20.8642 16.7865 22.3902 19.3364 23.8557 21.9214C21.3726 21.9337 18.8903 21.924 16.4072 21.9222C14.9295 19.3355 13.3859 16.7883 11.9362 14.1858Z"
                  fill="#AE285D"
                />
              </svg>
            </div>
            <div className="w-[32px] h-[32px] rounded-full bg-white flex items-center justify-center border border-[#ccebc5] overflow-hidden -ml-[6px]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M11.2932 23C8.44292 22.8163 5.77581 21.53 3.85591 19.4132C1.93601 17.2964 0.913879 14.515 1.00569 11.6574C1.0975 8.79978 2.29606 6.08994 4.34787 4.101C6.39967 2.11207 9.14385 1 12 1C14.8562 1 17.6003 2.11207 19.6521 4.101C21.7039 6.08994 22.9025 8.79978 22.9943 11.6574C23.0861 14.515 22.064 17.2964 20.1441 19.4132C18.2242 21.53 15.5571 22.8163 12.7068 23V13.9786C13.1414 13.8132 13.5042 13.5005 13.7323 13.0949C13.9604 12.6894 14.0392 12.2167 13.9552 11.759C13.8712 11.3012 13.6295 10.8875 13.2723 10.5896C12.9151 10.2918 12.4649 10.1287 12 10.1287C11.5351 10.1287 11.0849 10.2918 10.7277 10.5896C10.3705 10.8875 10.1288 11.3012 10.0448 11.759C9.96076 12.2167 10.0396 12.6894 10.2677 13.0949C10.4958 13.5005 10.8586 13.8132 11.2932 13.9786"
                  fill="#1166DD"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Payment Methods Section */}
        <div className="bg-white mt-2">
          {/* 1. UPI Section */}
          <div className="border-b border-[#f0f0f0]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setUpiMethodOpen((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setUpiMethodOpen((prev) => !prev);
                }
              }}
              className="p-4 flex items-start cursor-pointer"
            >
              <div className="mr-4 mt-[2px]">
                <input
                  type="radio"
                  name="method_radio"
                  checked
                  readOnly
                  className="w-[18px] h-[18px] accent-[#2874f0] cursor-pointer"
                />
              </div>

              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" className="mr-4 shrink-0" aria-hidden="true">
                <path
                  d="M2.5 6.52734C2.5 5.97506 2.94772 5.52734 3.5 5.52734H20.5C21.0523 5.52734 21.5 5.97506 21.5 6.52734V17.5222C21.5 18.0745 21.0523 18.5222 20.5 18.5222H3.5C2.94771 18.5222 2.5 18.0745 2.5 17.5222V6.52734Z"
                  stroke="#212121"
                  strokeWidth="1.4"
                />
                <text x="12" y="14.3" textAnchor="middle" fill="#212121" fontSize="6.8" fontWeight="700" fontFamily="Arial, sans-serif">
                  UPI
                </text>
              </svg>

              <div className="flex-1">
                <div className="text-[15px] font-bold text-[#212121] leading-tight">UPI</div>
                <div className="text-[12px] text-[#878787] mt-[2px]">Pay by any UPI app</div>
              </div>
            </div>

            {upiMethodOpen ? (
              <div className="px-4 pb-5">
                <div className="flex justify-between items-center pb-3">
                  <div className="text-[14px] font-normal text-[#212121]">Choose a UPI App</div>
                  <img
                    src="/uploads/bhim_upi_powered.svg"
                    alt="BHIM UPI"
                    width={50}
                    height={24}
                    className="h-[24px] w-auto object-contain"
                  />
                </div>

                <div className="bg-white rounded-[4px] py-2 border border-[#f0f0f0]">
                  {/* PhonePe Option */}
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
                    className="flex items-center px-4 py-3 cursor-pointer border-b border-[#f0f0f0]"
                  >
                    <img
                      src="/uploads/phonepe_pay_logo.svg"
                      alt="PhonePe"
                      width={28}
                      height={28}
                      className="w-[28px] h-[28px] mr-3 object-contain shrink-0"
                    />
                    <span className="flex-1 text-[14px] text-[#212121]">PhonePe</span>
                    <div
                      className="w-[20px] h-[20px] rounded-full relative shrink-0"
                      style={{
                        border: selectedMethod === o.PHONEPE ? '2px solid #2874f0' : '2px solid #878787'
                      }}
                    >
                      {selectedMethod === o.PHONEPE ? (
                        <span
                          className="w-[10px] h-[10px] rounded-full bg-[#2874f0]"
                          style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)'
                          }}
                        />
                      ) : null}
                    </div>
                  </div>

                  {/* Paytm Option */}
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
                    className="flex items-center px-4 py-3 cursor-pointer"
                  >
                    <img
                      src="/uploads/paytm_pay_logo.png"
                      alt="Paytm"
                      width={28}
                      height={28}
                      className="w-[28px] h-[28px] mr-3 object-contain shrink-0"
                    />
                    <span className="flex-1 text-[14px] text-[#212121]">Paytm</span>
                    <div
                      className="w-[20px] h-[20px] rounded-full relative shrink-0"
                      style={{
                        border: selectedMethod === o.PAYTM ? '2px solid #2874f0' : '2px solid #878787'
                      }}
                    >
                      {selectedMethod === o.PAYTM ? (
                        <span
                          className="w-[10px] h-[10px] rounded-full bg-[#2874f0]"
                          style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)'
                          }}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleContinueClick}
                  className="w-full py-[14px] px-4 rounded-[8px] text-[16px] font-extrabold text-[#212121] mt-4 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
                  style={{
                    background: '#ffc200',
                    border: 'none',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                  }}
                >
                  Pay {formatRupeeWhole(finalPayable)}
                </button>
              </div>
            ) : null}
          </div>

          {/* 2. Cash on Delivery (Unavailable) */}
          <div className="border-b border-[#f0f0f0]">
            <div className="p-4 flex items-start">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="mr-4 shrink-0" aria-hidden="true">
                <path
                  d="M18.694 4.48889H3.30603C2.90766 4.48889 2.58472 4.82427 2.58472 5.23797V15.6881C2.58472 16.1018 2.90766 16.4372 3.30603 16.4372H18.694C19.0923 16.4372 19.4153 16.1018 19.4153 15.6881V5.23797C19.4153 4.82427 19.0923 4.48889 18.694 4.48889Z"
                  stroke="#212121"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M21.5703 8V16.5C21.5703 17.5 20.5 18.5569 19.5 18.5569H5" stroke="#212121" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.25 8.75H13.25M9.25 7H13.25M10.2273 7C10.6974 7 11.1483 7.2084 11.4808 7.5794C11.8132 7.9504 12 8.4536 12 8.9783C12 9.5029 11.8132 10.0061 11.4808 10.3771C11.1483 10.7481 10.6974 10.9565 10.2273 10.9565H9L12 14" stroke="#212121" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="flex-1">
                <div className="flex justify-between items-center w-full">
                  <div className="text-[14px] font-medium text-[#212121]">Cash on Delivery</div>
                  <div className="text-[12px] text-[#878787] flex items-center gap-1">
                    <span>Unavailable</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#878787" aria-hidden="true">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Credit/Debit/ATM Card (Unavailable) */}
          <div className="border-b border-[#f0f0f0]">
            <div className="p-4 flex items-start">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="#212121" className="mr-4 shrink-0" aria-hidden="true">
                <path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" />
              </svg>
              <div className="flex-1">
                <div className="flex justify-between items-center w-full">
                  <div className="text-[14px] font-medium text-[#212121]">Credit/Debit/ATM Card</div>
                  <div className="text-[12px] text-[#878787] flex items-center gap-1">
                    <span>Unavailable</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#878787" aria-hidden="true">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z" />
                    </svg>
                  </div>
                </div>
                <div className="text-[12px] text-[#878787] mt-[2px]">
                  Add and secure cards as per RBI guidelines
                </div>
                <div className="text-[12px] text-[#007f30] mt-[2px]">
                  Get up to 5% cashback* • 2 offers available
                </div>
              </div>
            </div>
          </div>

          {/* 4. Net Banking (Unavailable) */}
          <div className="border-b border-[#f0f0f0]">
            <div className="p-4 flex items-start">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="#212121" className="mr-4 shrink-0" aria-hidden="true">
                <path d="M4 20h16V8H4v12zm2-9h12v7H6v-7zM2 6h20v2H2V6z" />
              </svg>
              <div className="flex-1">
                <div className="flex justify-between items-center w-full">
                  <div className="text-[14px] font-medium text-[#212121]">Net Banking</div>
                  <div className="text-[12px] text-[#878787] flex items-center gap-1">
                    <span>Unavailable</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#878787" aria-hidden="true">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Have a Flipkart Gift Card? */}
        <div className="mx-3 mt-3 bg-white rounded-[12px] border border-[#e4e7ed] overflow-hidden">
          <button
            type="button"
            onClick={() => setGiftCardExpanded((prev) => !prev)}
            className="w-full px-4 py-[14px] flex items-center justify-between bg-white border-none cursor-pointer text-left"
          >
            <div className="flex items-center gap-3.5">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
                <rect x="2.5" y="4.5" width="19" height="15" rx="2.2" stroke="#212121" strokeWidth="1.5" />
                <line x1="2.5" y1="10.5" x2="21.5" y2="10.5" stroke="#212121" strokeWidth="1.4" />
                <line x1="8.5" y1="4.5" x2="8.5" y2="19.5" stroke="#212121" strokeWidth="1.4" />
                <path d="M8.5 10.5C7 8.2 5.2 8.8 6.4 10.5" stroke="#212121" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8.5 10.5C10 8.2 11.8 8.8 10.6 10.5" stroke="#212121" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-[14px] font-semibold text-[#212121]">Have a Flipkart Gift Card?</span>
            </div>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <circle cx="12" cy="12" r="9.5" stroke="#2874f0" strokeWidth="1.6" />
              <path d="M12 8.2V15.8M8.2 12H15.8" stroke="#2874f0" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
          {giftCardExpanded ? (
            <div className="px-4 pb-3.5 pt-1 border-t border-[#f0f0f0] text-[12px] text-[#878787]">
              Flipkart Gift Card is currently unavailable for this special offer order.
            </div>
          ) : null}
        </div>

        {/* Trust Footer */}
        <div className="mt-6 p-4 bg-white text-center">
          <div className="text-[11px] text-[#878787] leading-[1.4]">
            Safe and secure payments. 100% Authentic products.
            <br />
            256-bit encryption. PCI DSS Compliant.
          </div>
        </div>

        {/* Happy Customers Footer */}
        <div className="mt-4 text-center text-[#212121] flex flex-col items-center">
          <div className="opacity-70 text-[14px] font-extrabold leading-snug">
            35 Crore happy customers
            <br />
            and counting!
          </div>
          <svg
            width="50"
            height="50"
            viewBox="0 0 24 24"
            fill="#212121"
            className="opacity-60 mt-2"
            aria-hidden="true"
          >
            <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
          </svg>
        </div>
      </div>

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
