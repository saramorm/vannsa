"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/src/context/AuthContext";
import { useRouter } from "next/navigation";
import * as Icons from "lucide-react";
import {
  getProducts,
  getCategories,
  createOrder,
  addProduct,
  updateProduct,
  deleteProduct
} from "@/src/lib/api";
import { Product, Category, CartItem, Order } from "@/src/lib/types";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { QRCodeSVG } from "qrcode.react";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const isImageUrl = (value: string) => value.startsWith("http") || value.startsWith("/");

const ICON_ALIASES: Record<string, string> = {
  Bread: "ShoppingBag",
  Cupcake: "Cake",
};

const ProductIcon = ({
  value,
  className,
}: {
  value: string;
  className?: string;
}) => {
  // Image URL or local image
  if (value.startsWith("http") || value.startsWith("/")) {
    return (
      <img
        src={value}
        alt="product"
        className={cn("w-full h-full rounded-lg object-contain", className)}
      />
    );
  }

  const resolvedValue = ICON_ALIASES[value] || value;

  // Lucide icon
  const iconName = Object.keys(Icons).find(
    (key) => key.toLowerCase() === resolvedValue.toLowerCase()
  );

  if (iconName) {
    const Icon = (Icons as any)[iconName];
    return <Icon className={className} />;
  }

  // Fallback text
  return (
    <span className={cn("font-bold text-center", className)}>
      {value}
    </span>
  );
};

