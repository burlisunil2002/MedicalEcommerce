/**
 * Single source of truth for Hot Deal eligibility and display pricing.
 * Requires explicit seller acceptance, a valid percentage, and a future expiry.
 */
const firstDefined = (...values) => values.find(v => v !== undefined && v !== null && v !== "");

const toAcceptedBoolean = value =>
    value === true || value === 1 ||
    (typeof value === "string" && ["true", "1", "yes"].includes(value.trim().toLowerCase()));

const getEndTime = value => {
    if (!value) return NaN;
    // Date-only API values are treated as valid through the end of that date.
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split("-").map(Number);
        return new Date(year, month - 1, day, 23, 59, 59, 999).getTime();
    }
    return new Date(value).getTime();
};

export function getHotDealPricing(product, basePrice, now = Date.now()) {
    const source = product?.product ?? product?.Product ?? product ?? {};
    const variant = firstDefined(
        product?.selectedVariant, product?.defaultVariant, product?.DefaultVariant,
        product?.productVariant, product?.ProductVariant
    ) ?? {};

    const accepted = toAcceptedBoolean(firstDefined(
        product?.isHotDeal, product?.IsHotDeal,
        source?.isHotDeal, source?.IsHotDeal
    ));

    const rawDiscount = firstDefined(
        product?.discountPercentage, product?.DiscountPercentage,
        product?.discount, product?.Discount,
        source?.discountPercentage, source?.DiscountPercentage,
        source?.discount, source?.Discount, 0
    );
    const percentage = Number(rawDiscount);
    const validPercentage = Number.isFinite(percentage) && percentage > 0 && percentage <= 100;

    const rawEndDate = firstDefined(
        product?.dealEndDate, product?.DealEndDate,
        product?.offerEndDate, product?.OfferEndDate,
        product?.discountEndDate, product?.DiscountEndDate,
        source?.dealEndDate, source?.DealEndDate
    );
    const endTime = getEndTime(rawEndDate);
    const validEndDate = Number.isFinite(endTime) && endTime > now;

    const rawStartDate = firstDefined(
        product?.dealStartDate, product?.DealStartDate,
        product?.offerStartDate, product?.OfferStartDate,
        product?.discountStartDate, product?.DiscountStartDate,
        source?.dealStartDate, source?.DealStartDate
    );
    const startTime = rawStartDate ? new Date(rawStartDate).getTime() : null;
    const validStartDate = startTime === null || (Number.isFinite(startTime) && startTime <= now);

    const isActive = accepted && validPercentage && validEndDate && validStartDate;

    const rawBasePrice = basePrice !== undefined && basePrice !== null
        ? basePrice
        : firstDefined(
            product?.basePrice, product?.BasePrice,
            product?.originalPrice, product?.OriginalPrice,
            product?.price, product?.Price,
            variant?.price, variant?.Price,
            source?.price, source?.Price,
            0
        );
    const parsedPrice = Number(rawBasePrice);
    const safeBasePrice = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0;

    const appliedDiscount = isActive ? percentage : 0;
    const unitPrice = isActive
        ? Math.round((safeBasePrice * (1 - appliedDiscount / 100) + Number.EPSILON) * 100) / 100
        : safeBasePrice;
    const savingsPerUnit = Math.max(0, safeBasePrice - unitPrice);

    return {
        accepted,
        isActive,
        isHotDealActive: isActive,
        discount: appliedDiscount,
        discountPercentage: appliedDiscount,
        price: safeBasePrice,
        basePrice: safeBasePrice,
        finalPrice: unitPrice,
        unitPrice,
        savings: savingsPerUnit,
        savingsPerUnit,
        endTime: Number.isFinite(endTime) ? endTime : null
    };
}

export function isHotDealActive(product, now = Date.now()) {
    return getHotDealPricing(product, undefined, now).isActive;
}

/**
 * Preserve the original API object while adding stable aliases expected by
 * ProductCard, CartItem and wishlist/cart contexts.
 */
export function normalizeHotDealItem(item) {
    if (!item || typeof item !== "object") return item;

    const product = item.product ?? item.Product ?? item;
    const variant = item.selectedVariant ?? item.defaultVariant ?? item.DefaultVariant ??
        item.productVariant ?? item.ProductVariant ?? null;

    const normalized = {
        ...item,
        isHotDeal: firstDefined(item.isHotDeal, item.IsHotDeal, product.isHotDeal, product.IsHotDeal, false),
        discountPercentage: firstDefined(
            item.discountPercentage, item.DiscountPercentage, item.discount,
            item.Discount, product.discountPercentage, product.DiscountPercentage,
            product.discount, product.Discount, 0
        ),
        dealEndDate: firstDefined(
            item.dealEndDate, item.DealEndDate, item.offerEndDate, item.OfferEndDate,
            product.dealEndDate, product.DealEndDate
        ),
        dealStartDate: firstDefined(
            item.dealStartDate, item.DealStartDate,
            product.dealStartDate, product.DealStartDate
        ),
        originalPrice: firstDefined(
            item.originalPrice, item.OriginalPrice, item.basePrice, item.BasePrice,
            item.price, item.Price, variant?.price, variant?.Price, 0
        )
    };

    const pricing = getHotDealPricing(normalized, normalized.originalPrice);
    return {
        ...normalized,
        price: pricing.basePrice,
        finalPrice: pricing.unitPrice,
        finalUnitPrice: pricing.unitPrice,
        discountedPrice: pricing.unitPrice,
        isHotDealActive: pricing.isActive,
        appliedDiscountPercentage: pricing.discountPercentage,
        hotDealSavingsPerUnit: pricing.savingsPerUnit
    };
}
