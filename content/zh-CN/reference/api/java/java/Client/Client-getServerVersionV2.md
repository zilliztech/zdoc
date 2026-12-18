---
title: "getServerVersionV2() | Java"
slug: /java/java/Client-getServerVersionV2
sidebar_label: "getServerVersionV2()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作获取服务器版本信息。除版本字符串外，如果您还需要构建时间、Git 提交、Go 版本和部署模式，请使用 `detail(true)`。 | Java"
type: docx
token: KrSgdfCaJosFp5xwHIAcV0tAnec
sidebar_position: 6
keywords: 
  - 图像搜索
  - 大语言模型
  - 机器学习
  - RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - getServerVersionV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# getServerVersionV2()

此操作获取服务器版本信息。除版本字符串外，如果您还需要构建时间、Git 提交、Go 版本和部署模式，请使用 `detail(true)`。

```java
public GetServerVersionResp getServerVersionV2(GetServerVersionReq request)
```

## 请求语法\{#request-syntax}

```java
getServerVersionV2(GetServerVersionReq.builder()
    .detail(Boolean detail)
    .build());
```

**构建器方法：**

- `detail(Boolean detail)`

    是否获取详细的服务器构建信息。该值默认为 `Boolean.FALSE`。

**返回类型：**

*GetServerVersionResp*

**返回：**

一个包含所连接 Milvus 服务器版本信息的 **GetServerVersionResp** 对象。

- `getVersion()` （*String*）

    所连接 Milvus 服务器的版本。

- `getBuildTime()` （*String*）

    服务器的构建时间。

- `getGitCommit()` （*String*）

    服务器构建的 Git 提交。

- `getGoVersion()` （*String*）

    构建服务器时所使用的 Go 版本。

- `getDeployMode()` （*String*）

    服务器的部署模式。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当验证失败或服务器针对此操作返回错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.GetServerVersionReq;
import io.milvus.v2.service.utility.response.GetServerVersionResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

GetServerVersionResp version = client.getServerVersionV2(GetServerVersionReq.builder()
        .detail(true)
        .build());
System.out.println(version.getVersion());
System.out.println(version.getGitCommit());
```

## 相关操作\{#related-operations}

- [getServerVersion()](./Management-getServerVersion)
