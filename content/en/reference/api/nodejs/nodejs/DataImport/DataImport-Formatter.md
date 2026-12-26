---
title: "Formatter | Node.js"
slug: /node/node/DataImport-Formatter
sidebar_label: "Formatter"
beta: false
added_since: v2.6.12
last_modified: false
deprecate_since: false
notebook: false
description: "This interface serializes buffered `BulkWriter` columns into one or more files. The SDK provides JSON and Parquet formatter implementations. | Node.js"
type: docx
token: CkuWdW6EXo8o9nxZsIrcBiSGn4d
sidebar_position: 14
keywords: 
  - lexical search
  - nearest neighbor search
  - Agentic RAG
  - rag llm architecture
  - zilliz
  - zilliz cloud
  - cloud
  - Formatter
  - nodejs30
displayed_sidebar: nodeSidebar

---

# Formatter

This interface serializes buffered `BulkWriter` columns into one or more files. The SDK provides JSON and Parquet formatter implementations. The Parquet formatter loads `@shanghaikid/parquetjs` lazily when `persist` is called, keeping the Parquet dependency tree out of the SDK startup path.

```typescript
interface Formatter
```

**FIELDS:**

- **extension** (*string*) -

    **[REQUIRED]**

    Specifies the file extension produced by the formatter.

**METHODS:**

- `persist(columns: Map<string, any[]>, dynamicCol: Record<string, any>[], rowCount: number, dir: string, schema: BulkWriterSchema): Promise<string[]>`

    Serializes buffered columns to files under `dir` and returns the generated local file paths.

    Parquet list values may be arrays or typed arrays. For array fields nested in structs, `element_type` is required and must be one of `Bool`, `Int8`, `Int16`, `Int32`, `Int64`, `Float`, `Double`, or `VarChar`; non-null array sub-field values must be arrays, and struct-array entries must be non-null objects. Nullable struct sub-fields and list elements are preserved, and `null` elements in `Int64` arrays remain `null`.

## Example\{#example}

```javascript
class CustomFormatter {
    extension = '.json';
    async persist(columns, dynamicRows, rowCount, dir, schema) {
        return [];
    }
}
```
