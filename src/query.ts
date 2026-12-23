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
