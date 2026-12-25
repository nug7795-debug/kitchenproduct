'use client';

import * as React from 'react';

export const Header = () => {
  return (
    <header className="w-full bg-white select-none">
      <div className="max-w-[520px] mx-auto p-0 leading-none bg-white">
        <img 
          src="/header_top_site.webp" 
          alt="Flpkart Header" 
          width={1268}
          height={1172}
          loading="eager"
          decoding="async"
          className="w-full h-auto block"
        />
      </div>
    </header>
  );
};