export default function POSPage() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();

  // App State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState("all");
  const [activeTab, setActiveTab] = useState("pos"); // 'pos' or 'inventory'

  // UI State
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPaymentQR, setShowPaymentQR] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Bank Data
  const BANKS = [
    {
      name: "Phillip Bank",
      id: "phillip",
      qr: "00020101021129480008p2p@hdsb01120000032024770216Phillip Bank Plc5204599953031165802KH5910PROM Narem6010Phnom Penh6304A4D1",
      color: "bg-blue-600"
    },
    {
      name: "ABA Bank",
      id: "aba",
      qr: "00020101021129480008p2p@hdsb01120000032024770216Phillip Bank Plc5204599953031165802KH5910PROM Narem6010Phnom Penh6304A4D1",
      color: "bg-cyan-700"
    }
  ];

  const [selectedBank, setSelectedBank] = useState(BANKS[0]);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    category: "",
    image: "Package",
    stock: "0"
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [productsData, categoriesData] = await Promise.all([
        getProducts(),
        getCategories()
      ]);
      setProducts(productsData);
      setCategories(categoriesData);

      // Set default category for form if categories exist
      if (categoriesData.length > 0 && !formData.category) {
        setFormData(prev => ({ ...prev, category: categoriesData[0].id }));
      }
    } catch (error) {
      console.error("Failed to load data", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading || !user || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-900 border-t-transparent" />
      </div>
    );
  }

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategoryId === "all" || p.category === activeCategoryId;
    return matchesSearch && matchesCategory;
  });

  // Helper to get category name from ID
  const getCategoryName = (id: string) => {
    return categories.find(c => c.id === id)?.name || "Uncategorized";
  };

  // Cart Functions
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === productId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    setIsCheckingOut(true);
    const order: Order = {
      items: cart,
      subtotal,
      tax,
      total,
      cashier: user.displayName || user.email || "Unknown",
      createdAt: new Date()
    };

    try {
      await createOrder(order);
      await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order }),
      });
      setOrderSuccess(true);
      setCart([]);
      setTimeout(() => setOrderSuccess(false), 3000);
    } catch (error) {
      console.error("Checkout failed", error);
      alert("Checkout failed. Please try again.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  // Inventory Functions
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: formData.name,
      price: parseFloat(formData.price),
      category: formData.category,
      image: formData.image,
      stock: parseInt(formData.stock)
    };

    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
      } else {
        await addProduct(payload);
      }
      setShowAddModal(false);
      setEditingProduct(null);
      setFormData({ name: "", price: "", category: categories[0]?.id || "", image: "Package", stock: "0" });
      fetchData();
    } catch (error) {
      console.error("Failed to save product", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      try {
        await deleteProduct(id);
        fetchData();
      } catch (error) {
        console.error("Failed to delete product", error);
      }
    }
  };

  return (
    <div className="flex h-screen bg-zinc-100 dark:bg-zinc-950 overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-20 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col items-center py-6 gap-8 shrink-0">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="w-12 h-12 bg-zinc-900 dark:bg-white rounded-2xl flex items-center justify-center text-white dark:text-zinc-900 font-bold text-xl cursor-pointer transition-colors hover:opacity-90"
          aria-label="Go to home"
        >
          V
        </button>
        <nav className="flex flex-col gap-6 flex-1">
          <button
            onClick={() => setActiveTab("pos")}
            className={cn(
              "p-3 rounded-xl transition-all",
              activeTab === "pos"
                ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-inner"
                : "text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
            )}
          >
            <ProductIcon value="Utensils" className="h-6 w-6" />
          </button>
          <button
            onClick={() => setActiveTab("inventory")}
            className={cn(
              "p-3 rounded-xl transition-all",
              activeTab === "inventory"
                ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-inner"
                : "text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
            )}
          >
            <ProductIcon value="Package" className="h-6 w-6" />
          </button>
        </nav>
        <button
          onClick={() => signOut()}
          className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
        >
          <ProductIcon value="LogOut" className="h-6 w-6" />
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-8 flex items-center justify-between shrink-0">
          <div className="relative w-96">
            <ProductIcon value="Search" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder={activeTab === "pos" ? "Search products..." : "Search inventory..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-zinc-100 dark:bg-zinc-800 border-none rounded-xl focus:ring-2 focus:ring-zinc-900 dark:focus:ring-white transition-all outline-none"
            />
          </div>
          <div className="flex items-center gap-6">
            {activeTab === "inventory" && (
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setFormData({
                    name: "",
                    price: "",
                    category: categories[0]?.id || "",
                    image: "Package",
                    stock: "0"
                  });
                  setShowAddModal(true);
                }}
                className="flex items-center gap-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-4 py-2 rounded-xl text-sm font-bold shadow-lg hover:opacity-90 transition-all"
              >
                <ProductIcon value="Plus" className="h-4 w-4" />
                Add Product
              </button>
            )}
            <div className="flex items-center gap-3 border-l pl-6 border-zinc-200 dark:border-zinc-800">
              <div className="text-right">
                <p className="text-sm font-semibold dark:text-white">{user.displayName || "Cashier"}</p>
                <p className="text-xs text-zinc-500">{user.email}</p>
              </div>
              <div className="w-10 h-10 bg-zinc-200 dark:bg-zinc-800 rounded-full flex items-center justify-center overflow-hidden">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-zinc-500 font-bold">{user.email?.[0].toUpperCase()}</span>
                )}
              </div>
            </div>
          </div>
        </header>

        {activeTab === "pos" ? (
          <div className="flex-1 p-8 overflow-y-auto">
            {/* Categories */}
            <div className="flex gap-3 mb-8 overflow-x-auto pb-2 scrollbar-hide">
              <button
                onClick={() => setActiveCategoryId("all")}
                className={cn(
                  "px-6 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                  activeCategoryId === "all"
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-md"
                    : "bg-white text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                )}
              >
                All Items
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategoryId(cat.id)}
                  className={cn(
                    "px-6 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2",
                    activeCategoryId === cat.id
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-md"
                      : "bg-white text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                  )}
                >
                  {cat.icon && <ProductIcon value={cat.icon} className="h-4 w-4" />}
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="group relative bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-900 dark:hover:border-white transition-all text-left shadow-sm hover:shadow-md"
                >
                  <div className="text-zinc-900 dark:text-white mb-4 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform aspect-square overflow-hidden">
                    <ProductIcon
                      value={product.image}
                      className={isImageUrl(product.image) ? "w-full h-full" : "h-10 w-10"}
                    />
                  </div>
                  <h3 className="font-bold text-zinc-900 dark:text-white mb-1">{product.name}</h3>
                  {getCategoryName(product.category).toLowerCase() !== product.name.toLowerCase() && (
                    <p className="text-sm text-zinc-500 mb-3">{getCategoryName(product.category)}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-black text-zinc-900 dark:text-white">${product.price.toFixed(2)}</span>
                    <div className="w-8 h-8 bg-zinc-100 dark:bg-zinc-800 rounded-lg flex items-center justify-center group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-zinc-900 transition-colors">
                      <ProductIcon value="Plus" className="h-4 w-4" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Inventory View */
          <div className="flex-1 p-8 overflow-y-auto">
            <div className="mb-8 flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-bold dark:text-white mb-2">Inventory Management</h2>
                <p className="text-sm text-zinc-500">Track and manage your bakery stock levels from Structured Realtime DB.</p>
              </div>
              <div className="text-xs font-medium text-zinc-400">
                Total Products: {products.length}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4">In Stock</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredProducts.map(product => (
                    <tr key={product.id} className="text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-zinc-100 dark:bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-900 dark:text-white overflow-hidden shrink-0">
                            <ProductIcon
                              value={product.image}
                              className={isImageUrl(product.image) ? "w-full h-full" : "h-5 w-5"}
                            />
                          </div>
                          <span className="font-bold dark:text-white truncate max-w-[200px]">{product.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-zinc-500">{getCategoryName(product.category)}</td>
                      <td className="px-6 py-4 font-medium dark:text-white">${product.price.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-1 rounded-md text-xs font-bold",
                          product.stock > 10 ? "bg-green-50 text-green-600 dark:bg-green-900/20" : "bg-red-50 text-red-600 dark:bg-red-900/20"
                        )}>
                          {product.stock} units
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditingProduct(product);
                              setFormData({
                                name: product.name,
                                price: product.price.toString(),
                                category: product.category,
                                image: product.image,
                                stock: product.stock.toString()
                              });
                              setShowAddModal(true);
                            }}
                            className="p-2 text-zinc-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          >
                            <ProductIcon value="Edit2" className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          >
                            <ProductIcon value="Trash2" className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Cart Sidebar */}
      {activeTab === "pos" && (
        <aside className="w-96 bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 flex flex-col transition-all shrink-0">
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <ProductIcon value="ShoppingCart" className="h-5 w-5 text-zinc-900 dark:text-white" />
              <h2 className="text-lg font-bold dark:text-white">Current Order</h2>
            </div>
            <span className="px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-xs font-bold rounded-md dark:text-zinc-400">
              {cart.length} Items
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-400 gap-4 opacity-50">
                <ProductIcon value="ShoppingCart" className="h-12 w-12" />
                <p className="text-sm font-medium">Your cart is empty</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="flex gap-4 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                  <div className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-lg flex items-center justify-center border border-zinc-100 dark:border-zinc-700 text-zinc-900 dark:text-white overflow-hidden shrink-0">
                    <ProductIcon
                      value={item.image}
                      className={isImageUrl(item.image) ? "w-full h-full" : "h-6 w-6"}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold dark:text-white truncate">{item.name}</h4>
                    <p className="text-xs text-zinc-500 mb-2">${item.price.toFixed(2)} / unit</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-6 h-6 rounded-md border border-zinc-300 dark:border-zinc-600 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-700 dark:text-white"
                        >
                          <ProductIcon value="Minus" className="h-3 w-3" />
                        </button>
                        <span className="text-sm font-bold dark:text-white">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-6 h-6 rounded-md border border-zinc-300 dark:border-zinc-600 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-700 dark:text-white"
                        >
                          <ProductIcon value="Plus" className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-zinc-400 hover:text-red-500 transition-colors"
                      >
                        <ProductIcon value="Trash2" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-6 bg-zinc-50 dark:bg-zinc-800/30 border-t border-zinc-200 dark:border-zinc-800 space-y-3 shrink-0">
            <div className="flex justify-between text-sm text-zinc-500">
              <span>Subtotal</span>
              <span className="font-medium">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-zinc-500">
              <span>Tax (5%)</span>
              <span className="font-medium">${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-end pt-2">
              <span className="text-lg font-bold dark:text-white">Total</span>
              <span className="text-2xl font-black text-zinc-900 dark:text-white">${total.toFixed(2)}</span>
            </div>

            <button
              onClick={() => setShowPaymentQR(true)}
              disabled={cart.length === 0 || isCheckingOut}
              className={cn(
                "w-full py-4 rounded-2xl font-bold text-white transition-all mt-4 flex items-center justify-center gap-2",
                cart.length === 0 ? "bg-zinc-300 cursor-not-allowed" : "bg-zinc-900 hover:bg-black dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 shadow-lg active:scale-[0.98]"
              )}
            >
              {isCheckingOut ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white dark:border-zinc-900 border-t-transparent" />
              ) : orderSuccess ? (
                <>
                  <ProductIcon value="CheckCircle2" className="h-5 w-5 text-green-400" />
                  Done!
                </>
              ) : (
                "Complete Checkout"
              )}
            </button>
          </div>
        </aside>
      )}

      {/* Add/Edit Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
            <div className="px-8 py-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-xl font-bold dark:text-white">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-zinc-400 hover:text-zinc-600 transition-colors">
                <ProductIcon value="X" className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Product Name</label>
                <input
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Croissant"
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Price ($)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={e => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Stock Level</label>
                  <input
                    required
                    type="number"
                    value={formData.stock}
                    onChange={e => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Category</label>
                <select
                  required
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none dark:text-white"
                >
                  <option value="" disabled>Select a category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-500 uppercase ml-1">Icon name or Image URL</label>
                <input
                  value={formData.image}
                  onChange={e => setFormData({ ...formData, image: e.target.value })}
                  placeholder="e.g. Croissant or https://..."
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl font-bold shadow-lg hover:opacity-90 active:scale-[0.98] transition-all mt-4"
              >
                {editingProduct ? "Update Product" : "Save Product"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Payment QR Modal */}
      {showPaymentQR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-[2.5rem] shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="mb-6 flex flex-col items-center">
                <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-4">
                  <ProductIcon value="CreditCard" className="w-6 h-6 text-zinc-900 dark:text-white" />
                </div>
                <h3 className="text-2xl font-black dark:text-white">Scan to Pay</h3>
                <p className="text-zinc-500 text-sm mt-1 font-medium">Select bank and scan QR</p>
              </div>

              {/* Bank Selection Tabs */}
              <div className="flex gap-2 mb-6 bg-zinc-100 dark:bg-zinc-800 p-1.5 rounded-2xl">
                {BANKS.map(bank => (
                  <button
                    key={bank.id}
                    onClick={() => setSelectedBank(bank)}
                    className={cn(
                      "flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all truncate",
                      selectedBank.id === bank.id
                        ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm"
                        : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                    )}
                  >
                    {bank.name}
                  </button>
                ))}
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800 p-6 rounded-[2rem] inline-block mb-6 border border-zinc-100 dark:border-zinc-700 shadow-inner relative group">
                <QRCodeSVG
                  value={selectedBank.qr}
                  size={200}
                  level="H"
                  includeMargin={true}
                  className="dark:invert"
                />
                <div className={cn(
                  "absolute -top-2 -right-2 px-3 py-1 rounded-full text-[10px] font-black text-white shadow-lg uppercase tracking-tighter transition-colors",
                  selectedBank.color
                )}>
                  {selectedBank.name}
                </div>
              </div>

              <div className="space-y-2 mb-8">
                <div className="flex justify-between text-zinc-500 font-medium px-4">
                  <span>Total Amount</span>
                  <span className="text-zinc-900 dark:text-white font-black text-xl">${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setShowPaymentQR(false)}
                  className="py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-2xl font-bold hover:bg-zinc-200 transition-all active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    setShowPaymentQR(false);
                    await handleCheckout();
                  }}
                  className="py-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl font-bold shadow-lg hover:opacity-90 transition-all active:scale-[0.98]"
                >
                  Confirm Pay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
