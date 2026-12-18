---
title: "alterCollectionField() | Java"
slug: /java/java/Collections-alterCollectionField
sidebar_label: "alterCollectionField()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したコレクションのフィールドのプロパティを変更します。 | Java"
type: docx
token: NRGzdPUvRoyltmxsdqKchWFTnTe
sidebar_position: 2
keywords: 
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - alterCollectionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterCollectionField()

この操作は、指定したコレクションのフィールドのプロパティを変更します。

```java
public Void alterCollectionField(AlterCollectionFieldReq request)
```

## リクエスト構文\{#request-syntax}

```java
alterCollectionField(AlterCollectionFieldReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .fieldName(String fieldName)
    .properties(Map<String, String> properties)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象コレクションを格納するデータベースの名前です。

- `collectionName(String collectionName)`

    **[必須]**

    対象コレクションの名前です。

- `fieldName(String fieldName)`

    **[必須]**

    対象フィールドの名前です。

- `properties(Map<String, String> properties)`

    **[必須]**

    変更するプロパティとその想定値です。プロパティ値は文字列である必要があります。使用可能なデータベースプロパティは以下の通りです。

    - **max_length**

        挿入できる文字列の最大バイト長です。マルチバイト文字（Unicode 文字など）は 1 文字あたり複数バイトを占める可能性があるため、挿入する文字列のバイト長が指定した上限を超えないようにしてください。値の範囲：[1, 65,535]。

        varchar フィールドでは必須です。

    - **max_capacity**

        Array フィールド値に含まれる要素数です。

        array フィールドでは必須です。

    - **mmap_enabled**

        Milvus がフィールドデータを完全にロードする代わりに、メモリへマップするかどうかを示します。詳細は、MMap-enabled Data Storage を参照してください。

- `property(String key, String value)`

    フィールドで変更するプロパティを 1つ追加します。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.AlterCollectionFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field, a "vector" field, and a "varchar" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("varchar").dataType(DataType.VarChar).maxLength(256).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Alter the `max_length` property of a VarChar field named `varchar`
Map<String, String> properties = new HashMap<>();
properties.put("max_length", "512");

AlterCollectionFieldReq alterCollectionFieldReq = AlterCollectionFieldReq.builder()
        .collectionName("test")
        .fieldName("varchar")
        .properties(properties)
        .build();
client.alterCollectionField(alterCollectionFieldReq);
```
