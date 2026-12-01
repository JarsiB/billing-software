import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the GST billing invoice", () => {
  render(<App />);
  expect(
    screen.getByRole("heading", { name: "MAGHA GANAPATHY PIPE TRADERS" }),
  ).toBeInTheDocument();
  expect(screen.getByText("TAX INVOICE")).toBeInTheDocument();
});
