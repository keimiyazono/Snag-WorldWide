"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem } from "@/lib/types";

interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  subtotalPhp: number;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  hydrated: boolean;
  openCart: () => void;
  closeCart: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  addItem: (item: CartItem, openDrawer?: boolean) => void;
  updateQuantity: (
    productId: string,
    size: string,
    color: string,
    quantity: number
  ) => void;
  removeItem: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "snag_cart_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
      } catch {
        // ignore invalid storage
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items, hydrated]);

  const addItem = useCallback((incoming: CartItem, openDrawer = true) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (x) =>
          x.productId === incoming.productId &&
          x.size === incoming.size &&
          x.color === incoming.color
      );
      if (idx >= 0) {
        const updated = [...prev];
        const nextQty = Math.min(
          updated[idx].maxStock || 50,
          updated[idx].quantity + incoming.quantity
        );
        updated[idx] = { ...updated[idx], quantity: nextQty };
        return updated;
      }
      return [...prev, incoming];
    });
    if (openDrawer) {
      setIsCartOpen(true);
    }
  }, []);

  const updateQuantity = useCallback(
    (productId: string, size: string, color: string, quantity: number) => {
      setItems((prev) => {
        if (quantity <= 0) {
          return prev.filter(
            (x) =>
              !(
                x.productId === productId &&
                x.size === size &&
                x.color === color
              )
          );
        }
        return prev.map((x) =>
          x.productId === productId && x.size === size && x.color === color
            ? { ...x, quantity: Math.min(x.maxStock || 50, quantity) }
            : x
        );
      });
    },
    []
  );

  const removeItem = useCallback(
    (productId: string, size: string, color: string) => {
      setItems((prev) =>
        prev.filter(
          (x) =>
            !(
              x.productId === productId &&
              x.size === size &&
              x.color === color
            )
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalPhp = useMemo(
    () => items.reduce((sum, item) => sum + item.pricePhp * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalQuantity,
      subtotalPhp,
      isCartOpen,
      isSearchOpen,
      hydrated,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      openSearch: () => setIsSearchOpen(true),
      closeSearch: () => setIsSearchOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalQuantity,
      subtotalPhp,
      isCartOpen,
      isSearchOpen,
      hydrated,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
