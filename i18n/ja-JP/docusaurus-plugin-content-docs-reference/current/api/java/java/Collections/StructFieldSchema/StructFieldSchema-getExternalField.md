---
title: "getExternalField() | Java"
slug: /java/java/StructFieldSchema-getExternalField
sidebar_label: "getExternalField()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、この構造体配列フィールドのマッピング先である外部フィールド名を返します。 | Java"
type: origin
token: shared-StructFieldSchema-getExternalField
displayed_sidebar: javaSidebar

---

# getExternalField()

この操作は、この構造体配列フィールドのマッピング先である外部フィールド名を返します。

```java
public String getExternalField()
```

## リクエスト構文\{#request-syntax}

```java
getExternalField()
```

**戻り値の型：**

*String*

**戻り値：**

この構造体配列フィールドのマッピング先である外部ソースのフィールド名、または外部マッピングが設定されていない場合は空の文字列を返します。

## 例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// Build a StructFieldSchema instance that represents an Array of Struct field
CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("struct_field")
    .externalField("source_struct_column")
    .build();

String externalField = structFieldSchema.getExternalField();
```
