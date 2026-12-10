"use client";

import Footer from "./Footer";
import Navbar from "./Navbar";
import { NotificationProvider } from "./notification/NotificationContext";
import { cn } from "../../lib/utils";

// mainClassName lets a page override the default padding of <main> (e.g. smaller on mobile)
export function PageMain({ children, mainClassName }) {

  return (
    <NotificationProvider>
      <div
        className="relative z-10 flex min-h-screen flex-col w-full bg-linear-to-r from-cyan-500 to-blue-500"
      >
        <Navbar />

        <main
          className={cn(
            "flex flex-col items-center grow px-15 pb-15",
            mainClassName,
          )}
        >
          {children}
        </main>

        <Footer/>
      </div>
    </NotificationProvider>
  );
}
