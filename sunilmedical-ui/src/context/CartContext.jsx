import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useMemo,
    useRef,
} from "react";

import API from "../services/api";

const CartContext = createContext(null);

/**
 * Resolve the actual payable unit price for optimistic cart calculations.
 *
 * Priority:
 * 1. Explicit final/discounted price returned by the API.
 * 2. Base unit price less a per-unit discount amount.
 * 3. Base unit price less the product discount percentage.
 *
 * DiscountAmount is treated as a per-unit amount. The backend cart response
 * remains authoritative for persisted totals and coupon/shipping calculations.
 */
const getDiscountedUnitPrice = (item) => {
    const product = item?.product ?? {};
    const variant = item?.variant ?? item?.productVariant ?? {};

    const basePrice = (() => {
        const candidates = [
            item?.originalUnitPrice, item?.originalPrice, item?.unitPrice, item?.price,
            product?.originalUnitPrice, product?.originalPrice, product?.price,
            variant?.originalUnitPrice, variant?.originalPrice, variant?.price
        ];
        for (const value of candidates) {
            if (value !== null && value !== undefined && value !== "") {
                const number = Number(value);
                if (Number.isFinite(number) && number >= 0) return number;
            }
        }
        return 0;
    })();

    // Require the explicit seller acceptance flag. A precomputed finalPrice
    // from an API is not trusted to activate a deal by itself.
    const isHotDealAccepted =
        (item?.isHotDeal ?? item?.IsHotDeal ??
            product?.isHotDeal ?? product?.IsHotDeal) === true;

    if (!isHotDealAccepted) return basePrice;

    const endRaw =
        item?.dealEndDate ?? item?.DealEndDate ??
        product?.dealEndDate ?? product?.DealEndDate;
    const endTime = endRaw ? new Date(endRaw).getTime() : NaN;
    if (!Number.isFinite(endTime) || Date.now() > endTime) return basePrice;

    const firstValid = (...values) => {
        for (const value of values) {
            if (value !== null && value !== undefined && value !== "") {
                const number = Number(value);
                if (Number.isFinite(number) && number >= 0) return number;
            }
        }
        return null;
    };

    const explicitFinalPrice = firstValid(
        item?.finalUnitPrice, item?.finalPrice, item?.discountedPrice,
        item?.sellingPrice, item?.priceAfterDiscount,
        product?.finalUnitPrice, product?.finalPrice, product?.discountedPrice,
        product?.sellingPrice, variant?.finalUnitPrice, variant?.finalPrice,
        variant?.discountedPrice, variant?.sellingPrice
    );

    if (explicitFinalPrice !== null) {
        return Math.round((explicitFinalPrice + Number.EPSILON) * 100) / 100;
    }

    const discountAmount = firstValid(
        item?.discountAmount, item?.productDiscountAmount,
        product?.discountAmount, product?.productDiscountAmount,
        variant?.discountAmount
    );

    const discountPercentage = firstValid(
        item?.discountPercentage, item?.productDiscountPercentage,
        product?.discountPercentage, product?.productDiscountPercentage,
        variant?.discountPercentage
    );

    let discountPerUnit = 0;
    if (discountAmount !== null && discountAmount > 0) {
        discountPerUnit = discountAmount;
    } else if (discountPercentage !== null && discountPercentage > 0) {
        discountPerUnit = basePrice * Math.min(discountPercentage, 100) / 100;
    }

    const finalPrice = Math.max(0, basePrice - Math.min(basePrice, discountPerUnit));
    return Math.round((finalPrice + Number.EPSILON) * 100) / 100;
};

