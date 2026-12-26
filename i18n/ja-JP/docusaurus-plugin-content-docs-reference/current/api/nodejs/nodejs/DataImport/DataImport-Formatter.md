---
title: "Formatter | Node.js"
slug: /node/node/DataImport-Formatter
sidebar_label: "Formatter"
beta: false
added_since: v2.6.12
last_modified: false
deprecate_since: false
notebook: false
description: "このインターフェースは、バッファリングされた `BulkWriter` のカラムを1つ以上のファイルにシリアル化します。SDK は JSON 形式と Parquet 形式のフォーマッター実装を提供します。 | Node.js"
type: docx
token: CkuWdW6EXo8o9nxZsIrcBiSGn4d
sidebar_position: 14
keywords: 
  - 字句検索
  - 最近傍探索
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

このインターフェースは、バッファリングされた `BulkWriter` のカラムを1つ以上のファイルにシリアル化します。SDK は JSON 形式と Parquet 形式のフォーマッター実装を提供します。Parquet フォーマッターは、`persist` が呼び出されたときに `@shanghaikid/parquetjs` を遅延読み込みし、SDK の起動パスに Parquet の依存関係ツリーを含めません。

```typescript
interface Formatter
```

**フィールド：**

- **extension** (*string*) -

    **[必須]**

    フォーマッターが生成するファイル拡張子を指定します。

**メソッド：**

- `persist(columns: Map<string, any[]>, dynamicCol: Record<string, any>[], rowCount: number, dir: string, schema: BulkWriterSchema): Promise<string[]>`

    バッファリングされたカラムを `dir` 配下のファイルにシリアル化し、生成されたローカルファイルパスを返します。

    Parquet のリスト値は、配列または型付き配列にできます。構造体にネストされた配列フィールドでは、`element_type` が必須であり、`Bool`、`Int8`、`Int16`、`Int32`、`Int64`、`Float`、`Double`、`VarChar` のいずれかである必要があります。非 null の配列サブフィールド値は配列である必要があり、構造体配列のエントリは非 null のオブジェクトである必要があります。null 許容の構造体サブフィールドとリスト要素は保持され、`Int64` 配列内の `null` 要素は `null` のままです。

## Example\{#example}

```javascript
class CustomFormatter {
    extension = '.json';
    async persist(columns, dynamicRows, rowCount, dir, schema) {
        return [];
    }
}
```
