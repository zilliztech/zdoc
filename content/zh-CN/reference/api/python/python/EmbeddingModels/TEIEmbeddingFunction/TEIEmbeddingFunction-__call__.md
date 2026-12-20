---
title: "\\_\\_call\\_\\_() | Python"
slug: /python/python/TEIEmbeddingFunction-__call__
sidebar_label: "\\_\\_call\\_\\_()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "TEIEmbeddingFunction 中的此操作接收一个文本字符串列表，并将其直接编码为向量嵌入。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-__call__
displayed_sidebar: pythonSidebar

---

# \_\_call\_\_()

[TEIEmbeddingFunction](./TEIEmbeddingFunction-TEIEmbeddingFunction) 中的此操作接收一个文本字符串列表，并将其直接编码为向量嵌入。

TEIEmbeddingFunction 的 **\_\_call\_\_()** 方法与 [encode_documents()](./TEIEmbeddingFunction-encode_documents) 和 [encode_queries()](./TEIEmbeddingFunction-encode_queries) 具有相同的功能。

## 请求语法\{#request-syntax}

```python
# Instance created

tei_ef = TEIEmbeddingFunction()

# __call__ method will be called
tei_ef(
    texts: List[str]
) -> List[np.array]
```

**参数：**

- **texts**（*List[str]*）

    一个字符串值列表，其中每个字符串表示将传递给嵌入模型进行编码的文本。模型会为列表中的每个字符串生成一个嵌入向量。

**返回类型：**

*List[np.array]*

**返回：**

一个列表，其中每个元素都是一个 NumPy 数组。

**异常：**

- **RuntimeError**

    当 TEI 服务的响应不包含 `data` 键时，将引发此异常。

**异常：**

- **ValueError**

    当对嵌入对象尝试不受支持的操作时，将引发此异常。

## 示例\{#example}

```python
from pymilvus.model.dense import TEIEmbeddingFunction

tei_ef = TEIEmbeddingFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI service
)

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

tei_ef(docs)
```
