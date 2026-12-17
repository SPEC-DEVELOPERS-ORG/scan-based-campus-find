// Values from docs/api/items.md ("Values"). Do not add categories the API does not know.
export const CATEGORIES = [
  { value: 'ELECTRONICS', label: 'Electronics' },
  { value: 'WALLET_BAG', label: 'Wallet or bag' },
  { value: 'KEYS', label: 'Keys' },
  { value: 'CLOTHING', label: 'Clothing' },
  { value: 'BOOKS', label: 'Books' },
  { value: 'ID_DOCUMENT', label: 'ID or document' },
  { value: 'OTHER', label: 'Other' },
]

export const categoryLabel = (value) => CATEGORIES.find((c) => c.value === value)?.label ?? value
