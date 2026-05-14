export interface Category {
  id: string;
  name: string;
  icon?: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string; // ID of the category
  image: string;
  stock: number;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Order {
  id?: string;
  items: CartItem[];
  total: number;
  subtotal: number;
  tax: number;
  cashier: string;
  createdAt: any;
}
