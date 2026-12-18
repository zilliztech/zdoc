---
title: "setExternalField() | Java"
slug: /java/java/StructFieldSchema-setExternalField
sidebar_label: "setExternalField()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、この構造体配列フィールドのマッピング先である外部フィールド名を設定します。 | Java"
type: origin
token: shared-StructFieldSchema-setExternalField
displayed_sidebar: javaSidebar

---

# setExternalField()

この操作は、この構造体配列フィールドのマッピング先である外部フィールド名を設定します。

```java
public void setExternalField(String externalField)
```

## リクエスト構文\{#request-syntax}

```java
setExternalField(String externalField)
```

**パラメーター：**

- **externalField**（*String*）

    この構造体配列フィールドのマッピング先である外部ソースのフィールド名です。外部コレクションでは、これにより構造体配列フィールドがコレクションの外部ソースにあるソース構造体カラムにマップされ、サーバーはそのマップされたカラム内の構造体の子フィールド名を照合します。コレクションが外部ソースを宣言している場合にのみ適用されます。

**戻り値：**

*void*

## 例\{#example}

```java
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.StructFieldSchema structFieldSchema = CreateCollectionReq.StructFieldSchema.builder()
    .name("metadata")
    .build();

structFieldSchema.setExternalField("source_struct_column");
```
