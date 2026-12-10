import { createContext, useContext, useState, useEffect, useCallback } from "react";
import API from "../services/api";
import { normalizeHotDealItem } from "../utils/hotDeal";

const WishlistContext = createContext(null);
export const useWishlist = () => useContext(WishlistContext);

const getList = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.data)) return data.data;
    return [];
};

export const WishlistProvider = ({ children }) => {
    const [wishlist, setWishlist] = useState([]);
    const [wishlistCount, setWishlistCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const loadWishlist = useCallback(async () => {
        try {
            const response = await API.get("/api/wishlist");
            const normalized = getList(response.data).map((item) => {
                const product = normalizeHotDealItem(item);
                const variant = item.defaultVariant ?? item.DefaultVariant ?? null;
                return normalizeHotDealItem({
                    ...product,
                    id: Number(item.id ?? item.Id ?? item.productId ?? item.ProductId),
                    variantId: Number(item.variantId ?? item.VariantId ?? 0),
                    priceType: String(item.priceType ?? item.PriceType ?? "normal").toLowerCase(),
                    price: item.price ?? item.Price ?? variant?.price ?? product.price ?? 0,
                    originalPrice: item.originalPrice ?? item.OriginalPrice ??
                        item.price ?? item.Price ?? variant?.price ?? product.originalPrice ?? 0,
                    variants: item.variants ?? item.Variants ?? [],
                    defaultVariant: variant
                });
            });

            const distinct = normalized.filter((item, index, all) =>
                index === all.findIndex(other =>
                    Number(other.id) === Number(item.id) &&
                    Number(other.variantId) === Number(item.variantId)
                )
            );

            setWishlist(distinct);

            try {
                const countResponse = await API.get("/api/wishlist/count");
                const rawCount = countResponse.data?.count ?? countResponse.data?.Count ?? countResponse.data;
                const parsedCount = Number(rawCount);
                setWishlistCount(Number.isFinite(parsedCount) ? parsedCount : distinct.length);
            } catch {
                setWishlistCount(distinct.length);
            }

            return distinct;
        } catch (error) {
            console.error("Wishlist load failed:", error);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadWishlist();
    }, [loadWishlist]);

    const toggleWishlist = useCallback(async (product) => {
        const productId = Number(product?.id ?? product?.Id ?? product?.productId ?? product?.ProductId);
        const variantId = Number(
            product?.variantId ??
            product?.VariantId ??
            product?.selectedVariant?.id ??
            product?.selectedVariant?.productVariantId ??
            0
        );

        if (!Number.isInteger(productId) || productId <= 0) return false;

        const previousWishlist = wishlist;
        const exists = previousWishlist.some(item =>
            Number(item.id) === productId && Number(item.variantId) === variantId
        );

        const nextWishlist = exists
            ? previousWishlist.filter(item =>
                !(Number(item.id) === productId && Number(item.variantId) === variantId)
            )
            : [
                ...previousWishlist,
                normalizeHotDealItem({
                    ...product,
                    id: productId,
                    variantId,
                    defaultVariant: product.selectedVariant ?? product.defaultVariant ?? null,
                    variants: product.selectedVariant
                        ? [product.selectedVariant]
                        : (product.variants ?? [])
                })
            ];

        setWishlist(nextWishlist);
        setWishlistCount(nextWishlist.length);

        try {
            await API.post("/api/wishlist/toggle", { productId, variantId });
            await loadWishlist();
            return true;
        } catch (error) {
            console.error("Wishlist toggle failed:", error);
            setWishlist(previousWishlist);
            setWishlistCount(previousWishlist.length);
            return false;
        }
    }, [wishlist, loadWishlist]);

    const isWishlisted = useCallback((productId, variantId = 0) =>
        wishlist.some(item =>
            Number(item.id) === Number(productId) &&
            Number(item.variantId) === Number(variantId)
        ), [wishlist]);

    return (
        <WishlistContext.Provider value={{
            wishlist,
            wishlistCount,
            loading,
            toggleWishlist,
            isWishlisted,
            loadWishlist
        }}>
            {children}
        </WishlistContext.Provider>
    );
};
