import { Product, Category } from "./types";
import { rtdb } from "./firebase";
import { ref, get, push, remove, update } from "firebase/database";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { db } from "./firebase";

// CATEGORIES
export const getCategories = async (): Promise<Category[]> => {
  const dbRef = ref(rtdb, 'categories');
  const snapshot = await get(dbRef);
  if (snapshot.exists()) {
    const data = snapshot.val();
    return Object.entries(data).map(([id, value]: [string, any]) => ({
      id,
      ...value
    })) as Category[];
  }
  return [];
};

// PRODUCTS
export const getProducts = async (): Promise<Product[]> => {
  const dbRef = ref(rtdb, 'products');
  const snapshot = await get(dbRef);
  if (snapshot.exists()) {
    const data = snapshot.val();
    return Object.entries(data).map(([id, value]: [string, any]) => ({
      id,
      ...value
    })) as Product[];
  }
  return [];
};

export const addProduct = async (product: Omit<Product, "id">) => {
  const dbRef = ref(rtdb, 'products');
  return await push(dbRef, product);
};

export const updateProduct = async (id: string, product: Partial<Product>) => {
  const dbRef = ref(rtdb, `products/${id}`);
  return await update(dbRef, product);
};

export const deleteProduct = async (id: string) => {
  const dbRef = ref(rtdb, `products/${id}`);
  return await remove(dbRef);
};

// ORDERS (Firestore)
export const createOrder = async (order: any) => {
  return await addDoc(collection(db, "orders"), {
    ...order,
    createdAt: Timestamp.now(),
  });
};
