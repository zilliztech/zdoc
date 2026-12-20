---
title: "MilvusException | Python"
slug: /python/python/Exceptions-MilvusException
sidebar_label: "MilvusException"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**MilvusException** 实例表示由操作引发的错误，例如请求失败或服务器端故障。每个异常都携带数值错误代码和消息，因此您可以通过编程方式处理失败。 | Python"
type: origin
token: shared-Exceptions-MilvusException
displayed_sidebar: pythonSidebar

---

# MilvusException

**MilvusException** 实例表示由操作引发的错误，例如请求失败或服务器端故障。每个异常都携带数值错误代码和消息，因此您可以通过编程方式处理失败。

```python
class pymilvus.MilvusException
```

## 构造函数\{#constructor}

构造 **MilvusException** 实例。

```python
MilvusException(
    code: int = ErrorCode.UNEXPECTED_ERROR,
    message: str = "",
    compatible_code: int = common_pb2.UnexpectedError,
    *,
    is_input_error: bool = False,
    retriable: bool = False,
)
```

**参数：**

- **code**（*int*）

    此异常的数值错误代码。

    该值默认为 **ErrorCode.UNEXPECTED_ERROR**。

- **message**（*str*）

    错误的描述。

    该值默认为空字符串。

- **compatible_code**（*int*）

    兼容旧版的错误代码。

    保留此参数是为了兼容 v2.4.0 之前的版本。

- **is_input_error**（*bool*）

    服务器是否将此错误归类为调用方输入错误。

    输入错误表示请求本身格式不正确，因此应由调用方负责修正；服务器绝不会重试该请求，也不会将其故障转移到其他副本，并会强制将其设为不可重试。

- **retriable**（*bool*）

    盲目重试同一请求是否可能成功。

## 属性\{#properties}

- **code**（*int*）

    此异常的数值错误代码。

- **message**（*str*）

    错误的描述。

- **compatible_code**（*int*）

    兼容旧版的错误代码。

    保留此属性是为了兼容 v2.4.0 之前的版本。

- **is_input_error**（*bool*）

    服务器是否将此错误归类为调用方输入错误。

- **retriable**（*bool*）

    盲目重试同一请求是否可能成功。

## 方法\{#methods}

- **from_status(status)**

    根据服务器的 **Status** 对象构建 **MilvusException**，并携带其错误代码和错误分类。

## 错误代码\{#error-codes}

**MilvusException** 使用以下客户端侧错误代码。当错误源自服务器时，**code** 属性会携带 Milvus 服务器通用 proto 中定义的错误代码。

| 常量 | 值 |
|---|---|
| **SUCCESS** | 0 |
| **UNEXPECTED_ERROR** | 1 |
| **RATE_LIMIT** | 8 |
| **FORCE_DENY** | 9 |
| **COLLECTION_NOT_FOUND** | 100 |
| **INDEX_NOT_FOUND** | 700 |

## 子类\{#subclasses}

以下异常类派生自 **MilvusException**：

- **ParamError**

    当参数不正确时引发。

- **ConnectError**

    当客户端无法连接到服务器时引发。

- **MilvusUnavailableException**

    当服务器不可用时引发。

- **CollectionNotExistException**

    当 Collection 不存在时引发。

- **DescribeCollectionException**

    当客户端无法获取 Collection 的描述信息时引发。

- **PartitionAlreadyExistException**

    当创建已存在的 Partition 时引发。

- **IndexNotExistException**

    当索引不存在时引发。

- **AmbiguousIndexName**

    当存在多个索引且必须指定索引名称时引发。

- **CannotInferSchemaException**

    当客户端无法将 dataframe 转换为 Schema 时引发。

- **SchemaNotReadyException**

    当 Schema 无效时引发。

- **DataTypeNotMatchException**

    当数据类型不匹配时引发。

- **DataTypeNotSupportException**

    当不支持某种数据类型时引发。

- **DataNotMatchException**

    当插入的数据与 Schema 不匹配时引发。

- **SchemaMismatchRetryableException**

    当服务器返回 Schema 不匹配错误时引发，表明缓存的 Schema 已过期且需要刷新。

- **ConnectionNotExistException**

    当连接不存在时引发。

- **ConnectionConfigException**

    当连接配置无效时引发。

- **PrimaryKeyException**

    当主键无效时引发。

- **PartitionKeyException**

    当 Partition 键无效时引发。

- **ClusteringKeyException**

    当聚类键无效时引发。

- **FieldsTypeException**

    当字段无效时引发。

- **FunctionsTypeException**

    当函数无效时引发。

- **FieldTypeException**

    当字段无效时引发。

- **AutoIDException**

    当 autoID 设置无效时引发。

- **InvalidConsistencyLevel**

    当一致性级别无效时引发。

- **ServerVersionIncompatibleException**

    当服务器版本不兼容时引发。

## 示例\{#example}

```python
from pymilvus import MilvusClient, MilvusException

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

try:
    client.create_collection(
        collection_name="my_collection",
        dimension=5,
    )
except MilvusException as e:
    print(f"Error code: {e.code}")
    print(f"Error message: {e.message}")
```
