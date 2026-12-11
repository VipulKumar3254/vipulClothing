import 'bootstrap-icons/font/bootstrap-icons.css';

import "bootstrap/dist/css/bootstrap.min.css";
// import "./globals.css"; // your custom CSS

import { Suspense } from 'react';

export const metadata = {
  title: "Checkout | Kumar Fashion Store",
  description: "Delivery details and payment for your Kumar Fashion Store order.",
};

export default function checkout({ children }) {
  return (
   <Suspense>

        {children}
   </Suspense>
       
     
  );
}
