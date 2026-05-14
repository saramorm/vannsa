"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/src/context/AuthContext";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  ChevronRight,
  Croissant,
  Package,
  MapPin,
  Clock,
  Phone,
  Heart,
  ShieldCheck,
  Zap,
  Loader2
} from "lucide-react";
import { getProducts } from "@/src/lib/api";
import { Product } from "@/src/lib/types";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const isImageUrl = (value: string) => value.startsWith("http") || value.startsWith("/");

const ICON_MAP: Record<string, any> = {
  Croissant,
  Package,
  Zap,
  ShieldCheck,
};

const translations = {
  en: {
    brand: "Vannsa Bakery",
    menu: "Menu",
    visit: "Visit",
    donate: "Donate",
    staffLogin: "Staff Login",
    goPos: "Go to POS",
    est: "Est. 2026 • Premium Artisan",
    hero1: "Baking",
    hero2: "Better",
    hero3: "Every Day.",
    heroDesc: "Welcome to VANNSA Bakery. We craft premium sourdough, artisanal pastries, and specialty coffee using time-honored techniques and the finest ingredients.",
    browseMenu: "Browse Menu",
    happyCustomers: "500+ Happy Customers",
    joinCommunity: "Join our community",
    fresh: "Fresh",
    bakedTime: "Baked every morning at 5:00 AM",
    award: "Award",
    winning: "Winning",
    showcase: "The Showcase",
    showcaseDesc: "Our artisanal signatures, available daily.",
    viewAll: "View All Products",
    comeSayHi: "Come Say Hi",
    location: "Our Location",
    city: "Battambang, Cambodia",
    hours: "Opening Hours",
    time: "Mon - Sun: 7:00 AM - 8:00 PM",
    orderLine: "Order Line",
    directAction: "Direct Action",
    tastePerfection: "Ready to taste perfection?",
    getDirections: "Get Directions",
    devSupport: "Developer Support",
    supportDev: "Support the Developer",
    devDesc: "This POS application is a production-ready prototype developed by @codeshark. If you find this project valuable, consider supporting development through a donation.",
    scanSupport: "Scan to Support",
    fullProd: "Full Production Grade",
    fbIntegration: "Firebase Integration",
    teleNotifications: "Telegram Notifications",
    footer: "© 2026 VANNSA BAKERY • PREMIUM POS PROTOTYPE"
  },
  kh: {
    brand: "Vannsa Bakery",
    menu: "មុខម្ហូប",
    visit: "ទីតាំង",
    donate: "ឧបត្ថម្ភ",
    staffLogin: "បុគ្គលិកចូល",
    goPos: "ទៅកាន់ POS",
    est: "បង្កើតឆ្នាំ ២០២៦ • គុណភាពខ្ពស់",
    hero1: "ការដុតនំ",
    hero2: "ដែលប្រសើរ",
    hero3: "ជារៀងរាល់ថ្ងៃ",
    heroDesc: "សូមស្វាគមន៍មកកាន់ VANNSA Bakery។ យើងផលិតនំបុ័ង sourdough នំផ្អែមៗ និងកាហ្វេពិសេស ដោយប្រើបច្ចេកទេសបុរាណ និងគ្រឿងផ្សំដែលល្អបំផុត។",
    browseMenu: "មើលបញ្ជីមុខម្ហូប",
    happyCustomers: "អតិថិជនរីករាយ ៥០០+",
    joinCommunity: "ចូលរួមជាមួយយើង",
    fresh: "ថ្មីៗ",
    bakedTime: "ដុតថ្មីៗជារៀងរាល់ព្រឹក ម៉ោង ៥:០០",
    award: "ពានរង្វាន់",
    winning: "ឆ្នើម",
    showcase: "ការបង្ហាញមុខម្ហូប",
    showcaseDesc: "នំប្រចាំហាងរបស់យើង មានជារៀងរាល់ថ្ងៃ។",
    viewAll: "មើលផលិតផលទាំងអស់",
    comeSayHi: "អញ្ជើញមកសួរសុខទុក្ខ",
    location: "ទីតាំងរបស់យើង",
    city: "បាត់ដំបង, កម្ពុជា",
    hours: "ម៉ោងបើកលក់",
    time: "ចន្ទ - អាទិត្យ: ៧:០០ ព្រឹក - ៨:០០ យប់",
    orderLine: "លេខទូរស័ព្ទបញ្ជាទិញ",
    directAction: "សកម្មភាពផ្ទាល់",
    tastePerfection: "ត្រៀមខ្លួនសាកល្បងរសជាតិដ៏ល្អឥតខ្ចោះ?",
    getDirections: "រកមើលផ្លូវ",
    devSupport: "ការគាំទ្រអ្នកអភិវឌ្ឍន៍",
    supportDev: "គាំទ្រអ្នកអភិវឌ្ឍន៍",
    devDesc: "កម្មវិធី POS នេះគឺជាគំរូដើមសម្រាប់ផលិតកម្មដែលបង្កើតឡើងដោយ @codeshark។ ប្រសិនបើអ្នកយល់ថាគម្រោងនេះមានតម្លៃ សូមពិចារណាគាំទ្រការអភិវឌ្ឍន៍តាមរយៈការបរិច្ចាគ។",
    scanSupport: "ស្កេនដើម្បីគាំទ្រ",
    fullProd: "កម្រិតផលិតកម្មពេញលេញ",
    fbIntegration: "ការតភ្ជាប់ Firebase",
    teleNotifications: "ការជូនដំណឹង Telegram",
    footer: "© ២០២៦ វណ្ណសាក BAKERY • គំរូ POS កម្រិតខ្ពស់"
  }
};

