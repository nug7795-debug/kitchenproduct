'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '../../components/ui/button';
import { formatOfferTimerVerbose, useSharedOfferTimer } from '../../lib/offer-timer';
import { buildMediaSrcSet } from '../../lib/image-url';
import { 
  Smartphone, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle, 
  QrCode, 
  ArrowRight, 
  ExternalLink,
  Copy,
  Clock,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Lock,
  ArrowLeft,
  Download,
  MapPin,
  Check,
  Ticket
} from 'lucide-react';
import { cn, getDynamicDeliveryDate } from '../../lib/utils';
import { STOREFRONT_HOME_PATH } from '../../lib/routes';
import { supabase } from '../../lib/supabase';
import { UPIPay } from '../../lib/upi-pay';

// High-Fidelity UPI Apps config
const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', icon: 'https://www.gstatic.com/images/branding/product/2x/googleg_96dp.png', color: 'bg-white border-slate-100 hover:border-blue-500' },
  { id: 'phonepe', name: 'PhonePe', icon: 'https://upload.wikimedia.org/wikipedia/commons/7/71/PhonePe_Logo.svg', color: 'bg-white border-slate-100 hover:border-purple-500' },
  { id: 'paytm', name: 'Paytm', icon: 'https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg', color: 'bg-white border-slate-100 hover:border-sky-500' },
  { id: 'bhim', name: 'BHIM UPI', icon: 'https://upload.wikimedia.org/wikipedia/commons/e/e1/BHIM_logo.svg', color: 'bg-white border-slate-100 hover:border-emerald-500' },
];

interface CartItem {
  productId: string;
  name: string;
  price: number;
  salePrice: number;
  imageUrl: string;
  quantity: number;
  size?: string;
  variantId?: string | null;
  image?: string;
  images?: string[];
  product?: any;
}

function CheckoutPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlStep = searchParams?.get('step');

  // Core checkout states
  const [loading, setLoading] = React.useState(false);
  const [paymentMode, setPaymentMode] = React.useState<'upi_intent' | 'razorpay' | 'manual_qr'>('upi_intent');
  const [transactionId, setTransactionId] = React.useState('');
  const [upiUrl, setUpiUrl] = React.useState('');
  const [utr, setUtr] = React.useState('');

  // Steps: address -> summary -> method -> payment -> did_you_pay -> utr_entry -> verifying -> success -> pending_verification
  // Login/OTP bypassed so customer goes directly to address & payment on Buy Now
  const [step, setStep] = React.useState<'login' | 'otp' | 'address' | 'summary' | 'method' | 'payment' | 'did_you_pay' | 'utr_entry' | 'verifying' | 'success' | 'pending_verification'>(() =>
    searchParams?.get('step') === 'summary' ? 'summary' : 'address'
  );

  React.useEffect(() => {
    if (urlStep === 'summary') {
      setStep('summary');
    } else if (!urlStep || urlStep === 'address') {
      setStep((prev) => (prev === 'summary' ? 'address' : prev));
    }
  }, [urlStep]);
  
  // Login & OTP States
  const [loginPhone, setLoginPhone] = React.useState('');
  const [loginError, setLoginError] = React.useState<string | null>(null);
  const [generatedOtp, setGeneratedOtp] = React.useState('');
  const [otpDigits, setOtpDigits] = React.useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = React.useState<string | null>(null);
  const [activeOtpIndex, setActiveOtpIndex] = React.useState<number>(0);
  const [isResendingOtp, setIsResendingOtp] = React.useState(false);
  const [resendSuccessMsg, setResendSuccessMsg] = React.useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = React.useState<number>(15);

  React.useEffect(() => {
    let interval: any = null;
    if (step === 'otp' && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, timerSeconds]);

  const handleLoginContinue = async () => {
    if (!loginPhone || loginPhone.length !== 10) {
      setLoginError('Please enter a valid 10-digit mobile number');
      return;
    }
    setLoginError(null);
    setTimerSeconds(15);
    const initialOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(initialOtp);
    setOtpDigits(['', '', '', '', '', '']);
    setStep('otp');

    try {
      const res = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone })
      });
      const data = await res.json();
      if (data.otp) {
        setGeneratedOtp(data.otp);
      }
    } catch (e) {
      console.error('Error sending SMS OTP:', e);
    }
  };

  const handleOtpDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const updated = [...otpDigits];
    updated[index] = clean;
    setOtpDigits(updated);
    setOtpError(null);

    if (clean && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const handleOtpSubmit = () => {
    const entered = otpDigits.join('');
    if (entered.length < 6) {
      setOtpError('Please enter full 6-digit verification code');
      return;
    }

    // STRICT OTP VERIFICATION
    if (generatedOtp && entered !== generatedOtp) {
      setOtpError(`Invalid OTP code. Please enter the correct 6-digit verification code sent to your mobile number +91-${loginPhone}.`);
      return;
    }

    setOtpError(null);
    try {
      localStorage.setItem('user_logged_in_phone', loginPhone);
    } catch (e) {}

    setAddress(prev => ({
      ...prev,
      phone: loginPhone || (prev && prev.phone) || ''
    }));

    setStep('address');
  };
  const [razorpayKeyId, setRazorpayKeyId] = React.useState('');
  
  // Dynamic Merchant details loaded from settings
  const [merchantVpa, setMerchantVpa] = React.useState(process.env.NEXT_PUBLIC_MERCHANT_UPI_ID || '03400C123L@mairtel');
  const [payeeName, setPayeeName] = React.useState(process.env.NEXT_PUBLIC_PAYEE_NAME || 'Jambucha Alpesh Kanjibhai');
  const [mccCode, setMccCode] = React.useState('5722');
  const [isMobile, setIsMobile] = React.useState(false);
  const [selectedMethod, setSelectedMethod] = React.useState<'phonepe' | 'paytm' | 'gpay' | 'bhim' | 'qr'>('phonepe');
  const timeLeft = useSharedOfferTimer();
  
  const [showAssistantModal, setShowAssistantModal] = React.useState(false);
  const [copiedAmount, setCopiedAmount] = React.useState(false);
  const [copiedVpa, setCopiedVpa] = React.useState(false);
  const [verificationTimedOut, setVerificationTimedOut] = React.useState(false);
  
  // Shipping Address Form State
  const [address, setAddress] = React.useState({
    fullName: '',
    phone: '',
    streetAddress: '',
    city: '',
    state: '',
    postalCode: ''
  });
  
  const [user, setUser] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [invalidAddressFields, setInvalidAddressFields] = React.useState<Set<string>>(() => new Set());
  const [savedAddresses, setSavedAddresses] = React.useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = React.useState<string | null>(null);

  // Cart / Product details State
  const [cartItems, setCartItems] = React.useState<CartItem[]>([
    {
      productId: 'b7b83ad7-8fe4-4a2f-9872-466d7bd49202', // Fallback realistic mixer product ID
      name: 'Pro-Mixer Master 500W with Stainless Steel Blades',
      price: 12498,
      salePrice: 9999,
      imageUrl: 'https://images.unsplash.com/photo-1594385208974-2e75f9d8ca28?q=80&w=1974',
      quantity: 1
    }
  ]);
  const [copied, setCopied] = React.useState(false);

  // Coupon States
  const [couponCode, setCouponCode] = React.useState('');
  const [appliedCoupon, setAppliedCoupon] = React.useState<any | null>(null);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = React.useState(0);

  // Black Membership and Direct UPI Donation States
  const [isBlackMembershipAdded, setIsBlackMembershipAdded] = React.useState(false);
  const [donationAmount, setDonationAmount] = React.useState<number>(0);

  // Address Field splits to exactly match the design
  const [houseNumber, setHouseNumber] = React.useState('');
  const [roadName, setRoadName] = React.useState('');

  // Shared offer countdown synced across all storefront pages via useSharedOfferTimer()

  // 1. Fetch current user, active settings and previously saved addresses on mount
  React.useEffect(() => {
    setIsMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

    // Read productId query parameter directly from URL on the client-side (with sessionStorage fallback for back navigation)
    const queryParams = new URLSearchParams(window.location.search);
    const rawUrlProductId = queryParams.get('productId');
    if (rawUrlProductId) {
      try {
        sessionStorage.setItem('last_checkout_product_id', rawUrlProductId);
      } catch {}
    }
    const queryProductId = rawUrlProductId || (() => {
      try {
        return sessionStorage.getItem('last_checkout_product_id');
      } catch {
        return null;
      }
    })();

    // Restore any draft typed address so stepping back preserves user input
    try {
      const savedDraft = sessionStorage.getItem('checkout_draft_address');
      if (savedDraft) {
        const parsedDraft = JSON.parse(savedDraft);
        if (parsedDraft?.address) setAddress(parsedDraft.address);
        if (typeof parsedDraft?.houseNumber === 'string') setHouseNumber(parsedDraft.houseNumber);
        if (typeof parsedDraft?.roadName === 'string') setRoadName(parsedDraft.roadName);
        if (parsedDraft?.selectedAddressId) setSelectedAddressId(parsedDraft.selectedAddressId);
      }
    } catch {}
    const querySize = queryParams.get('size') || (typeof window !== 'undefined' ? localStorage.getItem('selected_size') : '') || '';
    const queryVariantId = queryParams.get('variantId') || (typeof window !== 'undefined' ? localStorage.getItem('selected_variant_id') : '') || '';

    if (queryProductId) {
      const fetchProduct = async () => {
        try {
          const { data, error } = await supabase
            .from('products')
            .select(`
              *,
              product_images (image_url)
            `)
            .eq('id', queryProductId)
            .single();

          if (data && !error) {
            const imageUrl = data.product_images?.[0]?.image_url || data.image || data.image_url || (Array.isArray(data.images) ? data.images[0] : '') || '';
            let matchedVariantId = queryVariantId || undefined;
            if (!matchedVariantId && querySize) {
              try {
                const { data: vData } = await supabase
                  .from('product_variants')
                  .select('id')
                  .eq('product_id', data.id)
                  .eq('value', querySize)
                  .maybeSingle();
                if (vData?.id) matchedVariantId = vData.id;
              } catch (e) {}
            }

            setCartItems([
              {
                productId: data.id,
                name: data.name,
                price: parseFloat(data.price),
                salePrice: data.sale_price ? parseFloat(data.sale_price) : parseFloat(data.price),
                imageUrl: imageUrl,
                image: imageUrl,
                quantity: 1,
                size: querySize || undefined,
                variantId: matchedVariantId || undefined
              }
            ]);
          }
        } catch (err) {
          console.error('Error fetching product from query param:', err);
        }
      };
      fetchProduct();
    } else {
      // Check if there are real cart items in localStorage
      try {
        const storedCart = localStorage.getItem('cart_items') || localStorage.getItem('cart');
        if (storedCart) {
          const parsed = JSON.parse(storedCart);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCartItems(parsed.map(item => ({
              productId: item.productId || item.id,
              name: item.name,
              price: item.price || item.originalPrice || item.salePrice,
              salePrice: item.salePrice || item.price,
              imageUrl: item.imageUrl || item.image,
              quantity: item.quantity || 1,
              size: item.size || undefined,
              variantId: item.variantId || null
            })));
          }
        }
      } catch (e) {
        console.error('Failed to load cart from localStorage', e);
      }
    }

    // Load User and their Saved Addresses
    const loadUserAndAddresses = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const { data: addresses } = await supabase
          .from('addresses')
          .select('*')
          .eq('user_id', user.id);
        if (addresses && addresses.length > 0) {
          setSavedAddresses(addresses);
          const defaultAddr = addresses.find(a => a.is_default) || addresses[0];
          setSelectedAddressId(defaultAddr.id);
          setAddress({
            fullName: defaultAddr.full_name,
            phone: defaultAddr.phone,
            streetAddress: defaultAddr.street_address,
            city: defaultAddr.city,
            state: defaultAddr.state,
            postalCode: defaultAddr.postal_code
          });
          // split street address
          const parts = (defaultAddr.street_address || '').split(', ');
          if (parts.length > 1) {
            setHouseNumber(parts[0]);
            setRoadName(parts.slice(1).join(', '));
          } else {
            setHouseNumber(defaultAddr.street_address || '');
            setRoadName('');
          }
        }
      }
    };

    loadUserAndAddresses();



    // Fetch global settings dynamically
    const fetchPaymentSettings = async () => {
      try {
        const { data } = await supabase
          .from('settings')
          .select('*')
          .eq('key', 'global_settings')
          .maybeSingle();
        if (data?.value?.payment) {
          const p = data.value.payment;
          setPaymentMode('upi_intent');
          if (p.merchantUpiId) setMerchantVpa(p.merchantUpiId);
          if (p.payeeName) setPayeeName(p.payeeName);
          if (p.razorpayKeyId) setRazorpayKeyId(p.razorpayKeyId);
          if (p.mccCode) setMccCode(p.mccCode);
        }
      } catch (err) {
        console.error('Failed to load global payment settings:', err);
      }
    };
    fetchPaymentSettings();

    // Recover persisted payment details to prevent payment flow reset on page refresh
    try {
      const persistedTxId = localStorage.getItem('active_transaction_id');
      const persistedUpiUrl = localStorage.getItem('active_upi_url');
      const persistedVpa = localStorage.getItem('active_merchant_vpa');
      const persistedPayee = localStorage.getItem('active_payee_name');
      const persistedMode = localStorage.getItem('active_payment_mode');
      if (persistedTxId) setTransactionId(persistedTxId);
      if (persistedUpiUrl) setUpiUrl(persistedUpiUrl);
      if (persistedVpa) setMerchantVpa(persistedVpa);
      if (persistedPayee) setPayeeName(persistedPayee);
      if (persistedMode) setPaymentMode(persistedMode as any);
    } catch (e) {
      console.error('Failed to recover active transaction state:', e);
    }
  }, []);

  const totalOriginal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const baseSaleTotal = cartItems.reduce((sum, item) => sum + item.salePrice * item.quantity, 0);
  const membershipFee = isBlackMembershipAdded ? 990 : 0;
  const totalSale = Math.max(0, baseSaleTotal - couponDiscount + membershipFee + donationAmount);
  const totalDiscount = totalOriginal - (baseSaleTotal - couponDiscount);

  // Copy VPA to Clipboard Utility
  const handleCopyVpa = () => {
    navigator.clipboard.writeText(merchantVpa);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Download QR Code Blob directly to user's gallery
  const handleDownloadQr = async () => {
    const targetUpiData = upiUrl || `upi://pay?pa=${merchantVpa}&pn=${encodeURIComponent(payeeName)}&am=${totalSale}&cu=INR`;
    try {
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(targetUpiData)}`;
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `flipkart-payment-qr-${transactionId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Failed to download QR code image', err);
      alert('Could not download QR Code automatically. Please take a screenshot instead!');
    }
  };

  // Helper to construct app-specific deep links with robust URI encoding
  const getAppUpiUrl = (appId: string) => {
    if (!upiUrl) return '#';
    
    // Always use the official universal upi://pay scheme to prevent proprietary whitelist security blocks.
    // This allows both Personal VPAs (like paytm.s1n5b4q@pty) and Business VPAs to succeed flawlessly exactly like scanning a QR code!
    return upiUrl;
  };

  // Direct Intent launch logic with auto-generated order details, amount, and secure browser fallbacks
  const handleUpiAppPay = (appId: string) => {
    // 1. Instantly copy the VPA to clipboard as a secure fallback
    navigator.clipboard.writeText(merchantVpa);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);

    // 2. Setup standard payment payload
    const cleanPayee = encodeURIComponent(payeeName || 'Anisha Hardware');
    // Calculate final actual total sale price dynamically
    const baseSaleTotal = cartItems.reduce((acc, item) => acc + (item.salePrice * item.quantity), 0);
    const totalSale = Math.max(0, baseSaleTotal - couponDiscount);
    const cleanAmount = Number(totalSale).toFixed(2);
    const cleanTr = transactionId || `TXN_${Date.now()}`;
    const cleanTn = encodeURIComponent(`Order ${transactionId || 'Payment'}`);
    const activeMcc = mccCode || '5722';
    
    // Formulate a robust, fully compliant P2M deep-link URL containing all necessary merchant details
    let targetUpiUrl = '';
    if (upiUrl) {
      try {
        const parts = upiUrl.split('?');
        if (parts.length >= 2) {
          const queryParams = new URLSearchParams(parts[1]);
          const pa = queryParams.get('pa') || merchantVpa;
          const pn = queryParams.get('pn') || payeeName || 'Anisha Hardware';
          const am = queryParams.get('am') || cleanAmount;
          const cu = queryParams.get('cu') || 'INR';
          const mc = queryParams.get('mc') || activeMcc;
          const tr = queryParams.get('tr') || cleanTr;
          const tn = queryParams.get('tn') || `Order ${transactionId || ''}`;
          targetUpiUrl = `upi://pay?pa=${pa}&pn=${encodeURIComponent(pn)}&am=${Number(am).toFixed(2)}&cu=${cu}&mc=${mc}&tr=${tr}&tn=${encodeURIComponent(tn)}&mode=02&purpose=00`;
        } else {
          targetUpiUrl = upiUrl;
        }
      } catch (e) {
        targetUpiUrl = upiUrl;
      }
    }

    // Auto-generate safe dynamic parameters to bypass bank & NPCI risk blocks by including proper P2M metadata
    const params = `pa=${merchantVpa}&pn=${cleanPayee}&am=${cleanAmount}&cu=INR&mc=${activeMcc}&tr=${cleanTr}&tn=${cleanTn}&mode=02&purpose=00`;
    const baseUpiUrl = targetUpiUrl || `upi://pay?${params}`;

    // 3. Device detection fallback: tablets and desktops do not support standard mobile deep-link apps
    const isMobileUA = /Android|iPhone|iPod/i.test(navigator.userAgent);
    const isTablet = /iPad/i.test(navigator.userAgent) || (typeof window !== 'undefined' && window.innerWidth >= 768);

    if (!isMobileUA || isTablet) {
      // Force helper modal directly to allow scanning QR code or manual VPA copying
      setShowAssistantModal(true);
      return;
    }

    // 4. Mobile app launch detection: check if the focus switches to the external payment application.
    let appOpened = false;
    const blurHandler = () => {
      appOpened = true;
    };
    window.addEventListener('blur', blurHandler);

    // Launch the chosen app
    UPIPay.launch(appId, baseUpiUrl);

    // Always immediately show the assistant modal as a reliable standby fallback on mobile!
    // Since browser deep links are highly prone to security policy blocks from Axis Bank/NPCI,
    // this ensures the user is immediately presented with the 100% fail-safe QR Screenshot/VPA Copy flow 
    // the moment they return to the storefront tab if the app fails.
    setShowAssistantModal(true);

    // Set backup cleanup
    setTimeout(() => {
      window.removeEventListener('blur', blurHandler);
    }, 1500);
  };

  const handleContinuePayment = () => {
    if (paymentMode === 'manual_qr') {
      setStep('verifying');
      startRealtimePolling();
    } else if (paymentMode === 'razorpay') {
      setStep('verifying');
      setTimeout(() => {
        setStep('success');
      }, 2500);
    } else {
      if (selectedMethod === 'qr') {
        setStep('verifying');
        startRealtimePolling();
      } else {
        handleUpiAppPay(selectedMethod as any);
        setStep('verifying');
        startRealtimePolling();
      }
    }
  };

  const clearAddressFieldError = (fieldKey: string) => {
    setInvalidAddressFields((prev) => {
      if (!prev.has(fieldKey)) return prev;
      const next = new Set(prev);
      next.delete(fieldKey);
      return next;
    });
    if (error) setError(null);
  };

  // 1. Submit Shipping Address (All delivery address fields are required)
  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalFullName = (address.fullName || '').trim();
    const finalPhone = (address.phone || '').trim();
    const finalHouseNumber = (houseNumber || '').trim();
    const finalRoadName = (roadName || '').trim();
    const finalCity = (address.city || '').trim();
    const finalState = (address.state || '').trim();
    const finalPostalCode = (address.postalCode || '').trim();

    const combinedStreet = selectedAddressId
      ? [finalHouseNumber, finalRoadName].filter(Boolean).join(', ') || (address.streetAddress || '').trim()
      : [finalHouseNumber, finalRoadName].filter(Boolean).join(', ');

    const invalidKeys: string[] = [];
    let firstErrorMessage = '';

    const fail = (key: string, msg: string) => {
      invalidKeys.push(key);
      if (!firstErrorMessage) firstErrorMessage = msg;
    };

    if (!finalFullName) {
      fail('fullName', 'Please enter your Full Name');
    }
    if (!/^\d{10}$/.test(finalPhone)) {
      fail(
        'phone',
        finalPhone ? 'Please enter a valid 10-digit Mobile number' : 'Please enter your Mobile number'
      );
    }
    if (!/^\d{6}$/.test(finalPostalCode)) {
      fail(
        'postalCode',
        finalPostalCode ? 'Please enter a valid 6-digit Pincode' : 'Please enter your Pincode'
      );
    }
    if (!finalCity) {
      fail('city', 'Please enter your City');
    }
    if (!finalState) {
      fail('state', 'Please select your State');
    }
    if (!selectedAddressId) {
      if (!finalHouseNumber) {
        fail('houseNumber', 'Please enter House No., Building Name');
      }
      if (!finalRoadName) {
        fail('roadName', 'Please enter Road name, Area, Colony');
      }
    } else if (!combinedStreet) {
      fail('houseNumber', 'Please enter a valid Delivery Address');
    }

    if (invalidKeys.length > 0) {
      setInvalidAddressFields(new Set(invalidKeys));
      setError(firstErrorMessage);
      return;
    }

    setInvalidAddressFields(new Set());

    const updatedAddress = {
      fullName: finalFullName,
      phone: finalPhone,
      city: finalCity,
      state: finalState,
      postalCode: finalPostalCode,
      streetAddress: combinedStreet
    };

    setAddress(updatedAddress);
    setHouseNumber(finalHouseNumber);
    setRoadName(finalRoadName);

    try {
      sessionStorage.setItem('checkout_draft_address', JSON.stringify({
        address: updatedAddress,
        houseNumber: finalHouseNumber,
        roadName: finalRoadName,
        selectedAddressId
      }));
    } catch {}

    setError(null);
    setStep('summary');
    const nextParams = new URLSearchParams(window.location.search);
    nextParams.set('step', 'summary');
    router.push(`/checkout?${nextParams.toString()}`);
  };

  const goBackFromSummary = React.useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1 && searchParams?.get('step') === 'summary') {
      router.back();
    } else {
      const nextParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
      nextParams.delete('step');
      const qs = nextParams.toString();
      router.replace(qs ? `/checkout?${qs}` : '/checkout');
      setStep('address');
    }
  }, [router, searchParams]);

  const handleApplyCoupon = async (codeToApply?: string) => {
    const targetCode = (codeToApply || couponCode).trim().toUpperCase();
    if (!targetCode) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    setCouponError(null);
    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', targetCode)
        .eq('is_active', true)
        .maybeSingle();

      if (error || !data) {
        setCouponError('Invalid or expired coupon code.');
        setAppliedCoupon(null);
        setCouponDiscount(0);
        return;
      }

      // Check min order criteria
      const baseSaleTotal = cartItems.reduce((sum, item) => sum + item.salePrice * item.quantity, 0);
      if (baseSaleTotal < parseFloat(data.min_order_amount || 0)) {
        setCouponError(`This coupon requires a minimum purchase value of ₹${parseFloat(data.min_order_amount).toLocaleString()}.`);
        setAppliedCoupon(null);
        setCouponDiscount(0);
        return;
      }

      // Calculate discount
      let discount = 0;
      if (data.discount_type === 'percent') {
        discount = Math.round((baseSaleTotal * parseFloat(data.discount_value)) / 100);
      } else {
        discount = Math.min(baseSaleTotal, parseFloat(data.discount_value));
      }

      setAppliedCoupon(data);
      setCouponDiscount(discount);
      setCouponCode(targetCode);
      setCouponError(null);
    } catch (err) {
      console.error(err);
      setCouponError('Failed to apply coupon. Please try again.');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponCode('');
    setCouponError(null);
  };

  // 2. Initialize Order & Complete Instantly
  const handleProceedToPayment = async () => {
    setLoading(true);
    setError(null);
    try {
      let finalAddressId = selectedAddressId;

      // Create address if not selected from saved addresses
      if (!finalAddressId) {
        const { data: newAddr, error: addrErr } = await supabase
          .from('addresses')
          .insert([{
            full_name: address.fullName,
            phone: address.phone,
            street_address: address.streetAddress,
            city: address.city,
            state: address.state,
            postal_code: address.postalCode,
            user_id: user?.id || null
          }])
          .select()
          .single();

        if (addrErr) throw addrErr;
        finalAddressId = newAddr.id;
      }

      // Create order record in pending status
      const { data: newOrder, error: orderErr } = await supabase
        .from('orders')
        .insert([{
          user_id: user?.id || null,
          total_amount: totalSale,
          discount_amount: totalDiscount,
          shipping_charge: 0,
          address_id: finalAddressId,
          status: 'draft'
        }])
        .select()
        .single();

      if (orderErr) throw orderErr;

      // Create Order Items (with automatic variant resolution for dress/apparel sizes)
      const orderItemsData = await Promise.all(cartItems.map(async item => {
        let vId = item.variantId || null;
        if (!vId && item.size) {
          try {
            const { data: vRecord } = await supabase
              .from('product_variants')
              .select('id')
              .eq('product_id', item.productId)
              .eq('value', item.size)
              .maybeSingle();
            if (vRecord?.id) vId = vRecord.id;
          } catch (e) {}
        }
        return {
          order_id: newOrder.id,
          product_id: item.productId,
          variant_id: vId,
          quantity: item.quantity,
          price: item.salePrice
        };
      }));

      const { error: itemsErr } = await supabase
        .from('order_items')
        .insert(orderItemsData);

      if (itemsErr) throw itemsErr;

      // Call API to create a payment intent and generate the UPI deep link
      const res = await fetch('/api/payments/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: newOrder.id, amount: totalSale })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to initialize payment.');
      }

      setTransactionId(data.transactionId);
      setUpiUrl(data.upiUrl);
      if (data.merchantUpiId) setMerchantVpa(data.merchantUpiId);
      if (data.payeeName) setPayeeName(data.payeeName);
      if (data.mode) setPaymentMode(data.mode);
      if (data.razorpayKeyId) setRazorpayKeyId(data.razorpayKeyId);
      
      // Persist transaction details in local storage to secure against page refreshes
      try {
        localStorage.setItem('active_transaction_id', data.transactionId);
        localStorage.setItem('active_upi_url', data.upiUrl || '');
        if (data.merchantUpiId) localStorage.setItem('active_merchant_vpa', data.merchantUpiId);
        if (data.payeeName) localStorage.setItem('active_payee_name', data.payeeName);
        if (data.mode) localStorage.setItem('active_payment_mode', data.mode);
        
        localStorage.setItem('user', JSON.stringify({
          firstname: address.fullName,
          phone: address.phone,
          email: user?.email || ''
        }));
        localStorage.setItem('data', JSON.stringify({
          name: cartItems[0]?.name || 'Kitchen Order',
          image: cartItems[0]?.imageUrl || cartItems[0]?.image || cartItems[0]?.product?.image || (Array.isArray(cartItems[0]?.images) ? cartItems[0]?.images[0] : '') || '',
          imageUrl: cartItems[0]?.imageUrl || cartItems[0]?.image || cartItems[0]?.product?.image || (Array.isArray(cartItems[0]?.images) ? cartItems[0]?.images[0] : '') || ''
        }));
      } catch (e) {
        console.error('Failed to persist payment details:', e);
      }

      const cleanSale = Math.round(Number(totalSale) || 0);
      const cleanOriginal = Math.round(Number(totalOriginal) || cleanSale);
      router.push(`/payment/${cleanSale}.${cleanOriginal}?txnid=${data.transactionId}&orderId=${newOrder.id}`);
      return;
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Submit UTR for Manual Verification
  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUtr = utr.trim().replace(/\s/g, '');
    if (!/^\d{12}$/.test(cleanUtr)) {
      setError('Please enter a valid 12-digit numeric UTR reference number');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, utr: cleanUtr })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || 'Failed to verify transaction.');
        setLoading(false);
        return;
      }

      // Transition to secure pending verification step
      setStep('pending_verification');
      localStorage.removeItem('cart_items');
      localStorage.removeItem('cart');
      localStorage.removeItem('active_transaction_id');
      localStorage.removeItem('active_upi_url');
      localStorage.removeItem('active_merchant_vpa');
      localStorage.removeItem('active_payee_name');
    } catch (err) {
      console.error(err);
      setError('System verification error. Please contact customer support.');
      setLoading(false);
    }
  };

  // 3.1 Direct Intent Paid Confirmation (without forcing UTR copy)
  const handleDirectAppPaidSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      // Create a unique descriptive reference string so the admin can identify it easily in the dashboard
      const uniqueRef = `INTENT_${selectedMethod.toUpperCase()}_${Date.now()}`;
      
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, utr: uniqueRef })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || 'Failed to submit payment verification.');
        setLoading(false);
        return;
      }

      // Transition to secure pending verification step and clear cart
      setStep('pending_verification');
      localStorage.removeItem('cart_items');
      localStorage.removeItem('cart');
      localStorage.removeItem('active_transaction_id');
      localStorage.removeItem('active_upi_url');
      localStorage.removeItem('active_merchant_vpa');
      localStorage.removeItem('active_payee_name');
    } catch (err) {
      console.error(err);
      setError('System verification error. Please contact customer support.');
      setLoading(false);
    }
  };


  // 4. Poll database status using Supabase Client with strict verification and zero fake orders
  const startRealtimePolling = () => {
    if (!transactionId) return;

    // Reset timed out state just in case we are restarting polling
    setVerificationTimedOut(false);

    const interval = setInterval(async () => {
      try {
        const { data, error } = await supabase
          .from('payments')
          .select('status')
          .eq('transaction_id', transactionId)
          .single();

        if (error) throw error;
        
        // Strict verification matching rules: only success status from verified backend payments can complete order
        if (data && data.status === 'success') {
          clearInterval(interval);
          setStep('success');
          // Clear cart on payment success
          localStorage.removeItem('cart_items');
          localStorage.removeItem('cart');
          localStorage.removeItem('active_transaction_id');
          localStorage.removeItem('active_upi_url');
          localStorage.removeItem('active_merchant_vpa');
          localStorage.removeItem('active_payee_name');
        }
      } catch (err) {
        console.error('Real-time polling check error:', err);
      }
    }, 2500);

    // Hard limit timeout to prevent infinite polling loops
    // Instead of auto-confirming a fake order, we show a gorgeous "Awaiting Settlement" pending screen
    setTimeout(() => {
      clearInterval(interval);
      setVerificationTimedOut(true);
    }, 60000);
  };

  const handleSelectSavedAddress = (addr: any) => {
    setSelectedAddressId(addr.id);
    setAddress({
      fullName: addr.full_name,
      phone: addr.phone,
      streetAddress: addr.street_address,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postal_code
    });
    // split street address
    const parts = (addr.street_address || '').split(', ');
    if (parts.length > 1) {
      setHouseNumber(parts[0]);
      setRoadName(parts.slice(1).join(', '));
    } else {
      setHouseNumber(addr.street_address || '');
      setRoadName('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center items-start font-sans">
      <div className="w-full max-w-[460px] bg-white min-h-screen flex flex-col shadow-md relative">
        
        {/* Header */}
        <div className="bg-white px-4 py-3.5 border-b border-slate-100 flex items-center justify-between text-slate-900">
          <div className="flex items-center gap-4">
            {step !== 'success' && (
              <button 
                type="button"
                onClick={() => {
                  if (step === 'address') {
                    if (window.history.length > 1) {
                      router.back();
                    } else {
                      let lastProd: string | null = null;
                      try {
                        lastProd = sessionStorage.getItem('last_checkout_product_id');
                      } catch {}
                      router.push(lastProd ? `/product/${encodeURIComponent(lastProd)}` : STOREFRONT_HOME_PATH);
                    }
                  } else if (step === 'summary') {
                    goBackFromSummary();
                  } else if (step === 'payment') {
                    setStep('summary');
                  } else if (step === 'verifying') {
                    setStep('payment');
                  }
                }}
                className="text-slate-800 hover:text-slate-650 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5 text-slate-800" />
              </button>
            )}
            <div>
              <h1 className="text-base font-bold text-slate-800">
                {step === 'address' && 'Add Delivery Address'}
                {step === 'summary' && 'Confirm details'}
                {(step === 'payment' || step === 'utr_entry' || step === 'verifying') && 'Payments'}
                {step === 'success' && 'Order Successful'}
              </h1>
            </div>
          </div>
          {step !== 'success' && step !== 'summary' && (
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
              Secure
            </div>
          )}
        </div>        {/* Steps Tracker Indicator */}
        <div className="bg-white border-b border-slate-100 px-4 py-4.5 flex justify-between items-center relative w-full select-none">
          {/* Background Connecting Line - Segment 1 (Address to Summary) */}
          <div className={cn(
            "absolute top-[34px] left-[18%] w-[32%] h-[2px] z-0 transition-all",
            step === 'address' ? "bg-slate-200" : "bg-[#2874f0]"
          )} />
          
          {/* Background Connecting Line - Segment 2 (Summary to Payment) */}
          <div className={cn(
            "absolute top-[34px] right-[18%] w-[32%] h-[2px] z-0 transition-all",
            (step === 'payment' || step === 'utr_entry' || step === 'verifying' || step === 'success') ? "bg-[#2874f0]" : "bg-slate-200"
          )} />
          
          {/* Step 1: Address */}
          <div className="flex flex-col items-center relative z-10 flex-1">
            <div className={cn(
              "h-8 w-8 rounded-full flex items-center justify-center text-sm font-black transition-all",
              step === 'address'
                ? "bg-[#2874f0] text-white shadow-sm"
                : "border-2 border-[#2874f0] bg-white text-[#2874f0]"
            )}>
              {step === 'address' ? '1' : '✓'}
            </div>
            <span className={cn(
              "text-[11px] mt-2 transition-all tracking-tight", 
              step === 'address' ? "text-[#2874f0] font-black" : "text-slate-500 font-bold"
            )}>
              Address
            </span>
          </div>

          {/* Step 2: Order Summary */}
          <div className="flex flex-col items-center relative z-10 flex-1">
            <div className={cn(
              "h-8 w-8 rounded-full flex items-center justify-center text-sm font-black transition-all",
              step === 'address'
                ? "border border-slate-350 bg-white text-slate-400"
                : step === 'summary'
                ? "bg-[#2874f0] text-white shadow-sm"
                : "border-2 border-[#2874f0] bg-white text-[#2874f0]"
            )}>
              {step === 'address' || step === 'summary' ? '2' : '✓'}
            </div>
            <span className={cn(
              "text-[11px] mt-2 transition-all tracking-tight",
              step === 'summary'
                ? "text-slate-800 font-black"
                : "text-slate-400 font-bold"
            )}>
              Confirm details
            </span>
          </div>

          {/* Step 3: Payment */}
          <div className="flex flex-col items-center relative z-10 flex-1">
            <div className={cn(
              "h-8 w-8 rounded-full flex items-center justify-center text-sm font-black transition-all",
              step === 'payment' || step === 'utr_entry' || step === 'verifying'
                ? "bg-[#2874f0] text-white shadow-sm"
                : step === 'success'
                ? "bg-[#388e3c] text-white"
                : "border border-slate-350 bg-white text-slate-400"
            )}>
              {step === 'success' ? '✓' : '3'}
            </div>
            <span className={cn(
              "text-[11px] mt-2 transition-all tracking-tight",
              step === 'payment' || step === 'utr_entry' || step === 'verifying'
                ? "text-[#2874f0] font-black"
                : step === 'success'
                ? "text-[#388e3c] font-black"
                : "text-slate-400 font-bold"
            )}>
              Payment
            </span>
          </div>
        </div>


        <div className="p-4">
          {/* STEP 0: LOGIN BOTTOM SHEET MODAL (DISABLED - Direct guest checkout) */}
          {false && step === 'login' && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center select-none animate-in fade-in duration-200">
              <div className="w-full max-w-[460px] bg-white rounded-t-2xl p-5 shadow-2xl flex flex-col gap-4 animate-in slide-in-from-bottom duration-300">
                
                {/* Header Title & Subtitle */}
                <div className="flex flex-col gap-1">
                  <h2 className="text-[18px] font-bold text-slate-900 tracking-tight">
                    Log in to complete your shopping
                  </h2>
                  <p className="text-[13px] font-medium text-slate-500">
                    Shop and track your orders easily
                  </p>
                </div>

                {/* Floating Border Phone Number Input */}
                <div className="relative mt-2">
                  <label className="absolute -top-2.5 left-3 bg-white px-1 text-[11px] font-bold text-[#2874f0] z-10">
                    Phone Number
                  </label>

                  <div className="w-full border-1.5 border-[#2874f0] rounded-md px-3.5 py-3 flex items-center gap-2.5 bg-white shadow-2xs focus-within:ring-1 focus-within:ring-[#2874f0]">
                    <span className="text-sm font-bold text-slate-800 tracking-tight">+91</span>
                    <span className="h-4 w-px bg-slate-300 shrink-0" />
                    <input 
                      type="tel"
                      maxLength={10}
                      autoFocus
                      placeholder=""
                      value={loginPhone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setLoginPhone(val);
                        if (loginError) setLoginError(null);
                      }}
                      className="w-full text-sm font-bold text-slate-900 bg-transparent outline-none tracking-wider placeholder-slate-400"
                    />
                  </div>
                </div>

                {/* Use Email-ID Link */}
                <div className="flex justify-end">
                  <button 
                    type="button" 
                    className="text-[13px] font-bold text-[#2874f0] hover:underline cursor-pointer outline-none"
                  >
                    Use Email-ID
                  </button>
                </div>

                {loginError && (
                  <div className="text-[11px] text-red-600 font-bold bg-red-50 p-2 rounded border border-red-100 text-center">
                    {loginError}
                  </div>
                )}

                {/* Disclaimer Text */}
                <p className="text-[11px] font-medium text-slate-500 leading-snug mt-1">
                  By continuing, you confirm that you are above 18 years of age, and you agree to the Flpkart's{' '}
                  <span className="text-[#2874f0] font-bold select-none cursor-default pointer-events-none">Terms of Use</span>{' '}
                  and{' '}
                  <span className="text-[#2874f0] font-bold select-none cursor-default pointer-events-none">Privacy Policy</span>
                </p>

                {/* Continue Button */}
                <button
                  type="button"
                  onClick={handleLoginContinue}
                  className="w-full bg-[#ff5722] hover:bg-[#e64a19] active:scale-98 text-white py-3.5 rounded-md text-sm font-bold shadow-md transition-all uppercase tracking-wide cursor-pointer mt-1"
                >
                  CONTINUE
                </button>

              </div>
            </div>
          )}

          {/* STEP 0.5: OTP VERIFICATION BOTTOM SHEET MODAL (DISABLED - Direct guest checkout) */}
          {false && step === 'otp' && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center select-none animate-in fade-in duration-200">
              <div className="w-full max-w-[460px] bg-white rounded-t-2xl p-6 pb-7 shadow-2xl flex flex-col gap-6 animate-in slide-in-from-bottom duration-300">
                
                {/* Header Title & Phone Number with Edit */}
                <div className="flex flex-col gap-2">
                  <p className="text-[15px] font-normal text-slate-800 leading-snug">
                    Please enter the verification code we've sent you on <span className="font-bold text-slate-900">+91-{loginPhone}</span>{' '}
                    <button 
                      type="button" 
                      onClick={() => setStep('login')}
                      className="text-[#2874f0] font-medium text-[14px] ml-0.5 cursor-pointer hover:underline outline-none"
                    >
                      Edit
                    </button>
                  </p>
                </div>

                {/* 6 Underline Slot Digit Inputs (Matching exact screenshot underline design) */}
                <div className="flex items-center justify-between gap-2.5 px-1 my-1">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <input
                      key={index}
                      id={`otp-input-${index}`}
                      type="text"
                      maxLength={1}
                      autoFocus={index === 0}
                      value={otpDigits[index] || ''}
                      onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className={cn(
                        "w-10 h-12 text-center text-xl font-bold text-slate-900 border-b-2 rounded-none bg-transparent outline-none transition-all",
                        otpDigits[index] || activeOtpIndex === index
                          ? "border-b-[#2874f0]" 
                          : "border-b-slate-300"
                      )}
                      onFocus={() => setActiveOtpIndex(index)}
                    />
                  ))}
                </div>

                {otpError && (
                  <div className="text-[11px] text-red-600 font-bold bg-red-50 p-2 rounded border border-red-100 text-center">
                    {otpError}
                  </div>
                )}

                {/* Autocapture Notice & Countdown Timer / Resend Code */}
                <div className="flex items-center justify-between gap-2 mt-1 min-h-[32px]">
                  {timerSeconds > 0 ? (
                    <>
                      <div className="flex items-center gap-2 text-slate-500 text-[11px] font-medium leading-snug pr-2">
                        {/* Spinner */}
                        <div className="w-3.5 h-3.5 border-2 border-slate-300 border-t-[#2874f0] rounded-full animate-spin shrink-0" />
                        <span>Trying to autocapture. Flpkart never reads or stores other messages.</span>
                      </div>
                      <span className="text-xs font-bold text-slate-800 shrink-0 font-mono">
                        00:{timerSeconds < 10 ? `0${timerSeconds}` : timerSeconds}
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="text-[11px] text-slate-400 font-medium">
                        Didn't receive the code?
                      </div>
                      <button 
                        type="button" 
                        disabled={isResendingOtp}
                        onClick={async () => {
                          setIsResendingOtp(true);
                          setTimerSeconds(15);
                          setOtpDigits(['', '', '', '', '', '']);
                          setOtpError(null);
                          setResendSuccessMsg(null);
                          try {
                            const res = await fetch('/api/send-otp', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ phone: loginPhone })
                            });
                            const data = await res.json();
                            if (data.otp) setGeneratedOtp(data.otp);
                          } catch (e) {
                            console.error('Error resending OTP:', e);
                          } finally {
                            setIsResendingOtp(false);
                          }
                        }}
                        className="text-[#2874f0] font-medium text-[13px] hover:underline cursor-pointer outline-none flex items-center gap-1 disabled:opacity-50"
                      >
                        {isResendingOtp ? 'Sending...' : 'Resend code'}
                      </button>
                    </>
                  )}
                </div>

                {/* Submit OTP / Verify Button */}
                {otpDigits.join('').length < 6 ? (
                  <button
                    type="button"
                    disabled
                    className="w-full bg-[#c2c2c2] text-white py-3.5 rounded-md text-sm font-bold uppercase tracking-wide cursor-not-allowed mt-2"
                  >
                    Verify
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOtpSubmit}
                    className="w-full bg-[#ff5722] hover:bg-[#e64a19] active:scale-98 text-white py-3.5 rounded-md text-sm font-bold shadow-md transition-all uppercase tracking-wide cursor-pointer mt-2"
                  >
                    VERIFY & CONTINUE
                  </button>
                )}

              </div>
            </div>
          )}

          {/* STEP 1: SHIPPING ADDRESS */}
          {step === 'address' && (
            <form noValidate onSubmit={handleAddressSubmit} className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#2874f0]" /> Delivery Address
                </h2>
                {user && savedAddresses.length > 0 && (
                  <span className="text-[10px] font-bold text-slate-400">SAVED ADDRESSES DETECTED</span>
                )}
              </div>

              {user && savedAddresses.length > 0 && (
                <div className="space-y-2 max-h-36 overflow-y-auto p-1.5 bg-slate-50 rounded-lg border border-slate-200 no-scrollbar">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className={cn(
                        "w-full text-left p-3 rounded-lg border text-xs transition-all relative flex flex-col gap-1",
                        selectedAddressId === addr.id
                          ? "border-[#2874f0] bg-blue-50/20 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-850">
                        <span>{addr.full_name}</span>
                        {selectedAddressId === addr.id && (
                          <span className="text-[9px] font-black text-[#2874f0] uppercase">Selected</span>
                        )}
                      </div>
                      <span className="text-slate-500 font-medium">{addr.phone}</span>
                      <span className="text-slate-400 leading-snug line-clamp-1">{addr.street_address}, {addr.city}, {addr.state} - {addr.postal_code}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId(null);
                      setAddress({ fullName: '', phone: '', streetAddress: '', city: '', state: '', postalCode: '' });
                    }}
                    className="w-full py-2 bg-white text-slate-700 rounded-lg border border-dashed border-slate-350 hover:bg-slate-50 text-[10px] font-bold transition-all uppercase"
                  >
                    + Use Another / New Address
                  </button>
                </div>
              )}

              {!selectedAddressId && (
                <div className="space-y-4 bg-white py-2">
                  {/* Full Name */}
                  <div className="relative">
                    <input 
                      type="text" 
                      required
                      placeholder="Full Name"
                      className={cn(
                        "w-full text-sm bg-white border rounded-md px-4 py-3 focus:border-[#2874f0] focus:ring-1 focus:ring-[#2874f0] outline-none text-slate-800 placeholder-slate-400 transition-all font-medium",
                        invalidAddressFields.has('fullName') ? "border-red-500 ring-1 ring-red-400" : "border-slate-300"
                      )}
                      value={address.fullName}
                      onChange={(e) => {
                        setAddress({ ...address, fullName: e.target.value });
                        clearAddressFieldError('fullName');
                      }}
                    />
                  </div>

                  {/* Mobile number */}
                  <div className="relative">
                    <input 
                      type="tel" 
                      required
                      maxLength={10}
                      placeholder="Mobile number"
                      className={cn(
                        "w-full text-sm bg-white border rounded-md px-4 py-3 focus:border-[#2874f0] focus:ring-1 focus:ring-[#2874f0] outline-none text-slate-800 placeholder-slate-400 transition-all font-medium",
                        invalidAddressFields.has('phone') ? "border-red-500 ring-1 ring-red-400" : "border-slate-300"
                      )}
                      value={address.phone}
                      onChange={(e) => {
                        setAddress({ ...address, phone: e.target.value.replace(/\D/g, '') });
                        clearAddressFieldError('phone');
                      }}
                    />
                  </div>

                  {/* Pincode */}
                  <div className="relative">
                    <input 
                      type="text" 
                      required
                      maxLength={6}
                      placeholder="Pincode"
                      className={cn(
                        "w-full text-sm bg-white border rounded-md px-4 py-3 focus:border-[#2874f0] focus:ring-1 focus:ring-[#2874f0] outline-none text-slate-800 placeholder-slate-400 transition-all font-medium font-mono",
                        invalidAddressFields.has('postalCode') ? "border-red-500 ring-1 ring-red-400" : "border-slate-300"
                      )}
                      value={address.postalCode}
                      onChange={(e) => {
                        setAddress({ ...address, postalCode: e.target.value.replace(/\D/g, '') });
                        clearAddressFieldError('postalCode');
                      }}
                    />
                  </div>

                  {/* City and State */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                      <input 
                        type="text" 
                        required
                        placeholder="City"
                        className={cn(
                          "w-full text-sm bg-white border rounded-md px-4 py-3 focus:border-[#2874f0] focus:ring-1 focus:ring-[#2874f0] outline-none text-slate-800 placeholder-slate-400 transition-all font-medium",
                          invalidAddressFields.has('city') ? "border-red-500 ring-1 ring-red-400" : "border-slate-300"
                        )}
                        value={address.city}
                        onChange={(e) => {
                          setAddress({ ...address, city: e.target.value });
                          clearAddressFieldError('city');
                        }}
                      />
                    </div>
                    
                    <div className={cn(
                      "relative border rounded-md focus-within:border-[#2874f0] focus-within:ring-1 focus-within:ring-[#2874f0] flex items-center bg-white",
                      invalidAddressFields.has('state') ? "border-red-500 ring-1 ring-red-400" : "border-slate-300"
                    )}>
                      <select 
                        required
                        className="w-full text-sm bg-transparent rounded-md pl-4 pr-8 py-3 outline-none text-slate-800 font-medium appearance-none cursor-pointer"
                        value={address.state}
                        onChange={(e) => {
                          setAddress({ ...address, state: e.target.value });
                          clearAddressFieldError('state');
                        }}
                      >
                        <option value="" className="text-slate-400">Select State</option>
                        <option value="Andhra Pradesh">Andhra Pradesh</option>
                        <option value="Arunachal Pradesh">Arunachal Pradesh</option>
                        <option value="Assam">Assam</option>
                        <option value="Bihar">Bihar</option>
                        <option value="Chhattisgarh">Chhattisgarh</option>
                        <option value="Goa">Goa</option>
                        <option value="Gujarat">Gujarat</option>
                        <option value="Haryana">Haryana</option>
                        <option value="Himachal Pradesh">Himachal Pradesh</option>
                        <option value="Jharkhand">Jharkhand</option>
                        <option value="Karnataka">Karnataka</option>
                        <option value="Kerala">Kerala</option>
                        <option value="Madhya Pradesh">Madhya Pradesh</option>
                        <option value="Maharashtra">Maharashtra</option>
                        <option value="Manipur">Manipur</option>
                        <option value="Meghalaya">Meghalaya</option>
                        <option value="Mizoram">Mizoram</option>
                        <option value="Nagaland">Nagaland</option>
                        <option value="Odisha">Odisha</option>
                        <option value="Punjab">Punjab</option>
                        <option value="Rajasthan">Rajasthan</option>
                        <option value="Sikkim">Sikkim</option>
                        <option value="Tamil Nadu">Tamil Nadu</option>
                        <option value="Telangana">Telangana</option>
                        <option value="Tripura">Tripura</option>
                        <option value="Uttar Pradesh">Uttar Pradesh</option>
                        <option value="Uttarakhand">Uttarakhand</option>
                        <option value="West Bengal">West Bengal</option>
                        <option value="Andaman and Nicobar Islands">Andaman and Nicobar Islands</option>
                        <option value="Chandigarh">Chandigarh</option>
                        <option value="Dadra and Nagar Haveli and Daman and Diu">Dadra & Nagar Haveli & Daman & Diu</option>
                        <option value="Delhi">Delhi</option>
                        <option value="Jammu and Kashmir">Jammu & Kashmir</option>
                        <option value="Ladakh">Ladakh</option>
                        <option value="Lakshadweep">Lakshadweep</option>
                        <option value="Puducherry">Puducherry</option>
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <ChevronDown className="h-4 w-4" />
                      </div>
                    </div>
                  </div>

                  {/* House No., Building Name */}
                  <div className="relative">
                    <input 
                      type="text" 
                      required
                      placeholder="House No., Building Name"
                      className={cn(
                        "w-full text-sm bg-white border rounded-md px-4 py-3 focus:border-[#2874f0] focus:ring-1 focus:ring-[#2874f0] outline-none text-slate-800 placeholder-slate-400 transition-all font-medium",
                        invalidAddressFields.has('houseNumber') ? "border-red-500 ring-1 ring-red-400" : "border-slate-300"
                      )}
                      value={houseNumber}
                      onChange={(e) => {
                        setHouseNumber(e.target.value);
                        clearAddressFieldError('houseNumber');
                      }}
                    />
                  </div>

                  {/* Road name, Area, Colony */}
                  <div className="relative">
                    <input 
                      type="text" 
                      required
                      placeholder="Road name, Area, Colony"
                      className={cn(
                        "w-full text-sm bg-white border rounded-md px-4 py-3 focus:border-[#2874f0] focus:ring-1 focus:ring-[#2874f0] outline-none text-slate-800 placeholder-slate-400 transition-all font-medium",
                        invalidAddressFields.has('roadName') ? "border-red-500 ring-1 ring-red-400" : "border-slate-300"
                      )}
                      value={roadName}
                      onChange={(e) => {
                        setRoadName(e.target.value);
                        clearAddressFieldError('roadName');
                      }}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="text-[11px] text-red-600 bg-red-50 p-2 rounded-lg font-bold text-center border border-red-100 flex items-center justify-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> {error}
                </div>
              )}

              <Button 
                type="submit"
                className="w-full bg-[#ff5722] hover:bg-[#e64a19] text-white py-6 rounded-lg text-sm font-bold shadow-md transition-transform active:scale-98 uppercase tracking-wide"
              >
                Save Address
              </Button>
            </form>
          )}

          {/* STEP 2: CONFIRM DETAILS (Exact match to Flipkart reference screenshot) */}
          {step === 'summary' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 bg-[#f1f3f6] -mx-4 -mb-4 min-h-[500px] flex flex-col justify-between select-none">
              <div className="pb-4">
                {/* 1. Delivering to */}
                <div className="px-3.5 pt-3 pb-2">
                  <h2 className="text-[16px] font-bold text-[#212121]">Delivering to</h2>
                </div>
                <div className="mx-3 bg-white rounded-[12px] border border-[#e4e7ed] p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="#212121" className="shrink-0" aria-hidden="true">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
                      </svg>
                      <span className="text-[15px] font-bold text-[#212121] truncate">
                        {address.fullName || 'Customer'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={goBackFromSummary}
                      className="text-[#2874f0] text-[13px] font-semibold bg-transparent border-none p-0 cursor-pointer shrink-0"
                    >
                      Change
                    </button>
                  </div>
                  {[address.streetAddress, address.city, address.state].filter(Boolean).length > 0 && (
                    <p className="text-[12.5px] text-[#4a4a4a] mt-1 leading-snug">
                      {[address.streetAddress, address.city, address.state].filter(Boolean).join(', ') + (address.postalCode ? ` - ${address.postalCode}` : '')}
                    </p>
                  )}
                  {address.phone && (
                    <div className="flex items-center gap-1.5 mt-1.5 text-[12.5px] text-[#4a4a4a]">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4a4a4a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                      <span>{address.phone}</span>
                    </div>
                  )}
                </div>

                {/* 2. Product Item Card(s) */}
                {cartItems.map((item, idx) => {
                  const discountPercent = item.price > item.salePrice
                    ? Math.round(((item.price - item.salePrice) / item.price) * 100)
                    : 90;
                  const delFormatted = getDynamicDeliveryDate(item.productId);

                  return (
                    <div key={idx} className="mx-3 mt-3 bg-white rounded-[12px] border border-[#e4e7ed] p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                      <div className="flex items-start gap-3">
                        {/* Left: Image + Quantity Stepper */}
                        <div className="w-[88px] shrink-0 flex flex-col items-center">
                          <div className="w-[88px] h-[88px] bg-[#f8f9fa] rounded-[8px] border border-[#eef0f4] p-1 flex items-center justify-center overflow-hidden">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              srcSet={buildMediaSrcSet(item.imageUrl)}
                              sizes="88px"
                              width={88}
                              height={88}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="mt-2 flex items-center justify-between border border-[#d4d7de] rounded-[8px] bg-white h-[30px] w-full px-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (item.quantity > 1) {
                                  const q = item.quantity - 1;
                                  setCartItems(cartItems.map((it, i) => (i === idx ? { ...it, quantity: q } : it)));
                                }
                              }}
                              className="w-6 h-full flex items-center justify-center text-[#757575] text-[16px] font-medium bg-transparent border-none cursor-pointer"
                            >
                              −
                            </button>
                            <span className="text-[13px] font-semibold text-[#212121]">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const q = item.quantity + 1;
                                setCartItems(cartItems.map((it, i) => (i === idx ? { ...it, quantity: q } : it)));
                              }}
                              className="w-6 h-full flex items-center justify-center text-[#212121] text-[16px] font-medium bg-transparent border-none cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Right: Product Info */}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[13.5px] font-normal text-[#212121] line-clamp-2 leading-snug">
                            {item.name}
                          </h4>
                          {item.size ? (
                            <div className="text-[12px] text-[#757575] mt-0.5">Size: {item.size}</div>
                          ) : null}

                          {/* Rating pill + F-Assured badge */}
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="inline-flex items-center gap-1 bg-[#f5f6f8] border border-[#e4e7ed] rounded-[6px] px-1.5 py-0.5 text-[11px]">
                              <span className="font-bold text-[#212121]">4.3</span>
                              <span className="text-[#008c00] text-[10px]">★</span>
                              <span className="text-[#757575]">196</span>
                            </div>
                            <img
                              src="/uploads/ref_assured.png"
                              alt="Flipkart Assured"
                              className="h-[16px] w-auto object-contain"
                            />
                          </div>

                          {/* Price row */}
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            {discountPercent > 0 && (
                              <span className="text-[#008c00] text-[14px] font-semibold">↓{discountPercent}%</span>
                            )}
                            <span className="text-[14px] text-[#878787] line-through">
                              ₹{(item.price || 0).toLocaleString()}
                            </span>
                            <span className="text-[15px] font-bold text-[#212121]">
                              ₹{(item.salePrice || item.price || 0).toLocaleString()}
                            </span>
                          </div>

                          <div className="text-[11.5px] text-[#d9534f] font-medium mt-1">Only 2 left</div>
                        </div>
                      </div>

                      {/* Delivery Date Pill */}
                      <div className="mt-3 bg-[#f7f8fa] rounded-[8px] px-3 py-2 flex items-center gap-2 text-[12.5px] text-[#212121]">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a4a4a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                          <rect x="1" y="3" width="15" height="13" rx="1" />
                          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                          <circle cx="5.5" cy="18.5" r="2.5" />
                          <circle cx="18.5" cy="18.5" r="2.5" />
                        </svg>
                        <span>
                          Delivery by <strong className="font-semibold">{delFormatted}</strong>
                        </span>
                      </div>

                      {/* Open Box Delivery Pill */}
                      <div className="mt-2 bg-[#f7f8fa] rounded-[8px] px-3 py-2 flex items-center justify-between text-[12.5px] text-[#212121]">
                        <div className="flex items-center gap-2">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a4a4a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                            <line x1="12" y1="22.08" x2="12" y2="12" />
                          </svg>
                          <span>
                            <strong className="font-semibold">Open Box Delivery</strong> will be done
                          </span>
                        </div>
                        <span className="text-[#757575] text-[15px] leading-none">›</span>
                      </div>
                    </div>
                  );
                })}

                {/* 3. WOW! Savings zone */}
                <div className="mx-3 mt-3 rounded-[14px] bg-[#edf3ff] p-3 border border-[#dce7fe]">
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="inline-flex items-center justify-center bg-white border border-[#2874f0]/25 rounded-[6px] px-1.5 py-0.5 text-[11px] font-black italic text-[#212121] tracking-tight shadow-2xs">
                      WOW!
                    </span>
                    <span className="text-[14px] font-bold text-[#212121]">Savings zone</span>
                  </div>
                  <div className="bg-white rounded-[10px] px-3.5 py-2.5 flex items-center justify-between border border-[#e4e7ed]">
                    <span className="text-[13.5px] font-semibold text-[#212121]">View all coupons and offers</span>
                    <span className="text-[#4a4a4a] text-[16px] leading-none">›</span>
                  </div>
                </div>

                {/* 4. You can make a difference! (Flipkart Foundation) */}
                <div className="mx-3 mt-3 bg-white rounded-[12px] border border-[#e4e7ed] p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[13.5px] font-bold text-[#212121] leading-snug">
                        You can make a difference!
                      </h3>
                      <p className="text-[12px] text-[#555555] mt-1 leading-snug">
                        Help Flipkart Foundation in empowering our local communities
                      </p>
                    </div>
                    <img
                      src="/images/flipkart-foundation-heart.png"
                      alt="Flipkart Foundation"
                      className="w-[88px] h-[64px] object-contain shrink-0"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    {[10, 20, 50, 100].map((amt) => {
                      const active = donationAmount === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDonationAmount(active ? 0 : amt)}
                          className={cn(
                            'rounded-[8px] border py-1.5 text-[12.5px] font-medium cursor-pointer transition-colors',
                            active
                              ? 'border-[#2874f0] bg-[#f0f5ff] text-[#2874f0] font-semibold'
                              : 'border-[#d4d7de] bg-white text-[#212121]'
                          )}
                        >
                          ₹{amt}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2.5 text-[11px] text-[#757575]">
                    Note: GST and No Cost EMI not applicable
                  </div>
                </div>

                {/* 5. Price Details */}
                <div className="px-3.5 pt-4 pb-2">
                  <h3 className="text-[16px] font-bold text-[#212121]">Price Details</h3>
                </div>
                <div className="mx-3 bg-white rounded-[12px] border border-[#e4e7ed] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="p-3.5 space-y-2.5 text-[13px]">
                    <div className="flex justify-between items-center">
                      <span className="text-[#212121] border-b border-dotted border-[#9e9e9e]">
                        Selling Price (incl. of all taxes)
                      </span>
                      <span className="text-[#212121]">₹{totalOriginal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#212121] border-b border-dotted border-[#9e9e9e]">
                        Platform Fee
                      </span>
                      <span className="text-[#212121]">₹10</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#212121]">Discount on Selling Price</span>
                      <span className="text-[#008c00] font-medium">
                        -₹{Math.max(0, totalOriginal + 10 - totalSale).toLocaleString()}
                      </span>
                    </div>
                    {isBlackMembershipAdded && (
                      <div className="flex justify-between items-center">
                        <span className="text-[#212121]">Black Membership (1 Year)</span>
                        <span className="text-[#212121]">₹990</span>
                      </div>
                    )}
                    {donationAmount > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-[#212121]">Flipkart Foundation Donation</span>
                        <span className="text-[#212121]">₹{donationAmount}</span>
                      </div>
                    )}
                    {couponDiscount > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-[#008c00] font-medium">Coupon Discount ({appliedCoupon?.code})</span>
                        <span className="text-[#008c00] font-medium">-₹{couponDiscount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="pt-2.5 border-t border-dashed border-[#e0e0e0] flex justify-between items-center">
                      <span className="text-[14px] font-bold text-[#212121]">Total Amount</span>
                      <span className="text-[14px] font-bold text-[#212121]">₹{totalSale.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="bg-[#e6f7ec] px-3.5 py-2.5 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-[#008c00]">
                    <span className="bg-[#008c00] text-white rounded-full h-4 w-4 flex items-center justify-center text-[9px] font-black shrink-0">
                      %
                    </span>
                    <span>You&apos;ll Save ₹{Math.max(0, totalOriginal - totalSale).toLocaleString()} on this order</span>
                  </div>
                </div>

                {/* 6. Trust & Terms */}
                <div className="mx-6 mt-4 flex items-center gap-2.5 text-[11.5px] text-[#757575]">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="#9e9e9e" className="shrink-0" aria-hidden="true">
                    <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-1.5 14.5l-3.5-3.5 1.41-1.41L10.5 12.67l5.59-5.59L17.5 8.5l-7 7z" />
                  </svg>
                  <span className="leading-snug">
                    Safe and secure payments. Easy returns. 100% Authentic products.
                  </span>
                </div>

                <div className="mx-4 mt-3 text-center text-[11px] text-[#757575] leading-relaxed">
                  By proceeding, you confirm that you&apos;re above 18 years of age and you agree to Flipkart&apos;s{' '}
                  <span className="text-[#2874f0]">Terms of Use</span> and{' '}
                  <span className="text-[#2874f0]">Privacy Policy</span>
                </div>
              </div>

              {error && (
                <div className="mx-4 text-[11px] text-red-600 bg-red-50 p-2 rounded-lg font-bold text-center border border-red-100 my-2">
                  {error}
                </div>
              )}

              {/* 7. Sticky Bottom Bar */}
              <div className="bg-white border-t border-[#e4e7ed] sticky bottom-0 z-30 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
                <div className="bg-[#e6f7ec] px-4 py-1.5 text-[11.5px] font-semibold text-[#008c00]">
                  You&apos;ll save ₹{Math.max(0, totalOriginal - totalSale).toLocaleString()} on this order
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[12px] text-[#878787] line-through leading-none">
                      ₹{totalOriginal.toLocaleString()}
                    </span>
                    <span className="text-[17px] font-bold text-[#212121] leading-tight mt-0.5">
                      ₹{totalSale.toLocaleString()}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleProceedToPayment}
                    disabled={loading}
                    className="bg-[#ffc200] hover:bg-[#f5b800] text-[#212121] px-10 py-2.5 rounded-[8px] text-[14px] font-semibold border-none shadow-2xs transition-transform active:scale-97 shrink-0 cursor-pointer"
                  >
                    {loading ? 'Processing...' : 'Continue'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: UPI PAYMENT DRAWER */}
          {step === 'payment' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
              
              {/* Offer Countdown Timer Banner */}
              <div className="bg-[#fff9f4] border border-[#fde8d7] rounded-xl px-4 py-2.5 flex items-center justify-center gap-2 mb-2 animate-pulse">
                <Clock className="h-4 w-4 text-[#fb641b]" />
                <span className="text-xs font-bold text-slate-700">
                  Offer ends in <span className="text-[#fb641b] font-black">{timeLeft === null ? '\u00A0' : formatOfferTimerVerbose(timeLeft)}</span>
                </span>
              </div>

              {/* White Rounded Cards for dynamic payment method displays */}
              <div className="space-y-3">
                {/* MODE 1: RAZORPAY GATEWAY PRESETS */}
                {paymentMode === 'razorpay' && (
                  <div className="bg-slate-900 text-white rounded-[2rem] border border-slate-800 p-6 space-y-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                    {/* Glowing background */}
                    <div className="absolute top-0 right-0 h-40 w-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
                    
                    {/* Razorpay Brand Header */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-4 shrink-0">
                      <div className="flex items-center gap-2">
                        <div className="bg-emerald-500 h-6.5 w-6.5 rounded-lg flex items-center justify-center font-black text-[11px] text-slate-950 shadow-md shadow-emerald-500/20">R</div>
                        <div>
                          <h4 className="text-[11px] font-black uppercase tracking-wider text-emerald-400">Razorpay Secure</h4>
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">PCI-DSS Compliant Gateway</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full text-[9px] font-black uppercase text-slate-300">
                        <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-ping" /> Live Sandbox Active
                      </div>
                    </div>

                    {/* Simulating Razorpay Tabs */}
                    <div className="space-y-4">
                      {/* Interactive Tab Selectors */}
                      <div className="grid grid-cols-3 gap-2 bg-white/5 p-1 rounded-xl">
                        {['card', 'upi', 'netbanking'].map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setSelectedMethod(tab as any)}
                            className={cn(
                              "py-2 text-[10px] font-black uppercase rounded-lg transition-all text-center tracking-wider",
                              (selectedMethod === tab || (selectedMethod === 'gpay' && tab === 'upi'))
                                ? "bg-emerald-500 text-slate-950 font-black shadow-md"
                                : "text-slate-400 hover:text-white"
                            )}
                          >
                            {tab === 'card' ? '💳 Cards' : tab === 'upi' ? '📲 UPI' : '🏦 Banking'}
                          </button>
                        ))}
                      </div>

                      {/* Tab Content: Card Details */}
                      {(selectedMethod as string) === 'card' && (
                        <div className="space-y-3.5 pt-2 animate-in fade-in duration-300">
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Card Number</label>
                            <input 
                              type="text"
                              placeholder="4111 2222 3333 4444"
                              maxLength={19}
                              className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs font-bold outline-none focus:border-emerald-500 transition-all placeholder:text-white/20 text-white"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Expiry Date</label>
                              <input 
                                type="text"
                                placeholder="MM/YY"
                                maxLength={5}
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs font-bold outline-none focus:border-emerald-500 transition-all text-center placeholder:text-white/20 text-white"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">CVV</label>
                              <input 
                                type="password"
                                placeholder="•••"
                                maxLength={3}
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs font-bold outline-none focus:border-emerald-500 transition-all text-center placeholder:text-white/20 text-white"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Tab Content: UPI Details */}
                      {((selectedMethod as string) === 'upi' || selectedMethod === 'gpay') && (
                        <div className="space-y-4 pt-2 animate-in fade-in duration-300">
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Virtual Payment Address (VPA)</label>
                            <input 
                              type="text"
                              placeholder="e.g. mobile@upi"
                              className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs font-bold outline-none focus:border-emerald-500 transition-all placeholder:text-white/20 text-white"
                            />
                          </div>
                          <div className="text-center py-2">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Or Scan Dynamic QR</span>
                            <div className="inline-block bg-white p-2.5 rounded-2xl border border-white/10 shadow-lg">
                              <img 
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=upi://pay?pa=flpkartbigsale@razorpay%26am=${totalSale}%26cu=INR`}
                                alt="Dynamic Razorpay QR"
                                className="h-28 w-28 object-contain"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Tab Content: Net Banking */}
                      {(selectedMethod as string) === 'netbanking' && (
                        <div className="grid grid-cols-2 gap-2 pt-2 animate-in fade-in duration-300">
                          {['SBI', 'HDFC', 'ICICI', 'AXIS'].map((bank) => (
                            <button
                              key={bank}
                              type="button"
                              className="p-3 bg-white/5 border border-white/10 hover:border-emerald-500/40 rounded-xl text-center text-xs font-bold uppercase tracking-wider transition-all"
                            >
                              {bank}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pay Button Trigger */}
                    <button
                      type="button"
                      onClick={() => {
                        setStep('verifying');
                        setTimeout(() => {
                          setStep('success');
                        }, 2500);
                      }}
                      className="w-full py-4 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black uppercase tracking-widest shadow-xl shadow-emerald-500/10 hover:bg-emerald-400 active:scale-98 transition-all"
                    >
                      🔒 Pay ₹{totalSale.toLocaleString()} Securely
                    </button>
                  </div>
                )}

                {/* MODE 2: PHONEPE & PAYTM CHECKOUT */}
                {paymentMode === 'upi_intent' && (
                  <div className="space-y-3">
                    {/* 1. PhonePe */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMethod('phonepe');
                        handleUpiAppPay('phonepe');
                        setStep('verifying');
                        startRealtimePolling();
                      }}
                      className={cn(
                        "w-full p-4 rounded-xl border-2 transition-all flex items-center justify-between text-left bg-white",
                        selectedMethod === 'phonepe'
                          ? "border-purple-600 bg-purple-50/5 ring-1 ring-purple-600"
                          : "border-slate-200 hover:border-slate-350"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 flex items-center justify-center shrink-0">
                          <img 
                            src="https://upload.wikimedia.org/wikipedia/commons/7/71/PhonePe_Logo.svg" 
                            alt="PhonePe" 
                            className="h-8 w-8 object-contain" 
                          />
                        </div>
                        <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Pay with PhonePe</span>
                      </div>
                      <div className={cn(
                        "h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                        selectedMethod === 'phonepe' ? "border-purple-600 bg-purple-600 text-white" : "border-slate-300"
                      )}>
                        {selectedMethod === 'phonepe' && <div className="h-2 w-2 rounded-full bg-white" />}
                      </div>
                    </button>

                    {/* 2. Paytm */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMethod('paytm');
                        handleUpiAppPay('paytm');
                        setStep('verifying');
                        startRealtimePolling();
                      }}
                      className={cn(
                        "w-full p-4 rounded-xl border-2 transition-all flex items-center justify-between text-left bg-white",
                        selectedMethod === 'paytm'
                          ? "border-sky-500 bg-sky-50/5 ring-1 ring-sky-500"
                          : "border-slate-200 hover:border-slate-350"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 flex items-center justify-center shrink-0">
                          <img 
                            src="https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg" 
                            alt="Paytm" 
                            className="h-8 w-8 object-contain" 
                          />
                        </div>
                        <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Pay with Paytm</span>
                      </div>
                      <div className={cn(
                        "h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                        selectedMethod === 'paytm' ? "border-sky-500 bg-sky-500 text-white" : "border-slate-300"
                      )}>
                        {selectedMethod === 'paytm' && <div className="h-2 w-2 rounded-full bg-white" />}
                      </div>
                    </button>
                  </div>
                )}

                {/* MODE 3: MANUAL QR SCAN FALLBACK */}
                {paymentMode === 'manual_qr' && (
                  <div className="p-6 bg-white rounded-[2rem] border border-slate-200 space-y-5 text-center shadow-md animate-in fade-in zoom-in-95 duration-300">
                    <div className="space-y-1">
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">Static UPI QR Code</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Scan, Pay & Submit Reference (UTR) Number</p>
                    </div>

                    <div className="inline-block bg-slate-50 p-4 rounded-3xl border border-slate-100 shadow-xs relative group">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl || `upi://pay?pa=${merchantVpa}&pn=${encodeURIComponent(payeeName)}&am=${totalSale}&cu=INR&mc=${mccCode || '5722'}&tr=${transactionId || `TXN_${Date.now()}`}&mode=02&purpose=00`)}`} 
                        alt="Static Payment QR" 
                        className="h-44 w-44 object-contain mx-auto"
                      />
                    </div>

                    {/* VPA Copy details */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3.5 flex items-center justify-between">
                      <div className="text-left">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block leading-none">Merchant VPA</span>
                        <span className="text-xs font-black text-slate-700">{merchantVpa}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyVpa}
                        className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all"
                      >
                        <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>

                    {/* Instruction Alert box */}
                    <div className="p-3 bg-orange-50/50 rounded-2xl border border-orange-100 text-left flex items-start gap-3">
                      <AlertCircle className="h-4.5 w-4.5 text-orange-500 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <h5 className="text-[10px] font-black text-orange-850 uppercase tracking-wider">Required Actions</h5>
                        <p className="text-[10px] font-medium text-orange-700 leading-normal">Please make a direct payment to the VPA or QR code above. In the next step, you will be required to submit the 12-digit transaction Reference/UTR number for admin verification.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Price Details Breakdown */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 mt-4">
                <h3 className="text-xs font-black text-slate-800 border-b border-slate-100 pb-2 uppercase tracking-wide">Price Details</h3>
                
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-bold">Price ({cartItems.length} item{cartItems.length > 1 ? 's' : ''})</span>
                  <span className="font-bold text-slate-700">₹{totalOriginal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-bold">Delivery Charges</span>
                  <span className="font-black text-green-600 uppercase">FREE</span>
                </div>
                
                <div className="pt-2.5 border-t border-dashed border-slate-200 flex justify-between items-center">
                  <span className="text-xs font-black text-slate-800 uppercase">Amount Payable</span>
                  <span className="text-sm font-black text-slate-900">₹{totalSale.toLocaleString()}</span>
                </div>
              </div>

              {/* Sticky bottom bar overlay styled exactly like Flipkart checkout */}
              <div className="border-t border-slate-100 bg-white p-4 flex items-center justify-between mt-6 -mx-4 -mb-4">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold line-through">₹{totalOriginal.toLocaleString()}</span>
                  <span className="text-base font-black text-slate-900">₹{totalSale.toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  onClick={handleContinuePayment}
                  className="bg-[#ffc200] hover:bg-[#ffa200] text-slate-900 text-xs font-black uppercase px-8 py-3.5 rounded-md shadow-xs active:scale-98 transition-all tracking-wider"
                >
                  Continue
                </button>
              </div>

            </div>
          )}

          {/* STEP 6: VERIFYING IN PROGRESS (REAL-TIME POLLING & AUTOMATIC VERIFICATION SCREEN) */}
          {step === 'verifying' && (
            <div className="py-6 space-y-6 animate-in fade-in zoom-in-95 duration-300">
              {/* Top Status Header */}
              <div className="text-center space-y-2">
                <div className="relative flex items-center justify-center mx-auto h-20 w-20">
                  <div className="absolute h-20 w-20 rounded-full border-4 border-slate-100 border-t-[#2874f0] animate-spin" />
                  <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center shadow-xs">
                    <Clock className="h-6 w-6 text-[#2874f0] animate-pulse" />
                  </div>
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                    {verificationTimedOut ? 'Verification Pending' : 'Verifying Payment...'}
                  </h2>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                    ⏱ Automatic Background Check Active
                  </p>
                </div>
              </div>

              {/* Status details card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 max-w-sm mx-auto space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-bold uppercase text-[9px]">Amount Payable</span>
                  <span className="font-black text-slate-800">₹{totalSale.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-bold uppercase text-[9px]">Merchant VPA</span>
                  <span className="font-bold text-slate-700 font-mono text-[10px]">{merchantVpa}</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-200/60 pt-2">
                  <span className="text-slate-500 font-bold uppercase text-[9px]">Check Status</span>
                  <span className="text-[9.5px] font-black text-[#2874f0] animate-pulse flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2874f0] animate-ping inline-block" />
                    Awaiting Bank Settlement...
                  </span>
                </div>
              </div>

              {/* Fallback QR / Copy VPA options in Verifying State to bypass NPCI Risk Block */}
              {selectedMethod && selectedMethod !== 'qr' && (
                <div className="border border-amber-200 rounded-2xl p-5 max-w-sm mx-auto bg-amber-50/15 shadow-xs space-y-4 text-center animate-in fade-in duration-300">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                      ⚠️ App Direct Pay Blocked?
                    </span>
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-tight pt-1">Safe QR & UPI Fallback</h3>
                    <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                      UPI apps often block browser links due to NPCI security policies. Please use the QR or UPI ID below instead:
                    </p>
                  </div>

                  {/* Dynamic QR */}
                  <div className="inline-block bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl || `upi://pay?pa=${merchantVpa}&pn=${payeeName}&am=${totalSale}&cu=INR`)}`} 
                      alt="Safe Payment QR" 
                      className="h-36 w-36 object-contain mx-auto"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={handleDownloadQr}
                      className="flex-1 flex items-center justify-center gap-1 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-[9.5px] font-black border border-slate-300 shadow-3xs transition-all active:scale-98"
                    >
                      <Download className="h-3.5 w-3.5" /> Save QR Code
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyVpa}
                      className="flex-1 flex items-center justify-center gap-1 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-[9.5px] font-black border border-slate-300 shadow-3xs transition-all active:scale-98"
                    >
                      <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied ID!' : 'Copy UPI ID'}
                    </button>
                  </div>

                  <div className="text-[9.5px] text-slate-500 font-semibold text-left border-t border-slate-100 pt-3.5 space-y-1.5">
                    <p className="flex items-start gap-1">
                      <span className="text-blue-500 shrink-0">👉</span>
                      <span><strong>UPI ID:</strong> {merchantVpa}</span>
                    </p>
                    <p className="flex items-start gap-1 leading-normal text-slate-400">
                      <span className="text-blue-500 shrink-0">💡</span>
                      <span><strong>To pay:</strong> Save the QR code, open your UPI app (GPay, PhonePe, Paytm), select scanner, click <strong>"Upload from Gallery"</strong>, and enter PIN!</span>
                    </p>
                  </div>
                </div>
              )}

              {/* Already Paid / App Confirmation Buttons */}
              {selectedMethod && selectedMethod !== 'qr' && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 max-w-sm mx-auto text-center space-y-3.5 shadow-sm animate-in fade-in duration-300">
                  <div className="space-y-1">
                    <h4 className="text-xs font-black text-emerald-800 uppercase tracking-wider flex items-center justify-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      Paid using {selectedMethod.toUpperCase()}?
                    </h4>
                    <p className="text-[10px] text-emerald-700 font-semibold leading-relaxed">
                      If you successfully completed the payment inside the {selectedMethod.toUpperCase()} app, please click below to submit your order immediately for verification!
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={handleDirectAppPaidSubmit}
                    disabled={loading}
                    className="w-full bg-[#388e3c] hover:bg-[#2e7d32] text-white py-4 rounded-xl text-xs font-black shadow-md transition-all active:scale-98 uppercase tracking-wide flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    {loading ? 'Submitting Order...' : 'Yes, I Completed Payment'}
                  </Button>
                  <p className="text-[9px] text-emerald-500 font-bold uppercase tracking-wider">
                    ⚡ Instant admin notification triggered on click
                  </p>
                </div>
              )}

              {/* UTR Entry Form - Integrates Did you pay & manual check on the same waiting screen */}
              <div className="border border-slate-200 rounded-2xl p-5 max-w-sm mx-auto bg-white shadow-sm space-y-4">

                <div className="text-center space-y-1">
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-tight">Instant Payment Verification</h3>
                  <p className="text-[9.5px] text-slate-400 font-bold uppercase tracking-wider">
                    Enter your 12-digit UPI UTR to complete order instantly
                  </p>
                </div>

                <form onSubmit={handleSubmitUtr} className="space-y-3">
                  <div className="space-y-1.5">
                    <input 
                      type="text" 
                      required
                      placeholder="Enter 12-digit UTR (e.g. 412385920194)"
                      className="w-full bg-slate-50 border border-slate-250 rounded-xl p-3 text-xs font-mono font-bold tracking-widest text-center focus:border-[#2874f0] focus:ring-2 focus:ring-[#2874f0]/10 outline-none transition-all uppercase"
                      value={utr}
                      onChange={(e) => setUtr(e.target.value.replace(/\D/g, ''))}
                      maxLength={12}
                    />
                  </div>

                  {error && (
                    <div className="text-[9.5px] text-red-600 bg-red-50 p-2 rounded-lg font-bold text-center border border-red-100 flex items-center justify-center gap-1 animate-pulse">
                      <AlertCircle className="h-3 w-3" /> {error}
                    </div>
                  )}

                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-[#fb641b] hover:bg-[#f4511e] text-white py-4 rounded-xl text-xs font-black shadow-sm transition-transform active:scale-98 uppercase tracking-wide"
                  >
                    {loading ? 'Verifying with Bank...' : 'Verify & Complete Order'}
                  </Button>
                </form>

                <div className="text-[9.5px] text-slate-500 leading-normal space-y-1.5 font-semibold text-center border-t border-slate-100 pt-3">
                  <p className="flex items-start gap-1 justify-center">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0 mt-0.5" />
                    UTR is found in your UPI app's transaction history / payment receipt.
                  </p>
                </div>
              </div>

              {/* Polling fallback and navigation */}
              {verificationTimedOut && (
                <div className="text-center pt-2 flex flex-col gap-2 max-w-sm mx-auto px-4">
                  <Button 
                    onClick={() => {
                      setVerificationTimedOut(false);
                      startRealtimePolling();
                    }}
                    className="w-full bg-[#2874f0] hover:bg-[#1a64df] text-white font-black text-xs uppercase py-4 shadow-sm rounded-lg"
                  >
                    🔄 Restart Automatic Polling
                  </Button>
                  <Button 
                    variant="outline"
                    asChild
                    className="w-full font-bold text-xs uppercase py-4 border-slate-350 hover:bg-slate-50 rounded-lg text-slate-700"
                  >
                    <a href="/">Go to Homepage</a>
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* STEP 7: ORDER SUCCESS */}
          {step === 'success' && (
            <div className="py-8 flex flex-col items-center justify-center space-y-6 animate-in zoom-in duration-500">
              <div className="h-20 w-20 rounded-full bg-[#388e3c] flex items-center justify-center shadow-xl shadow-green-100">
                <CheckCircle2 className="h-11 w-11 text-white" />
              </div>

              <div className="text-center space-y-1.5">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Order Confirmed!</h2>
                <p className="text-xs text-slate-500 leading-normal">
                  Thank you for shopping! Your payment was verified and order is now locked.
                </p>
              </div>

              <div className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase text-[9.5px]">Order reference ID</span>
                  <span className="font-mono font-bold text-slate-800">#{transactionId ? transactionId.substring(0, 15) : 'ORD-LOCKED'}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase text-[9.5px]">Payment Method</span>
                  <span className="font-bold text-slate-800">UPI (Instant Verified)</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase text-[9.5px]">Total Amount</span>
                  <span className="font-black text-[#2874f0]">₹{totalSale.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-200">
                  <span className="text-slate-400 font-bold uppercase text-[9.5px]">Delivery Status</span>
                  <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-[9.5px] font-black uppercase">Paid & Processing</span>
                </div>
              </div>

              <Button 
                className="w-full bg-[#2874f0] hover:bg-[#1a64df] text-white py-6 rounded-lg font-bold text-sm uppercase tracking-wide transition-transform active:scale-98"
                asChild
              >
                <a href="/">Continue Shopping</a>
              </Button>
            </div>
          )}

          {/* STEP 8: ORDER SUBMITTED / PAYMENT PENDING VERIFICATION */}
          {step === 'pending_verification' && (
            <div className="py-8 flex flex-col items-center justify-center space-y-6 animate-in zoom-in duration-500 max-w-sm mx-auto">
              <div className="h-20 w-20 rounded-full bg-amber-500 flex items-center justify-center shadow-xl shadow-amber-100 relative">
                <Clock className="h-11 w-11 text-white animate-pulse" />
              </div>

              <div className="text-center space-y-2.5 px-2">
                <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Reference Submitted!</h2>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 rounded-full border border-amber-200">
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping shrink-0" />
                  <span className="text-[9.5px] text-amber-800 font-black uppercase tracking-wider">Awaiting Verification</span>
                </div>
                <p className="text-xs text-slate-550 leading-relaxed font-semibold">
                  Thank you! We have received your payment reference. Our team is currently verifying the UTR against our bank statement to prevent fake/wrong submissions.
                </p>
                <p className="text-[11px] text-slate-500 font-bold leading-normal pt-1">
                  Your order is currently <span className="text-amber-600 font-extrabold uppercase">Pending</span> and will be fully confirmed once verified (usually within 10–15 minutes).
                </p>
              </div>

              <div className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase text-[9.5px]">Order reference ID</span>
                  <span className="font-mono font-bold text-slate-800">#{transactionId ? transactionId.substring(0, 15) : 'ORD-PENDING'}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase text-[9.5px]">Payment Status</span>
                  <span className="font-bold text-amber-600 uppercase">Under Review</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-200/60 pt-2.5">
                  <span className="text-slate-400 font-bold uppercase text-[9.5px]">Total Amount</span>
                  <span className="font-black text-slate-800 text-sm">₹{totalSale.toLocaleString()}</span>
                </div>
              </div>

              <Button 
                className="w-full bg-[#2874f0] hover:bg-[#1a64df] text-white py-6 rounded-lg font-bold text-sm uppercase tracking-wide transition-transform active:scale-98 shadow-sm"
                asChild
              >
                <a href="/">Continue Shopping</a>
              </Button>
            </div>
          )}
        </div>
        
        {/* Secure checkout footer */}
        <div className="bg-slate-50 px-4 py-3.5 border-t border-slate-100 flex items-center justify-center gap-1.5 opacity-60 text-[9px] font-black uppercase tracking-wider text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-slate-450" /> Secure encrypted gateway connections
        </div>

      </div>

      {/* UPI APP HANDOFF & DIRECT BANK TRANSFER ASSISTANT OVERLAY */}
      {showAssistantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#2874f0] to-[#1a64df] p-5 text-white relative">
              <button
                type="button"
                onClick={() => setShowAssistantModal(false)}
                className="absolute top-4 right-4 text-white/80 hover:text-white font-black text-sm bg-white/10 hover:bg-white/20 h-7 w-7 rounded-full flex items-center justify-center transition-all active:scale-90"
              >
                ✕
              </button>
              <div className="flex items-center gap-2 mb-1">
                <Smartphone className="h-5 w-5 animate-pulse text-yellow-350" />
                <span className="text-[9px] font-black uppercase tracking-wider bg-yellow-400 text-slate-950 px-2 py-0.5 rounded-full shadow-2xs">
                  Fail-Safe Standby Active
                </span>
              </div>
              <h3 className="text-sm font-black uppercase tracking-tight">UPI Payment Assistant</h3>
              <p className="text-[10px] text-blue-100 font-medium">Bypass UPI App Blocks with 100% success rate:</p>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Informative Alert explaining why this modal is visible */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2.5 shadow-3xs">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-[10.5px] font-black text-amber-900 uppercase tracking-wide">⚠️ Why are you seeing this?</h4>
                  <p className="text-[9.5px] text-amber-800 leading-relaxed font-semibold">
                    PhonePe & Paytm block browser-initiated deep links to merchant accounts under strict NPCI policies. Scanning or uploading a QR code is a secure physical action and <strong>always succeeds!</strong>
                  </p>
                </div>
              </div>

              {/* Dynamic QR Code Section */}
              <div className="bg-slate-55 rounded-2xl p-4 border border-slate-200 text-center space-y-3.5 shadow-2xs">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-green-100 text-green-800 border border-green-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-ping" />
                  Verified UPI Payee Account
                </span>

                <div className="inline-block bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs relative group">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiUrl || `upi://pay?pa=${merchantVpa}&pn=${encodeURIComponent(payeeName)}&am=${totalSale}&cu=INR&mc=${mccCode || '5722'}&tr=${transactionId || `TXN_${Date.now()}`}&mode=02&purpose=00`)}`} 
                    alt="Safe Payment QR" 
                    className="h-44 w-44 object-contain mx-auto"
                  />
                </div>

                <button 
                  type="button"
                  onClick={handleDownloadQr}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#2874f0] text-white hover:bg-[#1a64df] rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all border border-[#1a64df] shadow-xs active:scale-98"
                >
                  <Download className="h-4 w-4" /> Save QR Code to Photos
                </button>
              </div>

              {/* Quick Jump/Fast Launch Launcher Bar */}
              <div className="space-y-1.5">
                <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest block text-center">Fast Launch After Saving QR</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => UPIPay.launch('phonepe', upiUrl || `upi://pay?pa=${merchantVpa}&pn=${payeeName}&am=${totalSale}&cu=INR`)}
                    className="flex flex-col items-center justify-center p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 shadow-3xs active:scale-95 transition-all gap-1"
                  >
                    <img src="https://upload.wikimedia.org/wikipedia/commons/7/71/PhonePe_Logo.svg" className="h-6 w-6 object-contain" alt="PhonePe" />
                    <span className="text-[9px] font-bold text-slate-600">PhonePe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => UPIPay.launch('paytm', upiUrl || `upi://pay?pa=${merchantVpa}&pn=${payeeName}&am=${totalSale}&cu=INR`)}
                    className="flex flex-col items-center justify-center p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 shadow-3xs active:scale-95 transition-all gap-1"
                  >
                    <img src="https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg" className="h-6 w-6 object-contain" alt="Paytm" />
                    <span className="text-[9px] font-bold text-slate-600">Paytm</span>
                  </button>
                </div>
              </div>

              {/* Graphical Step-by-Step Instructions */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 shadow-3xs">
                <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-200/50 pb-1.5">How to Pay in 4 Quick Steps</span>
                
                <div className="space-y-2.5 text-[10.5px] text-slate-600 font-semibold">
                  <div className="flex gap-2.5 items-start">
                    <span className="h-4.5 w-4.5 rounded-full bg-[#2874f0] text-white font-black text-[9.5px] flex items-center justify-center shrink-0 mt-0.5 shadow-3xs">1</span>
                    <p className="leading-snug">📸 <strong>Save the QR Code</strong> by clicking the blue button above (or take a screenshot of it).</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <span className="h-4.5 w-4.5 rounded-full bg-[#2874f0] text-white font-black text-[9.5px] flex items-center justify-center shrink-0 mt-0.5 shadow-3xs">2</span>
                    <p className="leading-snug">📱 <strong>Open PhonePe or Paytm app</strong>.</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <span className="h-4.5 w-4.5 rounded-full bg-[#2874f0] text-white font-black text-[9.5px] flex items-center justify-center shrink-0 mt-0.5 shadow-3xs">3</span>
                    <p className="leading-snug">📤 Choose <strong>"Scan QR Code"</strong> inside the app, and tap the <strong>"Upload from Gallery/Photos"</strong> icon.</p>
                  </div>
                  <div className="flex gap-2.5 items-start">
                    <span className="h-4.5 w-4.5 rounded-full bg-[#2874f0] text-white font-black text-[9.5px] flex items-center justify-center shrink-0 mt-0.5 shadow-3xs">4</span>
                    <p className="leading-snug">💸 Select the screenshot from your photos, <strong>enter your PIN</strong> to pay, and return here!</p>
                  </div>
                </div>
              </div>

              {/* Instant Manual Details Copy Cards */}
              <div className="space-y-2">
                <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest block text-center">Alternative Manual Copy Details</span>
                
                {/* Copy VPA Card */}
                <div className="bg-slate-55 border border-slate-200 rounded-2xl p-3 space-y-2.5 shadow-3xs">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide">Copy UPI ID (VPA)</span>
                    <span className="text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-black uppercase tracking-tight">
                      {payeeName || 'Anisha Hardware'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-white border border-slate-250 rounded-xl p-2 shadow-inner">
                    <code className="text-xs font-mono font-bold text-slate-800 select-all tracking-tight break-all pl-1.5">
                      {merchantVpa}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(merchantVpa);
                        setCopiedVpa(true);
                        setTimeout(() => setCopiedVpa(false), 2000);
                      }}
                      className="bg-[#2874f0] text-white hover:bg-[#1a64df] px-3.5 py-1.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs transition-all shrink-0 active:scale-95"
                    >
                      {copiedVpa ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedVpa ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Copy Amount Card */}
                <div className="bg-slate-55 border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-3xs">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide block leading-none">Exact Amount to Pay</span>
                    <span className="text-xs font-black text-slate-800 pt-1 block">₹{totalSale.toLocaleString()}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(totalSale.toString());
                      setCopiedAmount(true);
                      setTimeout(() => setCopiedAmount(false), 2000);
                    }}
                    className="border border-slate-350 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg text-[9.5px] font-bold text-slate-700 flex items-center gap-1 shadow-3xs transition-all active:scale-95 animate-in fade-in"
                  >
                    {copiedAmount ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedAmount ? 'Copied' : 'Copy Amount'}
                  </button>
                </div>
              </div>

              {/* Confirm Paid Button */}
              <button
                type="button"
                onClick={() => {
                  setShowAssistantModal(false);
                  setStep('verifying');
                  startRealtimePolling();
                }}
                className="w-full py-4 bg-[#388e3c] hover:bg-[#2e7d32] text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-1.5 active:scale-98"
              >
                Paid Successfully? Verify Now <ArrowRight className="h-4.5 w-4.5 animate-pulse" />
              </button>

            </div>
            
            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-100 p-3.5 flex items-center justify-center gap-1.5 text-[8.5px] font-bold uppercase tracking-wider text-slate-450 text-center">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-450 shrink-0" />
              Payments are securely processed directly via bank-to-bank UPI channels.
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default function CheckoutPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
      <CheckoutPageContent />
    </React.Suspense>
  );
}
