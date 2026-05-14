import { NextResponse } from "next/server";

export async function GET() {
  const products = [
    { id: "1", name: "Butter Croissant", price: 3.5, category: "Pastry", image: "Croissant", stock: 20 },
    { id: "2", name: "Chocolate Muffin", price: 2.75, category: "Muffin", image: "Cake", stock: 15 },
    { id: "3", name: "Baguette", price: 4.0, category: "Bread", image: "Beef", stock: 10 },
    { id: "4", name: "Donut Glazed", price: 2.5, category: "Pastry", image: "Donut", stock: 25 },
    { id: "5", name: "Blueberry Cookie", price: 1.25, category: "Cookie", image: "Cookie", stock: 30 },
    { id: "6", name: "Hot Coffee", price: 3.0, category: "Drink", image: "Coffee", stock: 50 },
    { id: "7", name: "Iced Latte", price: 3.5, category: "Drink", image: "Coffee", stock: 40 },
    { id: "8", name: "Strawberry Tart", price: 4.5, category: "Pastry", image: "Cake", stock: 12 },
  ];

  return NextResponse.json(products);
}
