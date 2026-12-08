---
title: "BulkImportConfig | C++"
slug: /cpp/cpp/DataImport-BulkImportConfig
sidebar_label: "BulkImportConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "BulkImport REST API 呼び出しのトランスポート動作を構成します。相互 TLS 用のクライアント証明書はサポートされていません。 | C++"
type: origin
token: shared-DataImport-BulkImportConfig
displayed_sidebar: cppSidebar

---

# BulkImportConfig

BulkImport REST API 呼び出しのトランスポート動作を構成します。相互 TLS 用のクライアント証明書はサポートされていません。

```cpp
BulkImportConfig config;
```

**METHODS:**

- `int64_t Timeout() const` / `BulkImportConfig& WithTimeout(int64_t timeout)` / `void SetTimeout(int64_t timeout)`

    リクエストのタイムアウトを秒単位で取得または設定します。0 を指定すると、HTTP クライアントのデフォルト値が維持されます。

- `bool VerifyServerCert() const` / `BulkImportConfig& WithVerifyServerCert(bool verify)` / `void SetVerifyServerCert(bool verify)`

    HTTPS サーバー証明書を検証するかどうかを取得または設定します。デフォルトは `true` です。

- `const std::string& CaCertPath() const` / `BulkImportConfig& WithCaCertPath(const std::string& ca_cert_path)` / `void SetCaCertPath(const std::string& ca_cert_path)`

    サーバーの検証に使用する CA 証明書バンドルのパスを取得または設定します。

## 例\{#example}

```cpp
#include "milvus/BulkImport.h"
using namespace milvus;

// Configure transport behavior for the BulkImport REST helpers
BulkImportConfig config;
config.WithTimeout(300)
      .WithVerifyServerCert(true)
      .WithCaCertPath("/etc/ssl/certs/ca-bundle.crt");
```
