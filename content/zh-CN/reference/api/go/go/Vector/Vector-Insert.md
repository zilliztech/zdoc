---
title: "Insert() | Go"
slug: /go/go/Vector-Insert
sidebar_label: "Insert()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会插入行或列，支持结构体数组输入，并记录该操作的客户端遥测信息。 | Go"
type: docx
token: NQsbdUsP8oIAbOxSnEEcKUBMnkg
sidebar_position: 11
keywords: 
  - 向量 Database 教程
  - 向量 Database 的工作原理
  - 向量 Database 对比
  - OpenAI 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - Insert()
  - gov230
displayed_sidebar: goSidebar

---

# Insert()

插入行或列，支持结构体数组输入，并记录该操作的客户端遥测信息。

```go
func (c *Client) Insert(ctx context.Context, option InsertOption, callOptions ...grpc.CallOption) (InsertResult, error)
```

**参数：**

- **collName** (*string*)

    **[必需]**

    目标 Collection 的名称。

- **rows** (*...any*)

    **[必需]**

    要插入的一个或多个行值。

**构建器方法：**

- `NewColumnBasedInsertOption(collName string, columns ...column.Column)`

    此方法会基于列创建插入选项。请使用下方的 `With*Column` 方法构建请求。

- `NewRowBasedInsertOption(collName string, rows ...any)`

    此方法会基于行值创建插入选项。请链式调用 `WithPartition`、`WithNamespace`、`WithPartialUpdate`、`WithArrayAppend`、`WithArrayRemove`、`WithFieldPartialOp` 或 `WithKeepAutoIDPk`。

- `WithColumns(columns ...column.Column)`

    此方法会将提供的列追加到写入请求中。

- `WithBoolColumn(colName string, data []bool)`

    此方法会追加具有指定名称和值的 Boolean 标量列。

- `WithInt8Column(colName string, data []int8)`

    此方法会追加具有指定名称和值的 Int8 标量列。

- `WithInt16Column(colName string, data []int16)`

    此方法会追加具有指定名称和值的 Int16 标量列。

- `WithInt32Column(colName string, data []int32)`

    此方法会追加具有指定名称和值的 Int32 标量列。

- `WithInt64Column(colName string, data []int64)`

    此方法会追加具有指定名称和值的 Int64 标量列。

- `WithVarcharColumn(colName string, data []string)`

    此方法会追加具有指定名称和值的 VarChar 标量列。

- `WithTextColumn(colName string, data []string)`

    此方法会追加具有指定名称和值的 Text 标量列。

- `WithFloatVectorColumn(colName string, dim int, data [][]float32)`

    此方法会追加具有指定名称、维度和值的浮点向量列。

- `WithFloat16VectorColumn(colName string, dim int, data [][]float32)`

    此方法会将提供的 float32 向量转换为 Float16 值，并追加得到的向量列。

- `WithBFloat16VectorColumn(colName string, dim int, data [][]float32)`

    此方法会将提供的 float32 向量转换为 BFloat16 值，并追加得到的向量列。

- `WithBinaryVectorColumn(colName string, dim int, data [][]byte)`

    此方法会追加具有指定名称、维度和值的二进制向量列。

- `WithInt8VectorColumn(colName string, dim int, data [][]int8)`

    此方法会追加具有指定名称、维度和值的 Int8 向量列。

- `WithStructArrayColumn(colName string, structSchema *entity.StructSchema, rows []map[string]any)`

    此方法会追加一个由基于行的子字段值构建的结构体数组列。每一行都是一个以子字段名称为键的 map，且每个值都必须与 structSchema 中声明的标量或向量类型匹配。

- `WithPartition(partitionName string)`

    此方法设置写入请求的目标 Partition。

- `WithNamespace(namespace string)`

    WithNamespace 将写入限定到某个 Collection 命名空间。对于 delete/upsert 墓碑，主键仍以 Collection 为作用域，因此调用方必须确保同一 Collection 中不同命名空间之间的主键唯一。

- `WithPartialUpdate(partialUpdate bool)`

    此方法为写入请求启用或禁用部分更新行为。

- `WithArrayAppend(fieldName string)`

    WithArrayAppend 声明在 Upsert 期间应使用 ARRAY_APPEND 语义合并 Array 字段 `fieldName`。当存在任何非 REPLACE 操作时，服务器会隐式启用 partial_update，因此调用方无需再调用 WithPartialUpdate(true)。

- `WithArrayRemove(fieldName string)`

    WithArrayRemove 声明在 Upsert 期间应使用 ARRAY_REMOVE 语义合并 Array 字段 `fieldName`。请参阅 WithArrayAppend 了解隐式提升 partial_update 的说明。

- `WithFieldPartialOp(fieldName string, op schemapb.FieldPartialUpdateOp_OpType)`

    WithFieldPartialOp 会将显式的 FieldPartialUpdateOp 附加到名称为 `fieldName` 的字段。此方法面向高级调用方；普通用户应优先使用针对具体操作提供的辅助方法（WithArrayAppend、WithArrayRemove）。

- `WithKeepAutoIDPk(keepPk bool)`

    此方法控制当启用自动 ID 生成时，基于行的写入是否保留提供的主键值。

**返回类型：**

*InsertResult, error*

**返回：**

包含 Insert 操作的结果，包括插入 Entity 的数量和 ID。

```go
type InsertResult struct {
    InsertCount int64
    IDs column.Column
}
```

**参数：**

- **InsertCount** (*int64*)

    受影响的 Entity 数量。

- **IDs** (*column.Column*)

    受影响 Entity 的 ID。

**错误处理：**

- **error**

    验证、请求构建或 RPC 失败。请检查返回的错误以了解失败详情。

## 示例\{#example}

演示 Insert() 的用法。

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
rows := []map[string]any{{"text": []string{"first", "second"}}}

result, err := cli.Insert(ctx, milvusclient.NewColumnBasedInsertOption("books").
	WithInt64Column("id", []int64{1}).
	WithStructArrayColumn("chunks", structSchema, rows))
if err != nil {
	// handle error
}
_ = result
```
