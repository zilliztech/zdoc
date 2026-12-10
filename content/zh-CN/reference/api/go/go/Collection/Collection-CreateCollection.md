---
title: "CreateCollection() | Go"
slug: /go/go/Collection-CreateCollection
sidebar_label: "CreateCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作在自动校验公开 `Validate()` 方法的选项（包括结构体数组 Schema）后创建 Collection。 | Go"
type: docx
token: Jm5IdnexOoFaMpx0HqDcbXeDnGe
sidebar_position: 9
keywords: 
  - 多模态向量 Database 检索
  - 检索增强生成
  - 大语言模型
  - 向量化
  - Zilliz
  - Zilliz Cloud
  - 云
  - CreateCollection()
  - gov230
displayed_sidebar: goSidebar

---

# CreateCollection()

在自动校验公开 `Validate()` 方法的选项（包括结构体数组 Schema）后创建 Collection。

```go
func (c *Client) CreateCollection(ctx context.Context, option CreateCollectionOption, callOptions ...grpc.CallOption) error
```

**参数：**

- **name** （*string*）

    **[必需]**

    要创建的 Collection 名称。

- **collectionSchema** （*[entity.Schema](./Collection-Schema)*）

    **[必需]**

    定义 Collection 字段和配置的 Entity Schema。

**构建器方法：**

- `WithAutoID(autoID bool)`

    设置 Milvus 是否自动生成主键。

- `WithShardNum(shardNum int32)`

    设置 Collection 的分片数。

- `WithDynamicSchema(dynamicSchema bool)`

    启用或禁用动态字段。

- `WithVarcharPK(varcharPK bool, maxLen int)`

    使用具有指定最大长度的 VarChar 主键。

- `WithIndexOptions(indexOpts ...CreateIndexOption)`

    设置创建 Collection 时使用的索引创建选项。

- `WithProperty(key string, value any)`

    将值转换为其字符串表示形式后，设置 Collection 属性。

- `WithConsistencyLevel(cl [entity.ConsistencyLevel](ConsistencyLevel.md))`

    设置 Collection 的一致性级别。

- `WithMetricType(metricType [entity.MetricType](../Management/MetricType.md))`

    设置默认向量索引的度量类型。

- `WithPKFieldName(name string)`

    设置主键字段名。

- `WithVectorFieldName(name string)`

    设置向量字段名。

- `WithNumPartitions(numPartitions int64)`

    设置与 Partition key 一起使用的 Partition 数量。

- `SimpleCreateCollectionOptions(name string, dim int64)`

    创建一个具有合理默认值的 CreateCollectionOption，以便快速完成 Collection 设置：一个名为 `id` 的 `Int64` 主键字段，以及一个具有指定维度的名为 `vector` 的 `FloatVector` 字段。

**返回类型：**

*error*

**返回：**

Collection 创建后返回 nil。如果 Schema 校验或 RPC 失败，则返回错误。

**错误处理：**

- **error**

    校验、请求构建或 RPC 失败。请查看返回的错误以了解失败详情。

## 示例\{#example}

演示 CreateCollection() 的用法。

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

structSchema := entity.NewStructSchema().
	WithField(entity.NewField().WithName("text").WithDataType(entity.FieldTypeVarChar).WithMaxLength(256))

schema := entity.NewSchema().
	WithField(entity.NewField().WithName("id").WithDataType(entity.FieldTypeInt64).WithIsPrimaryKey(true)).
	WithField(entity.NewField().WithName("chunks").WithDataType(entity.FieldTypeArray).WithElementType(entity.FieldTypeStruct).WithStructSchema(structSchema))

err = cli.CreateCollection(ctx, milvusclient.NewCreateCollectionOption("books", schema))
if err != nil {
	// handle error
}
```
