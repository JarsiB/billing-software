import { act, cleanup, fireEvent, render } from "@testing-library/react";
import Invoice from "./Invoice";

afterEach(cleanup);

const startPrint = () => {
  act(() => {
    window.dispatchEvent(new Event("beforeprint"));
  });
};

const finishPrint = () => {
  act(() => {
    window.dispatchEvent(new Event("afterprint"));
  });
};

const fillProductNames = (view, count) => {
  const names = view.container.querySelectorAll("input.product-name");

  for (let i = 0; i < count; i += 1) {
    fireEvent.change(names[i], { target: { value: `Product ${i + 1}` } });
  }
};

const addProducts = (view, count) => {
  const addButton = view.getByText("+ Add Product");

  for (let i = 0; i < count; i += 1) {
    fireEvent.click(addButton);
  }
};

describe("A4 pagination", () => {
  test.each([1, 4, 5, 7, 10, 15, 20])("handles %i products", (count) => {
    const view = render(<Invoice />);

    addProducts(view, count - 1);
    fillProductNames(view, count);

    const { container } = view;
    const papers = [...container.querySelectorAll(".invoice-paper")];
    const footers = [...container.querySelectorAll(".page-footer")];
    const rows = container.querySelectorAll(".product-table tbody tr");

    expect(papers.length).toBeGreaterThan(0);
    expect(footers).toHaveLength(1);
    expect(rows.length).toBe(count);
    expect(container.querySelectorAll(".print-last-page")).toHaveLength(1);
    expect(container.querySelectorAll(".empty-print-page")).toHaveLength(0);

    papers.forEach((paper, index) => {
      expect(paper.classList.contains("print-last-page")).toBe(
        index === papers.length - 1,
      );
      expect(paper.querySelectorAll(".page-footer")).toHaveLength(
        index === papers.length - 1 ? 1 : 0,
      );
      expect(paper.querySelectorAll(".page-main")).toHaveLength(1);
    });
  });

  test("print ignores empty added rows and puts the footer on the last filled product", () => {
    const view = render(<Invoice />);

    addProducts(view, 14);
    fillProductNames(view, 15);
    addProducts(view, 6); // trailing empty, editable rows

    const { container } = view;

    // The on-screen invoice is untouched: every added row is still editable.
    expect(container.querySelectorAll(".product-table tbody tr")).toHaveLength(
      21,
    );

    startPrint();

    const papers = [...container.querySelectorAll(".invoice-paper")];
    const footerPages = papers.filter((paper) =>
      paper.querySelector(".page-footer"),
    );

    expect(papers.length).toBeGreaterThan(1);
    expect(footerPages).toHaveLength(1);
    expect(footerPages[0].classList).toContain("print-last-page");
    expect(footerPages[0]).toBe(papers[papers.length - 1]);

    papers.forEach((paper) => {
      if (paper !== footerPages[0]) {
        expect(paper.querySelectorAll(".page-footer")).toHaveLength(0);
      }
    });

    // Blank "Add Product" rows create no extra sheets in the printout.
    expect(container.querySelectorAll(".product-table tbody tr")).toHaveLength(
      15,
    );
    expect(container.querySelectorAll(".empty-print-page")).toHaveLength(0);

    const lastFilledName = [
      ...footerPages[0].querySelectorAll("input.product-name"),
    ]
      .map((input) => input.value)
      .filter(Boolean)
      .pop();

    expect(lastFilledName).toBe("Product 15");
    expect(
      papers[0].querySelector("input.product-name").value,
    ).toBe("Product 1");

    finishPrint();

    // Leaving print mode restores the original editor layout.
    expect(container.querySelectorAll(".product-table tbody tr")).toHaveLength(
      21,
    );
  });

  test("never renders the footer on the first page of a multi-page invoice", () => {
    const view = render(<Invoice />);

    addProducts(view, 9);
    fillProductNames(view, 10);

    const papers = [...view.container.querySelectorAll(".invoice-paper")];

    expect(papers.length).toBeGreaterThan(1);
    expect(papers[0].querySelector(".page-footer")).toBeNull();
    expect(papers[0].classList).not.toContain("print-last-page");
  });

  test("places the footer directly after the product table on the last page", () => {
    const view = render(<Invoice />);

    addProducts(view, 9);
    fillProductNames(view, 10);

    const footer = view.container.querySelector(".page-footer");
    const pageMain = footer.parentElement.querySelector(".page-main");

    expect(footer.previousElementSibling).toBe(pageMain);
    expect(pageMain.lastElementChild.classList).toContain("table-scroll");
    expect(pageMain.querySelector(".product-table")).not.toBeNull();
  });

  test("keeps the first product on page one after adding products", () => {
    const view = render(<Invoice />);

    addProducts(view, 9); // enough products for two pages
    fillProductNames(view, 10);
    addProducts(view, 4); // extra empty, editable rows

    const papers = [...view.container.querySelectorAll(".invoice-paper")];
    const firstNames = [
      ...papers[0].querySelectorAll("input.product-name"),
    ].map((input) => input.value);

    expect(papers.length).toBeGreaterThan(1);
    expect(firstNames[0]).toBe("Product 1");
  });

  test("does not render an invoice page when there are no products", () => {
    const view = render(<Invoice />);

    view.container.querySelectorAll(".delete-btn").forEach((button) => {
      fireEvent.click(button);
    });

    expect(view.container.querySelectorAll(".invoice-paper")).toHaveLength(0);
    expect(view.getByText("Print / Save PDF").closest("button")).toBeDisabled();
  });

  test("hides buyer details from print when no product data is present", () => {
    const view = render(<Invoice />);

    fireEvent.click(view.container.querySelector(".delete-btn"));
    addProducts(view, 1); // one empty, editable row

    const paper = view.container.querySelector(".invoice-paper");

    expect(paper.classList).toContain("no-products-print");
    // The sections are still in the DOM for the normal, on-screen view.
    expect(paper.querySelector(".buyer-section")).not.toBeNull();
  });

  test("hides buyer sections on both pages when no products are added", () => {
    const view = render(<Invoice />);

    fireEvent.click(view.container.querySelector(".delete-btn"));
    addProducts(view, 10); // enough empty rows for two A4 sheets

    const papers = [...view.container.querySelectorAll(".invoice-paper")];

    expect(papers.length).toBeGreaterThan(1);
    papers.forEach((paper) => {
      expect(paper.classList).toContain("no-products-print");
    });

    view.container.querySelectorAll(".buyer-section").forEach((section) => {
      expect(section.closest(".invoice-paper").classList).toContain(
        "no-products-print",
      );
    });
  });

  test("renders the discount input on screen and its value for print", () => {
    const { container } = render(<Invoice />);
    const discountRow = [...container.querySelectorAll(".tax-row")].find(
      (row) => row.textContent.includes("Discount"),
    );

    expect(discountRow.querySelector("input.tax-value-input")).not.toBeNull();
    expect(discountRow.querySelector("strong.print-only")).not.toBeNull();
    expect(discountRow.children).toHaveLength(3);
  });
});

