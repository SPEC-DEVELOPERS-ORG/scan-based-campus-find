// Move keyboard focus to the first field that has an error inside a form element.
export function focusFirstError(form) {
  const field = form && form.querySelector('[aria-invalid="true"]')
  if (field) field.focus()
}