const ProductIcon = ({ value, className }: { value: string, className?: string }) => {
  if (isImageUrl(value)) {
    return <img src={value} alt="product" className={cn("w-full h-full object-cover", className)} />;
  }
  const iconKey = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  const IconComponent = ICON_MAP[iconKey] || Package;
  return <IconComponent className={className} />;
};

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lang, setLang] = useState<'en' | 'kh'>('en');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const t = translations[lang];
  const developerQR = "00020101021129480008p2p@hdsb01120000032024770216Phillip Bank Plc5204599953031165802KH5910PROM Narem6010Phnom Penh6304A4D1";

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const data = await getProducts();
        setProducts(data.slice(0, 4));
      } catch (e) {
        console.error("Fetch error:", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMenu();
  }, []);

  return (
    <div className={cn(
      "min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 selection:bg-zinc-900 selection:text-white transition-colors duration-500",
      lang === 'kh' ? 'font-sans tracking-wide' : 'font-sans'
    )}>
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-100 dark:border-zinc-900 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-zinc-900 dark:bg-white rounded-xl flex items-center justify-center text-white dark:text-zinc-900 font-black text-xl shadow-lg"><img src={"/images/logo.jpg"} alt="V" className="rounded-full" /></div>
            <span className="font-black tracking-tighter text-xl uppercase italic">{t.brand}</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">
            <a href="#menu" className="hover:text-zinc-900 dark:hover:text-white transition-colors">{t.menu}</a>
            <a href="#visit" className="hover:text-zinc-900 dark:hover:text-white transition-colors">{t.visit}</a>
            <a href="#support" className="text-red-500/80 hover:text-red-500 transition-colors">{t.donate}</a>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex bg-zinc-100 dark:bg-zinc-900 p-1 rounded-full border border-zinc-200 dark:border-zinc-800">
              {(['en', 'kh'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-black transition-all",
                    lang === l ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-400 hover:text-zinc-500"
                  )}
                >{l.toUpperCase()}</button>
              ))}
            </div>
            <button
              onClick={() => router.push(user ? "/pos" : "/login")}
              className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all"
            >
              {user ? t.goPos : t.staffLogin}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-28 pb-20 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <div className="relative z-10">
            <span className="inline-block px-4 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-[10px] font-black uppercase tracking-[0.2em] mb-6 text-zinc-500">{t.est}</span>
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[0.85] mb-8">{t.hero1} <br /><span className="text-zinc-300 dark:text-zinc-700">{t.hero2}</span> <br />{t.hero3}</h1>
            <p className="text-lg text-zinc-500 dark:text-zinc-400 max-w-lg leading-relaxed mb-10">{t.heroDesc}</p>
            <div className="flex flex-wrap gap-6 items-center">
              <a href="#menu" className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-8 py-4 rounded-2xl font-bold text-sm flex items-center gap-2 group shadow-2xl shadow-zinc-500/20">
                {t.browseMenu} <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/5] bg-zinc-100 dark:bg-zinc-900 rounded-[3rem] overflow-hidden relative group shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/60 via-transparent to-transparent z-10" />
              <div className="absolute bottom-10 left-10 text-white z-20">
                <p className="text-7xl font-black mb-2 italic tracking-tighter">{t.fresh}</p>
                <p className="text-xs font-bold tracking-[0.3em] uppercase opacity-70">{t.bakedTime}</p>
              </div>
              <div className="h-full w-full flex items-center justify-center">
                <img 
                  src="https://assets.tmecosys.com/image/upload/t_web767x639/img/recipe/ras/Assets/090583d58388048bb29f60626f704c8e/Derivates/8ca882703d8350ae1fd21616ac930be0c4d7e494.jpg" 
                  alt="Fresh Croissant" 
                  className="w-full h-full object-cover animate-pulse" 
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu" className="py-32 px-6 bg-zinc-50 dark:bg-zinc-900/30">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-16">
            <div>
              <h2 className="text-5xl font-black tracking-tighter mb-4 uppercase italic">{t.showcase}</h2>
              <p className="text-zinc-500 text-lg">{t.showcaseDesc}</p>
            </div>
            <button className="text-xs font-black uppercase tracking-[0.3em] border-b-2 border-zinc-900 dark:border-white pb-2 hover:opacity-50 transition-opacity">{t.viewAll}</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {isLoading ? [1, 2, 3, 4].map(i => (
              <div key={i} className="aspect-square bg-zinc-200/50 dark:bg-zinc-800/50 animate-pulse rounded-[2.5rem] flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-zinc-400" />
              </div>
            )) : products.map(product => (
              <div key={product.id} className="group cursor-pointer" onClick={() => setSelectedProduct(product)}>
                <div className={cn(
                  "aspect-square bg-white dark:bg-zinc-800 rounded-[2.5rem] mb-6 border border-zinc-100 dark:border-zinc-700 shadow-sm group-hover:shadow-2xl group-hover:-translate-y-2 transition-all duration-500 flex items-center justify-center relative overflow-hidden",
                  isImageUrl(product.image) ? "p-0" : "p-12"
                )}>
                  <ProductIcon
                    value={product.image}
                    className={isImageUrl(product.image) ? "w-full h-full" : "w-24 h-24 text-zinc-900 dark:text-white group-hover:scale-110 transition-transform duration-700"}
                  />
                </div>
                <div className="px-2">
                  <h3 className="text-xl font-black tracking-tight mb-1">{product.name}</h3>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-black">{product.category}</span>
                    <span className="font-black text-lg">${product.price.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RE-ADDED: Visit Section (Location & Map) */}
      <section id="visit" className="py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-20 items-start">
            <div className="lg:col-span-4 space-y-12">
              <div>
                <h2 className="text-5xl font-black tracking-tighter mb-10 uppercase italic">{t.comeSayHi}</h2>
                <div className="space-y-8">
                  {[
                    { icon: MapPin, label: t.location, val: t.city, sub: "12.893806494123965, 102.97408075268277" },
                    { icon: Clock, label: t.hours, val: t.time },
                    { icon: Phone, label: t.orderLine, val: "+855 000 000 000" }
                  ].map((item, idx) => (
                    <div key={idx} className="flex gap-6">
                      <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center shrink-0 shadow-inner">
                        <item.icon className="w-5 h-5 text-zinc-900 dark:text-white" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">{item.label}</p>
                        <p className="font-bold text-lg">{item.val}</p>
                        {item.sub && <p className="text-zinc-400 text-xs mt-1 font-mono">{item.sub}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-10 bg-zinc-900 text-white rounded-[3rem] shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform"><Zap className="w-24 h-24 text-white" /></div>
                <p className="text-[10px] font-black tracking-[0.4em] uppercase opacity-50 mb-4">{t.directAction}</p>
                <h4 className="text-3xl font-black mb-8 italic leading-tight">{t.tastePerfection}</h4>
                <button className="w-full py-5 bg-white text-zinc-900 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-zinc-100 transition-colors shadow-xl">{t.getDirections}</button>
              </div>
            </div>
            <div className="lg:col-span-8">
              <div className="w-full aspect-[16/10] bg-zinc-100 dark:bg-zinc-900 rounded-[4rem] overflow-hidden border-[12px] border-white dark:border-zinc-900 shadow-2xl grayscale hover:grayscale-0 transition-all duration-1000">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d22415.043789715327!2d102.91799812032818!3d12.893806494123965!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x310262f7a1f95b7f%3A0x9c7684f9665b5189!2s12.893806494123965%2C%20102.97408075268277!5e0!3m2!1sen!2skh"
                  width="100%" height="100%" style={{ border: 0 }} allowFullScreen loading="lazy" title="Location Map"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Support Section */}
      <section id="support" className="py-32 px-6 bg-zinc-950 text-white overflow-hidden relative">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid lg:grid-cols-2 gap-20 items-center">
            <div>
              <div className="flex items-center gap-3 text-red-500 mb-8"><Heart className="w-6 h-6 fill-red-500 animate-pulse" /><span className="text-xs font-black uppercase tracking-[0.4em]">{t.devSupport}</span></div>
              <h2 className="text-6xl font-black tracking-tighter mb-8 uppercase italic leading-[0.9]">Prototype <br /> @codeshark</h2>
              <p className="text-zinc-400 text-xl leading-relaxed mb-12 max-w-md">{t.devDesc}</p>
              <div className="bg-white p-4 rounded-[2.5rem] shadow-2xl inline-block"><QRCodeSVG value={developerQR} size={150} level="H" /></div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 max-h-[90vh] flex flex-col">
            <div className="relative flex-shrink-0">
              <div className="aspect-square bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center overflow-hidden">
                <ProductIcon
                  value={selectedProduct.image}
                  className={isImageUrl(selectedProduct.image) ? "w-full h-full" : "w-24 h-24 text-zinc-900 dark:text-white"}
                />
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute top-3 right-3 w-7 h-7 bg-black/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/40 transition-colors"
              >
                <ProductIcon value="X" className="w-3 h-3" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto">
              <div className="mb-4">
                <h2 className="text-xl font-black tracking-tight mb-2 dark:text-white leading-tight">{selectedProduct.name}</h2>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-zinc-500 uppercase tracking-widest font-black">{selectedProduct.category}</span>
                  <span className="text-2xl font-black text-zinc-900 dark:text-white">${selectedProduct.price.toFixed(2)}</span>
                </div>
                <div className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <p><strong>Stock:</strong> {selectedProduct.stock} units</p>
                  <p><strong>ID:</strong> {selectedProduct.id}</p>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    router.push(user ? "/pos" : "/login");
                  }}
                  className="w-full py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl font-bold shadow-lg hover:opacity-90 active:scale-[0.98] transition-all text-sm"
                >
                  {user ? "Add to Cart" : "Login to Order"}
                </button>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="w-full py-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-xl font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-20 px-6 border-t border-zinc-100 dark:border-zinc-900">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-10">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-400">{t.footer}</p>
          <div className="flex gap-8">
            {/* Instagram SVG */}
            <svg className="w-5 h-5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer transition-all hover:scale-110" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
            </svg>
            {/* Facebook SVG */}
            <svg className="w-5 h-5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer transition-all hover:scale-110" fill="currentColor" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </div>
        </div>
      </footer>
    </div>
  );
}