describe("Seller header editing", () => {
  test("saves edited seller details", () => {
    const view = render(<Invoice />);

    expect(view.container.querySelector(".seller-header").textContent).toContain(
      "MAGHA GANAPATHY PIPE TRADERS",
    );

    fireEvent.click(view.getByRole("button", { name: "Edit" }));

    fireEvent.change(view.getByLabelText("Seller name"), {
      target: { value: "NEW SELLER NAME" },
    });
    fireEvent.change(view.getByLabelText("Seller GSTIN"), {
      target: { value: "NEWGSTIN123" },
    });

    fireEvent.click(view.getByRole("button", { name: "Save" }));

    const header = view.container.querySelector(".seller-header");

    expect(header.querySelectorAll("input")).toHaveLength(0);
    expect(header.textContent).toContain("NEW SELLER NAME");
    expect(header.textContent).toContain("NEWGSTIN123");
    expect(header.textContent).not.toContain("MAGHA GANAPATHY PIPE TRADERS");
  });

  test("cancel discards unsaved seller edits", () => {
    const view = render(<Invoice />);

    fireEvent.click(view.getByRole("button", { name: "Edit" }));
    fireEvent.change(view.getByLabelText("Seller name"), {
      target: { value: "DISCARD ME" },
    });
    fireEvent.click(view.getByRole("button", { name: "Cancel" }));

    const header = view.container.querySelector(".seller-header");

    expect(header.querySelectorAll("input")).toHaveLength(0);
    expect(header.textContent).toContain("MAGHA GANAPATHY PIPE TRADERS");
    expect(header.textContent).not.toContain("DISCARD ME");
  });

  test("print shows saved seller details, not an in-progress edit", () => {
    const view = render(<Invoice />);

    fireEvent.click(view.getByRole("button", { name: "Edit" }));
    fireEvent.change(view.getByLabelText("Seller name"), {
      target: { value: "UNSAVED DRAFT" },
    });

    startPrint();

    const printedHeader = view.container.querySelector(".seller-header");

    expect(printedHeader.querySelectorAll("input")).toHaveLength(0);
    expect(printedHeader.textContent).toContain("MAGHA GANAPATHY PIPE TRADERS");
    expect(printedHeader.textContent).not.toContain("UNSAVED DRAFT");
    expect(printedHeader.querySelector(".seller-actions").classList).toContain(
      "no-print",
    );

    finishPrint();

    expect(view.getByLabelText("Seller name").value).toBe("UNSAVED DRAFT");
  });
});
