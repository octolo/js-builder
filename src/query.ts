import { sanitizeHref } from "@octolo/js-ui";

export function query(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new TypeError(`Missing ${selector}`);
  return found;
}

export function formInput(form: HTMLFormElement, name: string): HTMLInputElement {
  const input = form.elements.namedItem(name);
  if (!(input instanceof HTMLInputElement)) {
    throw new TypeError(`Missing ${name} input`);
  }
  return input;
}

export function formSelect(form: HTMLFormElement, name: string): HTMLSelectElement {
  const select = form.elements.namedItem(name);
  if (!(select instanceof HTMLSelectElement)) {
    throw new TypeError(`Missing ${name} select`);
  }
  return select;
}

export function queryInput(root: ParentNode, selector: string): HTMLInputElement {
  const input = query(root, selector);
  if (!(input instanceof HTMLInputElement)) {
    throw new TypeError(`Missing ${selector} input`);
  }
  return input;
}

export function querySelect(root: ParentNode, selector: string): HTMLSelectElement {
  const select = query(root, selector);
  if (!(select instanceof HTMLSelectElement)) {
    throw new TypeError(`Missing ${selector} select`);
  }
  return select;
}

export function formText(data: FormData, name: string): string {
  return String(data.get(name) ?? "").trim();
}

export function requireInput(element: Element, message: string): HTMLInputElement {
  if (!(element instanceof HTMLInputElement)) throw new TypeError(message);
  return element;
}

export function requireSelect(element: Element, message: string): HTMLSelectElement {
  if (!(element instanceof HTMLSelectElement)) throw new TypeError(message);
  return element;
}

export function formLabel(
  form: HTMLFormElement
): HTMLInputElement | HTMLTextAreaElement {
  const input = form.elements.namedItem("label");
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) {
    throw new TypeError("Missing label input");
  }
  return input;
}

export function validateColorInput(input: HTMLInputElement, hexOnly = false): boolean {
  const value = input.value.trim();
  const valid = !value || (hexOnly
    ? /^#([\da-f]{3}|[\da-f]{6})$/i.test(value)
    : CSS.supports("color", value));
  const message = hexOnly
    ? "Enter a hex color such as #2979ff."
    : "Enter a valid CSS color.";
  input.setCustomValidity(valid ? "" : message);
  if (!valid) input.reportValidity();
  return valid;
}

export function safeHref(value: unknown): string {
  return sanitizeHref(String(value ?? "")) ?? "";
}
