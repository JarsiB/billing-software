import React, { useState, useRef, useLayoutEffect, useEffect } from "react";
import { flushSync } from "react-dom";

import "../App.css";

const INVOICE_BACKGROUND_URL =
  "https://i.pinimg.com/originals/07/90/07/079007ab6735045b2fe7f1570aa3b74b.png";

let invoiceBackgroundPromise = null;

const preloadInvoiceBackground = () => {
  if (!invoiceBackgroundPromise) {
    invoiceBackgroundPromise = new Promise((resolve) => {
      const image = new Image();

      image.onload = () => resolve(true);

      image.onerror = () => {
        invoiceBackgroundPromise = null;
        resolve(false);
      };

      image.src = INVOICE_BACKGROUND_URL;
    });
  }

  return invoiceBackgroundPromise;
};

const Invoice = () => {
  const [invoice, setInvoice] = useState({
    invoiceNo: "675",
    invoiceDate: "2026-11-18",
    orderRef: "Direct",
    orderDate: "2026-11-18",
    boxes: "",
    weight: "337.5 Kgs",
    transport: "Direct delivery",
    vehicle: "NA",
    ewayBill: "NA",
    destination: "Coimbatore",
    deliveryNote: "-",
    paymentTerms: "Advance",
  });

  const formatDate = (date) => {
    if (!date) return "";

    const [year, month, day] = date.split("-");

    if (!year || !month || !day) return date;

    return `${day}-${month}-${year}`;
  };

  const [buyer, setBuyer] = useState({
    name: "AQUASUB ENGINEERING UNIT (IV)",
    address:
      "S.F.NO : 420,\nJ.N Palayam, Nehru Colony, Vadamadurai,\nCoimbatore - 641017.\nTamilnadu.",
    phone: "0422 - 2461926",
    email: "accts@aquagroup.in",
    gstin: "33AADFA8028P1Z9",
    state: "Tamil Nadu",
    stateCode: "33",
  });

  // SELLER DETAILS
  const [seller, setSeller] = useState({
    name: "MAGHA GANAPATHY PIPE TRADERS",
    address: "9/21, Dr. Nanjappa Road, Opp. Church, Coimbatore – 641 018.",
    email: "keshrishi415@gmail.com",
    phone: "98422 15252",
    state: "Tamil Nadu",
    stateCode: "33",
    gstin: "33AYUPR9787R1ZP",
  });

  const [sellerDraft, setSellerDraft] = useState({ ...seller });
  const [isSellerEditing, setIsSellerEditing] = useState(false);

  // PRODUCTS
  const [items, setItems] = useState([
    {
      id: 1,
      name: "Rubber Cushion Compound",
      itemCode: "CHC750001584WM00",
      hsn: "40029920",
      uom: "KGS",
      qty: 337.5,
      rate: 230,
      gstRate: "",
      pieces: "225",
      poNo: "2627U05PR00149",
    },
  ]);

  const nextItemIdRef = useRef(2);

  const [gstType, setGstType] = useState("intra");
  const [discount, setDiscount] = useState(0);

  // Default GST rates
  const [gstRates, setGstRates] = useState([]);

  // New GST rate input
  const [newGstRate, setNewGstRate] = useState("");

  // UPDATE INVOICE
  const updateInvoice = (field, value) => {
    setInvoice((prev) => ({ ...prev, [field]: value }));
  };

  // UPDATE BUYER
  const updateBuyer = (field, value) => {
    setBuyer((prev) => ({ ...prev, [field]: value }));
  };

  // SELLER EDIT
  const startSellerEdit = () => {
    setSellerDraft({ ...seller });
    setIsSellerEditing(true);
  };

  const cancelSellerEdit = () => {
    setSellerDraft({ ...seller });
    setIsSellerEditing(false);
  };

  const saveSellerEdit = () => {
    setSeller({ ...sellerDraft });
    setIsSellerEditing(false);
  };

  const updateSellerDraft = (field, value) => {
    setSellerDraft((prev) => ({ ...prev, [field]: value }));
  };

  // UPDATE PRODUCT
  const updateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        let updatedValue = value;

        if (field === "rate") {
          updatedValue = Math.max(0, Number(value) || 0);
        }

        if (field === "gstRate") {
          updatedValue = value === "" ? "" : Number(value);
        }
        return {
          ...item,
          [field]: updatedValue,
        };
      }),
    );
  };

  // ADD CUSTOM GST RATE
  const addGstRate = () => {
    const rate = Number(newGstRate);

    if (newGstRate === "" || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      alert("Please enter a valid GST rate between 0 and 100.");
      return;
    }

    if (gstRates.some((existingRate) => existingRate === rate)) {
      alert(`${rate}% GST rate already exists.`);
      return;
    }

    setGstRates((prev) => [...prev, rate].sort((a, b) => a - b));
    setNewGstRate("");
  };
  // CHECK FILLED PRODUCT
  const isProductFilled = (item) => {
    return (
      String(item.name || "").trim() !== "" ||
      String(item.itemCode || "").trim() !== "" ||
      String(item.hsn || "").trim() !== "" ||
      String(item.pieces || "").trim() !== "" ||
      String(item.poNo || "").trim() !== ""
    );
  };

  // ADD PRODUCT
  const addItem = () => {
    const id = nextItemIdRef.current++;

    setItems((prev) => [
      ...prev,
      {
        id,
        name: "",
        itemCode: "",
        hsn: "",
        uom: "PCS",
        qty: 1,
        rate: 0,
        gstRate: "",
        pieces: "",
        poNo: "",
      },
    ]);
  };

  // REMOVE PRODUCT
  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // MONEY FORMAT
  const money = (amount) =>
    Number(amount).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // FILLED PRODUCTS
  const filledItems = items.filter(isProductFilled);

  const hasValidProducts = filledItems.length > 0;

  // ==========================================================
  // PRODUCT-WISE GST CALCULATION
  // ==========================================================

  // Total product amount before tax
  const subtotal = filledItems.reduce(
    (total, item) => total + item.qty * item.rate,
    0,
  );

  // Discount
  const discountAmount = Math.min(subtotal, Math.max(0, Number(discount) || 0));

  // Taxable amount
  const taxableAmount = subtotal - discountAmount;

  // Distribute discount proportionally across products
  const getItemTaxableAmount = (item) => {
    const itemAmount = item.qty * item.rate;

    const itemDiscount =
      subtotal > 0 ? discountAmount * (itemAmount / subtotal) : 0;

    return Math.max(0, itemAmount - itemDiscount);
  };

  // PRODUCT-WISE CGST
  // ==========================================================
  // GST RATE-WISE SUMMARY (5% AND 18%)
  // ==========================================================

  // const gstRates = [5, 18];

  // Calculate GST separately for each rate
  // GST SUMMARY - SHOW ONLY SELECTED PRODUCT GST RATES

  const selectedGstRates = [
    ...new Set(
      filledItems
        .filter(
          (item) =>
            item.gstRate !== "" &&
            item.gstRate !== null &&
            item.gstRate !== undefined,
        )
        .map((item) => Number(item.gstRate)),
    ),
  ]
    .filter((rate) => Number.isFinite(rate) && rate > 0 && rate <= 100)
    .sort((a, b) => a - b);

  const gstBreakdown = selectedGstRates.map((rate) => {
    const rateItems = filledItems.filter(
      (item) => Number(item.gstRate) === rate,
    );

    const rateTaxable = rateItems.reduce(
      (sum, item) => sum + getItemTaxableAmount(item),
      0,
    );

    const rateGST = rateTaxable * (rate / 100);

    const rateCGST = gstType === "intra" ? rateGST / 2 : 0;
    const rateSGST = gstType === "intra" ? rateGST / 2 : 0;
    const rateIGST = gstType === "inter" ? rateGST : 0;

    return {
      rate,
      taxable: rateTaxable,
      cgst: rateCGST,
      sgst: rateSGST,
      igst: rateIGST,
      totalGST: rateGST,
    };
  });
  // Overall GST
  const cgst = gstBreakdown.reduce((sum, row) => sum + row.cgst, 0);

  const sgst = gstBreakdown.reduce((sum, row) => sum + row.sgst, 0);

  const igst = gstBreakdown.reduce((sum, row) => sum + row.igst, 0);

  const totalGST = gstBreakdown.reduce((sum, row) => sum + row.totalGST, 0);

  // FINAL TOTAL
  const totalBeforeRound = taxableAmount + totalGST;

  const total = Math.round(totalBeforeRound);

  const roundOff = total - totalBeforeRound;

  // const totalBeforeRound = taxableAmount + totalGST;

  // const total = Math.round(totalBeforeRound);

  // const roundOff = total - totalBeforeRound;

  // NUMBER TO WORDS
  const numberToWords = (number) => {
    const ones = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ];

    const tens = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];

    const convert = (num) => {
      if (num === 0) return "";

      if (num < 20) return ones[num];

      if (num < 100) {
        return (
          tens[Math.floor(num / 10)] + (num % 10 ? " " + ones[num % 10] : "")
        );
      }

      if (num < 1000) {
        return (
          ones[Math.floor(num / 100)] +
          " Hundred" +
          (num % 100 ? " " + convert(num % 100) : "")
        );
      }

      if (num < 100000) {
        return (
          convert(Math.floor(num / 1000)) +
          " Thousand" +
          (num % 1000 ? " " + convert(num % 1000) : "")
        );
      }

      if (num < 10000000) {
        return (
          convert(Math.floor(num / 100000)) +
          " Lakh" +
          (num % 100000 ? " " + convert(num % 100000) : "")
        );
      }

      return (
        convert(Math.floor(num / 10000000)) +
        " Crore" +
        (num % 10000000 ? " " + convert(num % 10000000) : "")
      );
    };

    return number === 0 ? "Zero" : convert(number);
  };

  // PRELOAD BACKGROUND
  useEffect(() => {
    preloadInvoiceBackground();
  }, []);

  // PRINT MODE
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    const enterPrintMode = () => {
      flushSync(() => setIsPrinting(true));
    };

    const leavePrintMode = () => {
      flushSync(() => setIsPrinting(false));
    };

    const handlePrintMedia = (event) => {
      if (event.matches) enterPrintMode();
      else leavePrintMode();
    };

    window.addEventListener("beforeprint", enterPrintMode);
    window.addEventListener("afterprint", leavePrintMode);

    const printMedia = window.matchMedia ? window.matchMedia("print") : null;

    if (printMedia) {
      if (printMedia.addEventListener) {
        printMedia.addEventListener("change", handlePrintMedia);
      } else if (printMedia.addListener) {
        printMedia.addListener(handlePrintMedia);
      }
    }

    return () => {
      window.removeEventListener("beforeprint", enterPrintMode);
      window.removeEventListener("afterprint", leavePrintMode);

      if (printMedia) {
        if (printMedia.removeEventListener) {
          printMedia.removeEventListener("change", handlePrintMedia);
        } else if (printMedia.removeListener) {
          printMedia.removeListener(handlePrintMedia);
        }
      }
    };
  }, []);

  // PRINT INVOICE
  const printInvoice = () => {
    if (!hasValidProducts) return;

    preloadInvoiceBackground().then(() => {
      window.print();
    });
  };

  // ==========================================================
  // AUTOMATIC A4 PAGINATION
  // ==========================================================

  const MM_TO_PX = 96 / 25.4;
  const PAGE_HEIGHT_PX = 297 * MM_TO_PX;
  const PAGE_PADDING_PX = 8 * MM_TO_PX;
  const MIN_PRODUCT_ROW_PX = 58;
  const LAYOUT_SAFETY_PX = 6;

  const FALLBACK_LAYOUT = {
    contentHeight: PAGE_HEIGHT_PX - 2 * PAGE_PADDING_PX - 4,
    sellerHeader: 79,
    invoiceHeading: 23,
    invoiceMeta: 29,
    buyerSection: 201,
    tableHeader: 35,
    footer: 260,
  };

  const invoiceRootRef = useRef(null);
  const [measuredLayout, setMeasuredLayout] = useState(null);

  useLayoutEffect(() => {
    const root = invoiceRootRef.current;

    if (!root) return undefined;

    const measure = () => {
      const heightOf = (selector) => {
        const element = root.querySelector(selector);

        return element ? element.getBoundingClientRect().height : 0;
      };

      const contentHeight = heightOf(".invoice-content") - 2;
      const sellerHeader = heightOf(".seller-header");
      const buyerSection = heightOf(".buyer-section");
      const footer = heightOf(".page-footer");

      if (!contentHeight || !sellerHeader || !buyerSection || !footer) {
        return;
      }

      const next = {
        contentHeight,
        sellerHeader,
        invoiceHeading: heightOf(".invoice-heading"),
        invoiceMeta: heightOf(".invoice-meta"),
        buyerSection,
        tableHeader: heightOf(".product-table thead"),
        footer,
      };

      setMeasuredLayout((prev) => {
        const unchanged =
          prev &&
          Object.keys(next).every(
            (key) => Math.abs((prev[key] || 0) - next[key]) < 0.5,
          );

        return unchanged ? prev : next;
      });
    };

    measure();

    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  });

  const layout = measuredLayout || FALLBACK_LAYOUT;

  const headerWithBuyer =
    layout.sellerHeader +
    layout.invoiceHeading +
    layout.invoiceMeta +
    layout.buyerSection +
    layout.tableHeader;

  const headerWithoutBuyer = headerWithBuyer - layout.buyerSection;

  const rowCapacity = (headerHeight, withFooter) => {
    const available =
      layout.contentHeight -
      headerHeight -
      (withFooter ? layout.footer : 0) -
      LAYOUT_SAFETY_PX;

    return Math.max(1, Math.floor(available / MIN_PRODUCT_ROW_PX));
  };

  const singlePageCapacity = rowCapacity(headerWithBuyer, true);
  const firstPageCapacity = rowCapacity(headerWithBuyer, false);
  const continuedPageCapacity = rowCapacity(headerWithoutBuyer, false);
  const lastPageCapacity = rowCapacity(headerWithoutBuyer, true);

  const buildPages = (sourceItems) => {
    if (sourceItems.length === 0) return [];

    if (sourceItems.length <= singlePageCapacity) {
      return [sourceItems];
    }

    let pageCount = 2;

    let capacitySum = firstPageCapacity + lastPageCapacity;

    while (sourceItems.length > capacitySum) {
      pageCount += 1;
      capacitySum += continuedPageCapacity;

      if (pageCount > 100) break;
    }

    const capacities = [
      firstPageCapacity,
      ...Array(pageCount - 2).fill(continuedPageCapacity),
      lastPageCapacity,
    ];

    const totalCapacity = capacities.reduce((sum, cap) => sum + cap, 0);

    const counts = capacities.map((cap) =>
      Math.max(1, Math.round((sourceItems.length * cap) / totalCapacity)),
    );

    let difference =
      sourceItems.length - counts.reduce((sum, count) => sum + count, 0);

    while (difference !== 0) {
      let adjusted = false;

      for (let i = 0; i < counts.length && difference !== 0; i += 1) {
        if (difference > 0 && counts[i] < capacities[i]) {
          counts[i] += 1;
          difference -= 1;
          adjusted = true;
        } else if (difference < 0 && counts[i] > 1) {
          counts[i] -= 1;
          difference += 1;
          adjusted = true;
        }
      }

      if (!adjusted) break;
    }

    const result = [];
    let cursor = 0;

    counts.forEach((count) => {
      result.push(sourceItems.slice(cursor, cursor + count));
      cursor += count;
    });

    if (cursor < sourceItems.length) {
      result.push(sourceItems.slice(cursor));
    }

    return result;
  };

  // PRINT PAGINATION
  const printableItems = isPrinting ? filledItems : items;

  const pages = buildPages(printableItems);

  const footerItems = isPrinting ? filledItems : items;

  const lastProduct = footerItems[footerItems.length - 1] || null;

  const lastProductPageIndex = lastProduct
    ? pages.findIndex((pageItems) =>
        pageItems.some((item) => item.id === lastProduct.id),
      )
    : -1;

  const lastPrintablePageIndex = lastProductPageIndex;

  const displayAmount = (value) => {
    return Number(value) === 0 ? "-" : money(value);
  };

  const showSellerEditor = isSellerEditing && !isPrinting;

  return (
    <div className="billing-app" ref={invoiceRootRef}>
      {/* TOOLBAR */}

      <div className="toolbar no-print">
        <div>
          <h2>GST Billing Software</h2>
          <p>Create and manage your tax invoices</p>
        </div>

        {/* GST SETTINGS */}

        {/* <div className="gst-settings no-print">
          <div className="gst-setting-group">
            <label>GST Type</label>

            <select
              value={gstType}
              onChange={(e) => setGstType(e.target.value)}
            >
              <option value="intra">CGST + SGST</option>
              <option value="inter">IGST</option>
            </select>
          </div>
        </div> */}
        <div className="gst-rate-adder no-print">
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            placeholder="GST %"
            value={newGstRate}
            onChange={(e) => setNewGstRate(e.target.value)}
          />

          <button type="button" onClick={addGstRate}>
            + Add GST
          </button>
        </div>

        <div className="toolbar-actions">
          <button className="add-btn" onClick={addItem}>
            + Add Product
          </button>

          <button
            className="print-btn"
            onClick={printInvoice}
            disabled={!hasValidProducts}
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* INVOICE PAGES */}

      {pages.map((pageItems, pageIndex) => {
        const isLastPage = pageIndex === lastPrintablePageIndex;

        const hasFilledProduct = pageItems.some(isProductFilled);

        const isEmptyPrintPage =
          !hasFilledProduct && pageIndex !== lastPrintablePageIndex;

        return (
          <div
            className={`invoice-paper ${isLastPage ? "print-last-page" : ""} ${
              isEmptyPrintPage ? "empty-print-page" : ""
            } ${!hasValidProducts ? "no-products-print" : ""}`}
            key={pageIndex}
          >
            <div className="invoice-background" aria-hidden="true">
              <img src={INVOICE_BACKGROUND_URL} alt="" />
            </div>

            <div className="invoice-content">
              {/* MAIN SECTION */}

              <div className="page-main">
                {/* SELLER HEADER */}

                <div className="seller-header">
                  {showSellerEditor ? (
                    <div className="seller-edit-form">
                      <input
                        aria-label="Seller name"
                        className="seller-name-input"
                        value={sellerDraft.name}
                        onChange={(e) =>
                          updateSellerDraft("name", e.target.value)
                        }
                      />

                      <input
                        aria-label="Seller address"
                        className="seller-address-input"
                        value={sellerDraft.address}
                        onChange={(e) =>
                          updateSellerDraft("address", e.target.value)
                        }
                      />

                      <div className="seller-contact-inputs">
                        <input
                          aria-label="Seller email"
                          value={sellerDraft.email}
                          onChange={(e) =>
                            updateSellerDraft("email", e.target.value)
                          }
                        />

                        <span>|</span>

                        <input
                          aria-label="Seller phone"
                          value={sellerDraft.phone}
                          onChange={(e) =>
                            updateSellerDraft("phone", e.target.value)
                          }
                        />
                      </div>

                      <div className="seller-state-inputs">
                        <input
                          aria-label="Seller state"
                          value={sellerDraft.state}
                          onChange={(e) =>
                            updateSellerDraft("state", e.target.value)
                          }
                        />

                        <input
                          aria-label="Seller state code"
                          value={sellerDraft.stateCode}
                          onChange={(e) =>
                            updateSellerDraft("stateCode", e.target.value)
                          }
                        />
                      </div>

                      <input
                        aria-label="Seller GSTIN"
                        value={sellerDraft.gstin}
                        onChange={(e) =>
                          updateSellerDraft("gstin", e.target.value)
                        }
                      />
                    </div>
                  ) : (
                    <>
                      <h2>{seller.name}</h2>

                      <p>{seller.address}</p>

                      <p>
                        E-mail: {seller.email} | Ph: {seller.phone}
                      </p>

                      <p>
                        State: {seller.state}, State Code: {seller.stateCode}
                      </p>

                      <strong>GSTIN : {seller.gstin}</strong>
                    </>
                  )}

                  <div className="seller-actions no-print">
                    {showSellerEditor ? (
                      <>
                        <button
                          type="button"
                          className="seller-edit-btn"
                          onClick={saveSellerEdit}
                        >
                          Save
                        </button>

                        <button
                          type="button"
                          className="seller-edit-btn secondary"
                          onClick={cancelSellerEdit}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="seller-edit-btn"
                        onClick={startSellerEdit}
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                {/* INVOICE HEADING */}

                <div className="invoice-heading">
                  TAX INVOICE
                  {pageIndex > 0 && " - CONTINUED"}
                </div>

                {/* INVOICE META */}

                <div className="invoice-meta">
                  <div className="meta-row">
                    <label>Invoice No.</label>

                    <input
                      value={invoice.invoiceNo}
                      onChange={(e) =>
                        updateInvoice("invoiceNo", e.target.value)
                      }
                    />
                  </div>

                  <div className="meta-row">
                    <label>Invoice Date</label>

                    <input
                      type="text"
                      value={formatDate(invoice.invoiceDate)}
                      placeholder="DD-MM-YYYY"
                      readOnly
                      onClick={() =>
                        document
                          .querySelector(".hidden-date-picker")
                          ?.showPicker()
                      }
                    />

                    <input
                      type="date"
                      className="hidden-date-picker"
                      value={invoice.invoiceDate}
                      onChange={(e) =>
                        updateInvoice("invoiceDate", e.target.value)
                      }
                    />
                  </div>
                </div>

                {/* BUYER DETAILS - FIRST PAGE */}

                {pageIndex === 0 && (
                  <div className="buyer-section">
                    <div className="buyer-left">
                      <strong>Buyer details:</strong>

                      <input
                        className="buyer-name"
                        value={buyer.name}
                        onChange={(e) => updateBuyer("name", e.target.value)}
                      />

                      <textarea
                        className="buyer-address"
                        value={buyer.address}
                        onChange={(e) => updateBuyer("address", e.target.value)}
                      />

                      <div className="buyer-address-print">{buyer.address}</div>

                      <div className="buyer-contact">
                        <div>
                          <span>Phone</span>

                          <input
                            value={buyer.phone}
                            onChange={(e) =>
                              updateBuyer("phone", e.target.value)
                            }
                          />
                        </div>

                        <div>
                          <span>E-mail</span>

                          <input
                            value={buyer.email}
                            onChange={(e) =>
                              updateBuyer("email", e.target.value)
                            }
                          />
                        </div>

                        <div>
                          <span>GSTIN/UIN</span>

                          <input
                            value={buyer.gstin}
                            onChange={(e) =>
                              updateBuyer("gstin", e.target.value)
                            }
                          />
                        </div>

                        <div>
                          <span>State</span>

                          <input
                            value={buyer.state}
                            onChange={(e) =>
                              updateBuyer("state", e.target.value)
                            }
                          />
                        </div>

                        <div>
                          <span>State Code</span>

                          <input
                            value={buyer.stateCode}
                            onChange={(e) =>
                              updateBuyer("stateCode", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* ORDER DETAILS */}

                    <div className="order-details">
                      {[
                        ["Buyer Order ref.", "orderRef"],
                        ["Order date", "orderDate"],
                        ["No of boxes", "boxes"],
                        ["Total Weight", "weight"],
                        ["Transport Mode", "transport"],
                        ["Vehicle Number", "vehicle"],
                        ["E-Way Bill No.", "ewayBill"],
                        ["Destination", "destination"],
                        ["Delivery Note ref.", "deliveryNote"],
                        ["Terms of Payment", "paymentTerms"],
                      ].map(([label, field]) => (
                        <div className="order-row" key={field}>
                          <label>{label}</label>

                          {field === "orderDate" ? (
                            <>
                              <input
                                type="text"
                                value={formatDate(invoice.orderDate)}
                                placeholder="DD-MM-YYYY"
                                readOnly
                                onClick={(e) =>
                                  e.currentTarget.nextElementSibling?.showPicker()
                                }
                              />

                              <input
                                type="date"
                                className="hidden-date-picker"
                                value={invoice.orderDate}
                                onChange={(e) =>
                                  updateInvoice("orderDate", e.target.value)
                                }
                              />
                            </>
                          ) : (
                            <input
                              type="text"
                              value={invoice[field]}
                              onChange={(e) =>
                                updateInvoice(field, e.target.value)
                              }
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* PRODUCT TABLE */}

                <div className="table-scroll">
                  <table className="product-table">
                    <thead>
                      <tr>
                        <th>Sl. No</th>
                        <th>Description of Goods</th>
                        <th>HSN / SAC</th>
                        <th>UOM</th>
                        <th>QTY</th>
                        <th>Rate / Unit</th>
                        <th>Total Amount</th>
                        <th>GST %</th>
                        <th className="no-print">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {pageItems.map((item) => {
                        const actualIndex = items.findIndex(
                          (product) => product.id === item.id,
                        );

                        const filledIndex = filledItems.findIndex(
                          (product) => product.id === item.id,
                        );

                        const isEmpty = !isProductFilled(item);

                        return (
                          <tr
                            key={item.id}
                            className={isEmpty ? "empty-product-row" : ""}
                          >
                            <td className="center">
                              {isEmpty ? actualIndex + 1 : filledIndex + 1}
                            </td>

                            <td className="description-cell">
                              <input
                                className="product-name"
                                placeholder="Product name"
                                value={item.name}
                                onChange={(e) =>
                                  updateItem(item.id, "name", e.target.value)
                                }
                              />

                              <input
                                placeholder="Item Code"
                                value={item.itemCode}
                                onChange={(e) =>
                                  updateItem(
                                    item.id,
                                    "itemCode",
                                    e.target.value,
                                  )
                                }
                              />

                              <input
                                placeholder="No of pieces"
                                value={item.pieces}
                                onChange={(e) =>
                                  updateItem(item.id, "pieces", e.target.value)
                                }
                              />

                              <input
                                placeholder="PO Number"
                                value={item.poNo}
                                onChange={(e) =>
                                  updateItem(item.id, "poNo", e.target.value)
                                }
                              />
                            </td>

                            <td>
                              <input
                                value={item.hsn}
                                onChange={(e) =>
                                  updateItem(item.id, "hsn", e.target.value)
                                }
                              />
                            </td>

                            <td>
                              <input
                                value={item.uom}
                                onChange={(e) =>
                                  updateItem(item.id, "uom", e.target.value)
                                }
                              />
                            </td>

                            <td>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={item.qty}
                                onChange={(e) => {
                                  const value = e.target.value;

                                  if (/^\d*\.?\d*$/.test(value)) {
                                    updateItem(item.id, "qty", value);
                                  }
                                }}
                              />
                            </td>

                            <td>
                              <input
                                type="text"
                                inputMode="decimal"
                                placeholder="Rate"
                                value={item.rate}
                                onChange={(e) => {
                                  const value = e.target.value;

                                  if (/^\d*\.?\d*$/.test(value)) {
                                    updateItem(item.id, "rate", value);
                                  }
                                }}
                              />
                            </td>
                            <td className="amount-cell">
                              {!isEmpty ? money(item.qty * item.rate) : ""}
                            </td>

                            {/* PRODUCT-WISE GST DROPDOWN */}

                            <td className="gst-rate-cell">
                              <select
                                className="gst-rate-select no-print"
                                value={item.gstRate ?? ""}
                                onChange={(e) =>
                                  updateItem(item.id, "gstRate", e.target.value)
                                }
                              >
                                <option value="">Select GST</option>

                                {gstRates.map((rate) => (
                                  <option key={rate} value={rate}>
                                    {rate}%
                                  </option>
                                ))}
                              </select>

                              <span className="print-only">
                                {item.gstRate !== "" ? `${item.gstRate}%` : "-"}
                              </span>
                            </td>

                            <td className="no-print">
                              <button
                                className="delete-btn"
                                onClick={() => removeItem(item.id)}
                                title="Remove Product"
                                aria-label="Remove Product"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M3 6h18" />
                                  <path d="M8 6V4h8v2" />
                                  <path d="M19 6l-1 14H6L5 6" />
                                  <path d="M10 11v5" />
                                  <path d="M14 11v5" />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* FOOTER - LAST PRODUCT PAGE ONLY */}

              {pageIndex === lastPrintablePageIndex && (
                <div className="page-footer">
                  <div className="bottom-grid">
                    {/* LEFT SIDE */}
                    <div className="bottom-left">
                      <div className="amount-words">
                        <strong>Total Invoice Amount in Words:</strong>
                        <p>Rupees {numberToWords(total)} Only</p>
                      </div>

                      {/* BANK DETAILS */}
                      <div className="bank-section">
                        <h4>OUR BANK DETAILS</h4>

                        <p>
                          <span>Account Name</span>
                          <b>:</b>
                          <strong>MAGHA GANAPATHY PIPE TRADERS</strong>
                        </p>

                        <p>
                          <span>Bank / Branch</span>
                          <b>:</b>
                          <strong>
                            INDIAN OVERSEAS BANK, Dr.Nanjappa Road Branch
                          </strong>
                        </p>

                        <p className="bank-highlight">
                          <span>Account No</span>
                          <b>:</b>
                          <strong>0419002000001249</strong>
                        </p>

                        <p className="bank-highlight">
                          <span>IFSC Code</span>
                          <b>:</b>
                          <strong>IOBA0000419</strong>
                        </p>
                      </div>

                      {/* GST RATE SUMMARY TABLE */}
                      {gstBreakdown.length > 0 && (
                        <div className="gst-summary-section">
                          <table className="gst-summary-table">
                            <thead>
                              <tr>
                                <th>GST Rate</th>
                                <th>Taxable</th>

                                {gstType === "intra" ? (
                                  <>
                                    <th>CGST</th>
                                    <th>SGST</th>
                                  </>
                                ) : (
                                  <th>IGST</th>
                                )}

                                <th>Total GST</th>
                              </tr>
                            </thead>

                            <tbody>
                              {gstBreakdown.map((row) => (
                                <tr key={row.rate}>
                                  <td>{row.rate}%</td>

                                  <td>₹ {money(row.taxable)}</td>

                                  {gstType === "intra" ? (
                                    <>
                                      <td>₹ {money(row.cgst)}</td>
                                      <td>₹ {money(row.sgst)}</td>
                                    </>
                                  ) : (
                                    <td>₹ {money(row.igst)}</td>
                                  )}

                                  <td>₹ {money(row.totalGST)}</td>
                                </tr>
                              ))}

                              <tr className="gst-summary-total">
                                <td>Total</td>

                                <td>₹ {money(taxableAmount)}</td>

                                {gstType === "intra" ? (
                                  <>
                                    <td>₹ {money(cgst)}</td>
                                    <td>₹ {money(sgst)}</td>
                                  </>
                                ) : (
                                  <td>₹ {money(igst)}</td>
                                )}

                                <td>₹ {money(totalGST)}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* TERMS */}
                      <div className="terms-section">
                        <strong>Terms on sales:</strong>

                        <ul>
                          <li>
                            Goods sold cannot be taken back on any conditions.
                          </li>
                          <li>
                            We are not responsible for any damages in transit or
                            any other cause.
                          </li>
                          <li>
                            Product warranty is subject to the terms mentioned
                            in Warranty card.
                          </li>
                          <li>Subject to Coimbatore jurisdiction.</li>
                        </ul>
                      </div>

                      <p className="acknowledgement">
                        (Acknowledgement by receiver – Received goods in good
                        condition)
                      </p>
                    </div>

                    {/* RIGHT SIDE - TOTAL CALCULATION */}
                    {/* RIGHT SIDE - TOTAL CALCULATION */}
                    <div className="bottom-right">
                      <div className="tax-row">
                        <label>Total Amount Before Tax:</label>
                        <strong>₹ {money(subtotal)}</strong>
                      </div>

                      <div className="tax-row">
                        <label>Discount @:</label>

                        <input
                          className="no-print tax-value-input"
                          type="number"
                          min="0"
                          max={subtotal}
                          value={discount}
                          onChange={(e) => setDiscount(e.target.value)}
                        />

                        <strong className="print-only">
                          {Number(discountAmount) === 0
                            ? "-"
                            : `- ₹ ${money(discountAmount)}`}
                        </strong>
                      </div>

                      {gstType === "intra" ? (
                        <>
                          <div className="tax-row">
                            <label>ADD CGST:</label>
                            <strong>₹ {money(cgst)}</strong>
                          </div>

                          <div className="tax-row">
                            <label>ADD SGST:</label>
                            <strong>₹ {money(sgst)}</strong>
                          </div>
                        </>
                      ) : (
                        <div className="tax-row">
                          <label>ADD IGST:</label>
                          <strong>₹ {money(igst)}</strong>
                        </div>
                      )}

                      <div className="tax-row">
                        <label>Round off:</label>
                        <strong>
                          {roundOff === 0
                            ? "-"
                            : `${roundOff > 0 ? "+" : "-"} ₹ ${money(Math.abs(roundOff))}`}
                        </strong>
                      </div>

                      <div className="grand-total">
                        <strong>Total Invoice Value Rs.:</strong>
                        <strong>₹ {money(total)}</strong>
                      </div>

                      {/* SIGNATURE */}
                      <div className="signature-section">
                        <p>
                          We declare that all particulars described herein are
                          true and correct.
                        </p>

                        <strong>For MAGHA GANAPATHY PIPE TRADERS</strong>

                        <div className="signature-space"></div>

                        <h4>AUTHORISED SIGNATORY</h4>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Invoice;
