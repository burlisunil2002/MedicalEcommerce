import React from "react";
import VariantCard from "./VariantCard";

export default function VariantSection({
    variants = [],
    errors = {},
    addVariant,
    removeVariant,
    updateVariant,
    updateVariantImages,
    removeVariantImages,
    addSpecification,
    removeSpecification,
    updateSpecification
}) {
    // Preserve the original array index because ProductForm's errors use keys
    // such as price_0, model_1 and images_2.
    const activeVariants = variants
        .map((variant, originalIndex) => ({ variant, originalIndex }))
        .filter(({ variant }) => variant.status !== "Inactive");

    const hasVariantErrors = Object.keys(errors).some((key) =>
        /^(variants|variant_\d+|model_\d+|price_\d+|stock_\d+|images_\d+|specifications_\d+)$/i.test(key)
    );

    return (
        <section
            id="variant-section"
            className="mb-8 rounded-3xl bg-white p-5 shadow-lg sm:p-8"
            aria-labelledby="variants-heading"
        >
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 id="variants-heading" className="text-2xl font-bold text-gray-800">
                        Product Variants
                    </h2>
                    <p className="mt-1 text-gray-500">
                        Add as many models, sizes and prices as required. There is no variant-count limit.
                    </p>
                    <p className="mt-2 text-sm font-semibold text-blue-700">
                        {activeVariants.length} active variant{activeVariants.length === 1 ? "" : "s"}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={addVariant}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                    + Add Variant
                </button>
            </div>

            {errors.variants && (
                <div
                    id="variants"
                    role="alert"
                    tabIndex={-1}
                    className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
                >
                    <p className="font-semibold">Please check your product variants.</p>
                    <p className="mt-1">{errors.variants}</p>
                </div>
            )}

            {hasVariantErrors && !errors.variants && (
                <div
                    role="status"
                    className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                >
                    One or more variant fields need attention. Check the highlighted fields below.
                </div>
            )}

            <div className="space-y-6 sm:space-y-8">
                {activeVariants.map(({ variant, originalIndex }) => (
                    <div
                        key={variant.productVariantId || `variant-${originalIndex}`}
                        id={`variant-${originalIndex}`}
                        className="min-w-0 scroll-mt-24"
                        data-variant-index={originalIndex}
                    >
                        <VariantCard
                            variant={variant}
                            index={originalIndex}
                            errors={errors}
                            updateVariant={updateVariant}
                            updateVariantImages={updateVariantImages}
                            removeVariantImages={removeVariantImages}
                            removeVariant={removeVariant}
                            addSpecification={addSpecification}
                            removeSpecification={removeSpecification}
                            updateSpecification={updateSpecification}
                        />
                    </div>
                ))}
            </div>
        </section>
    );
}
