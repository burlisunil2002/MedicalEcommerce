/**
 * Shared Hot Deal eligibility and price calculation.
 * A discount is valid only when the seller explicitly accepted the deal,
 * the percentage is valid, and the deal end date is present and in the future.
 */
export function getHotDealPricing(product, basePrice = 0, now = Date.now()) {
    const accepted =
        (product?.isHotDeal ?? product?.IsHotDeal) === true;

    const rawDiscount =
        product?.discountPercentage ??
        product?.DiscountPercentage ??
        product?.discount ??
        0;

    const percentage = Number(rawDiscount);
    const validPercentage =
        Number.isFinite(percentage) &&
        percentage > 0 &&
        percentage <= 100;

    const rawEndDate =
        product?.dealEndDate ??
        product?.DealEndDate ??
        product?.offerEndDate ??
        product?.OfferEndDate ??
        product?.discountEndDate ??
        product?.DiscountEndDate;

    const endTime = rawEndDate ? new Date(rawEndDate).getTime() : NaN;
    const validEndDate =
        Number.isFinite(endTime) &&
        endTime >= now;

    const rawStartDate =
        product?.dealStartDate ??
        product?.DealStartDate ??
        product?.offerStartDate ??
        product?.OfferStartDate ??
        product?.discountStartDate ??
        product?.DiscountStartDate;

    const startTime = rawStartDate ? new Date(rawStartDate).getTime() : null;
    const validStartDate =
        startTime === null ||
        (Number.isFinite(startTime) && startTime <= now);

    const isActive =
        accepted &&
        validPercentage &&
        validEndDate &&
        validStartDate;

    const price = Number(basePrice);
    const safePrice = Number.isFinite(price) && price >= 0 ? price : 0;
    const discount = isActive ? percentage : 0;
    const finalPrice = isActive
        ? Math.round((safePrice * (1 - discount / 100) + Number.EPSILON) * 100) / 100
        : safePrice;

    return {
        accepted,
        isActive,
        discount,
        price: safePrice,
        finalPrice,
        savings: Math.max(0, safePrice - finalPrice),
        endTime: Number.isFinite(endTime) ? endTime : null,
    };
}
