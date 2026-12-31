import * as React from 'react';

export function ProductPreloaderShell() {
  return (
    <div className="flex flex-col bg-[#f1f3f6] min-h-screen pb-[72px] items-center select-none overflow-hidden">
      <div id="productLoader" className="product-loader-overlay">
        <div className="product-loader-ring" />
      </div>

      <div className="w-full max-w-[460px] bg-white min-h-screen flex flex-col shadow-md relative">
        {/* Top Header matching Flipkart Lite blue bar */}
        <div className="sticky top-0 z-50 flex items-center justify-between px-3.5 py-2 bg-[#2874f0] text-white shadow-sm h-[52px] w-full">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center p-1">
              <svg width="20" height="17" viewBox="0 0 19 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.556 7.847H1M7.45 1L1 7.877l6.45 6.817" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <div className="flex items-start gap-1">
                <span className="text-[18px] font-extrabold italic tracking-tight text-white">Flipkart</span>
                <span className="text-[10px] font-medium text-white/90 mt-0.5">Lite</span>
              </div>
              <div className="flex items-center gap-0.5 text-[10px] italic font-medium text-white/95 -mt-0.5">
                <span>Explore</span>
                <span className="text-[#ffe500] font-bold">Plus</span>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="#ffe500" aria-hidden="true">
                  <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
                </svg>
              </div>
            </div>
          </div>
          <div className="flex items-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="white" aria-hidden="true">
              <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
          </div>
        </div>

        {/* Clean Skeleton Image Box (No Big Shopping Days banner) */}
        <div className="bg-white pt-5 pb-4 px-3 border-b border-slate-100 flex items-center justify-center">
          <div className="w-full h-[310px] bg-slate-100 animate-pulse rounded-lg" />
        </div>

        {/* Clean Skeleton Title & Price Block */}
        <div className="p-3.5 bg-white mt-1 space-y-3">
          <div className="h-4 w-3/4 bg-slate-100 animate-pulse rounded" />
          <div className="h-4 w-1/2 bg-slate-100 animate-pulse rounded" />
          <div className="flex items-center gap-2 pt-1">
            <div className="h-5 w-12 bg-slate-100 animate-pulse rounded" />
            <div className="h-5 w-20 bg-slate-100 animate-pulse rounded" />
            <img src="/fa_62673a.png" alt="Assured" className="h-[21px] ml-auto w-auto object-contain inline-block shrink-0" />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="h-6 w-14 bg-slate-100 animate-pulse rounded" />
            <div className="h-5 w-14 bg-slate-100 animate-pulse rounded" />
            <div className="h-7 w-20 bg-slate-200 animate-pulse rounded" />
          </div>
          <div className="h-3.5 w-48 bg-slate-100 animate-pulse rounded" />
        </div>
      </div>

      {/* Bottom Fixed Buttons */}
      <div className="footer-btn z-[100]">
        <div
          className="b-btn bg-white font-bold flex items-center justify-center gap-2"
          style={{ color: '#2874f0', borderColor: '#2874f0', borderWidth: '1.2px' }}
        >
          Add to Cart
        </div>
        <div
          className="b-btn text-black font-bold flex items-center justify-center"
          style={{ backgroundColor: '#ffc200', border: 'none' }}
        >
          Buy Now
        </div>
      </div>
    </div>
  );
}

export default function ProductLoading() {
  return <ProductPreloaderShell />;
}
