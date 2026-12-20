---
title: "add_file_resource() | Python"
slug: /python/python/FileResource-add_file_resource
sidebar_label: "add_file_resource()"
beta: PRIVATE
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "将一个已上传到为 Milvus 集群配置的对象存储中的文件注册为命名文件资源。注册后，可在接受外部词典的 Analyzer 参数中通过 `{\"type\" \"remote\", \"resourcename\": \"\", \"filename\": \"\"}` 引用该资源，例如 `jieba` 分词器上的 `extradictfile`、`stop` 过滤器上的 `stopwordsfile`、`decompounder` 过滤器上的 `wordlistfile`，以及 `synonym` 过滤器上的 `synonymsfile`。调用时，目标文件必须存在于该对象存储中；服务器会同步验证 `path`，如果无法解析，则会令请求失败。 | Python"
type: docx
token: F9CHd2o4po3VC2xX3zHczWVan2c
sidebar_position: 1
keywords: 
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - 分层可导航小世界
  - Zilliz
  - Zilliz Cloud
  - 云
  - add_file_resource()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_file_resource()

将一个已上传到为 Milvus 集群配置的对象存储中的文件注册为命名文件资源。注册后，可在接受外部词典的 Analyzer 参数中通过 `{"type": "remote", "resource_name": "<name>", "file_name": "<file_name>"}` 引用该资源，例如 `jieba` 分词器上的 `extra_dict_file`、`stop` 过滤器上的 `stop_words_file`、`decompounder` 过滤器上的 `word_list_file`，以及 `synonym` 过滤器上的 `synonyms_file`。调用时，目标文件必须存在于该对象存储中；服务器会同步验证 `path`，如果无法解析，则会令请求失败。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，都会引发此异常。

## 请求语法\{#request-syntax}

```python
add_file_resource(
    name: str,
    path: str,
    timeout: float | None = None,
    **kwargs
)
```

**参数：**

- **name** （*str*）
 用于注册该资源的唯一名称。之后，您会在引用此资源的 Analyzer 配置中，将该值作为 `resource_name` 传递。

- **path** （*str*）
 为 Milvus 集群配置的对象存储中该文件的对象键，**包括 rootPath 前缀**。例如，如果集群的 `rootPath` 为 `file`，并且您将文件上传到 `s3://<bucket>/file/dict.txt`，请将 `path` 设置为 `"file/dict.txt"`。如果路径无法解析到现有对象，则调用将失败并引发 `MilvusException`（`code=65535`，`message="file resource path not exist"`）。

- **timeout** （*float* | *None*）
 此操作的超时持续时间（以秒为单位）。值为 `None` 表示不应用超时。

**返回类型：**

*None*

**返回：**

*None*

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
)

# Upload the file to the cluster's object store out-of-band first
# (e.g., via mc, boto3, or the AWS CLI), then register it here.
client.add_file_resource(
    name="zh_terms",
    path="file/zh_terms.txt",
)

# The registered resource can now be referenced from analyzer configs.
analyzer_params = {
    "tokenizer": {
        "type": "jieba",
        "dict": ["_default_"],
        "extra_dict_file": {
            "type": "remote",
            "resource_name": "zh_terms",
            "file_name": "zh_terms.txt",
        },
    },
}
```

