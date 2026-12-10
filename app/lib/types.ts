export type Product = {
  id: number;
  category: string;
  description: string;
  price: string;
  images: string[];
  created_at?: string | null; // تاريخ الإضافة (المنتجات القديمة ممكن تكون null)
};
