import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { filterCodeVariants } = require('../../lark/codeVariantFilter.js') as {
  filterCodeVariants: (content: string, targets: string) => string
}

export { filterCodeVariants }
