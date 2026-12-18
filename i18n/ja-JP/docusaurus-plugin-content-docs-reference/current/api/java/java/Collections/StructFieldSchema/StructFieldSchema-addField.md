---
title: "addField() | Java"
slug: /java/java/StructFieldSchema-addField
sidebar_label: "addField()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、構造体フィールドスキーマにサブフィールドを追加します。構造体型カラムの内部フィールドを定義するために使用します。 | Java"
type: origin
token: shared-StructFieldSchema-addField
displayed_sidebar: javaSidebar

---

# addField()

この操作は、構造体フィールドスキーマにサブフィールドを追加します。構造体型カラムの内部フィールドを定義するために使用します。

```java
public StructFieldSchema addField(AddFieldReq addFieldReq)
```

**パラメーター：**

- **addFieldReq**（*AddFieldReq*）

    サブフィールドのプロパティを定義する AddFieldReq オブジェクトです。`AddFieldReq` のビルダーメソッドの完全な一覧については、[addField()](./CollectionSchema-addField) を参照してください。

**戻り値の型：**

*StructFieldSchema*

**戻り値：**

更新された **StructFieldSchema** オブジェクトです。詳細については、[StructFieldSchema](./StructFieldSchema-StructFieldSchema) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
CreateCollectionReq.StructFieldSchema structField = CreateCollectionReq.StructFieldSchema.builder()
    .name("metadata")
    .build();
structField.addField(AddFieldReq.builder()
    .fieldName("key")
    .dataType(DataType.VarChar)
    .maxLength(128)
    .build());
```
