---
title: "Formatter | Node.js"
slug: /node/node/DataImport-Formatter
sidebar_label: "Formatter"
beta: false
added_since: v2.6.12
last_modified: false
deprecate_since: false
notebook: false
description: "此接口将已缓冲的 `BulkWriter` 列序列化到一个或多个文件中。SDK 提供 JSON 和 Parquet Formatter 实现。 | Node.js"
type: docx
token: CkuWdW6EXo8o9nxZsIrcBiSGn4d
sidebar_position: 14
keywords: 
  - 词法搜索
  - 最近邻搜索
  - Agentic RAG
  - RAG LLM 架构
  - Zilliz
  - Zilliz Cloud
  - 云
  - Formatter
  - nodejs30
displayed_sidebar: nodeSidebar

---

# Formatter

此接口将已缓冲的 `BulkWriter` 列序列化到一个或多个文件中。SDK 提供 JSON 和 Parquet Formatter 实现。Parquet Formatter 在调用 `persist` 时会延迟加载 `@shanghaikid/parquetjs`，从而避免将 Parquet 依赖树纳入 SDK 的启动路径。

```typescript
interface Formatter
```

**字段：**

- **extension** (*string*) -

    **[必需]**

    指定 Formatter 生成的文件扩展名。

**方法：**

- `persist(columns: Map<string, any[]>, dynamicCol: Record<string, any>[], rowCount: number, dir: string, schema: BulkWriterSchema): Promise<string[]>`

    将已缓冲的列序列化到 `dir` 下的文件中，并返回生成的本地文件路径。

    Parquet 列表值可以是数组或类型化数组。对于嵌套在结构体中的数组字段，必须提供 `element_type`，且其值必须为 `Bool`、`Int8`、`Int16`、`Int32`、`Int64`、`Float`、`Double` 或 `VarChar` 之一；非空数组子字段的值必须为数组，结构体数组的条目必须为非空对象。可空的结构体子字段和列表元素会得到保留，`Int64` 数组中的 `null` 元素仍为 `null`。

## 示例\{#example}

```javascript
class CustomFormatter {
    extension = '.json';
    async persist(columns, dynamicRows, rowCount, dir, schema) {
        return [];
    }
}
```
