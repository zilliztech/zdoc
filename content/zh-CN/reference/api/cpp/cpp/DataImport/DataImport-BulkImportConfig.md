---
title: "BulkImportConfig | C++"
slug: /cpp/cpp/DataImport-BulkImportConfig
sidebar_label: "BulkImportConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "配置 BulkImport REST API 调用的传输行为。不支持用于双向 TLS 的客户端证书。 | C++"
type: origin
token: shared-DataImport-BulkImportConfig
displayed_sidebar: cppSidebar

---

# BulkImportConfig

配置 BulkImport REST API 调用的传输行为。不支持用于双向 TLS 的客户端证书。

```cpp
BulkImportConfig config;
```

**方法：**

- `int64_t Timeout() const` / `BulkImportConfig& WithTimeout(int64_t timeout)` / `void SetTimeout(int64_t timeout)`

    返回或设置请求超时时间，单位为秒。值为零时保留 HTTP 客户端的默认值。

- `bool VerifyServerCert() const` / `BulkImportConfig& WithVerifyServerCert(bool verify)` / `void SetVerifyServerCert(bool verify)`

    返回或设置是否验证 HTTPS 服务器证书。默认值为 `true`。

- `const std::string& CaCertPath() const` / `BulkImportConfig& WithCaCertPath(const std::string& ca_cert_path)` / `void SetCaCertPath(const std::string& ca_cert_path)`

    返回或设置用于验证服务器的 CA 证书包路径。

## 示例\{#example}

```cpp
#include "milvus/BulkImport.h"
using namespace milvus;

// Configure transport behavior for the BulkImport REST helpers
BulkImportConfig config;
config.WithTimeout(300)
      .WithVerifyServerCert(true)
      .WithCaCertPath("/etc/ssl/certs/ca-bundle.crt");
```
