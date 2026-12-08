---
title: "BulkImportConfig | C++"
slug: /cpp/cpp/DataImport-BulkImportConfig
sidebar_label: "BulkImportConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Configures transport behavior for BulkImport REST API calls. Client certificates for mutual TLS are not supported. | C++"
type: origin
token: shared-DataImport-BulkImportConfig
displayed_sidebar: cppSidebar

---

# BulkImportConfig

Configures transport behavior for BulkImport REST API calls. Client certificates for mutual TLS are not supported.

```cpp
BulkImportConfig config;
```

**METHODS:**

- `int64_t Timeout() const` / `BulkImportConfig& WithTimeout(int64_t timeout)` / `void SetTimeout(int64_t timeout)`

    Returns or sets the request timeout in seconds. Zero keeps the HTTP client default.

- `bool VerifyServerCert() const` / `BulkImportConfig& WithVerifyServerCert(bool verify)` / `void SetVerifyServerCert(bool verify)`

    Returns or sets whether HTTPS server certificates are verified. The default is `true`.

- `const std::string& CaCertPath() const` / `BulkImportConfig& WithCaCertPath(const std::string& ca_cert_path)` / `void SetCaCertPath(const std::string& ca_cert_path)`

    Returns or sets the CA certificate bundle path used to verify the server.

## Example\{#example}

```cpp
#include "milvus/BulkImport.h"
using namespace milvus;

// Configure transport behavior for the BulkImport REST helpers
BulkImportConfig config;
config.WithTimeout(300)
      .WithVerifyServerCert(true)
      .WithCaCertPath("/etc/ssl/certs/ca-bundle.crt");
```
