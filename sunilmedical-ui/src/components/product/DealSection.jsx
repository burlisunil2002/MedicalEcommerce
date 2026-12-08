import React from "react";

export default function DealSection({ product, handleChange, errors = {} }) {
    const isHotDeal = product?.isHotDeal === true || String(product?.isHotDeal).trim().toLowerCase() === "true";
    const discountValue = product?.discountPercentage ?? "";
    const hasDiscount = discountValue !== "" &&
        discountValue !== null &&
        discountValue !== undefined &&
        Number(discountValue) > 0;

    const inputBase =
        "w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition";
    const enabledInput =
        `${inputBase} bg-white text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100`;
    const disabledInput =
        `${inputBase} cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400`;
    const errorInput = " border-red-400 bg-red-50 focus:border-red-500 focus:ring-2 focus:ring-red-100";

    return (
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900">
                    Hot Deal Configuration
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                    Enable Hot Deal to offer a promotional discount for a limited period.
                </p>
            </div>

            <label
                htmlFor="isHotDeal"
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${isHotDeal
                        ? "border-blue-300 bg-blue-50"
                        : "border-slate-200 bg-slate-50 hover:border-slate-300"
                    }`}
            >
                <input
                    id="isHotDeal"
                    name="isHotDeal"
                    type="checkbox"
                    checked={isHotDeal}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.isHotDeal)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">
                        Enable Hot Deal
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                        I accept and confirm that this product will be displayed with the discount entered below until the selected end date.
                    </span>
                    {errors.isHotDeal && (
                        <span role="alert" className="mt-1 block text-xs text-red-600">
                            {errors.isHotDeal}
                        </span>
                    )}
                </span>
            </label>

            {!isHotDeal && hasDiscount && (
                <div
                    role="alert"
                    className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
                >
                    <strong>Hot Deal acceptance required.</strong>
                    <p className="mt-1">
                        You entered a discount, but Hot Deal is not enabled. Tick the acceptance checkbox to apply this discount, or remove the discount percentage.
                    </p>
                </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label
                        htmlFor="discountPercentage"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                        Discount Percentage
                        {isHotDeal && <span className="ml-1 text-red-500">*</span>}
                    </label>
                    <div className="relative">
                        <input
                            id="discountPercentage"
                            name="discountPercentage"
                            type="number"
                            min="0.01"
                            max="100"
                            step="0.01"
                            inputMode="decimal"
                            value={discountValue}
                            onChange={handleChange}
                            disabled={!isHotDeal}
                            required={isHotDeal}
                            placeholder={isHotDeal ? "Enter discount (e.g. 2)" : "Enable Hot Deal first"}
                            aria-invalid={Boolean(errors.discountPercentage)}
                            aria-describedby={errors.discountPercentage ? "discountPercentage-error" : "discountPercentage-help"}
                            className={`${isHotDeal ? enabledInput : disabledInput}${errors.discountPercentage ? errorInput : ""} pr-9`}
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-500">
                            %
                        </span>
                    </div>
                    {errors.discountPercentage ? (
                        <p id="discountPercentage-error" role="alert" className="mt-1.5 text-xs text-red-600">
                            {errors.discountPercentage}
                        </p>
                    ) : (
                        <p id="discountPercentage-help" className="mt-1.5 text-xs text-slate-500">
                            {isHotDeal ? "Enter a value greater than 0 and up to 100." : "This field is enabled only after Hot Deal acceptance."}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="dealEndDate"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                        Deal End Date
                        {isHotDeal && <span className="ml-1 text-red-500">*</span>}
                    </label>
                    <input
                        id="dealEndDate"
                        name="dealEndDate"
                        type="datetime-local"
                        value={product?.dealEndDate ?? ""}
                        onChange={handleChange}
                        disabled={!isHotDeal}
                        required={isHotDeal}
                        min={isHotDeal ? new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : undefined}
                        aria-invalid={Boolean(errors.dealEndDate)}
                        aria-describedby={errors.dealEndDate ? "dealEndDate-error" : "dealEndDate-help"}
                        className={`${isHotDeal ? enabledInput : disabledInput}${errors.dealEndDate ? errorInput : ""}`}
                    />
                    {errors.dealEndDate ? (
                        <p id="dealEndDate-error" role="alert" className="mt-1.5 text-xs text-red-600">
                            {errors.dealEndDate}
                        </p>
                    ) : (
                        <p id="dealEndDate-help" className="mt-1.5 text-xs text-slate-500">
                            {isHotDeal ? "Select when this promotional offer should end." : "This field is enabled only after Hot Deal acceptance."}
                        </p>
                    )}
                </div>
            </div>

            {isHotDeal && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
                    Hot Deal is enabled. The discount will be applicable only when a valid discount percentage and future end date are provided.
                </div>
            )}
        </section>
    );
}
