import React from "react";

export default function BasicInfoSection({
    product,
    handleChange,
    errors
}) {

    const inputClass = (field) =>
        `
        w-full
        rounded-xl
        border
        px-4
        py-3
        outline-none
        transition-all
        duration-200
        bg-white

        ${errors[field]
            ? "border-red-500 ring-2 ring-red-200"
            : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        }
    `;

    return (

        <div
            className="
            bg-white
            rounded-3xl
            shadow-lg
            p-8
            mb-8
        "
        >

            {/* Heading */}

            <div className="mb-8">

                <h2
                    className="
                    text-lg sm:text-xl lg:text-2xl
                    font-bold
                    text-gray-800
                "
                >
                    Product Information
                </h2>

                <p
                    className="
                    text-gray-500
                    mt-1
                "
                >
                    Enter the basic information about your product.
                </p>

            </div>

            <div
                className="
                grid
                grid-cols-1
                md:grid-cols-2
                gap-4 sm:gap-5 lg:gap-6
            "
            >

                {/* Product Name */}

                <div>

                    <label
                        htmlFor="name"
                        className="
                        block
                        mb-2
                        font-semibold
                        text-gray-700
                        "
                    >
                        Product/Item Name
                        <span className="text-red-500 ml-1">*</span>
                    </label>

                    <input
                        type="text"
                        id="name"
                        name="name"
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? "name-error" : undefined}
                        value={product.name}
                        onChange={handleChange}
                        placeholder="Enter Product Name"
                        className={inputClass("name")}
                    />

                    {errors.name && (

                        <p
                            id="name-error"
                            role="alert"
                            className="
                            mt-2
                            text-sm
                            text-red-600
                        "
                        >
                            {errors.name}
                        </p>

                    )}

                </div>

                {/* Brand */}

                <div>

                    <label
                        htmlFor="brand"
                        className="
                        block
                        mb-2
                        font-semibold
                        text-gray-700
                    "
                    >
                        Brand
                        <span className="text-red-500 ml-1">*</span>
                    </label>

                    <input
                        type="text"
                        id="brand"
                        name="brand"
                        aria-invalid={Boolean(errors.brand)}
                        aria-describedby={errors.brand ? "brand-error" : undefined}
                        value={product.brand}
                        onChange={handleChange}
                        placeholder="Enter Brand"
                        className={inputClass("brand")}
                    />

                    {errors.brand && (

                        <p id="brand-error" role="alert"
                            className="
                            mt-2
                            text-sm
                            text-red-600
                        "
                        >
                            {errors.brand}
                        </p>

                    )}

                </div>

                {/* Category */}

                <div>
                    <label
                        htmlFor="category"
                        className="
            block
            mb-2
            text-sm
            font-semibold
            text-gray-700
        "
                    >
                        Category
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <div className="relative">
                        <select
                            id="category"
                            name="category"
                            aria-invalid={Boolean(errors.category)}
                            aria-describedby={errors.category ? "category-error" : undefined}
                            value={product.category || ""}
                            onChange={handleChange}
                            className={`
                ${inputClass("category")}
                w-full
                appearance-none
                cursor-pointer
                bg-white
                pr-11
            `}
                        >

                                <option value="">Select Main Category</option>

                                <option value="Medical Consumables & Disposables">Medical Consumables & Disposables</option>

                                <option value="Medical Equipment & Devices">Medical Equipment & Devices</option>

                                <option value="Surgical Instruments & Supplies">Surgical Instruments & Supplies</option>

                                <option value="Operation Theatre Equipment & Supplies">Operation Theatre Equipment & Supplies</option>

                                <option value="Diagnostic & Monitoring Equipment">Diagnostic & Monitoring Equipment</option>

                                <option value="Laboratory & Pathology Products">Laboratory & Pathology Products</option>

                                <option value="Medical Imaging & Radiology Equipment">Medical Imaging & Radiology Equipment</option>

                                <option value="ICU & Critical Care Equipment">ICU & Critical Care Equipment</option>

                                <option value="Respiratory Care & Oxygen Therapy">Respiratory Care & Oxygen Therapy</option>

                                <option value="Hospital Equipment & Furniture">Hospital Equipment & Furniture</option>

                                <option value="Patient Care & Monitoring">Patient Care & Monitoring</option>

                                <option value="Emergency & First Aid Equipment">Emergency & First Aid Equipment</option>

                                <option value="Dental Products & Equipment">Dental Products & Equipment</option>

                                <option value="Orthopaedic & Rehabilitation Products">Orthopaedic & Rehabilitation Products</option>

                                <option value="Physiotherapy & Rehabilitation Equipment">Physiotherapy & Rehabilitation Equipment</option>

                                <option value="Medical Implants & Prosthetics">Medical Implants & Prosthetics</option>

                                <option value="Cardiology & Cardiac Care Products">Cardiology & Cardiac Care Products</option>

                                <option value="Ophthalmology & Eye Care Products">Ophthalmology & Eye Care Products</option>

                                <option value="ENT & Audiology Products">ENT & Audiology Products</option>

                                <option value="Gynaecology & Obstetrics Products">Gynaecology & Obstetrics Products</option>

                                <option value="Urology & Nephrology Products">Urology & Nephrology Products</option>

                                <option value="Oncology & Cancer Care Products">Oncology & Cancer Care Products</option>

                                <option value="Assistive Devices & Disability Aids">Assistive Devices & Disability Aids</option>

                                <option value="Infection Control & Sterilization Products">Infection Control & Sterilization Products</option>

                                <option value="Healthcare Safety & PPE">Healthcare Safety & PPE</option>

                                <option value="Medical Textiles & Hospital Linen">Medical Textiles & Hospital Linen</option>

                                <option value="Pharmaceuticals & Healthcare Products">Pharmaceuticals & Healthcare Products</option>

                                <option value="Medical Chemicals & Reagents">Medical Chemicals & Reagents</option>

                                <option value="Home Healthcare & Elderly Care Products">Home Healthcare & Elderly Care Products</option>

                                <option value="Veterinary Medical Products & Equipment">Veterinary Medical Products & Equipment</option>

                                <option value="Medical Gas Pipeline Systems">Medical Gas Pipeline Systems</option>

                                <option value="Healthcare IT & Medical Software">Healthcare IT & Medical Software</option>

                                <option value="Medical Accessories & Spare Parts">Medical Accessories & Spare Parts</option>

                            </select>


                        {/* Dropdown Arrow */}
                        <div
                            className="
                pointer-events-none
                absolute
                right-3
                top-1/2
                -translate-y-1/2
                text-gray-400
            "
                        >
                            <svg
                                className="h-5 w-5"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                            >
                                <path
                                    fillRule="evenodd"
                                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                                    clipRule="evenodd"
                                />
                            </svg>
                        </div>
                    </div>

                    {errors.category && (
                        <p id="category-error" role="alert" className="mt-2 text-sm font-medium text-red-600">
                            {errors.category}
                        </p>
                    )}
                </div>

                {/* Price Type */}

                <div>

                    <label
                        htmlFor="priceType"
                        className="
                        block
                        mb-2
                        font-semibold
                        text-gray-700
                    "
                    >
                        Price Type
                        <span className="text-red-500 ml-1">*</span>
                    </label>

                    <select
                        id="priceType"
                        name="priceType"
                        aria-invalid={Boolean(errors.priceType)}
                        aria-describedby={errors.priceType ? "priceType-error" : undefined}
                        value={product.priceType}
                        onChange={handleChange}
                        className={inputClass("priceType")}
                    >

                        <option value="Normal">
                            Normal
                        </option>

                        <option value="Ask For Price">
                            Ask For Price
                        </option>

                    </select>

                    {errors.priceType && (

                        <p id="priceType-error" role="alert"
                            className="
                            mt-2
                            text-sm
                            text-red-600
                        "
                        >
                            {errors.priceType}
                        </p>

                    )}

                </div>

            </div>

            {/* Description */}

            <div className="mt-6">

                <label
                    htmlFor="description"
                    className="
                    block
                    mb-2
                    font-semibold
                    text-gray-700
                "
                >
                    Description
                    <span className="text-red-500 ml-1">*</span>
                </label>

                <textarea
                    rows={6}
                    id="description"
                    name="description"
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? "description-error" : undefined}
                    value={product.description}
                    onChange={handleChange}
                    placeholder="Enter Product Description..."
                    className={inputClass("description")}
                />

                {errors.description && (

                    <p id="description-error" role="alert"
                        className="
                        mt-2
                        text-sm
                        text-red-600
                    "
                    >
                        {errors.description}
                    </p>

                )}

            </div>

        </div>

    );

}