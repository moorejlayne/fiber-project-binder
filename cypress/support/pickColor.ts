/** Picks a color as the browser's own color window does, which a test cannot open. */
export const pickColor = (hex: string) =>
  cy.get<HTMLInputElement>('input[type=color]').then(([input]) => {
    // React replaces the setter on the element itself, and ignores a value set through that one.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, hex)
    input!.dispatchEvent(new Event('input', { bubbles: true }))
  })