const calculateCartLineTotal = (item, quantity) => {
    const unitPrice = getDiscountedUnitPrice(item);
    return Math.round((unitPrice * quantity + Number.EPSILON) * 100) / 100;
};

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
    /*
     * Cart state contract:
     * null  = initial request has not completed
     * []    = server confirmed an empty cart
     * [...] = cart contains items
     */
    const [items, setItems] = useState(null);
    const [summary, setSummary] = useState({});
    const [cartCount, setCartCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);

    /*
     * Prevent an older mutation response from overwriting
     * a newer cart state.
     */
    const mutationIdRef = useRef(0);
    const itemsRef = useRef(null);

    useEffect(() => {
        itemsRef.current = items;
    }, [items]);

    const syncCartResponse = useCallback((data) => {
        if (!data) return;

        if (typeof data.cartCount === "number") {
            setCartCount(data.cartCount);
        }

        if (data.summary) {
            setSummary(data.summary);
        }

        if (Array.isArray(data.items)) {
            setItems(data.items);
        } else if (Array.isArray(data.cartItems)) {
            setItems(data.cartItems);
        }
    }, []);

    const resetCart = useCallback(() => {
        if (!mountedRef.current) return;

        setItems([]);
        setSummary({});
        setCartCount(0);
    }, []);

    /*
     * Load the cart.
     *
     * silent=true:
     * - used for background synchronization
     * - never shows the initial loader
     * - never clears existing cart data on a temporary failure
     */
    const loadCart = useCallback(
        async ({ silent = false } = {}) => {
            const requestId = ++requestIdRef.current;

            if (!silent && mountedRef.current) {
                setLoading(true);
            }

            try {
                const response = await API.get("/api/cart/full");
                const data = response?.data;

                /*
                 * Ignore stale GET responses.
                 */
                if (
                    requestId !== requestIdRef.current ||
                    !mountedRef.current
                ) {
                    return data;
                }

                /*
                 * Only replace items when the server explicitly
                 * returned an array.
                 */
                if (Array.isArray(data?.items)) {
                    setItems(data.items);
                } else if (Array.isArray(data?.cartItems)) {
                    setItems(data.cartItems);
                }

                if (data?.summary) {
                    setSummary(data.summary);
                }

                if (
                    typeof data?.cartCount === "number"
                ) {
                    setCartCount(data.cartCount);
                }

                return data;
            } catch (error) {
                console.error(
                    "Load Cart Error:",
                    error
                );

                /*
                 * IMPORTANT:
                 *
                 * A background request must never wipe
                 * already-visible cart data.
                 */
                if (!silent && mountedRef.current) {
                    resetCart();
                }

                return null;
            } finally {
                if (
                    !silent &&
                    mountedRef.current &&
                    requestId === requestIdRef.current
                ) {
                    setLoading(false);
                }
            }
        },
        [resetCart]
    );

    /*
     * ADD TO CART
     *
     * Backend response is preferred as the authoritative state.
     * If the endpoint only returns success/count, perform a
     * silent reconciliation request.
     */
    const addToCart = useCallback(
        async (
            productId,
            variantId,
            quantity = 1
        ) => {
            const pid = Number(productId);
            const vid = Number(variantId);
            const qty = Number(quantity);

            if (
                !Number.isInteger(pid) ||
                pid <= 0 ||
                !Number.isInteger(qty) ||
                qty <= 0
            ) {
                return false;
            }

            /*
             * AMAZON-STYLE OPTIMISTIC UPDATE
             *
             * The header/cart badge changes immediately.
             * The server remains authoritative and will
             * reconcile the value after the request completes.
             */
            setCartCount((previous) =>
                Math.max(0, Number(previous || 0) + qty)
            );

            /*
             * If this product/variant already exists in the
             * local cart, update its quantity immediately too.
             * We intentionally do not create a fake item when
             * it does not exist because the full item shape
             * belongs to the backend response.
             */
            setItems((previous) => {
                if (!Array.isArray(previous)) {
                    return previous;
                }

                let found = false;

                const next = previous.map((item) => {
                    if (
                        Number(item?.productId) !== pid ||
                        Number(item?.variantId) !== vid
                    ) {
                        return item;
                    }

                    found = true;

                    const currentQty =
                        Number(item?.quantity) || 0;

                    const nextQty =
                        currentQty + qty;

                    const unitPrice = getDiscountedUnitPrice(item);

                    return {
                        ...item,
                        quantity: nextQty,
                        finalUnitPrice: unitPrice,
                        lineTotal: calculateCartLineTotal(item, nextQty),
                    };
                });

                return found ? next : previous;
            });

            const mutationId =
                ++mutationIdRef.current;

            try {
                const response = await API.post(
                    "/api/cart/add",
                    {
                        productId: pid,
                        variantId:
                            Number.isInteger(vid) &&
                                vid > 0
                                ? vid
                                : null,
                        quantity: qty,
                    }
                );

                const data = response?.data;

                if (
                    !mountedRef.current ||
                    mutationId !==
                    mutationIdRef.current
                ) {
                    return true;
                }

                /*
                 * Server response is authoritative.
                 */
                syncCartResponse(data);

                /*
                 * Only make the extra GET when the add endpoint
                 * did not return the complete cart.
                 */
                if (
                    !Array.isArray(data?.items) &&
                    !Array.isArray(data?.cartItems)
                ) {
                    await loadCart({
                        silent: true,
                    });
                }

                window.dispatchEvent(
                    new Event("cartUpdated")
                );

                return true;
            } catch (error) {
                console.error(
                    "Add To Cart Error:",
                    error
                );

                /*
                 * Every successful optimistic add increased the
                 * badge by qty. A failed request must therefore
                 * remove exactly that optimistic increment.
                 *
                 * We intentionally do this even when a newer
                 * mutation exists. Each add request owns its own
                 * optimistic increment.
                 */
                if (mountedRef.current) {
                    setCartCount((previous) =>
                        Math.max(
                            0,
                            Number(previous || 0) - qty
                        )
                    );

                    /*
                     * Roll back the optimistic item quantity too,
                     * but only if the item already existed locally.
                     */
                    setItems((previous) => {
                        if (!Array.isArray(previous)) {
                            return previous;
                        }

                        return previous.map((item) => {
                            if (
                                Number(item?.productId) !== pid ||
                                Number(item?.variantId) !== vid
                            ) {
                                return item;
                            }

                            const currentQty =
                                Number(item?.quantity) || 0;

                            const nextQty =
                                Math.max(
                                    0,
                                    currentQty - qty
                                );

                            const unitPrice = getDiscountedUnitPrice(item);

                            return {
                                ...item,
                                quantity: nextQty,
                                finalUnitPrice: unitPrice,
                                lineTotal: calculateCartLineTotal(item, nextQty),
                            };
                        }).filter(
                            (item) =>
                                Number(item?.quantity) > 0
                        );
                    });
                }

                return false;
            }
        },
        [loadCart, syncCartResponse]
    );

    /*
     * UPDATE CART
     *
     * Optimistic UI:
     * quantity changes immediately.
     * Server response then reconciles the state.
     */
    const updateCart = useCallback(
        async (
            productId,
            variantId,
            quantity
        ) => {
            const pid = Number(productId);
            const vid = Number(variantId);
            const qty = Number(quantity);

            if (
                !Number.isInteger(pid) ||
                pid <= 0 ||
                !Number.isInteger(vid) ||
                vid <= 0 ||
                !Number.isInteger(qty) ||
                qty < 1
            ) {
                return false;
            }

            const previousItems = itemsRef.current
                ? [...itemsRef.current]
                : null;

            const mutationId =
                ++mutationIdRef.current;

            /*
             * Optimistic item update.
             *
             * The cart badge represents total units, so update
             * it by the quantity delta immediately.
             */
            const currentItem = itemsRef.current?.find(
                (item) =>
                    Number(item?.productId) === pid &&
                    Number(item?.variantId) === vid
            );

            const previousQty =
                Number(currentItem?.quantity) || 0;

            const quantityDelta =
                qty - previousQty;

            if (quantityDelta !== 0) {
                setCartCount((previous) =>
                    Math.max(
                        0,
                        Number(previous || 0) + quantityDelta
                    )
                );
            }

            /*
             * Optimistic item update.
             */
            setItems((previous) => {
                if (!Array.isArray(previous)) {
                    return previous;
                }

                return previous.map((item) => {
                    if (
                        Number(item?.productId) !== pid ||
                        Number(item?.variantId) !== vid
                    ) {
                        return item;
                    }

                    const unitPrice = getDiscountedUnitPrice(item);

                    return {
                        ...item,
                        quantity: qty,
                        finalUnitPrice: unitPrice,
                        lineTotal: calculateCartLineTotal(item, qty),
                    };
                });
            });

            try {
                const response = await API.put(
                    "/api/cart/update",
                    {
                        productId: pid,
                        variantId: vid,
                        quantity: qty,
                    }
                );

                const data = response?.data;

                if (
                    !mountedRef.current ||
                    mutationId !==
                    mutationIdRef.current
                ) {
                    return true;
                }

                syncCartResponse(data);

                /*
                 * If backend doesn't return the updated
                 * item list, synchronize silently.
                 */
                if (
                    !Array.isArray(data?.items) &&
                    !Array.isArray(data?.cartItems)
                ) {
                    await loadCart({
                        silent: true,
                    });
                }

                window.dispatchEvent(
                    new Event("cartUpdated")
                );

                return true;
            } catch (error) {
                console.error(
                    "Update Cart Error:",
                    error
                );

                /*
                 * Roll back only if this is still the
                 * latest mutation.
                 */
                if (
                    mountedRef.current &&
                    mutationId ===
                    mutationIdRef.current
                ) {
                    if (quantityDelta !== 0) {
                        setCartCount((previous) =>
                            Math.max(
                                0,
                                Number(previous || 0) -
                                quantityDelta
                            )
                        );
                    }

                    if (previousItems) {
                        setItems(previousItems);
                    }
                }

                return false;
            }
        },
        [loadCart, syncCartResponse]
    );

    /*
     * REMOVE FROM CART
     *
     * Optimistically removes the item immediately.
     */
    const removeFromCart = useCallback(
        async (
            productId,
            variantId
        ) => {
            const pid = Number(productId);
            const vid = Number(variantId);

            if (
                !Number.isInteger(pid) ||
                pid <= 0 ||
                !Number.isInteger(vid) ||
                vid <= 0
            ) {
                return false;
            }

            const previousItems = itemsRef.current
                ? [...itemsRef.current]
                : null;

            const mutationId =
                ++mutationIdRef.current;

            const removedItem = itemsRef.current?.find(
                (item) =>
                    Number(item?.productId) === pid &&
                    Number(item?.variantId) === vid
            );

            const removedQty =
                Number(removedItem?.quantity) || 0;

            setCartCount((previous) =>
                Math.max(
                    0,
                    Number(previous || 0) - removedQty
                )
            );

            setItems((previous) => {
                if (!Array.isArray(previous)) {
                    return previous;
                }

                return previous.filter(
                    (item) =>
                        !(
                            Number(
                                item?.productId
                            ) === pid &&
                            Number(
                                item?.variantId
                            ) === vid
                        )
                );
            });

            try {
                /*
                 * Keep your existing backend contract:
                 * DELETE /api/cart/remove/{variantId}
                 */
                const response =
                    await API.delete(
                        `/api/cart/remove/${vid}`
                    );

                const data =
                    response?.data;

                if (
                    !mountedRef.current ||
                    mutationId !==
                    mutationIdRef.current
                ) {
                    return true;
                }

                syncCartResponse(data);

                if (
                    !Array.isArray(data?.items) &&
                    !Array.isArray(data?.cartItems)
                ) {
                    await loadCart({
                        silent: true,
                    });
                }

                window.dispatchEvent(
                    new Event("cartUpdated")
                );

                return true;
            } catch (error) {
                console.error(
                    "Remove Cart Error:",
                    error
                );

                if (
                    mountedRef.current &&
                    mutationId ===
                    mutationIdRef.current
                ) {
                    setCartCount((previous) =>
                        Math.max(
                            0,
                            Number(previous || 0) + removedQty
                        )
                    );

                    if (previousItems) {
                        setItems(previousItems);
                    }
                }

                return false;
            }
        },
        [loadCart, syncCartResponse]
    );

    /*
     * APPLY COUPON
     *
     * Coupon application is intentionally kept in CartContext.
     * Checkout and Review should only display the resulting
     * coupon discount returned by the server.
     */
    const applyCoupon = useCallback(
        async (code) => {
            const normalizedCode =
                String(code ?? "").trim();

            if (!normalizedCode) {
                return {
                    success: false,
                    message:
                        "Please select a coupon.",
                };
            }

            try {
                const response =
                    await API.post(
                        "/api/cart/apply-coupon",
                        {
                            code: normalizedCode,
                        }
                    );

                const data =
                    response?.data;

                syncCartResponse(data);

                window.dispatchEvent(
                    new Event("cartUpdated")
                );

                return data;
            } catch (error) {
                console.error(
                    "Apply Coupon Error:",
                    error
                );

                return {
                    success: false,
                    message:
                        error?.response?.data
                            ?.message ||
                        "Invalid coupon.",
                };
            }
        },
        [syncCartResponse]
    );

    const getQty = useCallback(
        (productId, variantId) => {
            if (!Array.isArray(items)) {
                return 0;
            }

            return (
                items.find(
                    (item) =>
                        Number(
                            item?.productId
                        ) ===
                        Number(productId) &&
                        Number(
                            item?.variantId
                        ) ===
                        Number(variantId)
                )?.quantity ?? 0
            );
        },
        [items]
    );

    /*
     * INITIAL LOAD
     */
    useEffect(() => {
        mountedRef.current = true;

        loadCart();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
            mutationIdRef.current += 1;
        };
    }, [loadCart]);

    /*
     * Optional synchronization for components/pages that
     * update the cart outside this context.
     */
    useEffect(() => {
        const handleCartUpdated = () => {
            loadCart({
                silent: true,
            });
        };

        window.addEventListener(
            "cartUpdated",
            handleCartUpdated
        );

        return () => {
            window.removeEventListener(
                "cartUpdated",
                handleCartUpdated
            );
        };
    }, [loadCart]);

    const value = useMemo(
        () => ({
            items,
            summary,
            cartCount,
            loading,

            addToCart,
            updateCart,
            removeFromCart,
            applyCoupon,
            getQty,
            loadCart,
        }),
        [
            items,
            summary,
            cartCount,
            loading,

            addToCart,
            updateCart,
            removeFromCart,
            applyCoupon,
            getQty,
            loadCart,
        ]
    );

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
};

export default CartContext;
